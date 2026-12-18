"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CalendarX, Check, ExternalLink, FileText, Loader2, Megaphone, MessagesSquare, Pencil, Send, Sparkles, Star, HandCoins } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { userById } from "@/data/users";
import { businesses } from "@/data/businesses";
import { canManageEvent } from "@/lib/events/access";
import { eventToMatchInput } from "@/lib/organise";
import { generatePlan, matchBusinesses, type PlanInput } from "@/lib/ai/demo";
import { callAI } from "@/lib/ai/client";
import { DEMO_NOW, aed, cx, fmtDate, fmtDateLong, fmtRange, fmtTime } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { Card, EmptyState, Progress, Tabs, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { AIBadge, StatusPill } from "@/components/ui/trust";
import { Photo } from "@/components/ui/Photo";
import { toast } from "@/components/ui/Toast";
import type { EventPlan, HayyaEvent } from "@/lib/types";
import { useViewer } from "@/components/events/hooks";
import { PlanEditor } from "./PlanEditor";
import { PartnersPanel } from "./PartnersPanel";
import { BudgetPlanner, CommitmentsPanel, FundingSummaryCard, NoMoneyNote, RequestsPanel, budgetCats, peopleKinds, useFunding } from "./funding";
import { SectionTip } from "@/components/ui/SectionTip";

type Tab = "overview" | "people" | "updates" | "budget" | "partners" | "plan" | "feedback";

function planInputFor(event: HayyaEvent): PlanInput {
  const start = new Date(event.start);
  const hh = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Dubai" }).format(start);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(start);
  const matches = matchBusinesses(eventToMatchInput(event), businesses).slice(0, 4);
  return {
    eventId: event.id,
    title: event.title,
    category: event.category,
    description: event.description,
    audience: event.familyFriendly ? "Families and young people" : "Young people aged 16–30",
    date,
    startTime: hh,
    venue: event.venue,
    attendance: event.capacity,
    budget: 0,
    paid: event.price > 0,
    price: event.price,
    equipment: [],
    sponsorship: "",
    partnerNames: matches.map((m) => businesses.find((b) => b.id === m.businessId)!.name),
    outdoor: true,
  };
}

export function EventWorkspace() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const v = useViewer();
  const event = useHayya((s) => s.events.find((e) => e.id === id));
  const [tab, setTabState] = useState<Tab>((params.get("tab") as Tab) || "overview");
  const setTab = (t: Tab) => {
    setTabState(t);
    router.replace(`/organise/events/${id}?tab=${t}`, { scroll: false });
  };

  if (!event || !canManageEvent(v, event))
    return (
      <div className={pageClass}>
        <EmptyState
          icon={<CalendarX className="h-5 w-5" />}
          title={event ? tx("Only the organiser can manage this event") : tx("Event not found")}
          action={<LinkButton href="/organise/events">{tx("My events")}</LinkButton>}
        />
      </div>
    );

  return (
    <div className={pageClass}>
      <Link href="/organise/events" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {tx("My events")}
      </Link>
      <div className="mb-5 flex flex-wrap items-start gap-4">
        <div className="relative hidden h-20 w-28 shrink-0 overflow-hidden rounded-2xl sm:block">
          <Photo src={event.image} alt="" sizes="112px" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="type-page">{tx(event.title)}</h1>
            <StatusPill status={event.status} />
          </div>
          <p className="mt-1 text-sm text-ink-2">
            {fmtDateLong(event.start)} · {fmtRange(event.start, event.end).split(" · ").slice(-1)[0]} · {tx(event.venue)}, {tx(event.area)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/events/${event.id}`} variant="secondary" size="sm" icon={<ExternalLink className="h-4 w-4" />}>
            {tx("Event page")}
          </LinkButton>
          <LinkButton href={`/organise/new?edit=${event.id}`} variant="secondary" size="sm" icon={<Pencil className="h-4 w-4" />}>
            {tx("Edit details")}
          </LinkButton>
        </div>
      </div>

      <SectionTip id="workspace" title="Your event's workspace" className="mb-5">
        {"Each tab is one part of running the event: who's coming, updates to guests, the budget and support, partners, the plan and feedback afterwards."}
      </SectionTip>
      <div className="no-scrollbar -mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "overview", label: tx("Overview") },
            { id: "people", label: tx("Registrations") },
            { id: "updates", label: tx("Announcements") },
            { id: "budget", label: tx("Budget & support") },
            { id: "partners", label: tx("Partners") },
            { id: "plan", label: tx("Plan") },
            { id: "feedback", label: tx("Feedback") },
          ]}
        />
      </div>

      {tab === "overview" && <Overview event={event} go={setTab} />}
      {tab === "people" && <People event={event} />}
      {tab === "updates" && <Updates event={event} />}
      {tab === "budget" && (
        <div className="grid gap-8">
          <NoMoneyNote />
          <FundingSummaryCard eventId={event.id} />
          <BudgetPlanner eventId={event.id} canEdit />
          <RequestsPanel eventId={event.id} canEdit kinds={budgetCats} title="Resource requests" />
          <CommitmentsPanel eventId={event.id} canEdit />
          <div className="flex flex-wrap gap-2">
            <LinkButton href={`/organise/funding?event=${event.id}`} variant="primary" icon={<HandCoins className="h-4 w-4" />}>
              {tx("Find funding for this event")}
            </LinkButton>
            <LinkButton href={`/organise/events/${event.id}/proposal`} variant="dark" icon={<FileText className="h-4 w-4" />}>
              {tx("Write a sponsorship proposal")}
            </LinkButton>
            <LinkButton href="/organise/partners" variant="secondary">
              {tx("Find partners")}
            </LinkButton>
          </div>
        </div>
      )}
      {tab === "partners" && <PartnersPanel event={event} />}
      {tab === "plan" && <PlanTab event={event} />}
      {tab === "feedback" && <FeedbackTab event={event} />}
    </div>
  );
}

export function useAttention(event: HayyaEvent) {
  const regs = useHayya((s) => s.registrations);
  const collabs = useHayya((s) => s.collaborations);
  const { summary, commitments, requests } = useFunding(event.id);
  const feedback = useHayya((s) => s.feedback);
  return useMemo(() => {
    const items: { text: string; tab: Tab; tone: "red" | "saffron" | "neutral" }[] = [];
    if (event.status === "Rejected") items.push({ text: tx("Changes requested"), tab: "overview", tone: "red" });
    if (event.status === "Pending review") items.push({ text: tx("Waiting for review"), tab: "overview", tone: "neutral" });
    const waiting = regs.filter((r) => r.eventId === event.id && r.status === "Waitlist").length;
    if (waiting) items.push({ text: tx("{v0} person(s) on the waiting list.", { v0: waiting }), tab: "people", tone: "neutral" });
    const replies = collabs.filter((c) => c.eventId === event.id && ["Interested", "In discussion"].includes(c.status) && c.history.at(-1)?.side === "business");
    if (replies.length) items.push({ text: tx("{v0} business(es) replied to your proposal.", { v0: replies.length }), tab: "partners", tone: "saffron" });
    const pledged = commitments.filter((c) => c.status === "Pledged");
    if (pledged.length) items.push({ text: tx("{v0} pledge(s) to confirm with the supporter.", { v0: pledged.length }), tab: "budget", tone: "saffron" });
    const open = requests.filter((r) => r.status === "Open").length;
    if (open) items.push({ text: tx("{v0} request(s) still need support.", { v0: open }), tab: "budget", tone: "neutral" });
    if (summary.total > 0 && summary.gap > 0) items.push({ text: tx("Budget gap: {v0}.", { v0: aed(summary.gap) }), tab: "budget", tone: "neutral" });
    const fb = feedback.filter((f) => f.eventId === event.id).length;
    if (fb) items.push({ text: tx("{v0} feedback response(s).", { v0: fb }), tab: "feedback", tone: "neutral" });
    if (new Date(event.end) < DEMO_NOW && !event.outcome) items.push({ text: tx("Add an outcome note"), tab: "feedback", tone: "saffron" });
    return items;
  }, [event, regs, collabs, commitments, requests, summary, feedback]);
}

function Overview({ event, go }: { event: HayyaEvent; go: (t: Tab) => void }) {
  const regs = useHayya((s) => s.registrations);
  const collabs = useHayya((s) => s.collaborations);
  const attention = useAttention(event);
  const going = regs.filter((r) => r.eventId === event.id && r.status === "Going");
  const waiting = regs.filter((r) => r.eventId === event.id && r.status === "Waitlist").length;
  const attended = going.filter((r) => r.attended).length;
  const proposals = collabs.filter((c) => c.eventId === event.id && !["Suggested", "Saved", "Dismissed"].includes(c.status));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="grid gap-6">
        <div className="grid gap-3 sm:grid-cols-4">
          <Card className="p-4">
            <p className="text-[12px] font-semibold text-ink-3">{tx("RSVPs")}</p>
            <p className="font-display text-[26px] font-semibold tabular-nums">
              {event.registered}
              <span className="text-[15px] text-ink-3"> / {event.capacity}</span>
            </p>
            <Progress value={event.registered / event.capacity} tone="olive" label={tx("Capacity")} />
          </Card>
          <Card className="p-4">
            <p className="text-[12px] font-semibold text-ink-3">{tx("Waiting list")}</p>
            <p className="font-display text-[26px] font-semibold tabular-nums">{waiting}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[12px] font-semibold text-ink-3">{tx("Checked in")}</p>
            <p className="font-display text-[26px] font-semibold tabular-nums">{attended}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[12px] font-semibold text-ink-3">{tx("Proposals")}</p>
            <p className="font-display text-[26px] font-semibold tabular-nums">{proposals.length}</p>
            <p className="text-[12px] text-ink-3">{tx("{v0} accepted", { v0: proposals.filter((c) => c.status === "Accepted").length })}</p>
          </Card>
        </div>
        <FundingSummaryCard eventId={event.id} />
      </div>
      <aside>
        <h2 className="mb-3 font-display text-xl font-semibold">{tx("Needs attention")}</h2>
        {attention.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl bg-olive-50 px-4 py-3 text-sm text-olive-600">
            <Check className="h-4 w-4" /> {tx("All clear")}
          </p>
        ) : (
          <ul className="space-y-2">
            {attention.map((a, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => go(a.tab)}
                  className={cx("flex w-full items-start gap-2 rounded-2xl border px-3.5 py-3 text-start text-sm hover:shadow-card", a.tone === "red" ? "border-red-200 bg-red-50" : a.tone === "saffron" ? "border-saffron-100 bg-saffron-50" : "border-line bg-white")}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" /> {a.text}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}

function People({ event }: { event: HayyaEvent }) {
  const all = useHayya((s) => s.registrations);
  const setAttendance = useHayya((s) => s.setAttendance);
  const regs = useMemo(() => all.filter((r) => r.eventId === event.id && r.status !== "Cancelled").sort((a, b) => a.at.localeCompare(b.at)), [all, event.id]);
  const going = regs.filter((r) => r.status === "Going");
  const waiting = regs.filter((r) => r.status === "Waitlist");
  const untracked = Math.max(0, event.registered - going.length);

  const Row = ({ r }: { r: (typeof regs)[number] }) => {
    const u = userById(r.userId);
    return (
      <li className="flex items-center gap-3 px-4 py-2.5 text-sm">
        <span className="min-w-0 flex-1">
          <span className="font-semibold">{tx(u?.name ?? "Member")}</span>
          <span className="text-ink-3"> · {tx("registered {v0}", { v0: fmtDate(r.at) })}</span>
        </span>
        {r.status === "Going" && (
          <label className="flex items-center gap-1.5 text-[13px]">
            <input type="checkbox" className="h-4 w-4 accent-ink" checked={!!r.attended} onChange={(e) => setAttendance(r.id, e.target.checked)} />
            {tx("Attended")}
          </label>
        )}
      </li>
    );
  };

  return (
    <div className="grid gap-8">
      <section>
        <h3 className="mb-3 font-display text-xl font-semibold">{tx("Going ({v0})", { v0: going.length })}</h3>
        {untracked > 0 && <p className="mb-3 text-[12px] italic text-ink-3">{tx("+{v0} sample RSVP(s)", { v0: untracked })}</p>}
        {going.length ? <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{going.map((r) => <Row key={r.id} r={r} />)}</ul> : <p className="text-sm text-ink-3">{tx("No one yet")}</p>}
      </section>
      {(event.waitlist || waiting.length > 0) && (
        <section>
          <h3 className="mb-3 font-display text-xl font-semibold">{tx("Waiting list ({v0})", { v0: waiting.length })}</h3>
          {waiting.length ? <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{waiting.map((r) => <Row key={r.id} r={r} />)}</ul> : <p className="text-sm text-ink-3">{tx("Nobody waiting")}</p>}
        </section>
      )}
      <RequestsPanel eventId={event.id} canEdit kinds={peopleKinds} title="Volunteers and helpers" />
    </div>
  );
}

function Updates({ event }: { event: HayyaEvent }) {
  const all = useHayya((s) => s.announcements);
  const post = useHayya((s) => s.postAnnouncement);
  const chat = useHayya((s) => s.chat);
  const list = useMemo(() => all.filter((a) => a.eventId === event.id), [all, event.id]);
  const hidden = chat.filter((m) => m.eventId === event.id && m.hidden).length;
  const [text, setText] = useState("");
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <h3 className="mb-2 font-display text-xl font-semibold">{tx("Post an announcement")}</h3>
        <Textarea rows={3} value={text} maxLength={800} onChange={(e) => setText(e.target.value)} placeholder={tx("Write an update…")} />
        <Button
          className="mt-2"
          variant="dark"
          icon={<Megaphone className="h-4 w-4" />}
          disabled={!text.trim()}
          onClick={() => {
            if (post(event.id, text)) {
              setText("");
              toast(tx("Announcement posted"));
            }
          }}
        >
          {tx("Post to attendees")}
        </Button>
        <ul className="mt-6 space-y-2">
          {list.map((a) => (
            <li key={a.id} className="rounded-2xl border border-line bg-white px-4 py-3">
              <p className="text-[14.5px]">{a.text}</p>
              <p className="mt-1 text-[12px] text-ink-3">
                {fmtDateLong(a.at)} · {fmtTime(a.at)}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <Card className="h-fit p-4">
        <p className="font-semibold">{tx("Event chat")}</p>
        {hidden > 0 && <p className="mt-1 text-[12px] text-ink-3">{tx("{v0} message(s) hidden", { v0: hidden })}</p>}
        <LinkButton href={`/chats/${event.id}`} className="mt-3 w-full" variant="secondary" icon={<MessagesSquare className="h-4 w-4" />}>
          {tx("Open the chat")}
        </LinkButton>
      </Card>
    </div>
  );
}

function PlanTab({ event }: { event: HayyaEvent }) {
  const plan = useHayya((s) => s.plans[event.id]);
  const savePlan = useHayya((s) => s.savePlan);
  const [busy, setBusy] = useState(false);
  const generate = async () => {
    setBusy(true);
    const input = planInputFor(event);
    const res = await callAI<EventPlan>({ task: "plan", input }, () => generatePlan(input));
    // costs live in the budget planner, in the organiser's own figures
    savePlan({ ...res.data, budget: [], eventId: event.id, source: res.source });
    setBusy(false);
    toast(tx("Plan drafted"));
  };
  if (!plan)
    return (
      <EmptyState
        icon={<Sparkles className="h-5 w-5" />}
        title={tx("No plan yet")}
        action={
          <Button variant="dark" onClick={generate} disabled={busy} icon={busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}>
            {tx("Draft a plan")}
          </Button>
        }
      />
    );
  return (
    <div>
      <p className="mb-4 flex items-center gap-2 text-[13px] text-ink-2">
        <AIBadge source={plan.source === "live" ? "live" : "demo"} />
      </p>
      <PlanEditor plan={plan} onChange={savePlan} hideBudget />
    </div>
  );
}

function FeedbackTab({ event }: { event: HayyaEvent }) {
  const all = useHayya((s) => s.feedback);
  const setOutcome = useHayya((s) => s.setOutcome);
  const list = useMemo(() => all.filter((f) => f.eventId === event.id), [all, event.id]);
  const [text, setText] = useState(event.outcome ?? "");
  const avg = list.length ? list.reduce((n, f) => n + f.rating, 0) / list.length : 0;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h3 className="mb-1 font-display text-xl font-semibold">{tx("What attendees said")}</h3>
        <p className="mb-3 text-[13px] text-ink-2">{list.length ? tx("{v0}/5 · {v1} rating(s)", { v0: avg.toFixed(1), v1: list.length }) : tx("No feedback yet")}</p>
        <ul className="space-y-2">
          {list.map((f) => (
            <li key={f.id} className="rounded-2xl border border-line bg-white px-4 py-3">
              <p className="flex gap-0.5" aria-label={tx("{v0} out of 5", { v0: f.rating })}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={n <= f.rating ? "h-4 w-4 fill-saffron-400 text-saffron-500" : "h-4 w-4 text-line-strong"} />
                ))}
              </p>
              {f.text && <p className="mt-1 text-sm">{f.text}</p>}
              <p className="mt-1 text-[12px] text-ink-3">{fmtDate(f.at)}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-3 font-display text-xl font-semibold">{tx("How it went")}</h3>
        <Textarea rows={6} value={text} maxLength={1200} onChange={(e) => setText(e.target.value)} aria-label={tx("How it went")} />
        <Button
          className="mt-2"
          variant="dark"
          icon={<Send className="h-4 w-4" />}
          onClick={() => {
            setOutcome(event.id, text);
            toast(tx("Saved"));
          }}
        >
          {tx("Save note")}
        </Button>
      </section>
    </div>
  );
}
