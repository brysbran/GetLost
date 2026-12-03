from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.db import get_db
from app.core.security import create_access_token
from app.models import Identity, Provider, User

router = APIRouter(prefix="/auth/oauth", tags=["oauth"])


def _app_for(provider: str):
    from authlib.integrations.starlette_client import OAuth

    oauth = OAuth()
    if provider == Provider.GOOGLE.value:
        if not settings.google_client_id or not settings.google_client_secret:
            return None
        oauth.register(
            name="google",
            client_id=settings.google_client_id,
            client_secret=settings.google_client_secret,
            authorize_url="https://accounts.google.com/o/oauth2/v2/auth",
            authorize_params=None,
            access_token_url="https://oauth2.googleapis.com/token",
            client_kwargs={"scope": "openid email profile"},
            server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        )
        return oauth.google
    if provider == Provider.GITHUB.value:
        if not settings.github_client_id or not settings.github_client_secret:
            return None
        oauth.register(
            name="github",
            client_id=settings.github_client_id,
            client_secret=settings.github_client_secret,
            authorize_url="https://github.com/login/oauth/authorize",
            access_token_url="https://github.com/login/oauth/access_token",
            client_kwargs={"scope": "read:user user:email"},
        )
        return oauth.github
    return None


@router.get("/{provider}", name="oauth_authorize")
async def oauth_authorize(provider: str, request: Request) -> RedirectResponse:
    if provider not in (Provider.GOOGLE.value, Provider.GITHUB.value):
        raise HTTPException(status_code=404, detail="unknown provider")
    client = _app_for(provider)
    if client is None:
        raise HTTPException(status_code=503, detail=f"{provider} oauth not configured")
    redirect_uri = f"{settings.oauth_redirect_base}/api/v1/auth/oauth/{provider}/callback"
    return await client.authorize_redirect(request, redirect_uri)


@router.get("/{provider}/callback")
async def oauth_callback(
    provider: str,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> RedirectResponse:
    if provider not in (Provider.GOOGLE.value, Provider.GITHUB.value):
        raise HTTPException(status_code=404, detail="unknown provider")
    client = _app_for(provider)
    if client is None:
        raise HTTPException(status_code=503, detail=f"{provider} oauth not configured")
    token = await client.authorize_access_token(request)
    profile = await _fetch_profile(client, provider, token)
    if profile is None:
        raise HTTPException(status_code=401, detail="failed to fetch provider profile")

    identity = (
        await db.execute(
            select(Identity).where(
                Identity.provider == provider,
                Identity.provider_user_id == profile["provider_user_id"],
            )
        )
    ).scalar_one_or_none()

    if identity is None:
        user = None
        if profile.get("email"):
            user = (
                await db.execute(select(User).where(User.email == profile["email"]))
            ).scalar_one_or_none()
        if user is None:
            user = User(
                display_name=profile["name"] or "GetLost user",
                avatar_url=profile.get("avatar_url"),
            )
            db.add(user)
            await db.flush()
        identity = Identity(
            user_id=user.id,
            provider=provider,
            provider_user_id=profile["provider_user_id"],
            provider_email=profile.get("email"),
        )
        db.add(identity)
        await db.commit()
    else:
        user = identity.user

    if not user.is_active:
        raise HTTPException(status_code=403, detail="account disabled")

    response = RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/account", status_code=303)
    response.set_cookie(
        key=settings.cookie_name,
        value=create_access_token(user.id),
        max_age=settings.jwt_access_ttl_seconds,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path=settings.cookie_path,
    )
    return response


async def _fetch_profile(client, provider: str, token: dict) -> dict | None:
    if provider == Provider.GOOGLE.value:
        userinfo = await client.userinfo(token=token)
        return {
            "provider_user_id": userinfo["sub"],
            "email": userinfo.get("email"),
            "name": userinfo.get("name"),
            "avatar_url": userinfo.get("picture"),
        }
    if provider == Provider.GITHUB.value:
        user = await client.get("https://api.github.com/user", token=token)
        data = user.json()
        email = data.get("email")
        if not email:
            emails = await client.get("https://api.github.com/user/emails", token=token)
            primary = next((e for e in emails.json() if e.get("primary")), None)
            email = primary["email"] if primary else None
        return {
            "provider_user_id": str(data["id"]),
            "email": email,
            "name": data.get("name") or data.get("login"),
            "avatar_url": data.get("avatar_url"),
        }
    return None
