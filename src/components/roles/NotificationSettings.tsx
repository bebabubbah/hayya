"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BellRing, ChevronLeft } from "lucide-react";
import { useAccount } from "@/lib/platform";
import { useHayya } from "@/store/useHayya";
import type { PlatformRole } from "@/lib/roles";
import { Toggle } from "@/components/ui/Field";
import { pageClass } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { platformRole, useNotificationPrefs } from "./notificationPrefs";

const ROLE_TITLE: Record<PlatformRole, string> = { resident: "As a resident", organiser: "As an organiser", business: "As a business", moderator: "As a moderator" };

/** Settings → Notifications: one switch per kind of notification, for each role the person has. */
export function NotificationSettings() {
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const loadMe = useAccount((s) => s.load);
  const { owner, roles, prefs, categories, load, set } = useNotificationPrefs();
  const serverOn = !!account && (account.id === accountId || (role === "business" && account.kind === "business") || (role === "admin" && account.isAdmin));
  useEffect(() => {
    void loadMe();
  }, [loadMe]);
  useEffect(() => {
    if (status !== "ready") return;
    const want = serverOn ? account!.id : "device";
    if (owner !== want || (!serverOn && !roles.includes(platformRole(role)))) void load(serverOn ? account!.id : null, platformRole(role));
  }, [status, serverOn, account, owner, roles, role, load]);

  return (
    <div className={cx(pageClass, "max-w-3xl pb-24")}>
      <Link href="/profile#settings" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Profile")}
      </Link>
      <h1 className="type-page">{tx("Notifications")}</h1>
      <p className="mt-1.5 flex items-start gap-2 text-[13.5px] text-ink-2">
        <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
        {tx("Hayya notifies you inside the app, under the bell. It doesn't send emails, texts or phone alerts.")}
      </p>
      {!serverOn && <p className="mt-3 rounded-xl bg-sand-50 p-3 text-[12.5px] text-ink-2">{tx("You're using a demo persona, so these switches are saved on this device only.")}</p>}
      {roles.length === 0 ? (
        <div className="skeleton mt-6 h-64 rounded-2xl" />
      ) : (
        roles.map((r) => (
          <section key={r} className="mt-8">
            <h2 className="type-section mb-3">{tx(ROLE_TITLE[r])}</h2>
            <div className="grid gap-2">
              {(categories[r] ?? []).map((c) => (
                <Toggle
                  key={c.id}
                  label={tx(c.label)}
                  description={c.hint ? tx(c.hint) : undefined}
                  checked={prefs[r]?.[c.id] ?? c.on}
                  onChange={(on) => {
                    set(r, c.id, on).catch((e) => toast((e as Error).message, undefined, "info"));
                  }}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
