import type { Metadata } from "next";
import { OrganiserDirectory } from "@/components/roles/OrganiserDirectory";

export const metadata: Metadata = { title: "Organisers" };

export default function Page() {
  return <OrganiserDirectory />;
}
