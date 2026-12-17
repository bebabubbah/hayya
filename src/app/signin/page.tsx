import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInView } from "@/components/shell/SignInView";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 z-[1500] bg-ivory" />}>
      <SignInView />
    </Suspense>
  );
}
