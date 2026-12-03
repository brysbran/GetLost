import { Link } from "@/lib/navigation";
import { activities, formatDistance, formatDuration } from "@/lib/places";
import type { PlaceList } from "@/lib/types";
import Icon from "./Icon";

export default function TrailCard({ place }: { place: PlaceList }) {
  const location = [place.city, place.state].filter(Boolean).join(", ");

  return (
    <Link href={`/places/${encodeURIComponent(place.slug)}`} className="trail-card">
      <div className="trail-card-top">
        <span className={`activity-icon activity-icon-${place.activity}`}><Icon name={place.activity} /></span>
        <span>{activities[place.activity].label}</span>
        <Icon name="arrowUp" className="trail-card-arrow" />
      </div>
      <h3>{place.name}</h3>
      {location && <p className="trail-location"><Icon name="pin" /> {location}</p>}
      <div className="trail-meta">
        {place.difficulty && <span className={`difficulty difficulty-${place.difficulty}`}>{place.difficulty}</span>}
        {place.distance_m != null && <span><Icon name="distance" /> {formatDistance(place.distance_m)}</span>}
        {place.elevation_gain_m != null && <span><Icon name="elevation" /> {Math.round(place.elevation_gain_m)} m gain</span>}
        {place.duration_min != null && <span><Icon name="clock" /> {formatDuration(place.duration_min)}</span>}
      </div>
    </Link>
  );
}
