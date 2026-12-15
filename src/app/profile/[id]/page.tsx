import { Suspense } from "react";
import { PublicProfile } from "@/components/profile/PublicProfile";
import { DetailSkeleton } from "@/components/ui/Skeletons";

export default function PublicProfilePage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PublicProfile />
    </Suspense>
  );
}
