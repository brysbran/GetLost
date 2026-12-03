import type {
  Favorite,
  PlaceDetail,
  PlaceListResponse,
  PlaceQuery,
  User,
} from "./types";

export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8100/api/v1").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set("Content-Type", "application/json");
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  if (!res.ok) {
    let code = "error";
    let detail = res.statusText || "Request failed";
    try {
      const body = await res.json();
      code = body.code ?? code;
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      // non-JSON error body
    }
    throw new ApiError(res.status, code, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function listPlaces(query: PlaceQuery = {}, signal?: AbortSignal): Promise<PlaceListResponse> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return request(`/places${qs ? `?${qs}` : ""}`, { signal });
}

export function getPlace(encodedSlug: string, signal?: AbortSignal): Promise<PlaceDetail> {
  return request(`/places/${encodedSlug}`, { signal });
}

export async function me(): Promise<User | null> {
  try {
    return await request("/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function login(email: string, password: string): Promise<User> {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function register(
  email: string,
  password: string,
  display_name: string,
): Promise<User> {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, display_name }),
  });
}

export function logout(): Promise<{ ok: boolean }> {
  return request("/auth/logout", { method: "POST" });
}

export function listFavorites(): Promise<Favorite[]> {
  return request("/me/favorites");
}

export function addFavorite(placeId: number, listName = "favorites"): Promise<Favorite> {
  return request("/me/favorites", {
    method: "POST",
    body: JSON.stringify({ place_id: placeId, list_name: listName }),
  });
}

export function removeFavorite(id: number): Promise<{ ok: boolean }> {
  return request(`/me/favorites/${id}`, { method: "DELETE" });
}
