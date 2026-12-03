export type Activity = "hiking" | "climbing" | "mountain_biking";
export type PlaceType = "trail" | "crag" | "gym";
export type Difficulty = "easy" | "moderate" | "hard" | "expert";

export interface Point {
  lat: number;
  lng: number;
}

export interface ClimbingRoute {
  id: number;
  name: string;
  grade: string;
  grade_system: string | null;
  discipline: string;
  height_m: number | null;
  pitches: number | null;
}

export interface PlaceList {
  id: number;
  slug: string;
  name: string;
  activity: Activity;
  place_type: PlaceType;
  difficulty: Difficulty | null;
  distance_m: number | null;
  elevation_gain_m: number | null;
  duration_min: number | null;
  centroid: Point | null;
  city: string | null;
  state: string | null;
  country: string | null;
  photo_urls: string[] | null;
  verified: boolean;
}

export interface PlaceDetail extends PlaceList {
  description: string | null;
  access_info: string | null;
  geometry: GeoJSON.LineString | GeoJSON.Point | null;
  bbox: GeoJSON.Polygon | null;
  address: string | null;
  region: string | null;
  source: string;
  external_ref: string | null;
  climbing_routes: ClimbingRoute[];
}

export interface PlaceListResponse {
  items: PlaceList[];
  total: number;
  limit: number;
  offset: number;
}

export interface PlaceQuery {
  activity?: Activity;
  difficulty?: Difficulty;
  q?: string;
  near_lat?: number;
  near_lng?: number;
  max_distance_m?: number;
  bbox?: string;
  sort?: string;
  limit?: number;
  offset?: number;
}

export interface User {
  id: number;
  email: string | null;
  display_name: string;
  avatar_url: string | null;
  tier: string;
  created_at: string;
}

export interface Favorite {
  id: number;
  place_id: number;
  slug: string;
  place_name?: string;
  list_name: string;
  created_at: string;
}
