"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import FilterBar from "@/components/FilterBar";
import SearchBar from "@/components/SearchBar";
import TrailCard from "@/components/TrailCard";
import { listPlaces } from "@/lib/api";
import type { Activity, Difficulty } from "@/lib/types";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full animate-pulse bg-zinc-100 dark:bg-zinc-900" />
  ),
});

const DEFAULT_CENTER: [number, number] = [39.55, -105.78];

export default function ExploreClient() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [activity, setActivity] = useState<Activity | "">(
    (params.get("activity") as Activity) ?? "",
  );
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [maxDistanceKm, setMaxDistanceKm] = useState("");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 50;

  const query = useMemo(
    () => ({
      q: q || undefined,
      activity: activity || undefined,
      difficulty: difficulty || undefined,
      max_distance_m: maxDistanceKm
        ? Math.round(parseFloat(maxDistanceKm) * 1000)
        : undefined,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    }),
    [q, activity, difficulty, maxDistanceKm, page],
  );

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["places", query],
    queryFn: () => listPlaces(query),
  });

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <div className="min-w-56 flex-1">
          <SearchBar initial={q} onSearch={setQ} />
        </div>
        <FilterBar
          activity={activity}
          difficulty={difficulty}
          maxDistanceKm={maxDistanceKm}
          onChange={(patch) => {
            if ("activity" in patch) setActivity(patch.activity ?? "");
            if ("difficulty" in patch) setDifficulty(patch.difficulty ?? "");
            if ("maxDistanceKm" in patch)
              setMaxDistanceKm(patch.maxDistanceKm ?? "");
            setPage(0);
          }}
        />
      </div>
      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        <div className="flex-1 overflow-y-auto px-4 pb-6">
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900"
                />
              ))}
            </div>
          )}
          {isError && (
            <p className="py-8 text-zinc-500">
              Couldn&apos;t load places: {error.message}
            </p>
          )}
          {data && data.items.length === 0 && (
            <p className="py-8 text-zinc-500">
              No places match. Try clearing filters or seed a region.
            </p>
          )}
          {data && data.items.length > 0 && (
            <>
              <p className="mb-3 text-sm text-zinc-500">
                {data.total} places found
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.items.map((place) => (
                  <TrailCard key={place.id} place={place} />
                ))}
              </div>
              {data.total > PAGE_SIZE && (
                <nav className="mt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium disabled:opacity-40 dark:border-zinc-800"
                  >
                    Previous
                  </button>
                  <p className="text-sm text-zinc-500">
                    Page {page + 1} of {Math.ceil(data.total / PAGE_SIZE)}
                  </p>
                  <button
                    type="button"
                    disabled={page + 1 >= Math.ceil(data.total / PAGE_SIZE)}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium disabled:opacity-40 dark:border-zinc-800"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
        <div className="h-64 shrink-0 border-t border-zinc-200 lg:h-auto lg:w-1/2 lg:border-l lg:border-t-0 dark:border-zinc-800">
          <MapView places={data?.items ?? []} center={DEFAULT_CENTER} />
        </div>
      </div>
    </div>
  );
}