import { Suspense } from "react";
import type { Metadata } from "next";
import { FundraisingHub } from "@/components/organise/FundraisingHub";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Fundraising & support" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <FundraisingHub />
    </Suspense>
  );
}
