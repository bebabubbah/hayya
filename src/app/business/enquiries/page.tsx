import type { Metadata } from "next";
import { BusinessEnquiriesPage } from "@/components/business/platform/BusinessPages";

export const metadata: Metadata = { title: "Enquiries" };

export default function Page() {
  return <BusinessEnquiriesPage />;
}
