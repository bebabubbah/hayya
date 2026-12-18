"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, BadgeCheck, CalendarClock, Camera, Check, Flag, MapPin, MessageSquareWarning, Store, X } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { userById } from "@/data/users";
import type { Sighting } from "@/lib/types";
import { aed, cx, fmtRange, timeAgo } from "@/lib/format";
import { Badge, EmptyState, PageHeader, SectionHeader, Stat, pageClass } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { AIBadge, StatusPill, TrustBadge } from "@/components/ui/trust";
import { Photo } from "@/components/ui/Photo";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { RoleHint } from "@/components/organise/RoleGate";
import { MemoryModeration } from "@/components/ghaf/MemoryModeration";
import { SharingModeration } from "@/components/sharing/SharingModeration";
import { OrganiserRequests } from "./OrganiserRequests";
import { ModNav } from "./kit";
import { ModOverview } from "./ModOverview";
import { tx } from "@/lib/i18n";

const sections = [
  ["organisers", "Organiser requests"],
  ["sightings", "Sightings"],
  ["events", "Events"],
  ["listings", "Business listings"],
  ["chat", "Event chats"],
  ["reports", "Reports"],
  ["sharing", "Sharing Circle"],
  ["memories", "Ghaf memories"],
  ["legend", "Status guide"],
] as const;

