import { Suspense } from "react";
import type { Metadata } from "next";
import { ProposalBuilder } from "@/components/organise/Proposals";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Sponsorship proposal" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ProposalBuilder />
    </Suspense>
  );
}
