"use client";

// Moderation for the demo moderator persona. Same sections as the server version, filled from the demo world on
// this device: demo listings, organiser requests, sightings, events, ideas, chats and reports.

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  CalendarClock,
  Camera,
  Check,
  CircleAlert,
  Eye,
  FileCheck2,
  FileText,
  FileX2,
  Flag,
  HandHeart,
  Lightbulb,
  Lock,
  MapPin,
  MessageSquarePlus,
  MessageSquareWarning,
  MessagesSquare,
  Sparkles,
  Store,
  Trash2,
  Unlock,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { userById, users } from "@/data/users";
import { emirateOfArea } from "@/data/uae";
import type { ListingApplication, Sighting } from "@/lib/types";
import { aed, cx, fmtDate, fmtRange, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { questActive } from "@/lib/roles";
import { Avatar, Badge, EmptyState, Tabs } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Select, Textarea } from "@/components/ui/Field";
import { AIBadge, StatusPill, TrustBadge } from "@/components/ui/trust";
import { Photo } from "@/components/ui/Photo";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { MemoryModeration } from "@/components/ghaf/MemoryModeration";
import { SharingModeration } from "@/components/sharing/SharingModeration";
import { AttentionCard, ModPage, ReasonDialog, StatusTag, actionLabel, ago, useDemoCounts } from "./kit";

const dubaiDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" });
export const todayInDubai = () => dubaiDay.format(new Date());

/** Today in the UAE, read after the page loads (pages are prerendered without a clock). Empty until then. */
const noSubscribe = () => () => {};
export function useToday() {
  return useSyncExternalStore(noSubscribe, todayInDubai, () => "");
}

const Empty = ({ text }: { text: string }) => <p className="rounded-2xl border border-dashed border-line-strong bg-white p-6 text-center text-[13.5px] text-ink-2">{tx(text)}</p>;

// ── Overview ──────────────────────────────────────────

export function DemoOverview() {
  const c = useDemoCounts();
  const listings = useHayya((s) => s.listings);
  const requests = useHayya((s) => s.organiserRequests);
  const sightings = useHayya((s) => s.sightings);
  const events = useHayya((s) => s.events);
  const ideas = useHayya((s) => s.localIdeas);
  const quests = useHayya((s) => s.demoQuests);
  const log = useHayya((s) => s.demoLog);
  const chatClosed = useHayya((s) => s.chatClosed);
  const today = useToday();
  const waiting = c.businesses + c.organisers + c.community + c.chats + c.reports;
  return (
    <div className="grid gap-8">
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="type-section">{tx("Waiting for a decision")}</h2>
          <span className="text-[12.5px] font-semibold text-ink-3">{waiting ? tx("{v0} items", { v0: waiting }) : tx("All clear")}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <AttentionCard href="/admin/businesses" label="Business listings" value={listings.filter((l) => l.status === "Pending review").length} hint="documents to check" icon={<Store className="h-5 w-5" />} />
          <AttentionCard href="/admin/organisers" label="Organiser requests" value={requests.filter((r) => r.status === "Pending").length} hint="submitted" icon={<Sparkles className="h-5 w-5" />} />
          <AttentionCard href="/admin/community?tab=sightings" label="Sightings" value={sightings.filter((s) => s.status === "Pending review").length} hint="pending review" icon={<Camera className="h-5 w-5" />} />
          <AttentionCard href="/admin/community?tab=events" label="Events" value={events.filter((e) => e.status === "Pending review").length} hint="pending review" icon={<CalendarClock className="h-5 w-5" />} />
          <AttentionCard href="/admin/community?tab=ideas" label="Event ideas" value={ideas.filter((i) => i.status === "pending").length} hint="pending review" icon={<Lightbulb className="h-5 w-5" />} />
          <AttentionCard href="/admin/chats" label="Chat reports" value={c.chats} hint="open" icon={<MessageSquareWarning className="h-5 w-5" />} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section>
          <h2 className="type-section mb-3">{tx("In progress")}</h2>
          <ul className="grid gap-2">
            <Row href="/admin/reports" icon={<Flag className="h-4 w-4 text-terra-600" />} label="Open reports" n={c.reports} />
            <Row href="/admin/community?tab=sharing" icon={<HandHeart className="h-4 w-4 text-olive-600" />} label="Sharing Circle and Ghaf memories" n={c.community - sightings.filter((s) => s.status === "Pending review").length - events.filter((e) => e.status === "Pending review").length - ideas.filter((i) => i.status === "pending").length} />
            <Row href="/admin/quests" icon={<Award className="h-4 w-4 text-saffron-500" />} label="Quests running this week" n={quests.filter((q) => questActive(q, today)).length} />
            <Row href="/admin/chats?tab=events" icon={<Lock className="h-4 w-4 text-ink-3" />} label="Closed event chats" n={chatClosed.length} />
          </ul>
        </section>
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="type-section">{tx("Recent decisions")}</h2>
            <Link href="/admin/history" className="text-[13px] font-semibold text-terra-600">
              {tx("Full history")}
            </Link>
          </div>
          <LogList entries={log.slice(0, 6)} />
        </section>
      </div>
    </div>
  );
}

function Row({ href, label, n, icon }: { href: string; label: string; n: number; icon: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-[13.5px] font-semibold text-ink shadow-card hover:border-line-strong">
        <span className="flex items-center gap-2">
          {icon} {tx(label)}
        </span>
        <span className="tabular-nums text-ink-2">{Math.max(0, n)}</span>
      </Link>
    </li>
  );
}

