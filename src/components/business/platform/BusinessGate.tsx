"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useHayya } from "@/store/useHayya";
import { Store } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { pageClass } from "@/components/ui/primitives";
import { tx } from "@/lib/i18n";
import { useMyBusiness, type MyBusiness } from "./useMyBusiness";

/** Shows its children only to a signed-in business account (with its data loaded); otherwise how to get one. */
export function BusinessGate({ children, fallback }: { children: (ctx: { data: MyBusiness; reload: () => Promise<void> }) => ReactNode; fallback?: ReactNode }) {
  const { account, accountStatus, isBusiness, data, error, reload } = useMyBusiness();
  const router = useRouter();
  const demoBusiness = useHayya((st) => st.role) === "business" && accountStatus === "ready" && !account;
  // The demo business persona has its studio on /business; the server-only pages send it there.
  useEffect(() => {
    if (demoBusiness && !fallback) router.replace("/business");
  }, [demoBusiness, fallback, router]);
  if (accountStatus !== "ready" || (isBusiness && !data && !error)) {
    return (
      <div className={pageClass}>
        <div className="skeleton h-12 w-64 rounded-xl" />
        <div className="skeleton mt-6 h-64 rounded-2xl" />
      </div>
    );
  }
  if (isBusiness && data) return <>{children({ data, reload })}</>;
  if (isBusiness && error) {
    return (
      <div className={pageClass}>
        <p className="rounded-2xl bg-red-50 p-4 text-[14px] text-red-700">{tx(error.message)}</p>
      </div>
    );
  }
  if (fallback) return <>{fallback}</>;
  return (
    <div className={pageClass}>
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center">
        <Store className="mx-auto h-9 w-9 text-terra-600" />
        <h1 className="type-section mt-4">{tx("Sell on Hayya")}</h1>
        <p className="mt-2 text-[14px] text-ink-2">
          {account ? tx("This page is for business accounts. You're signed in as {v0}.", { v0: account.name }) : tx("Register your business to set up a storefront that people across the UAE can find.")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <LinkButton href="/signin?create=business">{tx("Register a business")}</LinkButton>
          {!account && (
            <LinkButton href="/signin?next=/business" variant="secondary">
              {tx("Sign in")}
            </LinkButton>
          )}
        </div>
      </div>
    </div>
  );
}
