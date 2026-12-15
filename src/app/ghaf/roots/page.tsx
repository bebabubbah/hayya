import type { Metadata } from "next";
import { RootsOfGenerosity } from "@/components/sharing/RootsOfGenerosity";

export const metadata: Metadata = {
  title: "Roots of Generosity",
  description: "A family archive of the people who kept knowledge alive in Al Dhafra and passed it on.",
};

export default function RootsPage() {
  return <RootsOfGenerosity />;
}
