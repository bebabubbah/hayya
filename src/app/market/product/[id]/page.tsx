import { Suspense } from "react";
import { ProductDetail } from "@/components/market/ProductDetail";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export default function ProductPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ProductDetail />
    </Suspense>
  );
}
