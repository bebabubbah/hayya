import { Suspense } from "react";
import { ChatRoom } from "@/components/chat/ChatViews";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export default function ChatRoomPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ChatRoom />
    </Suspense>
  );
}
