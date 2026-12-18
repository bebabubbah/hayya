import type { Metadata } from "next";
import { Suspense } from "react";
import { MessageRoute } from "@/components/roles/Conversations";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Message" };

export default function MessagePage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <MessageRoute />
    </Suspense>
  );
}
