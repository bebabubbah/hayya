import { Suspense } from "react";
import type { Metadata } from "next";
import { ChatInbox } from "@/components/chat/ChatViews";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export const metadata: Metadata = { title: "Chats" };

export default function ChatsPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ChatInbox />
    </Suspense>
  );
}
