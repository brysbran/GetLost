import Link from "next/link";
import SearchBar from "@/components/SearchBar";
import TrailCard from "@/components/TrailCard";
import { listPlaces } from "@/lib/api";

export const revalidate = 600;

export default async function Home() {
  let popular: Awaited<ReturnType<typeof listPlaces>>["items"] = [];
  try {
    const data = await listPlaces({ sort: "newest", limit: 6 });
    popular = data.items;
  } catch {
    // API unavailable (e.g. local dev without backend); show hero only
  }

  return (
    <div className="flex flex-1 flex-col">
      <section className="flex flex-col items-center gap-6 bg-gradient-to-b from-emerald-50 to-white px-4 py-24 text-center dark:from-zinc-900 dark:to-zinc-950">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          Find your next hike, climb, or ride
        </h1>
        <p className="max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
          Discover hiking trails, climbing crags and gyms, and mountain biking
          routes. Save your favorites and plan your next adventure.
        </p>
        <SearchBar />
        <div className="flex gap-4 text-sm">
          <Link
            href="/explore?activity=hiking"
            className="text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
          >
            Hiking
          </Link>
          <Link
            href="/explore?activity=climbing"
            className="text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
          >
            Climbing
          </Link>
          <Link
            href="/explore?activity=mountain_biking"
            className="text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
          >
            Mountain biking
          </Link>
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <h2 className="mb-4 text-2xl font-semibold">Recently added</h2>
        {popular.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((place) => (
              <TrailCard key={place.id} place={place} />
            ))}
          </div>
        ) : (
          <p className="text-zinc-500">
            No places yet — start the backend and seed a region to see trails.
          </p>
        )}
      </section>
    </div>
  );
}