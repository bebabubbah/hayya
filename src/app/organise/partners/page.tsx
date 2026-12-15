import { Suspense } from "react";
import type { Metadata } from "next";
import { PartnerDirectory } from "@/components/organise/Proposals";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Partner directory" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PartnerDirectory />
    </Suspense>
  );
}
