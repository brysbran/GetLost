import { lazy, Suspense, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import FavoriteButton from "@/components/FavoriteButton";
import Icon from "@/components/Icon";
import { ApiError, getPlace } from "@/lib/api";
import { Link } from "@/lib/navigation";
import { activities, formatDistance, formatDuration } from "@/lib/places";

const MapView = lazy(() => import("@/components/MapView"));
const placeTypes = { trail: "Trail", crag: "Crag", gym: "Gym" };

export default function PlacePage({ slug }: { slug: string }) {
  const { data: place, error, refetch } = useQuery({
    queryKey: ["place", slug],
    queryFn: ({ signal }) => getPlace(slug, signal),
    retry: (failureCount, error) => failureCount < 1 && !(error instanceof ApiError && error.status === 404),
  });
  const notFound = error instanceof ApiError && error.status === 404;

  useEffect(() => {
    if (place) document.title = `${place.name} | GetLost`;
    else if (notFound) document.title = "Place not found | GetLost";
  }, [place, notFound]);

  return (
    <article className="shell content-page place-page">
      <Link href="/explore" className="text-link back-link"><Icon name="back" /> Explore places</Link>
      {!place ? (
        error ? (
          <>
            <h1>{notFound ? "Place not found" : "Couldn't load this place"}</h1>
            {!notFound && <button type="button" className="button button-outline" onClick={() => void refetch()}>Try again</button>}
          </>
        ) : <p role="status">Loading place…</p>
      ) : (
        <>
          <header className="place-heading">
            <div>
              <div className="place-activity">
                <span className={`activity-icon activity-icon-${place.activity}`}><Icon name={place.activity} /></span>
                <span>{activities[place.activity].label} · {placeTypes[place.place_type]}</span>
                {place.difficulty && <span className={`difficulty difficulty-${place.difficulty}`}>{place.difficulty}</span>}
              </div>
              <h1>{place.name}</h1>
              {(place.city || place.state || place.country) && (
                <p className="trail-location"><Icon name="pin" /> {[place.city, place.state, place.country].filter(Boolean).join(", ")}</p>
              )}
            </div>
            <FavoriteButton placeId={place.id} />
          </header>

          {(place.distance_m != null || place.elevation_gain_m != null || place.duration_min != null || place.address) && (
            <dl className="place-stats">
              {place.distance_m != null && <div><dt><Icon name="distance" /> Length</dt><dd>{formatDistance(place.distance_m)}</dd></div>}
              {place.elevation_gain_m != null && <div><dt><Icon name="elevation" /> Elevation gain</dt><dd>{Math.round(place.elevation_gain_m)} m</dd></div>}
              {place.duration_min != null && <div><dt><Icon name="clock" /> Duration</dt><dd>{formatDuration(place.duration_min)}</dd></div>}
              {place.address && <div><dt><Icon name="pin" /> Address</dt><dd>{place.address}</dd></div>}
            </dl>
          )}

          {place.description && <section className="place-section"><h2>About</h2><p>{place.description}</p></section>}
          {place.access_info && <section className="place-section"><h2>Getting there</h2><p>{place.access_info}</p></section>}
          {place.climbing_routes.length > 0 && (
            <section className="place-section">
              <h2>Climbing routes</h2>
              <ul className="panel item-list">
                {place.climbing_routes.map((route) => (
                  <li key={route.id}>
                    <strong>{route.name}</strong>
                    <span>{route.grade}{route.height_m ? ` · ${Math.round(route.height_m)} m` : ""}{route.pitches ? ` · ${route.pitches} pitches` : ""}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {place.centroid && (
            <section className="place-section">
              <h2>Location</h2>
              <div className="map-panel place-map">
                <Suspense fallback={<p className="map-loading" role="status">Loading map…</p>}>
                  <MapView places={[place]} center={[place.centroid.lat, place.centroid.lng]} />
                </Suspense>
              </div>
            </section>
          )}
        </>
      )}
    </article>
  );
}
