import { Suspense } from "react";
import type { Metadata } from "next";
import { MarketView } from "@/components/market/MarketView";

export const metadata: Metadata = { title: "Marketplace" };

export default function MarketPage() {
  return (
    <Suspense fallback={null}>
      <MarketView />
    </Suspense>
  );
}
