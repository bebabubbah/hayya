import type { Metadata } from "next";
import { BusinessStudio } from "@/components/business/BusinessStudio";

export const metadata: Metadata = { title: "Seller studio" };

export default function BusinessPage() {
  return <BusinessStudio />;
}
