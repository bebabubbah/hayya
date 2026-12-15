import type { Metadata } from "next";
import { Suspense } from "react";
import { JourneyExperience } from "@/components/journey/JourneyExperience";

export const metadata: Metadata = {
  title: "From sand to stars",
  description: "Scroll through five UAE landscapes, from the dunes of Al Dhafra to the mangrove coast, under the real sky of right now.",
};

export default function JourneyPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 z-[1500] bg-[#0b0d16]" />}>
      <JourneyExperience />
    </Suspense>
  );
}
