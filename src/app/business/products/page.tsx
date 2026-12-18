import type { Metadata } from "next";
import { BusinessProductsPage } from "@/components/business/platform/BusinessPages";

export const metadata: Metadata = { title: "Your products" };

export default function Page() {
  return <BusinessProductsPage />;
}
