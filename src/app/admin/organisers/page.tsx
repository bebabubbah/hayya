import type { Metadata } from "next";
import { OrganiserQueue } from "@/components/admin/OrganiserReview";

export const metadata: Metadata = { title: "Organiser applications" };

export default function Page() {
  return <OrganiserQueue />;
}
