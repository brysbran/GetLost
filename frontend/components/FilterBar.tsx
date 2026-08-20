"use client";

import type { Activity, Difficulty } from "@/lib/types";

const activities: { value: Activity | ""; label: string }[] = [
  { value: "", label: "All activities" },
  { value: "hiking", label: "Hiking" },
  { value: "climbing", label: "Climbing" },
  { value: "mountain_biking", label: "MTB" },
];

const difficulties: { value: Difficulty | ""; label: string }[] = [
  { value: "", label: "Any difficulty" },
  { value: "easy", label: "Easy" },
  { value: "moderate", label: "Moderate" },
  { value: "hard", label: "Hard" },
  { value: "expert", label: "Expert" },
];

export default function FilterBar({
  activity,
  difficulty,
  maxDistanceKm,
  onChange,
}: {
  activity: Activity | "";
  difficulty: Difficulty | "";
  maxDistanceKm: string;
  onChange: (patch: {
    activity?: Activity | "";
    difficulty?: Difficulty | "";
    maxDistanceKm?: string;
  }) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm">
        Activity
        <select
          value={activity}
          onChange={(e) =>
            onChange({ activity: e.target.value as Activity | "" })
          }
          className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          {activities.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        Difficulty
        <select
          value={difficulty}
          onChange={(e) =>
            onChange({ difficulty: e.target.value as Difficulty | "" })
          }
          className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          {difficulties.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        Within
        <input
          type="number"
          min={0}
          value={maxDistanceKm}
          placeholder="km"
          onChange={(e) => onChange({ maxDistanceKm: e.target.value })}
          className="w-20 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        km
      </label>
    </div>
  );
}