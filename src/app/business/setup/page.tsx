import { Suspense } from "react";
import type { Metadata } from "next";
import { BusinessSetupPage } from "@/components/business/platform/BusinessSetup";

export const metadata: Metadata = { title: "Set up your business" };

export default function Page() {
  return (
    <Suspense>
      <BusinessSetupPage />
    </Suspense>
  );
}
