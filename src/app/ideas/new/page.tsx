import type { Metadata } from "next";
import { SuggestIdea } from "@/components/roles/IdeaViews";

export const metadata: Metadata = { title: "Suggest an idea" };

export default function Page() {
  return <SuggestIdea />;
}
