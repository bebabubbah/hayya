import type { Metadata } from "next";
import { Suspense } from "react";
import { OrganiserReview } from "@/components/admin/OrganiserReview";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Organiser application" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <OrganiserReview />
    </Suspense>
  );
}
