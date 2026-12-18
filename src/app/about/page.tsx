import type { Metadata } from "next";
import { AboutView } from "@/components/shell/AboutView";

export const metadata: Metadata = { title: "How Hayya could run" };

export default function AboutPage() {
  return <AboutView />;
}
