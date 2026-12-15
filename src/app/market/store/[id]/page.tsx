import { Suspense } from "react";
import { Storefront } from "@/components/market/Storefront";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export default function StorePage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Storefront />
    </Suspense>
  );
}
