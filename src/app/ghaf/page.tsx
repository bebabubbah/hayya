import type { Metadata } from "next";
import { Suspense } from "react";
import { GhafMode } from "@/components/ghaf/GhafMode";

export const metadata: Metadata = {
  title: "Ghaf mode",
  description: "Walk a 3D desert at dusk and collect the leaves of the ghaf tree, one story a day.",
};

export default function GhafPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 z-[1500] bg-ivory" />}>
      <GhafMode />
    </Suspense>
  );
}
