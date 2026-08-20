"use client";

import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import Link from "next/link";
import type { PlaceList } from "@/lib/types";
import "leaflet/dist/leaflet.css";

const icon = L.divIcon({
  className: "",
  html: '<div class="h-4 w-4 rounded-full bg-emerald-600 ring-2 ring-white dark:ring-zinc-900"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

export default function MapView({
  places,
  center,
}: {
  places: Array<
    Pick<PlaceList, "id" | "slug" | "name" | "activity" | "difficulty" | "centroid">
  >;
  center: [number, number];
}) {
  return (
    <MapContainer
      center={center}
      zoom={9}
      className="h-full w-full"
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {places.map(
        (place) =>
          place.centroid && (
            <Marker
              key={place.id}
              position={[place.centroid.lat, place.centroid.lng]}
              icon={icon}
            >
              <Popup>
                <Link
                  href={`/places/${place.slug}`}
                  className="text-sm font-medium text-zinc-900"
                >
                  {place.name}
                </Link>
                <p className="text-xs capitalize text-zinc-500">
                  {place.activity.replace("_", " ")}
                  {place.difficulty ? ` · ${place.difficulty}` : ""}
                </p>
              </Popup>
            </Marker>
          ),
      )}
    </MapContainer>
  );
}