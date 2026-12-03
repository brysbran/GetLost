import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L, { type LatLngTuple } from "leaflet";
import { Link } from "@/lib/navigation";
import { activities } from "@/lib/places";
import type { PlaceList } from "@/lib/types";
import "leaflet/dist/leaflet.css";

const icon = L.divIcon({
  className: "map-marker",
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function FitPlaces({ points, center: [lat, lng] }: { points: LatLngTuple[]; center: LatLngTuple }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const fit = () => {
      if (!container.clientWidth || !container.clientHeight) return;
      map.invalidateSize({ pan: false });
      if (points.length) map.fitBounds(points, { padding: [28, 28], maxZoom: 13 });
      else map.setView([lat, lng], 9);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    return () => observer.disconnect();
  }, [lat, lng, map, points]);

  return null;
}

export default function MapView({ places, center }: {
  places: PlaceList[];
  center: LatLngTuple;
}) {
  const mapped = useMemo(() => places.flatMap((place) => {
    if (!place.centroid) return [];
    const { lat, lng } = place.centroid;
    return [{ place, point: [lat, lng] as LatLngTuple }];
  }), [places]);
  const points = useMemo(() => mapped.map(({ point }) => point), [mapped]);

  return (
    <MapContainer center={center} zoom={9} className="leaflet-map" scrollWheelZoom={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitPlaces points={points} center={center} />
      {mapped.map(({ place, point }) => (
        <Marker key={place.id} position={point} icon={icon} title={place.name}>
          <Popup>
            <Link href={`/places/${encodeURIComponent(place.slug)}`}>{place.name}</Link>
            <p>{activities[place.activity].label}{place.difficulty ? ` · ${place.difficulty}` : ""}</p>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
