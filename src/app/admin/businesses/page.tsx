import type { Metadata } from "next";
import { BusinessQueue } from "@/components/admin/BusinessQueue";

export const metadata: Metadata = { title: "Business applications" };

export default function Page() {
  return <BusinessQueue />;
}
