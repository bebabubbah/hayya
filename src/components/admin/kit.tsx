"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import { api, useAccount } from "@/lib/platform";
import { Button, LinkButton } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { pageClass } from "@/components/ui/primitives";
import { cx, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";

/** Relative time against the real clock (server records carry real dates, unlike the demo world). */
export const ago = (iso: string) => timeAgo(iso, new Date());

/** Loads JSON from the API while `enabled`; `reload` fetches again. */
export function useApiData<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    api<T>(path)
      .then((d) => live && (setData(d), setError("")))
      .catch((e) => live && setError((e as Error).message));
    return () => {
      live = false;
    };
  }, [path, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, reload };
}

/** The signed-in account, loaded once. */
export function useAdmin() {
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const load = useAccount((s) => s.load);
  useEffect(() => {
    void load();
  }, [load]);
  return { ready: status === "ready", isAdmin: !!account?.isAdmin, account };
}

export interface Summary {
  counts: Record<"businesses_new" | "businesses_reviewing" | "organisers_new" | "organisers_reviewing" | "sightings" | "ideas" | "chat_reports" | "other_reports" | "quests_live", number>;
  recent: AuditEntry[];
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  details: Record<string, unknown> | null;
  at: string;
}

const TABS: { href: string; label: string; count?: (c: Summary["counts"]) => number }[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/businesses", label: "Businesses", count: (c) => c.businesses_new + c.businesses_reviewing },
  { href: "/admin/organisers", label: "Organisers", count: (c) => c.organisers_new + c.organisers_reviewing },
  { href: "/admin/community", label: "Community", count: (c) => c.sightings + c.ideas },
  { href: "/admin/chats", label: "Chats", count: (c) => c.chat_reports },
  { href: "/admin/reports", label: "Reports", count: (c) => c.other_reports },
  { href: "/admin/quests", label: "Quests" },
  { href: "/admin/history", label: "History" },
];

/** The moderation sections, with how many items wait in each. */
export function ModNav() {
  const pathname = usePathname() ?? "";
  const { isAdmin } = useAdmin();
  const { data } = useApiData<Summary>(isAdmin ? "/api/admin/summary" : null);
  return (
    <nav aria-label={tx("Moderation sections")} className="no-scrollbar -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? pathname === "/admin" : pathname.startsWith(t.href);
        const n = data && t.count ? t.count(data.counts) : 0;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cx("-mb-px inline-flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-[13.5px] font-semibold transition-colors", active ? "border-terra-500 text-ink" : "border-transparent text-ink-3 hover:text-ink")}
          >
            {tx(t.label)}
            {n > 0 && <span className="rounded-full bg-terra-500 px-1.5 text-[11px] leading-[18px] text-white tabular-nums">{n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/** Page frame for the moderation pages: title, sections, and a gate for anyone who isn't a moderator. */
export function ModPage({ title, description, back, actions, children }: { title: string; description?: string; back?: { href: string; label: string }; actions?: ReactNode; children: ReactNode }) {
  const { ready, isAdmin } = useAdmin();
  return (
    <div className={cx(pageClass, "pb-24")}>
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx(back.label)}
        </Link>
      )}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="type-page">{tx(title)}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-[13px] text-ink-3">{tx(description)}</p>}
        </div>
        {actions}
      </div>
      {!back && <ModNav />}
      {!ready ? <div className="skeleton h-48 rounded-2xl" /> : isAdmin ? children : <ModeratorsOnly />}
    </div>
  );
}

export function ModeratorsOnly() {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
        <ShieldCheck className="h-5 w-5 text-olive-600" /> {tx("Moderators only")}
      </p>
      <p className="mt-1 text-[13.5px] text-ink-2">{tx("Sign in with a moderator account to see this page.")}</p>
      <LinkButton href="/signin?next=/admin" variant="secondary" size="sm" className="mt-3">
        {tx("Sign in as an administrator")}
      </LinkButton>
    </div>
  );
}

const TONE: Record<string, string> = {
  draft: "bg-sand-100 text-ink-2",
  submitted: "bg-saffron-50 text-saffron-500",
  pending: "bg-saffron-50 text-saffron-500",
  "Pending review": "bg-saffron-50 text-saffron-500",
  Pending: "bg-saffron-50 text-saffron-500",
  under_review: "bg-night-500/10 text-night-500",
  "Under review": "bg-night-500/10 text-night-500",
  "Needs review": "bg-night-500/10 text-night-500",
  approved: "bg-olive-50 text-olive-600",
  Approved: "bg-olive-50 text-olive-600",
  published: "bg-olive-50 text-olive-600",
  active: "bg-olive-50 text-olive-600",
  open: "bg-terra-50 text-terra-700",
  changes_requested: "bg-terra-50 text-terra-700",
  "Changes requested": "bg-terra-50 text-terra-700",
  "Needs changes": "bg-terra-50 text-terra-700",
  restricted: "bg-terra-50 text-terra-700",
  rejected: "bg-red-50 text-red-700",
  Rejected: "bg-red-50 text-red-700",
  removed: "bg-red-50 text-red-700",
  Removed: "bg-red-50 text-red-700",
  closed: "bg-red-50 text-red-700",
  archived: "bg-sand-100 text-ink-3",
  Archived: "bg-sand-100 text-ink-3",
  resolved: "bg-sand-100 text-ink-2",
  dismissed: "bg-sand-100 text-ink-3",
};