function LogList({ entries }: { entries: { id: string; actor: string; action: string; target: string; reason?: string; at: string }[] }) {
  if (!entries.length) return <Empty text="No decisions yet." />;
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-white px-4 shadow-card">
      {entries.map((e) => (
        <li key={e.id} className="flex gap-3 py-2.5">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-terra-400" aria-hidden="true" />
          <div className="min-w-0 text-[13px]">
            <p>
              <span className="font-semibold text-ink">{tx(e.actor)}</span> <span className="text-ink-2">{actionLabel(e.action)}</span>
            </p>
            <p className="text-[12px] text-ink-3">
              {tx(e.target)} · {ago(e.at)}
            </p>
            {e.reason && <p className="user-text mt-0.5 text-ink-2">“{e.reason}”</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DemoHistory() {
  const log = useHayya((s) => s.demoLog);
  return (
    <ModPage title="History" description="Who did what, to which record, when and why.">
      <LogList entries={log} />
    </ModPage>
  );
}

// ── Businesses ────────────────────────────────────────

interface Doc {
  name: string;
  ok: boolean;
}

/** "Trade licence uploaded · Food handling certificate missing" → each document and whether it's there. */
export function listingDocs(l: Pick<ListingApplication, "documents">): Doc[] {
  return l.documents
    .split("·")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({ name: p.replace(/\s+(uploaded|missing)$/i, ""), ok: !/missing$/i.test(p) }));
}

const LISTING_LABEL: Record<string, string> = { "Pending review": "Pending", Approved: "Approved", Rejected: "Declined" };

export function DemoBusinesses() {
  const listings = useHayya((s) => s.listings);
  const [tab, setTab] = useState<"Pending review" | "Approved" | "Rejected" | "all">("Pending review");
  const shown = listings.filter((l) => tab === "all" || l.status === tab);
  const n = (t: string) => listings.filter((l) => l.status === t).length;
  return (
    <ModPage title="Business applications" description="Open a listing to read it and check its documents, then approve or decline it with a reason.">
      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "Pending review", label: "Submitted", count: n("Pending review") },
          { id: "Approved", label: "Approved", count: n("Approved") },
          { id: "Rejected", label: "Declined", count: n("Rejected") },
          { id: "all", label: "All", count: listings.length },
        ]}
      />
      {shown.length === 0 ? (
        <Empty text="Nothing here." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((l) => {
            const docs = listingDocs(l);
            const missing = docs.filter((d) => !d.ok).length;
            return (
              <li key={l.id}>
                <Link href={`/admin/businesses/${l.id}`} className="group flex h-full flex-col rounded-3xl border border-line bg-white p-4 shadow-card transition-colors hover:border-line-strong">
                  <div className="flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-terra-50 text-terra-600">
                      <Store className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold leading-tight text-ink">{tx(l.businessName)}</p>
                        <StatusTag status={l.status} label={LISTING_LABEL[l.status]} />
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-ink-3">
                        {tx(l.type)} · {tx(l.area)} · {tx(l.owner)} · {timeAgo(l.submittedAt)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13.5px] text-ink-2">{tx(l.summary)}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {docs.map((d) => (
                      <span key={d.name} className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold", d.ok ? "bg-olive-50 text-olive-600" : "bg-red-50 text-red-700")}>
                        {d.ok ? <FileCheck2 className="h-3.5 w-3.5" /> : <FileX2 className="h-3.5 w-3.5" />} {tx(d.name)}
                      </span>
                    ))}
                  </div>
                  <span className="mt-auto flex items-center justify-between pt-3 text-[13px] font-semibold text-terra-600">
                    {missing ? tx("{v0} document missing", { v0: missing }) : tx("All documents uploaded")}
                    <span className="inline-flex items-center gap-1">
                      {tx("Open listing")} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </ModPage>
  );
}

export function DemoListingReview() {
  const { id } = useParams<{ id: string }>();
  const l = useHayya((s) => s.listings.find((x) => x.id === id));
  const moderate = useHayya((s) => s.moderateListing);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [deciding, setDeciding] = useState<"Approved" | "Rejected" | null>(null);
  if (!l)
    return (
      <ModPage title="Business application" back={{ href: "/admin/businesses", label: "Business applications" }}>
        <Empty text="This listing isn't available any more." />
      </ModPage>
    );
  const docs = listingDocs(l);
  const missing = docs.filter((d) => !d.ok);
  const pending = l.status === "Pending review";
  return (
    <ModPage title={tx(l.businessName)} back={{ href: "/admin/businesses", label: "Business applications" }} actions={<StatusTag status={l.status} label={LISTING_LABEL[l.status]} className="text-[13px]" />}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
            <h2 className="text-[15px] font-semibold">{tx("Listing details")}</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-[13.5px]">
              <Detail label="Business type" value={tx(l.type)} />
              <Detail label="Area" value={`${tx(l.area)}${emirateOfArea(l.area) ? `, ${tx(emirateOfArea(l.area)!)}` : ""}`} />
              <Detail label="Owner" value={tx(l.owner)} />
              <Detail label="Submitted" value={fmtDate(l.submittedAt)} />
            </dl>
            <h3 className="mt-5 text-[13px] font-semibold text-ink-2">{tx("What they offer")}</h3>
            <p className="mt-1 text-[14px] text-ink">{tx(l.summary)}</p>
          </section>

          <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
            <h2 className="text-[15px] font-semibold">{tx("Before you decide")}</h2>
            <ul className="mt-3 grid gap-2 text-[13.5px]">
              <Check2 ok={missing.length === 0} text={missing.length === 0 ? "Every required document is uploaded" : `${tx("Missing")}: ${missing.map((d) => tx(d.name)).join(", ")}`} />
              <Check2 ok text="The name and description match a real local business" />
              <Check2 ok text="No phone numbers or links in the description" />
            </ul>
          </section>
        </div>

        <div className="grid content-start gap-5">
          <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
            <h2 className="text-[15px] font-semibold">{tx("Documents")}</h2>
            <p className="mt-1 text-[12.5px] text-ink-3">{tx("Open each document and check it matches the business.")}</p>
            <ul className="mt-3 grid gap-2">
              {docs.map((d) => (
                <li key={d.name} className={cx("flex items-center gap-3 rounded-2xl border p-3", d.ok ? "border-line" : "border-red-100 bg-red-50/60")}>
                  <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", d.ok ? "bg-sand-100 text-ink-2" : "bg-red-100 text-red-700")}>{d.ok ? <FileText className="h-5 w-5" /> : <FileX2 className="h-5 w-5" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">{tx(d.name)}</p>
                    <p className={cx("text-[12px]", d.ok ? "text-olive-600" : "text-red-700")}>{d.ok ? tx("Uploaded") : tx("Not uploaded")}</p>
                  </div>
                  {d.ok && (
                    <Button size="sm" variant="secondary" icon={<Eye className="h-4 w-4" />} onClick={() => setDoc(d)}>
                      {tx("Open")}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
            <h2 className="text-[15px] font-semibold">{tx("Decision")}</h2>
            {pending ? (
              <>
                <p className="mt-1 text-[12.5px] text-ink-3">{missing.length ? tx("A document is missing. Decline with a reason so they can upload it and apply again.") : tx("The business sees your decision and reason.")}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="olive" icon={<Check className="h-4 w-4" />} onClick={() => setDeciding("Approved")}>
                    {tx("Approve")}
                  </Button>
                  <Button variant="secondary" icon={<X className="h-4 w-4" />} onClick={() => setDeciding("Rejected")}>
                    {tx("Decline")}
                  </Button>
                </div>
              </>
            ) : (
              <div className="mt-2 text-[13.5px]">
                <p className="font-semibold text-ink">
                  {tx(l.status === "Approved" ? "Approved" : "Declined")}
                  {l.reviewedAt && <span className="font-normal text-ink-3"> · {ago(l.reviewedAt)}</span>}
                </p>
                {l.note && <p className="user-text mt-1 rounded-xl bg-sand-50 p-2.5 text-ink-2">“{l.note}”</p>}
              </div>
            )}
          </section>
        </div>
      </div>

      <Modal open={!!doc} onClose={() => setDoc(null)} title={doc ? tx(doc.name) : ""} size="md">
        {doc && <SampleDocument name={doc.name} l={l} />}
      </Modal>
      <ReasonDialog
        open={!!deciding}
        title={deciding === "Approved" ? "Approve listing" : "Decline listing"}
        confirm={deciding === "Approved" ? "Approve" : "Decline"}
        danger={deciding === "Rejected"}
        optional={deciding === "Approved"}
        label={deciding === "Approved" ? "Note (optional)" : "Reason"}
        onClose={() => setDeciding(null)}
        onConfirm={(reason) => {
          if (!deciding) return;
          moderate(l.id, deciding, reason);
          toast(deciding === "Approved" ? tx("Listing approved") : tx("Listing declined"), tx(l.businessName), deciding === "Approved" ? undefined : "info");
          setDeciding(null);
        }}
      />
    </ModPage>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-ink-3">{tx(label)}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

function Check2({ ok, text }: { ok: boolean; text: string }) {
  return (
    <li className="flex items-start gap-2">
      {ok ? <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-olive-600" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />}
      <span className={ok ? "text-ink-2" : "font-semibold text-red-700"}>{tx(text)}</span>
    </li>
  );
}

/** What the uploaded file looks like. Demo listings are fictional, so this is a clearly marked sample page. */
function SampleDocument({ name, l }: { name: string; l: ListingApplication }) {
  return (
    <div className="grid gap-3">
      <p className="flex items-start gap-2 rounded-xl bg-saffron-50 p-2.5 text-[12.5px] text-ink-2">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-saffron-500" />
        {tx("Sample page: this demo listing is fictional, so no real document is stored. Real applications show the uploaded file here.")}
      </p>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-[#fffdf8] p-6 shadow-card">
        <span className="pointer-events-none absolute inset-0 grid place-items-center font-display text-[56px] font-bold text-sand-200/70 [transform:rotate(-18deg)]" aria-hidden="true">
          {tx("SAMPLE")}
        </span>
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-3">{tx(name)}</p>
          <p className="mt-2 font-display text-[22px] font-bold text-ink">{tx(l.businessName)}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
            <Detail label="Holder" value={tx(l.owner)} />
            <Detail label="Activity" value={tx(l.type)} />
            <Detail label="Area" value={tx(l.area)} />
            <Detail label="Issued" value={fmtDate(l.submittedAt)} />
          </dl>
          <div className="mt-5 h-px bg-line" />
          <p className="mt-3 text-[12px] text-ink-3">{tx("Check the holder name and activity match the listing.")}</p>
        </div>
      </div>
    </div>
  );
}

// ── Organisers ────────────────────────────────────────

export function DemoOrganisers() {
  const requests = useHayya((s) => s.organiserRequests);
  const [tab, setTab] = useState<"Pending" | "Approved" | "Declined">("Pending");
  const shown = requests.filter((r) => r.status === tab).sort((a, b) => b.at.localeCompare(a.at));
  const n = (t: string) => requests.filter((r) => r.status === t).length;
  return (
    <ModPage title="Organiser applications" description="Approving gives the person organiser tools. They keep their resident account.">
      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "Pending", label: "Submitted", count: n("Pending") },
          { id: "Approved", label: "Approved", count: n("Approved") },
          { id: "Declined", label: "Declined", count: n("Declined") },
        ]}
      />
      {shown.length === 0 ? (
        <Empty text={tab === "Pending" ? "No requests waiting. They show up here when a resident applies from their profile." : "Nothing here."} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/organisers/${r.id}`} className="flex h-full flex-col rounded-3xl border border-line bg-white p-4 shadow-card hover:border-line-strong">
                <div className="flex items-start gap-3">
                  <Avatar name={r.name} color={userById(r.userId)?.color ?? "#c2643f"} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight">{r.name}</p>
                    <p className="text-[12.5px] text-ink-3">
                      {tx(r.details?.area || r.area)} · {timeAgo(r.at, new Date())}
                    </p>
                  </div>
                  <StatusTag status={r.status === "Declined" ? "rejected" : r.status} label={r.status === "Pending" ? "Submitted" : r.status} />
                </div>
                <p className="user-text mt-3 line-clamp-2 text-[13.5px] text-ink-2">{r.about}</p>
                {r.details && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {r.details.eventTypes.slice(0, 4).map((t) => (
                      <Badge key={t}>{tx(t)}</Badge>
                    ))}
                  </div>
                )}
                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[13px] font-semibold text-terra-600">
                  {tx("Open application")} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ModPage>
  );
}

export function DemoOrganiserReview() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const r = useHayya((s) => s.organiserRequests.find((x) => x.id === id));
  const review = useHayya((s) => s.reviewOrganiser);
  const log = useHayya((s) => s.logDemo);
  const [deciding, setDeciding] = useState<"Approved" | "Declined" | null>(null);
  if (!r)
    return (
      <ModPage title="Organiser application" back={{ href: "/admin/organisers", label: "Organiser applications" }}>
        <Empty text="This application isn't available any more." />
      </ModPage>
    );
  const d = r.details;
  return (
    <ModPage title={r.name} back={{ href: "/admin/organisers", label: "Organiser applications" }} actions={<StatusTag status={r.status === "Declined" ? "rejected" : r.status} label={r.status === "Pending" ? "Submitted" : r.status} className="text-[13px]" />}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="grid gap-4 rounded-3xl border border-line bg-white p-5 shadow-card">
          <div className="flex items-center gap-3">
            <Avatar name={r.name} color={userById(r.userId)?.color ?? "#c2643f"} size={48} />
            <div>
              <p className="text-[16px] font-semibold">{d?.publicName || r.name}</p>
              <p className="text-[12.5px] text-ink-3">
                {[d?.area || r.area, d?.emirate].filter(Boolean).map((x) => tx(x!)).join(", ")} · {tx("sent {v0}", { v0: timeAgo(r.at, new Date()) })}
              </p>
            </div>
          </div>
          <Answer label="Introduce yourself" text={d?.intro || r.about} />
          {d?.experience && <Answer label="Experience" text={d.experience} />}
          {d && (
            <div>
              <p className="text-[12.5px] font-semibold text-ink-3">{tx("What kinds of events?")}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {d.eventTypes.map((t) => (
                  <Badge key={t}>{tx(t)}</Badge>
                ))}
              </div>
            </div>
          )}
          {d?.why && <Answer label="Why do you want to organise on Hayya?" text={d.why} />}
          {d?.supporting && <Answer label="Anything else" text={d.supporting} />}
        </section>
        <section className="h-fit rounded-3xl border border-line bg-white p-5 shadow-card">
          <h2 className="text-[15px] font-semibold">{tx("Decision")}</h2>
          {r.status === "Pending" ? (
            <>
              <p className="mt-1 text-[12.5px] text-ink-3">{tx("They get a notification with your decision.")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="olive" icon={<Check className="h-4 w-4" />} onClick={() => setDeciding("Approved")}>
                  {tx("Approve")}
                </Button>
                <Button variant="secondary" icon={<X className="h-4 w-4" />} onClick={() => setDeciding("Declined")}>
                  {tx("Decline")}
                </Button>
              </div>
            </>
          ) : (
            <div className="mt-2 text-[13.5px]">
              <p className="font-semibold">
                {tx(r.status)} {r.reviewedAt && <span className="font-normal text-ink-3">· {ago(r.reviewedAt)}</span>}
              </p>
              {r.note && <p className="user-text mt-1 rounded-xl bg-sand-50 p-2.5 text-ink-2">“{r.note}”</p>}
            </div>
          )}
          <LinkButton href={`/admin/chats?contact=${r.userId}`} variant="ghost" size="sm" className="mt-3" icon={<MessageSquarePlus className="h-4 w-4" />}>
            {tx("Message them")}
          </LinkButton>
        </section>
      </div>
      <ReasonDialog
        open={!!deciding}
        title={deciding === "Approved" ? "Approve organiser" : "Decline application"}
        confirm={deciding === "Approved" ? "Approve" : "Decline"}
        danger={deciding === "Declined"}
        optional={deciding === "Approved"}
        label={deciding === "Approved" ? "Note (optional)" : "Reason"}
        onClose={() => setDeciding(null)}
        onConfirm={(reason) => {
          if (!deciding) return;
          if (!review(r.id, deciding, reason)) return void toast(tx("Couldn't update the request"), undefined, "info");
          log(deciding === "Approved" ? "organiser.approve" : "organiser.reject", r.name, reason);
          toast(deciding === "Approved" ? tx("{v0} can now organise events", { v0: r.name.split(" ")[0] }) : tx("Request declined"));
          setDeciding(null);
          router.push("/admin/organisers");
        }}
      />
    </ModPage>
  );
}

function Answer({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="text-[12.5px] font-semibold text-ink-3">{tx(label)}</p>
      <p className="user-text mt-0.5 whitespace-pre-line text-[14px] text-ink">{text}</p>
    </div>
  );
}

// ── Community ─────────────────────────────────────────

type CommunityTab = "sightings" | "events" | "ideas" | "sharing" | "ghaf";

export function DemoCommunity({ initial }: { initial: string }) {
  const [tab, setTab] = useState<CommunityTab>((["sightings", "events", "ideas", "sharing", "ghaf"] as const).find((t) => t === initial) ?? "sightings");
  const sightings = useHayya((s) => s.sightings);
  const events = useHayya((s) => s.events);
  const ideas = useHayya((s) => s.localIdeas);
  const contributions = useHayya((s) => s.contributions);
  const memories = useHayya((s) => s.memories);
  return (
    <ModPage title="Community" description="Sightings, events, event ideas, Sharing Circle offers and Ghaf Tree memories. Approve or decline each one with a reason.">
      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "sightings", label: "Sightings", count: sightings.filter((s) => s.status === "Pending review").length },
          { id: "events", label: "Events", count: events.filter((e) => e.status === "Pending review").length },
          { id: "ideas", label: "Event ideas", count: ideas.filter((i) => i.status === "pending").length },
          { id: "sharing", label: "Sharing Circle", count: contributions.filter((c) => c.status === "Pending" || c.status === "Needs review").length },
          { id: "ghaf", label: "Ghaf memories", count: memories.filter((m) => m.status === "Pending review").length },
        ]}
      />
      {tab === "sightings" && <SightingQueue />}
      {tab === "events" && <EventQueue />}
      {tab === "ideas" && <IdeaQueue />}
      {tab === "sharing" && <SharingModeration />}
      {tab === "ghaf" && <MemoryModeration />}
    </ModPage>
  );
}

function SightingQueue() {
  const sightings = useHayya((s) => s.sightings);
  const moderate = useHayya((s) => s.moderateSighting);
  const verify = useHayya((s) => s.verifySighting);
  const log = useHayya((s) => s.logDemo);
  const [rejecting, setRejecting] = useState<Sighting | null>(null);
  const pending = useMemo(() => sightings.filter((s) => s.status === "Pending review"), [sightings]);
  const verifiable = useMemo(() => sightings.filter((s) => s.status === "Approved" && s.trust !== "Officially verified").slice(0, 4), [sightings]);
  return (
    <>
      {pending.length === 0 && <EmptyState icon={<Camera className="h-5 w-5" />} title={tx("All caught up")} />}
      <div className="grid gap-4 lg:grid-cols-2">
        {pending.map((s) => {
          const by = userById(s.submittedBy);
          const ai = s.aiCheck;
          return (
            <article key={s.id} className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
              <div className="relative h-40 bg-sand-100">
                <Photo src={s.image} alt={tx(s.title)} sizes="(max-width: 1024px) 100vw, 520px" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-3 start-4 end-4 text-white">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{tx(s.category)}</Badge>
                    {s.precision === "approximate" && (
                      <Badge tone="saffron" icon={<MapPin className="h-3 w-3" />}>
                        {tx("Location blurred")}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 font-semibold leading-tight">{tx(s.title)}</p>
                </div>
              </div>
              <div className="p-4">
                <p className="text-[12.5px] text-ink-3">
                  {by ? tx(by.name) : tx("Community member")} · {tx(s.area)} · {timeAgo(s.submittedAt)}
                </p>
                <p className="mt-1.5 line-clamp-3 text-[13.5px] text-ink-2">{tx(s.description)}</p>
                {ai && (
                  <div className={cx("mt-3 rounded-2xl p-3 text-[13px]", ai.recommendation === "Approve" ? "bg-olive-50" : ai.recommendation === "Reject" ? "bg-red-50" : "bg-saffron-50")}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">
                        {tx("Assistant suggests:")} {tx(ai.recommendation)} <span className="font-normal text-ink-3">· {Math.round(ai.confidence * 100)}{tx("% confidence")}</span>
                      </p>
                      <AIBadge source={ai.source} />
                    </div>
                    {ai.flags.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5">
                        {ai.flags.map((f) => (
                          <li key={f} className="flex items-start gap-1.5">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-saffron-500" /> {tx(f)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="olive"
                    icon={<Check className="h-4 w-4" />}
                    onClick={() => {
                      moderate(s.id, "Approved");
                      log("sighting.approve", s.title);
                      toast(tx("Sighting approved"));
                    }}
                  >
                    {tx("Approve")}
                  </Button>
                  <Button size="sm" variant="ghost" icon={<X className="h-4 w-4" />} onClick={() => setRejecting(s)}>
                    {tx("Reject")}
                  </Button>
                  <Link href={`/map?sighting=${s.id}`} className="ms-auto self-center text-[13px] font-semibold text-terra-600 hover:underline">
                    {tx("View on map")}
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {verifiable.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-[13px] font-semibold text-ink-2">{tx("Approved")}</p>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {verifiable.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 p-3">
                <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{tx(s.title)}</p>
                <TrustBadge trust={s.trust} />
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<BadgeCheck className="h-4 w-4" />}
                  onClick={() => {
                    verify(s.id);
                    toast(tx("Marked as officially verified"), tx(s.title));
                  }}
                >
                  {tx("Verify")}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ReasonDialog
        open={!!rejecting}
        title="Reject sighting"
        confirm="Reject sighting"
        danger
        label="Message to the member"
        onClose={() => setRejecting(null)}
        onConfirm={(reason) => {
          if (!rejecting) return;
          moderate(rejecting.id, "Rejected", reason);
          log("sighting.reject", rejecting.title, reason);
          setRejecting(null);
          toast(tx("Sighting rejected"), tx("The member has been told why."), "info");
        }}
      />
    </>
  );
}

function EventQueue() {
  const events = useHayya((s) => s.events);
  const moderate = useHayya((s) => s.moderateEvent);
  const log = useHayya((s) => s.logDemo);
  const [sending, setSending] = useState<{ id: string; title: string } | null>(null);
  const pending = events.filter((e) => e.status === "Pending review");
  if (!pending.length) return <EmptyState icon={<CalendarClock className="h-5 w-5" />} title={tx("No events waiting")} />;
  return (
    <div className="grid gap-3">
      {pending.map((e) => {
        const org = userById(e.organiserId);
        return (
          <article key={e.id} className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 shadow-card sm:flex-row">
            <div className="relative h-36 shrink-0 overflow-hidden rounded-2xl sm:h-auto sm:w-48">
              <Photo src={e.image} alt="" sizes="192px" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{tx(e.category)}</Badge>
                {e.communityCreated && <Badge tone="olive">{tx("Community-created")}</Badge>}
              </div>
              <p className="mt-1 font-semibold">{tx(e.title)}</p>
              <p className="text-[12.5px] text-ink-3">
                {fmtRange(e.start, e.end)} · {tx(e.venue)} {tx("· by")} {tx(org?.name)}
              </p>
              <p className="mt-1.5 line-clamp-2 text-[13.5px] text-ink-2">{tx(e.description)}</p>
              <p className="mt-1 text-[12.5px] text-ink-3">
                {tx("Capacity")} {e.capacity} · {e.price ? aed(e.price) : tx("Free")}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="olive"
                  icon={<Check className="h-4 w-4" />}
                  onClick={() => {
                    moderate(e.id, true);
                    log("event.approve", e.title);
                    toast(tx("Event approved and published"), tx(e.title));
                  }}
                >
                  {tx("Approve & publish")}
                </Button>
                <Button size="sm" variant="ghost" icon={<X className="h-4 w-4" />} onClick={() => setSending({ id: e.id, title: e.title })}>
                  {tx("Request changes")}
                </Button>
                <Link href={`/events/${e.id}`} className="self-center text-[13px] font-semibold text-terra-600 hover:underline">
                  {tx("Preview")}
                </Link>
                <Link href={`/admin/chats?contact=${e.organiserId}`} className="self-center text-[13px] font-semibold text-terra-600 hover:underline">
                  {tx("Message the organiser")}
                </Link>
              </div>
            </div>
          </article>
        );
      })}
      <ReasonDialog
        open={!!sending}
        title="Request changes"
        confirm="Send back"
        label="What should they change?"
        onClose={() => setSending(null)}
        onConfirm={(reason) => {
          if (!sending) return;
          moderate(sending.id, false);
          log("event.request_changes", sending.title, reason);
          setSending(null);
          toast(tx("Sent back for changes"), tx("The organiser has been notified."), "info");
        }}
      />
    </div>
  );
}

function IdeaQueue() {
  const ideas = useHayya((s) => s.localIdeas);
  const moderate = useHayya((s) => s.moderateLocalIdea);
  const [shown, setShown] = useState<"open" | "decided">("open");
  const [pending, setPending] = useState<{ id: string; action: "rejected" | "removed" } | null>(null);
  const list = ideas.filter((i) => (shown === "open" ? i.status === "pending" : i.status !== "pending"));
  return (
    <>
      <div className="mb-3 flex gap-2">
        {(["open", "decided"] as const).map((x) => (
          <button key={x} type="button" onClick={() => setShown(x)} className={cx("rounded-full px-3 py-1.5 text-[13px] font-semibold", shown === x ? "bg-ink text-ivory" : "bg-white text-ink-2 ring-1 ring-line")}>
            {tx(x === "open" ? "Waiting" : "Decided")}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty text={shown === "open" ? "No ideas waiting. Residents suggest ideas from their profile or the Organise page." : "Nothing here."} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((i) => (
            <li key={i.id} className="flex flex-col rounded-3xl border border-line bg-white p-4 shadow-card">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge>{tx(i.category)}</Badge>
                <StatusTag status={i.status} label={{ pending: "Pending", approved: "Approved", rejected: "Rejected", removed: "Removed" }[i.status]} />
                <span className="text-[12px] text-ink-3">· {tx("Anonymous to organisers")}</span>
              </div>
              <p className="mt-2 font-semibold text-ink">{tx(i.title)}</p>
              <p className="user-text mt-1 text-[13.5px] text-ink-2">{tx(i.description)}</p>
              {i.details && <p className="user-text mt-1 text-[13px] text-ink-3">{i.details}</p>}
              <p className="mt-2 text-[12px] text-ink-3">
                {[i.area && tx(i.area), tx(i.emirate)].filter(Boolean).join(", ")} · {ago(i.at)}
              </p>
              {i.note && <p className="user-text mt-2 rounded-xl bg-sand-50 p-2.5 text-[13px] text-ink-2">“{i.note}”</p>}
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                {i.status === "pending" && (
                  <>
                    <Button
                      size="sm"
                      variant="olive"
                      icon={<Check className="h-4 w-4" />}
                      onClick={() => {
                        moderate(i.id, "approved");
                        toast(tx("Published"), tx("Organisers can see it now."));
                      }}
                    >
                      {tx("Approve")}
                    </Button>
                    <Button size="sm" variant="ghost" icon={<X className="h-4 w-4" />} onClick={() => setPending({ id: i.id, action: "rejected" })}>
                      {tx("Reject")}
                    </Button>
                  </>
                )}
                {i.status === "approved" && (
                  <Button size="sm" variant="ghost" icon={<Trash2 className="h-4 w-4" />} onClick={() => setPending({ id: i.id, action: "removed" })}>
                    {tx("Remove")}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ReasonDialog
        open={!!pending}
        title={pending?.action === "removed" ? "Remove idea" : "Reject idea"}
        confirm={pending?.action === "removed" ? "Remove" : "Reject"}
        danger
        onClose={() => setPending(null)}
        onConfirm={(reason) => {
          if (!pending) return;
          moderate(pending.id, pending.action, reason);
          toast(pending.action === "removed" ? tx("Removed") : tx("Not published"), undefined, "info");
          setPending(null);
        }}
      />
    </>
  );
}

// ── Chats ─────────────────────────────────────────────

export function DemoChats({ contact, initialTab }: { contact: string; initialTab: string }) {
  const events = useHayya((s) => s.events);
  const chat = useHayya((s) => s.chat);
  const chatReports = useHayya((s) => s.chatReports);
  const dmReports = useHayya((s) => s.dmReports);
  const dms = useHayya((s) => s.dms);
  const closed = useHayya((s) => s.chatClosed);
  const resolveChat = useHayya((s) => s.resolveChatReport);
  const resolveDm = useHayya((s) => s.resolveDmReport);
  const log = useHayya((s) => s.logDemo);
  const [tab, setTab] = useState<"reported" | "events">(initialTab === "events" ? "events" : "reported");
  const [messaging, setMessaging] = useState(!!contact);
  const open = [...chatReports.map((r) => ({ ...r, kind: "event" as const })), ...dmReports.map((r) => ({ ...r, kind: "dm" as const }))].filter((r) => r.status === "Open").sort((a, b) => b.at.localeCompare(a.at));
  const chats = events.filter((e) => e.status === "Published" || e.status === "Completed").map((e) => ({ e, n: chat.filter((m) => m.eventId === e.id).length })).sort((a, b) => b.n - a.n);
  return (
    <ModPage
      title="Chats"
      description="Reported messages and every event chat. Remove messages or members, close or reopen a chat, and message organisers."
      actions={
        <Button size="sm" icon={<MessageSquarePlus className="h-4 w-4" />} onClick={() => setMessaging(true)}>
          {tx("Message an organiser")}
        </Button>
      }
    >
      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "reported", label: "Reported", count: open.length },
          { id: "events", label: "Event chats", count: chats.length },
        ]}
      />
      {tab === "reported" &&
        (open.length === 0 ? (
          <Empty text="No reports" />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {open.map((r) => {
              const m = r.kind === "event" ? chat.find((x) => x.id === r.messageId) : dms.find((x) => x.id === r.messageId);
              const ev = r.kind === "event" ? events.find((e) => e.id === (r as { eventId: string }).eventId) : undefined;
              return (
                <li key={r.id} className="rounded-3xl border border-line bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{ev ? tx(ev.title) : tx("Direct message")}</p>
                    <StatusTag status="open" label="Open" />
                  </div>
                  <p className="mt-2 rounded-xl bg-sand-50 p-2.5 text-[13.5px]">“{m?.text ?? tx("(message no longer available)")}”</p>
                  <p className="mt-1 text-[12.5px] text-ink-3">
                    {tx("Reason:")} {r.reason} · {timeAgo(r.at, new Date())}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        if (r.kind === "event") resolveChat(r.id, "Removed");
                        else resolveDm(r.id, "Removed");
                        log("chat.remove_message", ev?.title ?? "Direct message", r.reason);
                        toast(tx("Message removed"));
                      }}
                    >
                      {tx("Remove message")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (r.kind === "event") resolveChat(r.id, "Dismissed");
                        else resolveDm(r.id, "Dismissed");
                        log("chat.resolve_report", ev?.title ?? "Direct message");
                        toast(tx("Report dismissed"), undefined, "info");
                      }}
                    >
                      {tx("Dismiss")}
                    </Button>
                    {ev && (
                      <Link href={`/admin/chats/${ev.id}`} className="ms-auto self-center text-[13px] font-semibold text-terra-600 hover:underline">
                        {tx("Open chat")}
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ))}
      {tab === "events" && (
        <ul className="grid gap-2">
          {chats.map(({ e, n }) => (
            <li key={e.id}>
              <Link href={`/admin/chats/${e.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-card hover:border-line-strong">
                <span className="relative h-12 w-14 shrink-0 overflow-hidden rounded-xl">
                  <Photo src={e.image} alt="" sizes="56px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{tx(e.title)}</span>
                  <span className="text-[12px] text-ink-3">
                    {tx("{v0} messages", { v0: n })} · {fmtDate(e.start)}
                  </span>
                </span>
                {closed.includes(e.id) ? <StatusTag status="closed" label="Closed" /> : <StatusTag status="active" label="Active" />}
                <ArrowRight className="h-4 w-4 text-ink-3 rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <MessageOrganiser open={messaging} initial={contact} onClose={() => setMessaging(false)} />
    </ModPage>
  );
}

/** Start a direct conversation with an organiser. It opens in Chats like any other conversation. */
function MessageOrganiser({ open, initial, onClose }: { open: boolean; initial: string; onClose: () => void }) {
  const router = useRouter();
  const start = useHayya((s) => s.startThread);
  const log = useHayya((s) => s.logDemo);
  const requests = useHayya((s) => s.organiserRequests);
  const people = useMemo(() => {
    const ids = new Set([...users.filter((u) => u.role === "organiser").map((u) => u.id), ...requests.map((r) => r.userId)]);
    if (initial) ids.add(initial);
    return [...ids].map((id) => ({ id, name: userById(id)?.name ?? requests.find((r) => r.userId === id)?.name ?? id }));
  }, [requests, initial]);
  const [to, setTo] = useState(initial || people[0]?.id || "");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const send = () => {
    const r = start("organiser", to, text);
    if (r.result !== "ok" || !r.threadId) {
      setError(r.result === "personal" ? tx("No phone numbers, emails or addresses.") : r.result === "empty" ? tx("Write a message first.") : tx("Couldn't send the message."));
      return;
    }
    log("chat.contact", people.find((p) => p.id === to)?.name ?? to);
    toast(tx("Message sent"));
    onClose();
    router.push(`/messages/${r.threadId}`);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx("Message an organiser")}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {tx("Cancel")}
          </Button>
          <Button onClick={send} disabled={!to || !text.trim()}>
            {tx("Send")}
          </Button>
        </div>
      }
    >
      <div className="grid gap-3">
        <Select label="To" value={to} onChange={(e) => setTo(e.target.value)}>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {tx(p.name)}
            </option>
          ))}
        </Select>
        <Textarea label="Message" rows={4} maxLength={600} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} error={error || undefined} hint={tx("They see it comes from a Hayya moderator.")} />
      </div>
    </Modal>
  );
}

export function DemoChatCase() {
  const { id } = useParams<{ id: string }>();
  const event = useHayya((s) => s.events.find((e) => e.id === id));
  const chat = useHayya((s) => s.chat);
  const regs = useHayya((s) => s.registrations);
  const closedList = useHayya((s) => s.chatClosed);
  const removedMap = useHayya((s) => s.chatRemoved);
  const addedMap = useHayya((s) => s.chatAdded);
  const reports = useHayya((s) => s.chatReports);
  const hide = useHayya((s) => s.hideMessage);
  const setClosed = useHayya((s) => s.setChatClosed);
  const setMember = useHayya((s) => s.setChatMember);
  const resolve = useHayya((s) => s.resolveChatReport);
  const log = useHayya((s) => s.logDemo);
  const [removing, setRemoving] = useState<{ userId: string; name: string } | null>(null);
  const [closing, setClosing] = useState(false);
  const [adding, setAdding] = useState("");
  const [messaging, setMessaging] = useState(false);
  if (!event)
    return (
      <ModPage title="Event chat" back={{ href: "/admin/chats", label: "Chats" }}>
        <Empty text="This chat isn't available any more." />
      </ModPage>
    );
  const closed = closedList.includes(event.id);
  const removed = removedMap[event.id] ?? [];
  const added = addedMap[event.id] ?? [];
  const memberIds = [...new Set([event.organiserId, ...regs.filter((r) => r.eventId === event.id && r.status !== "Cancelled").map((r) => r.userId), ...added])].filter((u) => !removed.includes(u));
  const msgs = chat.filter((m) => m.eventId === event.id).sort((a, b) => a.at.localeCompare(b.at));
  const open = reports.filter((r) => r.eventId === event.id && r.status === "Open");
  const candidates = users.filter((u) => (u.role === "member" || u.role === "organiser") && !memberIds.includes(u.id));
  const org = userById(event.organiserId);
  return (
    <ModPage
      title={tx(event.title)}
      back={{ href: "/admin/chats?tab=events", label: "Chats" }}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={<MessageSquarePlus className="h-4 w-4" />} onClick={() => setMessaging(true)}>
            {tx("Message the organiser")}
          </Button>
          {closed ? (
            <Button size="sm" variant="olive" icon={<Unlock className="h-4 w-4" />} onClick={() => { setClosed(event.id, false); toast(tx("Chat reopened")); }}>
              {tx("Reopen chat")}
            </Button>
          ) : (
            <Button size="sm" variant="danger" icon={<Lock className="h-4 w-4" />} onClick={() => setClosing(true)}>
              {tx("Close chat")}
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="rounded-3xl border border-line bg-white shadow-card">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <MessagesSquare className="h-4 w-4 text-ink-3" /> {tx("Messages")}
            </h2>
            {closed ? <StatusTag status="closed" label="Closed" /> : <StatusTag status="active" label="Active" />}
          </div>
          {msgs.length === 0 ? (
            <p className="p-6 text-center text-[13.5px] text-ink-3">{tx("No messages yet")}</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {msgs.map((m) => {
                const reported = open.some((r) => r.messageId === m.id);
                return (
                  <li key={m.id} className={cx("flex gap-3 px-4 py-3", reported && "bg-terra-50/60", m.hidden && "opacity-60")}>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] text-ink-3">
                        <span className="font-semibold text-ink-2">{tx(userById(m.userId)?.name ?? "Member")}</span>
                        {m.userId === event.organiserId && ` · ${tx("Organiser")}`} · {timeAgo(m.at, new Date())}
                        {reported && <span className="ms-1 font-semibold text-terra-700">· {tx("Reported")}</span>}
                      </p>
                      <p className={cx("user-text text-[14px]", m.hidden ? "italic text-ink-3" : "text-ink")}>{m.hidden ? tx("Removed by a moderator") : m.text}</p>
                    </div>
                    {!m.hidden && (
                      <button
                        type="button"
                        aria-label={tx("Remove message")}
                        onClick={() => {
                          hide(m.id);
                          open.filter((r) => r.messageId === m.id).forEach((r) => resolve(r.id, "Removed"));
                          log("chat.remove_message", event.title);
                          toast(tx("Message removed"));
                        }}
                        className="h-9 shrink-0 rounded-lg px-2 text-ink-3 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="grid content-start gap-5">
          <section className="rounded-3xl border border-line bg-white p-4 shadow-card">
            <h2 className="text-[15px] font-semibold">{tx("Members")}</h2>
            <p className="text-[12px] text-ink-3">{tx("{v0} people · members appear anonymous to each other", { v0: memberIds.length })}</p>
            <ul className="mt-3 grid gap-1.5">
              {memberIds.map((u) => {
                const p = userById(u);
                return (
                  <li key={u} className="flex items-center gap-2.5">
                    <Avatar name={p?.name ?? "?"} color={p?.color ?? "#999"} size={30} />
                    <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">
                      {tx(p?.name ?? "Member")}
                      {u === event.organiserId && <span className="font-normal text-ink-3"> · {tx("Organiser")}</span>}
                    </span>
                    {u !== event.organiserId && (
                      <button type="button" onClick={() => setRemoving({ userId: u, name: p?.name ?? "Member" })} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12.5px] font-semibold text-ink-3 hover:bg-red-50 hover:text-red-700">
                        <UserMinus className="h-4 w-4" /> {tx("Remove")}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {removed.length > 0 && (
              <div className="mt-3 border-t border-line pt-3">
                <p className="text-[12px] font-semibold text-ink-3">{tx("Removed")}</p>
                <ul className="mt-1.5 grid gap-1.5">
                  {removed.map((u) => (
                    <li key={u} className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="truncate text-ink-2">{tx(userById(u)?.name ?? "Member")}</span>
                      <button type="button" onClick={() => { setMember(event.id, u, true); toast(tx("Added back")); }} className="text-[12.5px] font-semibold text-terra-600 hover:underline">
                        {tx("Add back")}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-3 flex items-end gap-2 border-t border-line pt-3">
              <Select label="Add someone" value={adding} onChange={(e) => setAdding(e.target.value)} className="flex-1">
                <option value="">{tx("Choose…")}</option>
                {candidates.map((u) => (
                  <option key={u.id} value={u.id}>
                    {tx(u.name)}
                  </option>
                ))}
              </Select>
              <Button
                variant="secondary"
                icon={<UserPlus className="h-4 w-4" />}
                disabled={!adding}
                onClick={() => {
                  setMember(event.id, adding, true);
                  setAdding("");
                  toast(tx("Added to the chat"));
                }}
              >
                {tx("Add")}
              </Button>
            </div>
          </section>
          <section className="rounded-3xl border border-line bg-white p-4 text-[13px] shadow-card">
            <p className="font-semibold">{tx("Organiser")}</p>
            <p className="text-ink-2">{tx(org?.name ?? "Organiser")}</p>
            <Link href={`/events/${event.id}`} className="mt-2 inline-block font-semibold text-terra-600 hover:underline">
              {tx("Open the event")}
            </Link>
          </section>
        </div>
      </div>

      <ReasonDialog
        open={!!removing}
        title="Remove from chat"
        description={removing ? tx("{v0} won't be able to read or post in this chat.", { v0: tx(removing.name) }) : undefined}
        confirm="Remove"
        danger
        onClose={() => setRemoving(null)}
        onConfirm={(reason) => {
          if (!removing) return;
          setMember(event.id, removing.userId, false, reason);
          toast(tx("Removed from the chat"), undefined, "info");
          setRemoving(null);
        }}
      />
      <ReasonDialog
        open={closing}
        title="Close chat"
        description="Members can still read it but nobody can post. You can reopen it."
        confirm="Close chat"
        danger
        onClose={() => setClosing(false)}
        onConfirm={(reason) => {
          setClosed(event.id, true, reason);
          toast(tx("Chat closed"), undefined, "info");
          setClosing(false);
        }}
      />
      <MessageOrganiser open={messaging} initial={event.organiserId} onClose={() => setMessaging(false)} />
    </ModPage>
  );
}

// ── Reports ───────────────────────────────────────────

export function DemoReports() {
  const reports = useHayya((s) => s.reports);
  const resolve = useHayya((s) => s.resolveReport);
  const log = useHayya((s) => s.logDemo);
  const [tab, setTab] = useState<"Open" | "closed">("Open");
  const shown = reports.filter((r) => (tab === "Open" ? r.status === "Open" : r.status !== "Open"));
  return (
    <ModPage title="Reports" description="Reports about sightings, products and events. Reports inside chats are under Chats.">
      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "Open", label: "Open", count: reports.filter((r) => r.status === "Open").length },
          { id: "closed", label: "Closed", count: reports.filter((r) => r.status !== "Open").length },
        ]}
      />
      {shown.length === 0 ? (
        <Empty text="Nothing here." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-col rounded-3xl border border-line bg-white p-4 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <p className="flex items-center gap-2 font-semibold">
                  <Flag className="h-4 w-4 shrink-0 text-terra-500" /> {tx(r.targetKind)}: {tx(r.targetLabel)}
                </p>
                <StatusPill status={r.status} />
              </div>
              <p className="mt-2 rounded-xl bg-sand-50 p-2.5 text-[13.5px] text-ink-2">“{tx(r.reason)}”</p>
              <p className="mt-1 text-[12.5px] text-ink-3">
                {tx(userById(r.reportedBy)?.name ?? r.reportedBy)} · {timeAgo(r.at)}
              </p>
              {r.status === "Open" && (
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => { resolve(r.id, "Resolved"); log("report.resolved", r.targetLabel); toast(tx("Report resolved")); }}>
                    {tx("Resolve")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { resolve(r.id, "Dismissed"); log("report.dismissed", r.targetLabel); toast(tx("Report dismissed"), undefined, "info"); }}>
                    {tx("Dismiss")}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </ModPage>
  );
}
