import type { Metadata } from "next";
import { Suspense } from "react";
import { SightingDetail } from "@/components/sightings/SightingDetail";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Sighting" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <SightingDetail />
    </Suspense>
  );
}
