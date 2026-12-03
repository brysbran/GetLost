import { useQuery } from "@tanstack/react-query";
import Icon from "@/components/Icon";
import SearchBar from "@/components/SearchBar";
import TrailCard from "@/components/TrailCard";
import { listPlaces } from "@/lib/api";
import { Link } from "@/lib/navigation";
import { activities, activityOptions } from "@/lib/places";

function RecentPlaces() {
  const query = { sort: "newest", limit: 6 };
  const { data } = useQuery({
    queryKey: ["places", query],
    queryFn: ({ signal }) => listPlaces(query, signal),
    staleTime: 600_000,
  });
  if (!data?.items.length) return null;

  return (
    <section className="shell home-section recent-places" aria-labelledby="recent-heading">
      <div className="section-heading">
        <h2 id="recent-heading">Recently added</h2>
        <Link href="/explore" className="text-link">View all places <Icon name="arrow" /></Link>
      </div>
      <div className="trail-grid">
        {data.items.map((place) => <TrailCard key={place.id} place={place} />)}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="home-hero" aria-labelledby="home-heading">
        <img src="/outdoors/alpine-lake.webp" alt="" fetchPriority="high" className="home-hero-image" />
        <div className="shell hero-inner">
          <h1 id="home-heading">Find your<br /><em>wild.</em></h1>
          <p>Discover hiking trails, climbing spots, and mountain bike routes worth getting outside for.</p>
          <SearchBar />
          <Link href="/explore" className="hero-map-link"><Icon name="map" /> Explore the map <Icon name="arrow" /></Link>
        </div>
      </section>

      <section className="shell home-section" aria-labelledby="activities-heading">
        <div className="section-heading">
          <h2 id="activities-heading">Explore by activity</h2>
          <Link href="/explore" className="text-link">Browse all places <Icon name="arrow" /></Link>
        </div>
        <div className="activity-grid">
          {activityOptions.map((activity) => (
            <Link key={activity} href={`/explore?activity=${activity}`} className={`activity-card activity-card-${activity}`}>
              <img src={`/outdoors/${activity}.webp`} alt="" />
              <div className="activity-card-content">
                <span className="activity-card-icon"><Icon name={activity} /></span>
                <div>
                  <h3>{activities[activity].label}</h3>
                  <p>{activities[activity].description}</p>
                </div>
                <span className="activity-card-arrow"><Icon name="arrowUp" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <RecentPlaces />
    </>
  );
}