export function AdminDashboard() {
  const sightings = useHayya((s) => s.sightings);
  const events = useHayya((s) => s.events);
  const listings = useHayya((s) => s.listings);
  const chatReports = useHayya((s) => s.chatReports);
  const dmReports = useHayya((s) => s.dmReports);
  const dms = useHayya((s) => s.dms);
  const resolveDm = useHayya((s) => s.resolveDmReport);
  const chat = useHayya((s) => s.chat);
  const allEvents = useHayya((s) => s.events);
  const reports = useHayya((s) => s.reports);
  const moderateSighting = useHayya((s) => s.moderateSighting);
  const verifySighting = useHayya((s) => s.verifySighting);
  const moderateEvent = useHayya((s) => s.moderateEvent);
  const moderateListing = useHayya((s) => s.moderateListing);
  const resolveChat = useHayya((s) => s.resolveChatReport);
  const resolveReport = useHayya((s) => s.resolveReport);
  const [rejecting, setRejecting] = useState<Sighting | null>(null);

  const pendingSightings = useMemo(() => sightings.filter((s) => s.status === "Pending review"), [sightings]);
  const verifiable = useMemo(() => sightings.filter((s) => s.status === "Approved" && s.trust !== "Officially verified").slice(0, 4), [sightings]);
  const pendingEvents = useMemo(() => events.filter((e) => e.status === "Pending review"), [events]);
  const pendingListings = listings.filter((l) => l.status === "Pending review");
  const openChat = [...chatReports, ...dmReports].filter((r) => r.status === "Open");
  const openReports = reports.filter((r) => r.status === "Open");

  return (
    <div className={pageClass}>
      <RoleHint role="admin" message="View only" />
      <PageHeader title={tx("Moderation")} description={tx("What needs a decision, what's in progress, and what was decided.")} />
      <ModNav />
      <ModOverview />

      <div className="mt-10 rounded-2xl bg-sand-50 p-4 sm:p-5">
        <h2 className="type-section">{tx("Demo world on this device")}</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] text-ink-3">{tx("Sightings, events, listings, chats, Sharing Circle and Ghaf memories from the demo personas. These decisions are saved with the demo world, not on the server.")}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label={tx("Sightings")} value={pendingSightings.length} hint={tx("awaiting review")} icon={<Camera className="h-4 w-4" />} />
          <Stat label={tx("Events")} value={pendingEvents.length} hint={tx("awaiting review")} icon={<CalendarClock className="h-4 w-4" />} />
          <Stat label={tx("Listings")} value={pendingListings.length} hint={tx("new businesses")} icon={<Store className="h-4 w-4" />} />
          <Stat label={tx("Chat reports")} value={openChat.length} hint={tx("open")} icon={<MessageSquareWarning className="h-4 w-4" />} />
          <Stat label={tx("Reports")} value={openReports.length} hint="open" icon={<Flag className="h-4 w-4" />} />
        </div>
        <nav className="no-scrollbar mt-4 flex gap-1 overflow-x-auto" aria-label={tx("Demo moderation sections")}>
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink">
              {tx(label)}
            </a>
          ))}
        </nav>
      </div>

      <OrganiserRequests />

      {/* Sightings */}
      <section id="sightings" className="mt-6 scroll-mt-32">
        <SectionHeader title={tx("Community sightings")} />
        <div className="grid gap-4 lg:grid-cols-2">
          {pendingSightings.map((s) => {
            const by = userById(s.submittedBy);
            const ai = s.aiCheck;
            return (
              <article key={s.id} className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
                <div className="flex gap-4 p-4">
                  <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-sand-100">
                    <Photo src={s.image} alt={tx(s.title)} sizes="112px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge>{tx(s.category)}</Badge>
                      {s.precision === "approximate" && (
                        <Badge tone="saffron" icon={<MapPin className="h-3 w-3" />}>
                          {tx("Location blurred")}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 font-semibold leading-tight">{tx(s.title)}</p>
                    <p className="text-[12.5px] text-ink-3">
                      {by ? tx(by.name) : tx("Community member")} · {tx(s.area)} · {timeAgo(s.submittedAt)}
                    </p>
                    <p className="mt-1.5 line-clamp-3 text-[13.5px] text-ink-2">{tx(s.description)}</p>
                  </div>
                </div>
                {ai && (
                  <div className={cx("mx-4 rounded-2xl p-3 text-[13px]", ai.recommendation === "Approve" ? "bg-olive-50" : ai.recommendation === "Reject" ? "bg-red-50" : "bg-saffron-50")}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">
                        {tx("Assistant suggests:")} {tx(ai.recommendation)} <span className="font-normal text-ink-3">· {Math.round(ai.confidence * 100)}{tx("% confidence")}</span>
                      </p>
                      <AIBadge source={ai.source} />
                    </div>
                    <p className="mt-1 text-ink-2">{tx("Category looks like:")} {ai.suggestedCategory}</p>
                    {ai.flags.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5">
                        {ai.flags.map((f) => (
                          <li key={f} className="flex items-start gap-1.5">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-saffron-500" /> {tx(f)}
                          </li>
                        ))}
                      </ul>
                    )}
                    {ai.duplicateOf && (
                      <p className="mt-1">
                        {tx("Possible duplicate of")}{" "}
                        <Link href={`/map?sighting=${ai.duplicateOf}`} className="font-semibold underline">
                          {sightings.find((x) => x.id === ai.duplicateOf)?.title ?? "another sighting"}
                        </Link>
                      </p>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 p-4">
                  <Button
                    size="sm"
                    variant="olive"
                    icon={<Check className="h-4 w-4" />}
                    onClick={() => {
                      moderateSighting(s.id, "Approved");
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
              </article>
            );
          })}
        </div>
        {pendingSightings.length === 0 && <EmptyState icon={<Camera className="h-5 w-5" />} title={tx("All caught up")} />}

        {verifiable.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 text-[13px] font-semibold text-ink-2">{tx("Approved")}</p>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
              {verifiable.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 p-3">
                  <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{tx(s.title)}</p>
                  <TrustBadge trust={s.trust} />
                  <span className="text-[12px] text-ink-3">{s.confirmations} {tx("confirmations")}</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<BadgeCheck className="h-4 w-4" />}
                    onClick={() => {
                      verifySighting(s.id);
                      toast(tx("Marked as officially verified"), s.title);
                    }}
                  >
                    {tx("Verify")}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Events */}
      <section id="events" className="mt-12 scroll-mt-32">
        <SectionHeader title={tx("Events awaiting review")} />
        <div className="space-y-3">
          {pendingEvents.map((e) => {
            const org = userById(e.organiserId);
            return (
              <article key={e.id} className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 shadow-card sm:flex-row">
                <div className="relative h-32 shrink-0 overflow-hidden rounded-2xl sm:h-auto sm:w-40">
                  <Photo src={e.image} alt="" sizes="160px" />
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
                    {tx("Capacity")} {e.capacity} · {e.price ? aed(e.price) : tx("Free")} · {e.sponsors.length} {tx("confirmed partner")}{e.sponsors.length === 1 ? "" : "s"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="olive"
                      icon={<Check className="h-4 w-4" />}
                      onClick={() => {
                        moderateEvent(e.id, true);
                        toast(tx("Event approved and published"), e.title);
                      }}
                    >
                      {tx("Approve & publish")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<X className="h-4 w-4" />}
                      onClick={() => {
                        moderateEvent(e.id, false);
                        toast(tx("Sent back for changes"), tx("The organiser has been notified."), "info");
                      }}
                    >
                      {tx("Request changes")}
                    </Button>
                    <Link href={`/events/${e.id}`} className="self-center text-[13px] font-semibold text-terra-600 hover:underline">
                      {tx("Preview")}
                    </Link>
                    {/^u-/.test(e.organiserId) && (
                      <Link href={`/admin/chats?contact=${e.organiserId}&title=${encodeURIComponent(`${tx("About")}: ${e.title}`)}`} className="self-center text-[13px] font-semibold text-terra-600 hover:underline">
                        {tx("Contact organiser")}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          {pendingEvents.length === 0 && <EmptyState icon={<CalendarClock className="h-5 w-5" />} title={tx("No events waiting")} />}
        </div>
      </section>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        {/* Listings */}
        <section id="listings" className="scroll-mt-32">
          <SectionHeader title={tx("New business listings")} />
          <ul className="space-y-3">
            {listings.map((l) => (
              <li key={l.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{tx(l.businessName)}</p>
                  <StatusPill status={l.status} />
                </div>
                <p className="text-[12.5px] text-ink-3">
                  {tx(l.type)} · {tx(l.area)} · {tx(l.owner)} · {timeAgo(l.submittedAt)}
                </p>
                <p className="mt-1.5 text-[13.5px] text-ink-2">{tx(l.summary)}</p>
                <p className="mt-1 text-[12.5px] text-ink-3">{tx("Documents:")} {tx(l.documents)}</p>
                {l.status === "Pending review" && (
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="olive" onClick={() => { moderateListing(l.id, "Approved"); toast(tx("Listing approved"), l.businessName); }}>
                      {tx("Approve")}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { moderateListing(l.id, "Rejected"); toast(tx("Listing declined"), l.businessName, "info"); }}>
                      {tx("Decline")}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Event chat reports */}
        <section id="chat" className="scroll-mt-32">
          <SectionHeader title={tx("Reported chat messages")} />
          {chatReports.length === 0 && dmReports.length === 0 && <p className="rounded-2xl bg-paper p-4 text-[13.5px] text-ink-2">{tx("No reports")}</p>}
          <ul className="space-y-3">
            {chatReports.map((r) => {
              const m = chat.find((x) => x.id === r.messageId);
              const ev = allEvents.find((e) => e.id === r.eventId);
              return (
                <li key={r.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{tx(ev?.title ?? "Event chat")}</p>
                    <StatusPill status={r.status} />
                  </div>
                  <p className="mt-1.5 rounded-xl bg-sand-50 p-2.5 text-[13.5px]">“{m?.text ?? tx("(message no longer available)")}”</p>
                  <p className="mt-1 text-[12.5px] text-ink-3">
                    {tx("Reason:")} {r.reason} · {timeAgo(r.at)}
                  </p>
                  {r.status === "Open" && (
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="danger" onClick={() => { resolveChat(r.id, "Removed"); toast(tx("Message removed")); }}>
                        {tx("Remove message")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { resolveChat(r.id, "Dismissed"); toast(tx("Report dismissed"), undefined, "info"); }}>
                        {tx("Dismiss")}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
            {dmReports.map((r) => {
              const m = dms.find((x) => x.id === r.messageId);
              return (
                <li key={r.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{tx("Direct message")}</p>
                    <StatusPill status={r.status} />
                  </div>
                  <p className="mt-1.5 rounded-xl bg-sand-50 p-2.5 text-[13.5px]">“{m?.text ?? tx("(message no longer available)")}”</p>
                  <p className="mt-1 text-[12.5px] text-ink-3">
                    {tx("Reason:")} {r.reason} · {timeAgo(r.at)}
                  </p>
                  {r.status === "Open" && (
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="danger" onClick={() => { resolveDm(r.id, "Removed"); toast(tx("Message removed")); }}>
                        {tx("Remove message")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { resolveDm(r.id, "Dismissed"); toast(tx("Report dismissed"), undefined, "info"); }}>
                        {tx("Dismiss")}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Reports */}
      <section id="reports" className="mt-12 scroll-mt-32">
        <SectionHeader title={tx("Reported content")} />
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-4">
              <Flag className="h-4 w-4 shrink-0 text-terra-500" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">
                  {tx(r.targetKind)}: {tx(r.targetLabel)}
                </p>
                <p className="text-[12.5px] text-ink-2">
                  “{tx(r.reason)}” · {tx(userById(r.reportedBy)?.name ?? r.reportedBy)} · {timeAgo(r.at)}
                </p>
              </div>
              {r.status === "Open" ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => { resolveReport(r.id, "Resolved"); toast(tx("Report resolved")); }}>
                    {tx("Resolve")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { resolveReport(r.id, "Dismissed"); toast(tx("Report dismissed"), undefined, "info"); }}>
                    {tx("Dismiss")}
                  </Button>
                </div>
              ) : (
                <StatusPill status={r.status} />
              )}
            </li>
          ))}
        </ul>
      </section>

      <SharingModeration />
      <MemoryModeration />


      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title={tx("Reject sighting")}>
        {rejecting && (
          <RejectForm
            onSubmit={(reason) => {
              moderateSighting(rejecting.id, "Rejected", reason);
              setRejecting(null);
              toast(tx("Sighting rejected"), tx("The member has been told why."), "info");
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function RejectForm({ onSubmit }: { onSubmit: (reason: string) => void }) {
  const presets = ["Contains personal contact details", "Reveals a sensitive wildlife location", "Duplicate of an existing sighting", "Not relevant to the community map"];
  const [reason, setReason] = useState(presets[0]);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <button key={p} type="button" onClick={() => setReason(p)} className={cx("rounded-full border px-3 py-1.5 text-[13px]", reason === p ? "border-ink bg-ink text-white" : "border-line hover:bg-sand-50")}>
            {tx(p)}
          </button>
        ))}
      </div>
      <Textarea label={tx("Message to the member")} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      <div className="flex justify-end">
        <Button variant="danger" disabled={reason.trim().length < 5} onClick={() => onSubmit(reason.trim())}>
          {tx("Reject sighting")}
        </Button>
      </div>
    </div>
  );
}
