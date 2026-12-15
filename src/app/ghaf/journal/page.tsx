import type { Metadata } from "next";
import { Suspense } from "react";
import { GhafView } from "@/components/ghaf/GhafView";
import { pageClass } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Ghaf journal", description: "Every leaf that has fallen from the ghaf tree, and memories shared by the community." };

export default function GhafJournalPage() {
  return (
    <Suspense fallback={<div className={pageClass}><div className="h-64 animate-pulse rounded-[28px] bg-sand-100" /></div>}>
      <GhafView />
    </Suspense>
  );
}
