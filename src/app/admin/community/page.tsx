import type { Metadata } from "next";
import { Suspense } from "react";
import { CommunityQueue } from "@/components/admin/CommunityQueue";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Community moderation" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <CommunityQueue />
    </Suspense>
  );
}
