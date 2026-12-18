import type { Metadata } from "next";
import { MyIdeas } from "@/components/roles/IdeaViews";

export const metadata: Metadata = { title: "Your event ideas" };

export default function Page() {
  return <MyIdeas />;
}
