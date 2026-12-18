"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, Inbox, MessageSquare, Package } from "lucide-react";
import { STATUS_LABEL, canSubmitFrom } from "@/lib/business";
import { api } from "@/lib/platform";
import { LinkButton } from "@/components/ui/Button";
import { pageClass } from "@/components/ui/primitives";
import { BusinessStudio } from "@/components/business/BusinessStudio";
import { useHayya } from "@/store/useHayya";
import { cx, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { BusinessGate } from "./BusinessGate";
import { BusinessNav, BusinessStatusBadge, Checklist, Panel } from "./parts";
import type { MyBusiness } from "./useMyBusiness";

interface InboxItem {
  id: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  created_at: string;
}

/** /business: the real business dashboard for business accounts; the demo seller studio for the demo persona. */
export function BusinessHome() {
  const role = useHayya((s) => s.role);
  return <BusinessGate fallback={role === "business" ? <BusinessStudio /> : undefined}>{(ctx) => <Overview data={ctx.data} />}</BusinessGate>;
}

const NEXT_STEP: Record<string, string> = {
  draft: "Finish your application and submit it for approval.",
  submitted: "Submitted. A reviewer will look at it soon.",
  under_review: "A reviewer is looking at your application.",
  approved: "Your storefront is public on the Marketplace and the Live Map.",
  changes_requested: "A reviewer asked for changes. Update your application and submit it again.",
  rejected: "Your application wasn't approved. You can fix it and submit it again.",
};

function Overview({ data }: { data: MyBusiness }) {
  const b = data.business;
  const [inbox, setInbox] = useState<InboxItem[] | null>(null);
  const [newEnquiries, setNewEnquiries] = useState<number | null>(null);
  useEffect(() => {
    api<{ items: InboxItem[] }>("/api/inbox")
      .then((r) => setInbox(r.items))
      .catch(() => setInbox([]));
    api<{ enquiries: { status: string }[] }>("/api/business/me/enquiries")
      .then((r) => setNewEnquiries(r.enquiries.filter((e) => e.status === "New").length))
      .catch(() => setNewEnquiries(0));
  }, []);
  const lastNote = [...b.history].reverse().find((h) => h.by === "admin" && h.note);
  const unread = inbox?.filter((i) => !i.read).length ?? 0;
  const markRead = async () => {
    await api("/api/inbox", { method: "POST" }).catch(() => {});
    setInbox((x) => x?.map((i) => ({ ...i, read: true })) ?? null);
  };

  return (
    <div className={cx(pageClass, "pb-24")}>
      <BusinessNav current="/business" name={b.profile.name} logo={b.profile.logo} status={b.status} storeId={b.id} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Application status">
            <div className="flex flex-wrap items-center gap-3">
              <BusinessStatusBadge status={b.status} />
              <p className="text-[14px] text-ink-2">{tx(NEXT_STEP[b.status])}</p>
            </div>
            {lastNote && (b.status === "changes_requested" || b.status === "rejected") && (
              <div className="mt-4 rounded-xl border border-terra-100 bg-terra-50 p-3.5">
                <p className="text-[12.5px] font-semibold text-terra-700">{tx("Feedback from the reviewer")}</p>
                <p className="user-text mt-1 text-[14px] text-ink">{lastNote.note}</p>
              </div>
            )}
            {canSubmitFrom(b.status) && (
              <div className="mt-5">
                <Checklist items={data.checklist} />
                <LinkButton href="/business/setup" className="mt-4" iconRight={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}>
                  {data.blockers.length ? tx("Continue setting up") : tx("Review and submit")}
                </LinkButton>
              </div>
            )}
            {b.history.length > 0 && (
              <ol className="mt-5 border-t border-line pt-4 text-[13px]">
                {[...b.history].reverse().map((h, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-1">
                    <span className="text-ink">
                      {tx(STATUS_LABEL[h.status])}
                      <span className="text-ink-3"> · {h.by === "admin" ? tx("Hayya reviewer") : tx("You")}</span>
                    </span>
                    <span className="text-ink-3">{timeAgo(h.at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/business/products" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 hover:border-line-strong">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-sand-100">
                <Package className="h-5 w-5 text-ink" />
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-semibold text-ink">{tx("Products")}</span>
                <span className="block text-[13px] text-ink-2">{tx("{v0} listed", { v0: data.products.length })}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-ink-3 rtl:rotate-180" />
            </Link>
            <Link href="/business/enquiries" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 hover:border-line-strong">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-sand-100">
                <MessageSquare className="h-5 w-5 text-ink" />
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-semibold text-ink">{tx("Enquiries")}</span>
                <span className="block text-[13px] text-ink-2">{newEnquiries === null ? "…" : newEnquiries ? tx("{v0} new", { v0: newEnquiries }) : tx("Nothing new")}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-ink-3 rtl:rotate-180" />
            </Link>
          </div>
        </div>

        <Panel
          title="Notifications"
          action={
            unread > 0 ? (
              <button type="button" onClick={markRead} className="text-[12.5px] font-semibold text-terra-600">
                {tx("Mark all read")}
              </button>
            ) : undefined
          }
          className="self-start"
        >
          {inbox === null ? (
            <div className="skeleton h-24 rounded-xl" />
          ) : inbox.length === 0 ? (
            <p className="flex items-center gap-2 text-[13.5px] text-ink-2">
              <Inbox className="h-4 w-4" /> {tx("No notifications yet.")}
            </p>
          ) : (
            <ul className="-mx-2 grid gap-0.5">
              {inbox.slice(0, 12).map((n) => (
                <li key={n.id}>
                  <Link href={n.href || "/business"} className="flex gap-2.5 rounded-xl px-2 py-2 hover:bg-sand-50">
                    <Bell className={cx("mt-0.5 h-4 w-4 shrink-0", n.read ? "text-ink-3" : "text-terra-600")} />
                    <span className="min-w-0">
                      <span className={cx("block text-[13.5px]", n.read ? "text-ink-2" : "font-semibold text-ink")}>{n.title}</span>
                      {n.body && <span className="line-clamp-2 block text-[12.5px] text-ink-3">{n.body}</span>}
                      <span className="block text-[11.5px] text-ink-3">{timeAgo(n.created_at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
