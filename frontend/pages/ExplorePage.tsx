import { lazy, Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import FilterBar from "@/components/FilterBar";
import Icon from "@/components/Icon";
import SearchBar from "@/components/SearchBar";
import TrailCard from "@/components/TrailCard";
import { listPlaces } from "@/lib/api";
import { navigate, useLocation } from "@/lib/navigation";
import { activities, activityOptions, difficulties } from "@/lib/places";
import type { PlaceList, PlaceQuery, Point } from "@/lib/types";

const MapView = lazy(() => import("@/components/MapView"));
const DEFAULT_CENTER: [number, number] = [39.55, -105.78];
const PAGE_SIZE = 50;
const EMPTY_PLACES: PlaceList[] = [];

export default function ExplorePage() {
  const { searchParams } = useLocation();
  const q = (searchParams.get("q") ?? "").trim().slice(0, 120);
  const activity = activityOptions.find((value) => value === searchParams.get("activity"));
  const difficulty = difficulties.find((value) => value === searchParams.get("difficulty"));
  const requestedPage = Number(searchParams.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 &&
    Number.isSafeInteger((requestedPage - 1) * PAGE_SIZE)
    ? requestedPage
    : 1;

  const [near, setNear] = useState<Point | null>(null);
  const [radius, setRadius] = useState("50");
  const [locationError, setLocationError] = useState("");
  const [locating, setLocating] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const query: PlaceQuery = {
    q: q || undefined,
    activity,
    difficulty,
    near_lat: near?.lat,
    near_lng: near?.lng,
    max_distance_m: near ? Number(radius) * 1000 : undefined,
    sort: near ? "distance" : undefined,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["places", query],
    queryFn: ({ signal }) => listPlaces(query, signal),
  });
  const lastPage = Math.ceil((data?.total ?? 0) / PAGE_SIZE);

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    params.delete("page");
    if (value) params.set(key, value);
    else params.delete(key);
    navigate(`/explore${params.size ? `?${params}` : ""}`);
  }

  function goToPage(nextPage: number, replace = false) {
    const params = new URLSearchParams(searchParams);
    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");
    navigate(`/explore${params.size ? `?${params}` : ""}`, { replace });
  }

  function clearFilters() {
    setNear(null);
    setLocationError("");
    navigate("/explore");
  }

  function locate() {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Location is unavailable in this browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setNear({ lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      () => {
        setLocationError("Couldn't get your location. Check your browser permissions and try again.");
        setLocating(false);
      },
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  return (
    <section className="shell explore-page">
      <div className="explore-heading">
        <h1>Explore {activity ? activities[activity].label.toLowerCase() : "the outdoors"}</h1>
        <p>Find places by activity, difficulty, or location.</p>
      </div>

      <div className="explore-controls">
        <div className="explore-search-row">
          <SearchBar key={q} initial={q} onSearch={(value) => updateFilter("q", value)} />
          <button
            type="button"
            className="button button-outline"
            aria-pressed={!!near}
            disabled={locating}
            onClick={() => {
              goToPage(1, true);
              if (near) setNear(null);
              else locate();
            }}
          >
            <Icon name="locate" /> {locating ? "Locating…" : "Near me"}
          </button>
        </div>
        <FilterBar
          activity={activity} difficulty={difficulty}
          onActivity={(value) => updateFilter("activity", value)}
          onDifficulty={(value) => updateFilter("difficulty", value)}
        />
        {near && (
          <label className="radius-filter">
            Within
            <select value={radius} onChange={(event) => { setRadius(event.target.value); goToPage(1, true); }}>
              <option value="10">10 km</option>
              <option value="25">25 km</option>
              <option value="50">50 km</option>
              <option value="100">100 km</option>
              <option value="250">250 km</option>
            </select>
          </label>
        )}
        {locationError && <p className="form-error" role="alert">{locationError}</p>}
      </div>

      <div className="view-toggle" role="group" aria-label="Results view">
        <button type="button" className="filter-chip" aria-pressed={view === "list"} onClick={() => setView("list")}><Icon name="list" /> List</button>
        <button type="button" className="filter-chip" aria-pressed={view === "map"} onClick={() => setView("map")}><Icon name="map" /> Map</button>
      </div>

      <div className="explore-layout" data-view={view}>
        <div className="explore-results">
          <div className="results-heading">
            <h2>Places</h2>
            {data && <p role="status">{data.total.toLocaleString()} {data.total === 1 ? "place" : "places"} found</p>}
          </div>

          {isPending && <p className="panel empty-state" role="status">Loading places…</p>}
          {isError && (
            <div className="panel empty-state" role="alert">
              <p>Couldn't load places.</p>
              <button className="button button-outline" type="button" onClick={() => void refetch()}>Try again</button>
            </div>
          )}
          {data && data.items.length === 0 && (
            <div className="panel empty-state">
              <p>{data.total ? "There are no results on this page." : "No places found."}</p>
              {data.total > 0 ? (
                <button className="button button-outline" type="button" onClick={() => goToPage(1)}>First page</button>
              ) : (q || activity || difficulty || near) && (
                <button className="button button-outline" type="button" disabled={locating} onClick={clearFilters}>Clear filters</button>
              )}
            </div>
          )}
          {data && data.items.length > 0 && (
            <>
              <div className="results-grid">
                {data.items.map((place) => <TrailCard key={place.id} place={place} />)}
              </div>
              {lastPage > 1 && (
                <nav className="pagination" aria-label="Results pages">
                  <button type="button" className="button button-outline" disabled={page === 1} onClick={() => goToPage(page - 1)}>Previous</button>
                  <p>Page {page} of {lastPage}</p>
                  <button type="button" className="button button-outline" disabled={page >= lastPage} onClick={() => goToPage(page + 1)}>Next</button>
                </nav>
              )}
            </>
          )}
        </div>
        <div className="map-panel explore-map" aria-label="Map of search results" role="region">
          <Suspense fallback={<p className="map-loading" role="status">Loading map…</p>}>
            <MapView places={data?.items ?? EMPTY_PLACES} center={near ? [near.lat, near.lng] : DEFAULT_CENTER} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
