import { Suspense } from "react";
import { EventDetail } from "@/components/events/EventDetail";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export default function EventPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <EventDetail />
    </Suspense>
  );
}
