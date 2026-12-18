import type { Metadata } from "next";
import { IdeasBrowser } from "@/components/roles/OrganiserIdeas";

export const metadata: Metadata = { title: "Ideas from the community" };

export default function Page() {
  return <IdeasBrowser />;
}
