import { Suspense } from "react";
import type { Metadata } from "next";
import { ProposalThread } from "@/components/organise/Proposals";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Proposal" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ProposalThread />
    </Suspense>
  );
}
