import type { Activity, Difficulty } from "./types";

export const activities = {
  hiking: { label: "Hiking", description: "From short walks to summit trails." },
  climbing: { label: "Climbing", description: "Find outdoor crags and indoor walls." },
  mountain_biking: { label: "Mountain biking", description: "Explore singletrack and bike routes." },
} satisfies Record<Activity, { label: string; description: string }>;

export const activityOptions = Object.keys(activities) as Activity[];
export const difficulties: Difficulty[] = ["easy", "moderate", "hard", "expert"];

export function formatDistance(meters: number) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder} min`;
  return remainder ? `${hours} h ${remainder} min` : `${hours} h`;
}
