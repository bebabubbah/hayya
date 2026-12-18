import type { Metadata } from "next";
import { Suspense } from "react";
import { OrganiserProfile } from "@/components/roles/OrganiserDirectory";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Organiser" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <OrganiserProfile />
    </Suspense>
  );
}
