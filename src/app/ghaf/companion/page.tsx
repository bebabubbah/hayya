import type { Metadata } from "next";
import { CompanionStudio } from "@/components/companion/CompanionStudio";

export const metadata: Metadata = { title: "Wildlife companion" };

export default function CompanionPage() {
  return <CompanionStudio />;
}
