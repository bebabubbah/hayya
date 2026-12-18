import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatCase } from "@/components/admin/ChatModeration";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Conversation" };

export default function Page() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ChatCase />
    </Suspense>
  );
}
