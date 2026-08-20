import { notFound } from "next/navigation";
import type { Metadata } from "next";
import FavoriteButton from "@/components/FavoriteButton";
import PlaceMap from "@/components/PlaceMap";
import { getPlace } from "@/lib/api";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  try {
    const { slug } = await params;
    const place = await getPlace(slug);
    return {
      title: place.name,
      description: place.description?.slice(0, 160) ?? undefined,
      openGraph: {
        title: place.name,
        description: place.description?.slice(0, 160) ?? undefined,
        type: "article",
      },
    };
  } catch {
    return { title: "Place" };
  }
}

export default async function PlacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let place;
  try {
    place = await getPlace(slug);
  } catch {
    notFound();
  }

  const centroid = place.centroid;
  const location = [place.city, place.state, place.country]
    .filter(Boolean)
    .join(", ");

  const structuredData = {
    "@context": "https://schema.org",
    "@type": place.place_type === "trail" ? "Trail" : "TouristAttraction",
    name: place.name,
    description: place.description ?? undefined,
    url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100"}/places/${place.slug}`,
    ...(centroid
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: centroid.lat,
            longitude: centroid.lng,
          },
        }
      : {}),
    ...(place.distance_m
      ? { length: `${Math.round(place.distance_m)} m` }
      : {}),
    ...(place.address || location
      ? { address: place.address ?? location }
      : {}),
    ...(place.photo_urls?.[0] ? { image: place.photo_urls[0] } : {}),
  };

  return (
    <article className="mx-auto w-full max-w-4xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm capitalize text-zinc-500">
            {place.activity.replace("_", " ")} ·{" "}
            {place.place_type === "trail"
              ? "Trail"
              : place.place_type === "crag"
                ? "Crag"
                : "Gym"}
            {place.difficulty && (
              <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 text-xs capitalize dark:bg-zinc-800">
                {place.difficulty}
              </span>
            )}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {place.name}
          </h1>
          {location && <p className="mt-1 text-zinc-500">{location}</p>}
        </div>
        <FavoriteButton placeId={place.id} />
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {place.distance_m !== null && (
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <dt className="text-xs text-zinc-500">Length</dt>
            <dd className="text-lg font-semibold">
              {place.distance_m >= 1000
                ? `${(place.distance_m / 1000).toFixed(1)} km`
                : `${Math.round(place.distance_m)} m`}
            </dd>
          </div>
        )}
        {place.elevation_gain_m !== null && (
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <dt className="text-xs text-zinc-500">Elevation gain</dt>
            <dd className="text-lg font-semibold">
              {Math.round(place.elevation_gain_m)} m
            </dd>
          </div>
        )}
        {place.duration_min !== null && (
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <dt className="text-xs text-zinc-500">Duration</dt>
            <dd className="text-lg font-semibold">
              {Math.round(place.duration_min / 60)} h
            </dd>
          </div>
        )}
        {place.address && (
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <dt className="text-xs text-zinc-500">Address</dt>
            <dd className="text-sm font-medium">{place.address}</dd>
          </div>
        )}
      </dl>

      {place.description && (
        <section className="mt-8">
          <h2 className="mb-2 text-xl font-semibold">About</h2>
          <p className="whitespace-pre-line leading-relaxed text-zinc-700 dark:text-zinc-300">
            {place.description}
          </p>
        </section>
      )}

      {place.access_info && (
        <section className="mt-6">
          <h2 className="mb-2 text-xl font-semibold">Getting there</h2>
          <p className="whitespace-pre-line leading-relaxed text-zinc-700 dark:text-zinc-300">
            {place.access_info}
          </p>
        </section>
      )}

      {place.climbing_routes.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-semibold">Climbing routes</h2>
          <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {place.climbing_routes.map((route) => (
              <li
                key={route.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <span className="font-medium">{route.name}</span>
                <span className="text-zinc-500">
                  {route.grade}
                  {route.height_m ? ` · ${Math.round(route.height_m)} m` : ""}
                  {route.pitches ? ` · ${route.pitches} pitches` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {centroid && (
        <section className="mt-8">
          <h2 className="mb-2 text-xl font-semibold">Location</h2>
          <div className="h-72 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
            <PlaceMap places={[place]} center={[centroid.lat, centroid.lng]} />
          </div>
        </section>
      )}
    </article>
  );
}