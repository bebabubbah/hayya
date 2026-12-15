import type { Metadata } from "next";
import { Suspense } from "react";
import { SharingCircle } from "@/components/sharing/SharingCircle";

export const metadata: Metadata = {
  title: "The Sharing Circle",
  description: "Knowledge, things, time and memories that people across Al Dhafra offer each other. Nothing is for sale.",
};

export default function SharingPage() {
  return (
    <Suspense>
      <SharingCircle />
    </Suspense>
  );
}
