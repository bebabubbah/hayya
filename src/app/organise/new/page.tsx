import { Suspense } from "react";
import type { Metadata } from "next";
import { CreateEvent } from "@/components/organise/CreateEvent";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Create an event" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <CreateEvent />
    </Suspense>
  );
}
