import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatQueue } from "@/components/admin/ChatModeration";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Chat moderation" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ChatQueue />
    </Suspense>
  );
}
