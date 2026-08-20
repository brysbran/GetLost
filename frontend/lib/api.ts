import type {
  Favorite,
  PlaceDetail,
  PlaceListResponse,
  PlaceQuery,
  User,
} from "./types";

const DEFAULT_API_URL = "http://localhost:8100/api/v1";

export const API_URL =
  typeof window === "undefined"
    ? process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL
    : process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL;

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
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    credentials: "include",
  });
  if (!res.ok) {
    let code = "error";
    let detail = res.statusText;
    try {
      const body = await res.json();
      code = body.code ?? code;
      detail = body.detail ?? detail;
    } catch {
      // non-JSON error body
    }
    throw new ApiError(res.status, code, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function listPlaces(query: PlaceQuery = {}): Promise<PlaceListResponse> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return request(`/places${qs ? `?${qs}` : ""}`);
}

export function getPlace(slug: string, revalidate = 300): Promise<PlaceDetail> {
  return request(`/places/${slug}`, { next: { revalidate } });
}

export async function me(): Promise<User | null> {
  try {
    return await request("/auth/me");
  } catch {
    return null;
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