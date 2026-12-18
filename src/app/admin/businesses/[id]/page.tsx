import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationReview } from "@/components/admin/ApplicationReview";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Review business" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ApplicationReview />
    </Suspense>
  );
}
