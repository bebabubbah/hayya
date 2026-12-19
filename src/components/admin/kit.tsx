"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Award, ChevronLeft, Flag, History, Info, LayoutDashboard, MessagesSquare, ShieldCheck, Sparkles, Store, UsersRound, type LucideIcon } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { Photo } from "@/components/ui/Photo";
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

type Counts = Record<"businesses" | "organisers" | "community" | "chats" | "reports", number>;

const TABS: { href: string; label: string; icon: LucideIcon; count?: keyof Counts }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/businesses", label: "Businesses", icon: Store, count: "businesses" },
  { href: "/admin/organisers", label: "Organisers", icon: Sparkles, count: "organisers" },
  { href: "/admin/community", label: "Community", icon: UsersRound, count: "community" },
  { href: "/admin/chats", label: "Chats", icon: MessagesSquare, count: "chats" },
  { href: "/admin/reports", label: "Reports", icon: Flag, count: "reports" },
  { href: "/admin/quests", label: "Quests", icon: Award },
  { href: "/admin/history", label: "History", icon: History },
];

/**
 * Where moderation data comes from: "server" for a signed-in moderator account, "demo" for the demo moderator
 * persona (the demo world on this device), "none" for anyone else.
 */
export function useModMode(): "loading" | "server" | "demo" | "none" {
  const { ready, isAdmin } = useAdmin();
  const role = useHayya((s) => s.role);
  if (isAdmin) return "server";
  if (role === "admin") return "demo";
  return ready ? "none" : "loading";
}

/** What waits in each section of the demo world. */
export function useDemoCounts(): Counts {
  const listings = useHayya((s) => s.listings);
  const requests = useHayya((s) => s.organiserRequests);
  const sightings = useHayya((s) => s.sightings);
  const events = useHayya((s) => s.events);
  const ideas = useHayya((s) => s.localIdeas);
  const contributions = useHayya((s) => s.contributions);
  const memories = useHayya((s) => s.memories);
  const chatReports = useHayya((s) => s.chatReports);
  const dmReports = useHayya((s) => s.dmReports);
  const reports = useHayya((s) => s.reports);
  return useMemo(
    () => ({
      businesses: listings.filter((l) => l.status === "Pending review").length,
      organisers: requests.filter((r) => r.status === "Pending").length,
      community:
        sightings.filter((x) => x.status === "Pending review").length +
        events.filter((e) => e.status === "Pending review").length +
        ideas.filter((i) => i.status === "pending").length +
        contributions.filter((c) => c.status === "Pending" || c.status === "Needs review").length +
        memories.filter((m) => m.status === "Pending review").length,
      chats: [...chatReports, ...dmReports].filter((r) => r.status === "Open").length,
      reports: reports.filter((r) => r.status === "Open").length,
    }),
    [listings, requests, sightings, events, ideas, contributions, memories, chatReports, dmReports, reports],
  );
}

function serverCounts(c: Summary["counts"]): Counts {
  return { businesses: c.businesses_new + c.businesses_reviewing, organisers: c.organisers_new + c.organisers_reviewing, community: c.sightings + c.ideas, chats: c.chat_reports, reports: c.other_reports };
}

