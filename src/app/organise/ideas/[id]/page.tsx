import type { Metadata } from "next";
import { Suspense } from "react";
import { IdeaDetail } from "@/components/roles/OrganiserIdeas";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Event idea" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <IdeaDetail />
    </Suspense>
  );
}
