import type { Metadata } from "next";
import { CreditsView } from "@/components/shell/CreditsView";

export const metadata: Metadata = { title: "About this prototype & credits" };

export default function CreditsPage() {
  return <CreditsView />;
}
