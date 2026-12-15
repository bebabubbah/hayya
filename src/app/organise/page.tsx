import { Suspense } from "react";
import type { Metadata } from "next";
import { OrganiseHub } from "@/components/organise/OrganiseHub";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Organise" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <OrganiseHub />
    </Suspense>
  );
}
