"use client";

import dynamic from "next/dynamic";
import type { PlaceList } from "@/lib/types";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full animate-pulse bg-zinc-100 dark:bg-zinc-900" />
  ),
});

export default function PlaceMap({
  places,
  center,
}: {
  places: Array<
    Pick<PlaceList, "id" | "slug" | "name" | "activity" | "difficulty" | "centroid">
  >;
  center: [number, number];
}) {
  return <MapView places={places} center={center} />;
}