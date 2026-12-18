import type { Metadata } from "next";
import { BusinessHome } from "@/components/business/platform/BusinessOverview";

export const metadata: Metadata = { title: "Business dashboard" };

export default function BusinessPage() {
  return <BusinessHome />;
}