/** The moderation sections, with how many items wait in each. */
export function ModNav() {
  const pathname = usePathname() ?? "";
  const mode = useModMode();
  const { data } = useApiData<Summary>(mode === "server" ? "/api/admin/summary" : null);
  const demo = useDemoCounts();
  const counts = mode === "server" ? (data ? serverCounts(data.counts) : null) : mode === "demo" ? demo : null;
  return (
    <nav aria-label={tx("Moderation sections")} className="no-scrollbar -mx-4 mb-6 flex gap-1.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? pathname === "/admin" : pathname.startsWith(t.href);
        const n = counts && t.count ? counts[t.count] : 0;
        const Icon = t.icon;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold transition-colors",
              active ? "bg-ink text-ivory shadow-card" : "bg-white text-ink-2 ring-1 ring-line hover:text-ink hover:ring-line-strong",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {tx(t.label)}
            {n > 0 && <span className={cx("rounded-full px-1.5 text-[11px] leading-[18px] tabular-nums", active ? "bg-terra-500 text-white" : "bg-terra-50 text-terra-700")}>{n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

const HERO_IMAGE: Record<string, string> = {
  "/admin": "/images/liwa.jpg",
  "/admin/businesses": "/images/nightmarket.jpg",
  "/admin/organisers": "/images/exhibition.jpg",
  "/admin/community": "/images/oryx.jpg",
  "/admin/chats": "/images/dallah.jpg",
  "/admin/reports": "/images/fog.jpg",
  "/admin/quests": "/images/milkyway.jpg",
  "/admin/history": "/images/heritage.jpg",
};

/** Page frame for the moderation pages: a photo header like the rest of Hayya, the sections, and a gate. */
export function ModPage({ title, description, back, actions, children }: { title: string; description?: string; back?: { href: string; label: string }; actions?: ReactNode; children: ReactNode }) {
  const mode = useModMode();
  const pathname = usePathname() ?? "/admin";
  return (
    <div className={cx(pageClass, "pb-24")}>
      {back ? (
        <>
          <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx(back.label)}
          </Link>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="type-page">{tx(title)}</h1>
              {description && <p className="mt-1.5 max-w-2xl text-[13px] text-ink-3">{tx(description)}</p>}
            </div>
            {actions}
          </div>
        </>
      ) : (
        <section className="relative mb-4 overflow-hidden rounded-3xl bg-night-900 text-ivory">
          <Photo src={HERO_IMAGE[pathname] ?? "/images/liwa.jpg"} alt="" priority sizes="(max-width: 1024px) 100vw, 1100px" className="opacity-55" />
          <span className="absolute inset-0 bg-gradient-to-r from-night-900/95 via-night-900/70 to-night-900/20 rtl:bg-gradient-to-l" />
          <div className="relative flex flex-wrap items-end justify-between gap-4 px-5 py-6 sm:px-8 sm:py-8">
            <div className="min-w-0 max-w-2xl">
              <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-saffron-100">
                <ShieldCheck className="h-4 w-4" /> {tx("Moderation")}
              </p>
              <h1 className="mt-1 font-display text-[26px] font-bold leading-tight sm:text-[34px]">{tx(title)}</h1>
              {description && <p className="mt-1.5 text-[13.5px] text-white/80 sm:text-[14.5px]">{tx(description)}</p>}
            </div>
            {actions && <div className="[&_button]:shadow-card">{actions}</div>}
          </div>
        </section>
      )}
      {!back && <ModNav />}
      {mode === "demo" && (
        <p className="mb-5 flex items-start gap-2 rounded-xl bg-saffron-50 px-3 py-2 text-[12.5px] text-ink-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-saffron-500" />
          {tx("Demo world: these are the demo personas' submissions. Your decisions are saved with the demo world on this device.")}
        </p>
      )}
      {mode === "loading" ? <div className="skeleton h-48 rounded-2xl" /> : mode === "none" ? <ModeratorsOnly /> : children}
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
    <Link href={href} className={cx("group flex flex-col rounded-3xl border p-4 shadow-card transition-all hover:-translate-y-0.5 motion-reduce:transition-none", value ? "border-terra-100 bg-white" : "border-line bg-white/70")}>
      <span className={cx("grid h-10 w-10 place-items-center rounded-2xl", value ? "bg-terra-500 text-white" : "bg-sand-100 text-ink-3")}>{icon}</span>
      <p className={cx("mt-3 font-display text-[30px] font-bold leading-none tabular-nums", value ? "text-ink" : "text-ink-3")}>{value}</p>
      <p className="mt-1 text-[13px] font-semibold text-ink">{tx(label)}</p>
      <p className="text-[12px] text-ink-3">{tx(hint)}</p>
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
  "event.approve": "Published an event",
  "event.request_changes": "Sent an event back for changes",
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