/** A coloured status label. `label` is the plain English text shown (translated). */
export function StatusTag({ status, label, className }: { status: string; label?: string; className?: string }) {
  return <span className={cx("inline-flex shrink-0 items-center rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold leading-4", TONE[status] ?? "bg-sand-100 text-ink-2", className)}>{tx(label ?? status)}</span>;
}

/** A count that needs attention, linking to its queue. */
export function AttentionCard({ href, label, value, hint, icon }: { href: string; label: string; value: number; hint: string; icon: ReactNode }) {
  return (
    <Link href={href} className={cx("group rounded-2xl border p-4 transition-colors", value ? "border-terra-200 bg-terra-50/60 hover:border-terra-300" : "border-line bg-white hover:border-line-strong")}>
      <div className="flex items-center justify-between text-[12.5px] font-semibold text-ink-2">
        {tx(label)}
        <span className={value ? "text-terra-600" : "text-ink-3"}>{icon}</span>
      </div>
      <p className={cx("mt-1.5 font-display text-[28px] font-semibold leading-none tabular-nums", value ? "text-ink" : "text-ink-3")}>{value}</p>
      <p className="mt-1.5 text-[12px] text-ink-3">{tx(hint)}</p>
    </Link>
  );
}

/** Asks for the reason before a moderation action. Required unless `optional`. */
export function ReasonDialog({
  open,
  title,
  description,
  confirm,
  danger,
  optional,
  label = "Reason",
  hint,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirm: string;
  danger?: boolean;
  optional?: boolean;
  label?: string;
  hint?: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = optional || reason.trim().length >= 5;
  return (
    <Modal
      open={open}
      onClose={() => {
        setReason("");
        onClose();
      }}
      title={tx(title)}
      description={description ? tx(description) : undefined}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {tx("Cancel")}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            disabled={!ok || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm(reason.trim());
                setReason("");
              } finally {
                setBusy(false);
              }
            }}
          >
            {tx(confirm)}
          </Button>
        </div>
      }
    >
      <Textarea label={tx(label)} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} hint={hint ? tx(hint) : optional ? undefined : tx("Required. The person sees this.")} autoFocus />
    </Modal>
  );
}

/** Status changes over time, oldest first. */
export function HistoryList({ items }: { items: { status: string; note?: string; by?: string; at: string }[] }) {
  if (!items.length) return <p className="text-[13px] text-ink-3">{tx("No decisions yet.")}</p>;
  return (
    <ol className="grid gap-2.5 border-s-2 border-line ps-3 text-[13px]">
      {items.map((h, i) => (
        <li key={i}>
          <span className="font-semibold text-ink">{tx(h.status)}</span>
          <span className="text-ink-3">
            {h.by ? ` · ${tx(h.by)}` : ""} · {ago(h.at)}
          </span>
          {h.note && <p className="user-text text-ink-2">{h.note}</p>}
        </li>
      ))}
    </ol>
  );
}

const ACTIONS: Record<string, string> = {
  "business.start_review": "Started reviewing a business",
  "business.approve": "Approved a business",
  "business.request_changes": "Asked a business for changes",
  "business.reject": "Declined a business",
  "organiser.start_review": "Started reviewing an organiser",
  "organiser.approve": "Approved an organiser",
  "organiser.request_changes": "Asked an organiser for changes",
  "organiser.reject": "Declined an organiser",
  "sighting.approve": "Published a sighting",
  "sighting.reject": "Rejected a sighting",
  "sighting.remove": "Removed a sighting",
  "idea.approve": "Published an idea",
  "idea.reject": "Rejected an idea",
  "idea.remove": "Removed an idea",
  "quest.create": "Created a quest",
  "quest.edit": "Edited a quest",
  "quest.publish": "Published a quest",
  "quest.unpublish": "Unpublished a quest",
  "quest.archive": "Archived a quest",
  "chat.view": "Opened a reported conversation",
  "chat.remove_message": "Removed a message",
  "chat.remove_member": "Removed a member",
  "chat.add_member": "Added a member",
  "chat.restrict": "Restricted a conversation",
  "chat.close": "Closed a conversation",
  "chat.reopen": "Reopened a conversation",
  "chat.resolve_report": "Resolved a chat report",
  "chat.post": "Sent an official message",
  "chat.contact": "Contacted someone officially",
  "chat.announce": "Started an announcement",
  "report.resolved": "Resolved a report",
  "report.dismissed": "Dismissed a report",
};

export const actionLabel = (a: string) => tx(ACTIONS[a] ?? a);

/** One audit line: who did what, to which record, when and why. */
export function AuditLine({ e }: { e: AuditEntry }) {
  return (
    <li className="flex gap-3 py-2.5">
      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-terra-400" aria-hidden="true" />
      <div className="min-w-0 text-[13px]">
        <p>
          <span className="font-semibold text-ink">{e.actor}</span> <span className="text-ink-2">{actionLabel(e.action)}</span>
        </p>
        <p className="text-[12px] text-ink-3">
          <span dir="ltr">{e.targetId}</span> · {ago(e.at)}
        </p>
        {e.reason && <p className="user-text mt-0.5 text-ink-2">“{tx(e.reason)}”</p>}
      </div>
    </li>
  );
}
