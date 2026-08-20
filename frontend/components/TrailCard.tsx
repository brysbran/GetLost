import Link from "next/link";
import type { PlaceList } from "@/lib/types";

function formatLength(m: number | null): string | null {
  if (m === null) return null;
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
}

export default function TrailCard({ place }: { place: PlaceList }) {
  const length = formatLength(place.distance_m);
  return (
    <Link
      href={`/places/${place.slug}`}
      className="block rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-medium leading-snug">{place.name}</h3>
        {place.difficulty && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
              place.difficulty === "easy"
                ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                : place.difficulty === "moderate"
                  ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300"
                  : place.difficulty === "hard"
                    ? "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300"
                    : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
            }`}
          >
            {place.difficulty}
          </span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
        <span className="capitalize">{place.activity.replace("_", " ")}</span>
        {length && <span>{length}</span>}
        {place.elevation_gain_m !== null && (
          <span>{Math.round(place.elevation_gain_m)} m gain</span>
        )}
        {place.duration_min !== null && (
          <span>~{Math.round(place.duration_min / 60)} h</span>
        )}
        {(place.city || place.state) && (
          <span>
            {[place.city, place.state].filter(Boolean).join(", ")}
          </span>
        )}
      </div>
    </Link>
  );
}