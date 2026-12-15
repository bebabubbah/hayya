import { Suspense } from "react";
import type { Metadata } from "next";
import { EventWorkspace } from "@/components/organise/EventWorkspace";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Manage event" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <EventWorkspace />
    </Suspense>
  );
}
