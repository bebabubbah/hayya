import type { Metadata } from "next";
import { Suspense } from "react";
import { DmRoom } from "@/components/social/DmViews";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Message" };

export default function MessagePage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <DmRoom />
    </Suspense>
  );
}
