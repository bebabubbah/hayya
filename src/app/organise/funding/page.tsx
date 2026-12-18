import { Suspense } from "react";
import type { Metadata } from "next";
import { FundingView } from "@/components/organise/FundingView";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Funding and support" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <FundingView />
    </Suspense>
  );
}
