"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, FileText, HandCoins, Handshake, MessageSquare, Plus, Printer, Search, Send, Star, Trash2, Undo2, X } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { businesses, businessById } from "@/data/businesses";
import { userById } from "@/data/users";
import { draftProposal } from "@/lib/ai/copilot";
import { canManageEvent, canViewProposal, isProposalOwner, isProposalRecipient } from "@/lib/events/access";
import { byCategory } from "@/lib/events/funding";
import { aed, cx, fmtDate, fmtDateLong, fmtRange, fmtTime } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { Button, LinkButton } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Badge, Card, Chip, EmptyState, pageClass } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/Modal";
import { DemoTag, StatusPill } from "@/components/ui/trust";
import { BizLogo } from "@/components/ui/Art";
import { toast } from "@/components/ui/Toast";
import type { Area, BusinessType, CollabType, Collaboration, HayyaEvent, SponsorOption, SponsorTier, SponsorshipProposal } from "@/lib/types";
import { useViewer } from "@/components/events/hooks";
import { useFunding } from "./funding";
import { useMyEvents } from "./OrganiseHub";

const tiers: SponsorTier[] = ["Main event supporter", "Community supporter", "In-kind supporter", "Venue partner", "Equipment partner"];
const collabTypes: CollabType[] = ["Financial sponsorship", "Food & beverage vendor", "Equipment provider", "Product partner", "Promotional partner", "Co-organiser", "Venue partner"];
const areas: Area[] = ["Madinat Zayed", "Liwa", "Mirfa", "Ruwais", "Ghayathi", "Sila", "Delma"];
const closed = ["Accepted", "Declined", "Withdrawn"];

// ── Partner directory ────────────────────────────────────────────────

