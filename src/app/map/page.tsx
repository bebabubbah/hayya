import { Suspense } from "react";
import type { Metadata } from "next";
import { MapView } from "@/components/map/MapView";

export const metadata: Metadata = { title: "Live Map" };

export default function MapPage() {
  return (
    <Suspense fallback={<div className="h-[calc(100dvh-64px)] w-full skeleton" />}>
      <MapView />
    </Suspense>
  );
}
