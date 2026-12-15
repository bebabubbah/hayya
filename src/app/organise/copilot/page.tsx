import { Suspense } from "react";
import type { Metadata } from "next";
import { CopilotView } from "@/components/organise/CopilotView";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Event Co-Pilot" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <CopilotView />
    </Suspense>
  );
}
