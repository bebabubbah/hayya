import type { Metadata } from "next";
import { OrganiserApplicationView } from "@/components/roles/OrganiserApplicationView";

export const metadata: Metadata = { title: "Become an organiser" };

export default function Page() {
  return <OrganiserApplicationView />;
}