export function PartnerDirectory() {
  const mine = useMyEvents();
  const upcoming = mine.filter((e) => e.status !== "Completed");
  const [q, setQ] = useState("");
  const [type, setType] = useState<BusinessType | "All">("All");
  const [area, setArea] = useState<Area | "All">("All");
  const [offer, setOffer] = useState<CollabType | "All">("All");
  const [pick, setPick] = useState<string | null>(null);
  const types = [...new Set(businesses.map((b) => b.type))];
  const list = businesses.filter(
    (b) =>
      (type === "All" || b.type === type) &&
      (area === "All" || b.area === area) &&
      (offer === "All" || b.collabTypes.includes(offer)) &&
      (!q.trim() || `${b.name} ${tx(b.name)} ${b.tagline} ${b.tags.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase())),
  );
  return (
    <div className={pageClass}>
      <Link href="/organise" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {tx("Organise")}
      </Link>
      <h1 className="flex items-baseline gap-2 font-display text-[30px] font-semibold tracking-tight">{tx("Partner directory")} <DemoTag label="Demo listings: fictional businesses for the prototype" /></h1>

      <div className="mt-5 grid gap-3 rounded-2xl border border-line bg-white p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative">
          <span className="sr-only">{tx("Search")}</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search")} className="h-11 w-full rounded-xl border border-line-strong ps-9 pe-3 text-sm" />
        </label>
        <Select aria-label={tx("Business type")} value={type} onChange={(e) => setType(e.target.value as BusinessType | "All")}>
          <option value="All">{tx("All types")}</option>
          {types.map((t) => (
            <option key={t} value={t}>{tx(t)}</option>
          ))}
        </Select>
        <Select aria-label={tx("Town")} value={area} onChange={(e) => setArea(e.target.value as Area | "All")}>
          <option value="All">{tx("All towns")}</option>
          {areas.map((a) => (
            <option key={a} value={a}>{tx(a)}</option>
          ))}
        </Select>
        <Select aria-label={tx("Kind of support")} value={offer} onChange={(e) => setOffer(e.target.value as CollabType | "All")}>
          <option value="All">{tx("Any kind of support")}</option>
          {collabTypes.map((t) => (
            <option key={t} value={t}>{tx(t)}</option>
          ))}
        </Select>
      </div>

      <p className="my-4 text-sm font-semibold text-ink-2">{tx("{v0} business(es)", { v0: list.length })}</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((b) => (
          <Card key={b.id} className="flex flex-col p-4">
            <div className="flex gap-3">
              <BizLogo business={b} className="h-14 w-14 text-[19px]" />
              <div className="min-w-0">
                <Link href={`/market/store/${b.id}`} className="font-semibold hover:underline">
                  {tx(b.name)}
                </Link>
                <p className="text-[12.5px] text-ink-3">
                  {tx(b.type)} · {tx(b.area)} · <Star className="inline h-3 w-3 fill-saffron-400 text-saffron-400" /> {b.rating}
                </p>
              </div>
            </div>
            <p className="mt-2 line-clamp-2 text-[13px] text-ink-2">{tx(b.tagline)}</p>
            <p className="mb-1 mt-3 text-[11.5px] font-semibold text-ink-3">{tx("Interested in")}</p>
            <div className="flex flex-wrap gap-1">
              {b.collabTypes.map((t) => (
                <Badge key={t}>{tx(t)}</Badge>
              ))}
            </div>
            <div className="mt-auto pt-4">
              <Button size="sm" variant="dark" icon={<FileText className="h-4 w-4" />} onClick={() => setPick(b.id)} disabled={!upcoming.length}>
                {tx("Write a proposal")}
              </Button>
              {!upcoming.length && <p className="mt-1 text-[11.5px] text-ink-3">{tx("Create an event first.")}</p>}
            </div>
          </Card>
        ))}
      </div>
      <PickEvent businessId={pick} events={upcoming} onClose={() => setPick(null)} />
    </div>
  );
}

function PickEvent({ businessId, events, onClose }: { businessId: string | null; events: HayyaEvent[]; onClose: () => void }) {
  const router = useRouter();
  const [ev, setEv] = useState("");
  const b = businessId ? businessById(businessId) : null;
  return (
    <Modal
      open={!!b}
      onClose={onClose}
      size="sm"
      title={tx("Proposal to {v0}", { v0: tx(b?.name ?? "") })}
      description={tx("Which event is it for?")}
      footer={
        <Button variant="dark" disabled={!(ev || events[0])} onClick={() => router.push(`/organise/events/${ev || events[0].id}/proposal?to=${businessId}`)}>
          {tx("Continue")}
        </Button>
      }
    >
      <Select aria-label={tx("Event")} value={ev || events[0]?.id} onChange={(e) => setEv(e.target.value)}>
        {events.map((e) => (
          <option key={e.id} value={e.id}>{tx(e.title)} · {fmtDate(e.start)}</option>
        ))}
      </Select>
    </Modal>
  );
}

// ── Proposal builder ─────────────────────────────────────────────────

export function ProposalBuilder() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const v = useViewer();
  const event = useHayya((s) => s.events.find((e) => e.id === id));
  const collabs = useHayya((s) => s.collaborations);
  const saveProposal = useHayya((s) => s.saveProposal);
  const sendProposal = useHayya((s) => s.sendProposal);
  const { summary, requests, budget } = useFunding(id);
  const existing = collabs.find((c) => c.id === sp.get("id"));
  const [to, setTo] = useState(existing?.businessId ?? sp.get("to") ?? "");
  const [type, setType] = useState<CollabType>(existing?.type ?? ((sp.get("type") as CollabType) || "Financial sponsorship"));
  const [message, setMessage] = useState(existing?.message ?? "");
  const [p, setP] = useState<SponsorshipProposal | null>(existing?.proposal ?? null);

  const organiser = event ? userById(event.organiserId) : undefined;
  const fresh = (): SponsorshipProposal => {
    const d = draftProposal({
      title: event!.title,
      summary: event!.summary,
      description: event!.description,
      audience: event!.familyFriendly ? "Families and young people in Al Dhafra" : "Young people in Al Dhafra",
      capacity: event!.capacity,
      organiserName: organiser?.name ?? "",
      gap: summary.gap,
      requests: requests.filter((r) => r.status !== "Secured"),
    });
    return { ...d, includeBudget: budget.length > 0, contact: tx("Reply through Hayya"), updatedAt: new Date().toISOString() };
  };
  if (!event || !canManageEvent(v, event))
    return (
      <div className={pageClass}>
        <EmptyState icon={<FileText className="h-5 w-5" />} title={tx("Only the organiser can write proposals for this event")} action={<LinkButton href="/organise">{tx("Organise")}</LinkButton>} />
      </div>
    );
  // until the organiser edits it, the proposal is a fresh draft from the event's data
  const cur = p ?? fresh();

  const locked = existing && !["Draft", "Suggested", "Saved"].includes(existing.status);
  const setOpt = (i: number, patch: Partial<SponsorOption>) => setP({ ...cur, options: cur.options.map((o, j) => (j === i ? { ...o, ...patch } : o)) });

  const save = (send: boolean) => {
    if (!to) return toast(tx("Choose who it's for"), undefined, "info");
    const cid = saveProposal({ id: existing?.id, eventId: event.id, businessId: to, type, message, proposal: cur });
    if (!cid) return toast(tx("Already sent"), undefined, "info");
    if (send) {
      sendProposal(cid);
      toast(tx("Proposal sent"));
      router.push(`/proposals/${cid}`);
    } else {
      toast(tx("Proposal saved as a draft"));
      router.replace(`/organise/events/${event.id}/proposal?id=${cid}`);
    }
  };

  return (
    <div className={cx(pageClass, "max-w-4xl")}>
      <Link href={`/organise/events/${event.id}?tab=budget`} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {tx(event.title)}
      </Link>
      <h1 className="font-display text-[28px] font-semibold tracking-tight">{tx("Sponsorship proposal")}</h1>
      {locked && <p className="mt-3 rounded-xl bg-saffron-50 px-3 py-2 text-sm">{tx("Already sent. Reply in its thread.")}</p>}

      <fieldset disabled={locked} className="mt-5 grid gap-4">
        <Card className="grid gap-3 p-5 sm:grid-cols-2">
          <Select label="To" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">{tx("Choose a business")}</option>
            {businesses.map((x) => (
              <option key={x.id} value={x.id}>{tx(x.name)} · {tx(x.area)}</option>
            ))}
          </Select>
          <Select label="Kind of collaboration" value={type} onChange={(e) => setType(e.target.value as CollabType)}>
            {collabTypes.map((t) => (
              <option key={t} value={t}>{tx(t)}</option>
            ))}
          </Select>
          <Textarea className="sm:col-span-2" label="Personal message" rows={3} maxLength={800} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={tx("Hello, I'm organising… I'd love your support because…")} />
        </Card>

        <Card className="grid gap-3 p-5">
          <h2 className="font-semibold">{tx("About the event")}</h2>
          <Textarea label="Purpose" rows={3} maxLength={800} value={cur.purpose} onChange={(e) => setP({ ...cur, purpose: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Who it's for" maxLength={140} value={cur.audience} onChange={(e) => setP({ ...cur, audience: e.target.value })} />
            <Input label="Expected attendance (estimate)" type="number" min={1} value={cur.expectedAttendance} onChange={(e) => setP({ ...cur, expectedAttendance: Math.max(1, Number(e.target.value)) })} />
          </div>
          <Textarea label="About the organiser" rows={2} maxLength={500} value={cur.organiserNote} onChange={(e) => setP({ ...cur, organiserNote: e.target.value })} />
          <Textarea label="What you're asking for" rows={2} maxLength={500} value={cur.requested} onChange={(e) => setP({ ...cur, requested: e.target.value })} />
        </Card>

        <Card className="grid gap-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{tx("Ways to support")}</h2>
            <Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setP({ ...cur, options: [...cur.options, { tier: "Community supporter", ask: "", value: 0, inKind: false, acknowledgement: "" }] })}>
              {tx("Add an option")}
            </Button>
          </div>
          {cur.options.map((o, i) => (
            <div key={i} className="grid gap-2 rounded-2xl border border-line p-3 sm:grid-cols-2">
              <Select aria-label={tx("Tier")} value={o.tier} onChange={(e) => setOpt(i, { tier: e.target.value as SponsorTier })}>
                {tiers.map((t) => (
                  <option key={t} value={t}>{tx(t)}</option>
                ))}
              </Select>
              <div className="flex gap-2">
                <Input aria-label={tx("Value (AED)")} type="number" min={0} value={o.value} onChange={(e) => setOpt(i, { value: Math.max(0, Number(e.target.value)) })} />
                <label className="flex shrink-0 items-center gap-1.5 text-[13px]">
                  <input type="checkbox" className="h-4 w-4 accent-ink" checked={o.inKind} onChange={(e) => setOpt(i, { inKind: e.target.checked })} /> {tx("In-kind")}
                </label>
                <Button variant="ghost" aria-label={tx("Remove")} onClick={() => setP({ ...cur, options: cur.options.filter((_, j) => j !== i) })} icon={<Trash2 className="h-4 w-4" />} />
              </div>
              <Input className="sm:col-span-2" aria-label={tx("What you ask for")} placeholder={tx("What you ask for")} value={o.ask} maxLength={200} onChange={(e) => setOpt(i, { ask: e.target.value })} />
              <Input className="sm:col-span-2" aria-label={tx("How you'll thank them")} placeholder={tx("How you'll thank them")} value={o.acknowledgement} maxLength={200} onChange={(e) => setOpt(i, { acknowledgement: e.target.value })} />
            </div>
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-ink" checked={cur.includeBudget} onChange={(e) => setP({ ...cur, includeBudget: e.target.checked })} /> {tx("Include a budget summary ({v0} total, {v1} still needed)", { v0: aed(summary.total), v1: aed(summary.gap) })}
          </label>
          <Input label="How to reach you" value={cur.contact} maxLength={140} onChange={(e) => setP({ ...cur, contact: e.target.value })} />
        </Card>
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <DemoTag label="First draft by local rules from your own data" />
        <div className="flex flex-wrap gap-2">
          {existing && (
            <LinkButton href={`/proposals/${existing.id}/print`} variant="ghost" icon={<Printer className="h-4 w-4" />}>
              {tx("Printable version")}
            </LinkButton>
          )}
          {!locked && (
            <>
              <Button variant="secondary" onClick={() => setP(fresh())}>
                {tx("Redraft from event data")}
              </Button>
              <Button variant="secondary" onClick={() => save(false)}>
                {tx("Save draft")}
              </Button>
              <Button variant="dark" icon={<Send className="h-4 w-4" />} onClick={() => save(true)} disabled={!to}>
                {tx("Send proposal")}
              </Button>
            </>
          )}
          {locked && existing && (
            <LinkButton href={`/proposals/${existing.id}`} variant="dark">
              {tx("Open thread")}
            </LinkButton>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Proposal document (both the thread and print view use it) ──────

const Sec = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <section className="break-inside-avoid border-t border-line py-4 first:border-0 first:pt-0">
    <h3 className="mb-1 text-[12px] font-bold uppercase tracking-[0.12em] text-ink-3">
      {n}. {tx(title)}
    </h3>
    {children}
  </section>
);

function ProposalDoc({ c, event }: { c: Collaboration; event: HayyaEvent }) {
  const p = c.proposal;
  const b = businessById(c.businessId);
  const { summary, budget } = useFunding(event.id);
  const organiser = userById(event.organiserId);
  if (!p)
    return (
      <div className="text-sm text-ink-2">
        <p className="font-semibold">{tx(c.type)}</p>
        {c.message && <p className="mt-1 whitespace-pre-wrap">{c.message}</p>}
      </div>
    );
  return (
    <article className="text-[14px] leading-relaxed">
      <header className="mb-4">
        <p className="text-[12px] text-ink-3">{tx("Proposal to {v0}", { v0: tx(b?.name ?? "") })} · {fmtDate(p.updatedAt)}</p>
        <h2 className="font-display text-[24px] font-semibold leading-tight">{tx(event.title)}</h2>
        <p className="text-ink-2">
          {fmtDateLong(event.start)} · {fmtRange(event.start, event.end).split(" · ").slice(-1)[0]} · {tx(event.venue)}, {tx(event.area)}
        </p>
      </header>
      {c.message && <p className="mb-4 whitespace-pre-wrap rounded-xl bg-sand-50 p-3">{c.message}</p>}
      <Sec n={1} title="Event overview">{tx(event.summary)}</Sec>
      <Sec n={2} title="Purpose">{p.purpose}</Sec>
      <Sec n={3} title="Who it's for">{p.audience}</Sec>
      <Sec n={4} title="Expected attendance">{tx("About {v0} people (organiser's estimate)", { v0: p.expectedAttendance })}</Sec>
      <Sec n={5} title="About the organiser">{p.organiserNote || tx(organiser?.name ?? "")}</Sec>
      <Sec n={6} title="What is requested">{p.requested}</Sec>
      <Sec n={7} title="Ways to support">
        <ul className="space-y-2">
          {p.options.map((o, i) => (
            <li key={i} className="rounded-xl border border-line p-3">
              <p className="font-semibold">
                {tx(o.tier)} {o.value > 0 && <span className="font-normal text-ink-2">· {o.inKind ? tx("in-kind, about {v0}", { v0: aed(o.value) }) : aed(o.value)}</span>}
              </p>
              {o.ask && <p>{o.ask}</p>}
              {o.acknowledgement && <p className="text-ink-2">{tx("In return:")} {o.acknowledgement}</p>}
            </li>
          ))}
        </ul>
      </Sec>
      <Sec n={8} title="Budget summary">
        {p.includeBudget && budget.length ? (
          <>
            <ul className="text-[13.5px]">
              {byCategory(budget).map((g) => (
                <li key={g.category} className="flex justify-between border-b border-dashed border-line py-1">
                  <span>{tx(g.category)}</span> <span className="tabular-nums">{aed(g.amount)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[13px]">{tx("Total {v0} · secured {v1} · still needed {v2}", { v0: aed(summary.total), v1: aed(summary.secured), v2: aed(summary.gap) })}</p>
            <p className="text-[12px] text-ink-3">{tx("Figures are the organiser's own estimates unless marked confirmed.")}</p>
          </>
        ) : (
          <p className="text-ink-3">{tx("Not included.")}</p>
        )}
      </Sec>
      <Sec n={9} title="Acknowledgement">{tx("Supporters are thanked as described above. No exposure, audience size or results are guaranteed.")}</Sec>
      <Sec n={10} title="Contact">{p.contact}</Sec>
    </article>
  );
}

export function ProposalPrint() {
  const { id } = useParams<{ id: string }>();
  const v = useViewer();
  const c = useHayya((s) => s.collaborations.find((x) => x.id === id));
  const event = useHayya((s) => s.events.find((e) => e.id === c?.eventId));
  if (!c || !event || !canViewProposal(v, c)) return <div className={pageClass}><EmptyState icon={<FileText className="h-5 w-5" />} title={tx("Proposal not available")} /></div>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 print:p-0">
      <div className="mb-4 flex justify-between print:hidden">
        <Link href={`/proposals/${c.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2">
          <ArrowLeft className="h-4 w-4" /> {tx("Back")}
        </Link>
        <Button variant="dark" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
          {tx("Print or save as PDF")}
        </Button>
      </div>
      <div className="rounded-2xl border border-line bg-white p-6 sm:p-10 print:border-0 print:p-0">
        <ProposalDoc c={c} event={event} />
        <p className="mt-6 border-t border-line pt-3 text-[11px] text-ink-3">{tx("Prepared with Hayya (prototype).")}</p>
      </div>
    </div>
  );
}

// ── Proposal thread (organiser and business) ─────────────────────────

export function ProposalThread() {
  const { id } = useParams<{ id: string }>();
  const v = useViewer();
  const c = useHayya((s) => s.collaborations.find((x) => x.id === id));
  const event = useHayya((s) => s.events.find((e) => e.id === c?.eventId));
  const commitments = useHayya((s) => s.commitments);
  const markViewed = useHayya((s) => s.markProposalViewed);
  const respond = useHayya((s) => s.respondToProposal);
  const message = useHayya((s) => s.proposalMessage);
  const offerSupport = useHayya((s) => s.offerSupport);
  const withdraw = useHayya((s) => s.withdrawProposal);
  const sendProposal = useHayya((s) => s.sendProposal);
  const setCommitment = useHayya((s) => s.setCommitmentStatus);
  const [text, setText] = useState("");
  const [offerOpen, setOfferOpen] = useState(false);
  const [offer, setOffer] = useState({ type: "In-kind" as "In-kind" | "Cash", description: "", value: 0 });
  const [answer, setAnswer] = useState<null | "accept" | "decline" | "interested">(null);
  const [note, setNote] = useState("");

  const allowed = !!c && canViewProposal(v, c);
  useEffect(() => {
    if (c && allowed && isProposalRecipient(v, c)) markViewed(c.id);
  }, [c, allowed, v, markViewed]);
  const offers = useMemo(() => commitments.filter((x) => x.collabId === id && x.status !== "Withdrawn"), [commitments, id]);

  if (!c || !event || !allowed)
    return (
      <div className={pageClass}>
        <EmptyState icon={<Handshake className="h-5 w-5" />} title={tx("Proposal not available")} />
      </div>
    );

  const b = businessById(c.businessId);
  const owner = isProposalOwner(v, c);
  const recipient = isProposalRecipient(v, c);
  const isClosed = closed.includes(c.status);

  return (
    <div className={cx(pageClass, "max-w-5xl")}>
      <Link href={owner ? `/organise/events/${event.id}?tab=partners` : "/business#requests"} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {owner ? tx(event.title) : tx("Seller studio")}
      </Link>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <h1 className="font-display text-[26px] font-semibold tracking-tight">{owner ? tx("Proposal to {v0}", { v0: tx(b?.name ?? "") }) : tx("Proposal from {v0}", { v0: tx(userById(c.organiserId)?.name ?? "an organiser") })}</h1>
        <StatusPill status={c.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="p-5 sm:p-6">
          <ProposalDoc c={c} event={event} />
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <LinkButton href={`/proposals/${c.id}/print`} size="sm" variant="secondary" icon={<Printer className="h-4 w-4" />}>
              {tx("Printable version")}
            </LinkButton>
            {owner && ["Draft", "Saved", "Suggested"].includes(c.status) && (
              <>
                <LinkButton href={`/organise/events/${event.id}/proposal?id=${c.id}`} size="sm" variant="secondary">
                  {tx("Edit")}
                </LinkButton>
                <Button size="sm" variant="dark" icon={<Send className="h-4 w-4" />} onClick={() => sendProposal(c.id)}>
                  {tx("Send proposal")}
                </Button>
              </>
            )}
            {owner && !isClosed && !["Draft", "Saved", "Suggested"].includes(c.status) && (
              <Button size="sm" variant="ghost" icon={<Undo2 className="h-4 w-4" />} onClick={() => confirm(tx("Withdraw this proposal? The business will see it as withdrawn.")) && withdraw(c.id)}>
                {tx("Withdraw")}
              </Button>
            )}
          </div>
        </Card>

        <aside className="grid h-fit gap-4">
          {offers.length > 0 && (
            <Card className="p-4">
              <h2 className="mb-2 flex items-center gap-1.5 font-semibold">
                <HandCoins className="h-4 w-4" /> {tx("Support offered")}
              </h2>
              <ul className="space-y-2 text-sm">
                {offers.map((o) => (
                  <li key={o.id} className="rounded-xl bg-sand-50 p-2.5">
                    <p>
                      {tx(o.description)} {o.value > 0 && <span className="text-ink-3">· {aed(o.value)}</span>}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <Badge tone={o.status === "Pledged" ? "saffron" : "olive"}>{tx(o.status)}</Badge>
                      {owner && o.status === "Pledged" && (
                        <Button size="sm" variant="secondary" icon={<Check className="h-3.5 w-3.5" />} onClick={() => setCommitment(o.id, "Confirmed")}>
                          {tx("Confirm")}
                        </Button>
                      )}
                      {recipient && o.status === "Pledged" && (
                        <button type="button" className="text-[12px] font-semibold text-ink-2 hover:text-red-700" onClick={() => setCommitment(o.id, "Withdrawn")}>
                          {tx("Withdraw offer")}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {recipient && !isClosed && (
            <Card className="grid gap-2 p-4">
              <h2 className="font-semibold">{tx("Your response")}</h2>
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" variant="olive" onClick={() => setAnswer("accept")}>{tx("Accept")}</Button>
                <Button size="sm" variant="secondary" onClick={() => setAnswer("interested")} disabled={c.status === "Interested"}>{tx("I'm interested")}</Button>
                <Button size="sm" variant="secondary" icon={<HandCoins className="h-4 w-4" />} onClick={() => setOfferOpen(true)}>{tx("Offer support")}</Button>
                <Button size="sm" variant="danger" icon={<X className="h-4 w-4" />} onClick={() => setAnswer("decline")}>{tx("Decline")}</Button>
              </div>
            </Card>
          )}

          <Card className="p-4">
            <h2 className="mb-2 flex items-center gap-1.5 font-semibold">
              <MessageSquare className="h-4 w-4" /> {tx("History")}
            </h2>
            <ol className="space-y-2">
              {c.history.map((h, i) => (
                <li key={i} className={cx("rounded-xl px-3 py-2 text-[13px]", h.kind === "message" ? (h.side === "business" ? "bg-sand-50" : "bg-olive-50") : "text-ink-2")}>
                  <p>
                    <span className="font-semibold">{tx(h.by)}</span>
                    {h.kind === "message" ? ": " : " · "}
                    {tx(h.text)}
                  </p>
                  <p className="text-[11px] text-ink-3">
                    {fmtDate(h.at)} {fmtTime(h.at)}
                  </p>
                </li>
              ))}
            </ol>
            {!isClosed && !["Draft", "Saved", "Suggested"].includes(c.status) && (
              <form
                className="mt-3 grid gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  message(c.id, text);
                  setText("");
                }}
              >
                <Textarea rows={2} value={text} maxLength={800} onChange={(e) => setText(e.target.value)} placeholder={recipient ? tx("Ask a question or suggest a change") : tx("Reply to the business")} aria-label={tx("Message")} />
                <Button type="submit" size="sm" variant="dark" disabled={!text.trim()} icon={<Send className="h-3.5 w-3.5" />}>
                  {tx("Send")}
                </Button>
              </form>
            )}
          </Card>
        </aside>
      </div>

      <Modal
        open={!!answer}
        onClose={() => setAnswer(null)}
        size="sm"
        title={answer === "accept" ? tx("Accept this proposal?") : answer === "decline" ? tx("Decline this proposal?") : tx("Tell the organiser you're interested")}
        footer={
          <Button
            variant={answer === "decline" ? "danger" : "dark"}
            onClick={() => {
              respond(c.id, answer!, note);
              setAnswer(null);
              setNote("");
              toast(tx("Response sent"));
            }}
          >
            {tx("Send")}
          </Button>
        }
      >
        <Textarea rows={3} value={note} maxLength={600} onChange={(e) => setNote(e.target.value)} placeholder={tx("Add a note (optional)")} aria-label={tx("Note")} />
      </Modal>

      <Modal
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        size="sm"
        title={tx("Offer support")}
        description={tx("No money moves through Hayya.")}
        footer={
          <Button
            variant="dark"
            disabled={!offer.description.trim()}
            onClick={() => {
              offerSupport(c.id, offer);
              setOfferOpen(false);
              setOffer({ type: "In-kind", description: "", value: 0 });
              toast(tx("Offer sent"));
            }}
          >
            {tx("Send offer")}
          </Button>
        }
      >
        <div className="grid gap-3">
          <div className="flex gap-2">
            {(["In-kind", "Cash"] as const).map((t) => (
              <Chip key={t} active={offer.type === t} onClick={() => setOffer({ ...offer, type: t })}>
                {tx(t)}
              </Chip>
            ))}
          </div>
          <Input label="What you can give" value={offer.description} maxLength={200} onChange={(e) => setOffer({ ...offer, description: e.target.value })} placeholder={tx("e.g. Coffee and dates for 80 guests")} />
          <Input label="Approximate value (AED, optional)" type="number" min={0} value={offer.value} onChange={(e) => setOffer({ ...offer, value: Math.max(0, Number(e.target.value)) })} />
        </div>
      </Modal>
    </div>
  );
}
