import { Suspense } from "react";
import type { Metadata } from "next";
import { MyEvents } from "@/components/organise/OrganiseHub";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "My events" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <MyEvents />
    </Suspense>
  );
}
