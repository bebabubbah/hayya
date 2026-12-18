"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, ClipboardCopy, ExternalLink, FileText, HandCoins, Mail, Plus, Save, Search, Sparkles, Trash2, X } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { useFundingDrafts, draftStatuses, type FundingDraft } from "@/store/fundingDrafts";
import { CHECKED, applicantLabel, approachSteps, documentChecklist, opportunities, oppById, themeLabel, type Applicant, type Opportunity, type Theme } from "@/data/funding";
import { assess, draftMessage, draftProposalDoc, mailtoLink, type Assessment, type DraftContext, type FundingInput, type Match } from "@/lib/funding";
import { lineTotal } from "@/lib/events/funding";
import { cx, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { Badge, Card, Chip, EmptyState, Tabs, pageClass, type Tone } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { useMe } from "@/components/shell/useMe";
import { useMyEvents } from "./OrganiseHub";
import { SectionTip } from "@/components/ui/SectionTip";

type Tab = "assistant" | "all" | "saved" | "how";
type Need = FundingInput["needs"][number];
const NEEDS: { id: Need; label: string }[] = [
  { id: "cash", label: "Money" },
  { id: "in-kind", label: "Items or services" },
  { id: "venue", label: "A venue" },
  { id: "volunteers", label: "Volunteers" },
  { id: "partnership", label: "A partner organisation" },
];
const APPLICANTS = Object.keys(applicantLabel) as Applicant[];

const statusTone: Record<Opportunity["status"], Tone> = { Open: "olive", Annual: "saffron", Closed: "red", Check: "neutral" };
const statusText: Record<Opportunity["status"], string> = { Open: "Open", Annual: "Yearly round", Closed: "Closed for now", Check: "Ask to confirm" };
const kindTone: Record<Opportunity["kind"], Tone> = { Funding: "terra", "Partner programme": "sage", "Company community programme": "night", Requirement: "saffron" };

export function FundingView() {
  const sp = useSearchParams();
  const router = useRouter();
  const rehydrated = useRehydrateDrafts();
  const me = useMe();
  const drafts = useFundingDrafts((s) => s.drafts);
  const mine = drafts.filter((d) => d.ownerId === me.id);
  const initialTab = (sp.get("tab") as Tab) ?? "assistant";
  const [tab, setTab] = useState<Tab>(["assistant", "all", "saved", "how"].includes(initialTab) ? initialTab : "assistant");
  // The event to start from becomes known once saved data has loaded; the assistant restarts with it then.
  const myEvents = useMyEvents();
  const eventReady = !!myEvents.find((e) => e.id === sp.get("event"));
  const [draftFor, setDraftFor] = useState<{ opp: Opportunity | null; ctx: DraftContext; kind: "message" | "proposal"; existing?: FundingDraft } | null>(null);

  const go = (t: Tab) => {
    setTab(t);
    router.replace(`/organise/funding${t === "assistant" ? "" : `?tab=${t}`}`, { scroll: false });
  };

  return (
    <div className={cx(pageClass, "max-w-5xl")}>
      <Link href="/organise" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {tx("Organise")}
      </Link>
      <div data-tour="funding" className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <h1 className="type-page">{tx("Funding and support")}</h1>
          <p className="mt-1.5 text-[15px] text-ink-2">{tx("Find who could support your event in Al Dhafra, check if you can apply, and get a request ready to send.")}</p>
        </div>
      </div>
      <p className="mt-3 flex max-w-3xl items-start gap-2 rounded-xl bg-sand-50 px-3 py-2 text-[12.5px] text-ink-2">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-saffron-500" />
        <span>{tx("Real organisations from their official websites, checked on {v0}. Hayya has no partnership with them and sends nothing for you. Always confirm details on the official site.", { v0: CHECKED })}</span>
      </p>

      <SectionTip id="funding" title="How this works" className="mt-4">
        Describe your event and how you could apply. Hayya lists who could help, says when you need a licensed partner, and drafts a message you send yourself.
      </SectionTip>
      <Tabs
        className="mt-6"
        value={tab}
        onChange={go}
        tabs={[
          { id: "assistant", label: "Assistant" },
          { id: "all", label: "All opportunities", count: opportunities.length },
          { id: "saved", label: "Saved requests", count: rehydrated ? mine.length : undefined },
          { id: "how", label: "How to ask" },
        ]}
      />

      <div className="mt-6">
        {tab === "assistant" && <AssistantPanel key={`${sp.get("event") ?? "idea"}:${eventReady ? 1 : 0}`} onDraft={(opp, ctx, kind) => setDraftFor({ opp, ctx, kind })} />}
        {tab === "all" && <Directory />}
        {tab === "saved" && <SavedList drafts={mine} onOpen={(d) => setDraftFor({ opp: d.oppId ? (oppById(d.oppId) ?? null) : null, ctx: emptyCtx(), kind: d.kind, existing: d })} />}
        {tab === "how" && <HowToAsk />}
      </div>

      {draftFor && <DraftModal {...draftFor} onClose={() => setDraftFor(null)} onSaved={() => go("saved")} />}
    </div>
  );
}

function useRehydrateDrafts() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    void Promise.resolve(useFundingDrafts.persist.rehydrate()).then(() => setDone(true));
  }, []);
  return done;
}

const emptyCtx = (): DraftContext => ({ senderName: "", senderRole: "", title: "", summary: "", audience: "", town: "", when: "", budget: [], ask: "" });

/* ─────────────── Assistant ─────────────── */

function AssistantPanel({ onDraft }: { onDraft: (opp: Opportunity | null, ctx: DraftContext, kind: "message" | "proposal") => void }) {
  const sp = useSearchParams();
  const me = useMe();
  const myEvents = useMyEvents();
  const budgetItems = useHayya((s) => s.budgetItems);
  const fromEvent = myEvents.find((e) => e.id === sp.get("event"));

  const [idea, setIdea] = useState(() => (fromEvent ? `${fromEvent.title}. ${fromEvent.summary}` : (sp.get("idea") ?? "")).slice(0, 400));
  const [applicant, setApplicant] = useState<Applicant[]>(["individual"]);
  const [needs, setNeeds] = useState<Need[]>(["cash"]);
  const [lines, setLines] = useState<{ item: string; amount: string }[]>(() =>
    fromEvent
      ? budgetItems.filter((b) => b.eventId === fromEvent.id).map((b) => ({ item: b.name, amount: String(lineTotal(b)) }))
      : [{ item: "", amount: "" }],
  );
  const commitments = useHayya((s) => s.commitments);
  const [secured, setSecured] = useState(() => {
    if (!fromEvent) return "";
    const confirmed = commitments.filter((c) => c.eventId === fromEvent.id && c.status === "Confirmed").reduce((n, c) => n + c.value, 0);
    return confirmed ? String(confirmed) : "";
  });
  const [result, setResult] = useState<Assessment | null>(null);
  const [tooShort, setTooShort] = useState(false);

  const budget = lines.map((l) => ({ item: l.item.trim(), amount: Number(l.amount) })).filter((l) => l.item && l.amount > 0);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const run = () => {
    if (idea.trim().length < 8) return setTooShort(true);
    setTooShort(false);
    setResult(assess({ idea, applicant: applicant.length ? applicant : ["individual"], budget, secured: Number(secured) || undefined, needs: needs.length ? needs : ["cash"] }));
    requestAnimationFrame(() => document.getElementById("funding-results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const ctxFor = (r: Assessment): DraftContext => ({
    senderName: me.name,
    senderRole: applicant.includes("school-university") ? "a student" : "",
    title: fromEvent?.title ?? r.plan.title,
    summary: fromEvent?.summary ?? r.plan.summary,
    audience: r.plan.audience,
    town: fromEvent?.area ?? r.plan.area ?? "Al Dhafra",
    when: fromEvent ? new Date(fromEvent.start).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "",
    budget,
    secured: Number(secured) || undefined,
    ask: askText(needs, r.gap),
  });

  return (
    <div className="grid gap-6">
      <Card className="p-4 sm:p-5">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <Textarea
            label="Your event idea"
            rows={3}
            maxLength={400}
            value={idea}
            onChange={(e) => {
              setIdea(e.target.value);
              if (tooShort) setTooShort(false);
            }}
            placeholder={`${tx("For example:")} ${tx("A football tournament for young people in Liwa, but I don't have enough money.")}`}
            error={tooShort ? "Write a few words about your idea first, or tap an example." : undefined}
          />
          {myEvents.length > 0 && !fromEvent && (
            <p className="-mt-3 text-[12.5px] text-ink-3">
              {tx("Or start from one of your events:")}{" "}
              {myEvents.slice(0, 3).map((e, i) => (
                <span key={e.id}>
                  {i > 0 && " · "}
                  <Link className="font-semibold text-ink-2 underline-offset-2 hover:underline" href={`/organise/funding?event=${e.id}`}>
                    {tx(e.title)}
                  </Link>
                </span>
              ))}
            </p>
          )}

          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">{tx("How could you apply?")}</legend>
            <div className="flex flex-wrap gap-2">
              {APPLICANTS.map((a) => (
                <Chip key={a} active={applicant.includes(a)} onClick={() => setApplicant(toggle(applicant, a))}>
                  {tx(applicantLabel[a])}
                </Chip>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">{tx("What do you need?")}</legend>
            <div className="flex flex-wrap gap-2">
              {NEEDS.map((n) => (
                <Chip key={n.id} active={needs.includes(n.id)} onClick={() => setNeeds(toggle(needs, n.id))}>
                  {tx(n.label)}
                </Chip>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-[13px] font-semibold">{tx("Your budget (optional)")}</legend>
            <p className="mb-2 text-[12.5px] text-ink-3">{tx("Only numbers you type here are used. Hayya never guesses prices.")}</p>
            <div className="grid gap-2">
              {lines.map((l, i) => (
                <div key={i} className="flex gap-2">
                  <input aria-label={tx("Item")} placeholder={tx("Item, e.g. pitch hire")} value={l.item} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))} className="h-10 min-w-0 flex-1 rounded-xl border border-line-strong bg-white px-3 text-sm" />
                  <input aria-label={tx("Amount in AED")} inputMode="numeric" placeholder="AED" value={l.amount} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, amount: e.target.value.replace(/[^\d]/g, "") } : x)))} className="h-10 w-28 rounded-xl border border-line-strong bg-white px-3 text-sm tabular-nums" />
                  <button type="button" aria-label={tx("Remove")} onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : [{ item: "", amount: "" }])} className="rounded-lg px-2 text-ink-3 hover:text-red-600">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" variant="ghost" icon={<Plus className="h-4 w-4" />} onClick={() => setLines([...lines, { item: "", amount: "" }])}>
                  {tx("Add a line")}
                </Button>
                <label className="flex items-center gap-2 text-[13px] text-ink-2">
                  {tx("Already secured (AED)")}
                  <input inputMode="numeric" value={secured} onChange={(e) => setSecured(e.target.value.replace(/[^\d]/g, ""))} className="h-9 w-24 rounded-xl border border-line-strong bg-white px-3 text-sm tabular-nums" />
                </label>
              </div>
            </div>
          </fieldset>

          <div>
            <Button type="submit" variant="dark" size="lg" icon={<Search className="h-4 w-4" />}>
              {tx("Find support")}
            </Button>
          </div>
        </form>
      </Card>

      {result && (
        <div id="funding-results" className="grid scroll-mt-20 gap-6">
          <Understanding r={result} />
          {result.requirements.length > 0 && (
            <section>
              <h2 className="mb-2 type-section">{tx("Before you start")}</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {result.requirements.map((o) => (
                  <OppCard key={o.id} opp={o} compact />
                ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="type-section">{tx("Who could support it")}</h2>
            <p className="mb-3 mt-1 text-[13px] text-ink-3">{tx("Best matches first. Money is rarely guaranteed: most support comes from a mix of sources.")}</p>
            {result.matches.length ? (
              <div className="grid gap-3">
                {result.matches.map((m, i) => (
                  <OppCard key={m.opp.id} opp={m.opp} match={m} highlight={i < 3} onDraft={(kind) => onDraft(m.opp, ctxFor(result), kind)} />
                ))}
              </div>
            ) : (
              <EmptyState icon={<HandCoins className="h-5 w-5" />} title={tx("No match for this idea yet")} body={tx("Try describing the event in a few more words.")} />
            )}
          </section>
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-sm text-ink-2">{tx("Want one proposal you can send to anyone, such as a local business?")}</p>
            <Button variant="secondary" icon={<FileText className="h-4 w-4" />} onClick={() => onDraft(null, ctxFor(result), "proposal")}>
              {tx("Write a general proposal")}
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}

function askText(needs: Need[], gap: number | null): string {
  const parts: string[] = [];
  if (needs.includes("cash")) parts.push(gap ? `a contribution of AED ${gap.toLocaleString("en-US")} towards the remaining costs` : "a financial contribution");
  if (needs.includes("in-kind")) parts.push("items or services for the day");
  if (needs.includes("venue")) parts.push("a venue");
  if (needs.includes("volunteers")) parts.push("volunteers");
  if (needs.includes("partnership")) parts.push("partnering with us on the event");
  return parts.join(", ");
}

function Understanding({ r }: { r: Assessment }) {
  const cells: [string, string][] = [
    ["Type of event", tx(r.plan.category)],
    ["Town", r.plan.area ? tx(r.plan.area) : tx("Not mentioned")],
    ["Who it's for", r.plan.audience],
    ["Budget", r.total ? `AED ${r.total.toLocaleString("en-US")}` : tx("Not given")],
  ];
  if (r.gap !== null) cells.push(["Still needed", `AED ${r.gap.toLocaleString("en-US")}`]);
  return (
    <Card className="p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-[15px] font-bold">
        <Sparkles className="h-4 w-4 text-terra-500" /> {tx("What Hayya understood")}
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {cells.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12px] text-ink-3">{tx(k)}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[12px] text-ink-3">{tx("Matched by rules written for Hayya, not by an AI model. Check it and change your idea if something is wrong.")}</p>
    </Card>
  );
}

/* ─────────────── Opportunity card ─────────────── */

function OppCard({ opp, match, highlight, compact, onDraft }: { opp: Opportunity; match?: Match; highlight?: boolean; compact?: boolean; onDraft?: (kind: "message" | "proposal") => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className={cx("p-4 sm:p-5", highlight && "ring-1 ring-terra-200")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold text-ink-3">{opp.org}</p>
          <h3 className="text-[16px] font-bold leading-snug">{opp.name}</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={kindTone[opp.kind]}>{tx(opp.kind)}</Badge>
          <Badge tone={statusTone[opp.status]}>{tx(statusText[opp.status])}</Badge>
        </div>
      </div>
      <p className="mt-2 text-sm text-ink-2">{opp.supports}</p>

      {match && (
        <ul className="mt-3 grid gap-1 text-[13px]">
          {match.reasons.map((r) => (
            <li key={r} className="flex gap-2 text-olive-600">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> <span>{r}</span>
            </li>
          ))}
          {match.blockers.map((b) => (
            <li key={b} className="flex gap-2 text-saffron-500">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> <span className="text-ink-2">{b}</span>
            </li>
          ))}
        </ul>
      )}
      {match && (
        <p className="mt-3 rounded-xl bg-sand-50 px-3 py-2 text-[13px]">
          <b>{tx("Next step")}:</b> {match.nextStep}
        </p>
      )}
      {opp.limits && !compact && <p className="mt-2 text-[12.5px] text-ink-2"><b>{tx("Published limits")}:</b> {opp.limits}</p>}

      {open && (
        <div className="mt-3 grid gap-3 border-t border-line pt-3 text-[13px] sm:grid-cols-2">
          <Detail title="Who can apply" items={opp.eligibility} />
          <Detail title="How to apply" items={opp.howToApply} ordered />
          <p className="text-ink-2"><b>{tx("If you're young and on your own")}:</b> {opp.youthRoute}</p>
          <p className="text-ink-2"><b>{tx("Where")}:</b> {opp.geography}</p>
          <p className="text-ink-3 sm:col-span-2">{opp.statusNote} {tx("Checked {v0}.", { v0: opp.checked })}</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {onDraft && opp.kind !== "Requirement" && (
          <>
            <Button size="sm" variant="dark" icon={<Mail className="h-4 w-4" />} onClick={() => onDraft("message")}>
              {tx("Draft a message")}
            </Button>
            <Button size="sm" variant="secondary" icon={<FileText className="h-4 w-4" />} onClick={() => onDraft("proposal")}>
              {tx("Full proposal")}
            </Button>
          </>
        )}
        <a href={opp.links[0].url} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold text-ink-2 hover:bg-sand-100 hover:text-ink">
          {tx("Official site")} <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="h-8 rounded-lg px-3 text-[13px] font-semibold text-ink-2 hover:bg-sand-100 hover:text-ink">
          {open ? tx("Less") : tx("Eligibility and how to apply")}
        </button>
      </div>
    </Card>
  );
}

function Detail({ title, items, ordered }: { title: string; items: string[]; ordered?: boolean }) {
  const L = ordered ? "ol" : "ul";
  return (
    <div>
      <p className="mb-1 font-semibold">{tx(title)}</p>
      <L className={cx("space-y-0.5 ps-5 text-ink-2", ordered ? "list-decimal" : "list-disc")}>
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </L>
    </div>
  );
}

/* ─────────────── Directory ─────────────── */

function Directory() {
  const [theme, setTheme] = useState<Theme | "all">("all");
  const [kind, setKind] = useState<Opportunity["kind"] | "all">("all");
  const [who, setWho] = useState<Applicant | "all">("all");
  const [dhafra, setDhafra] = useState(false);
  const list = useMemo(
    () =>
      opportunities.filter(
        (o) =>
          (theme === "all" || o.themes.includes(theme)) &&
          (kind === "all" || o.kind === kind) &&
          (who === "all" || o.applicants.includes(who)) &&
          (!dhafra || /al dhafra|madinat zayed/i.test(o.geography)),
      ),
    [theme, kind, who, dhafra],
  );
  const themes: Theme[] = ["sports", "culture", "youth", "education", "environment", "markets", "recreation", "tourism", "volunteering"];
  return (
    <div className="grid gap-4">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <Chip active={theme === "all"} onClick={() => setTheme("all")}>{tx("All")}</Chip>
        {themes.map((t) => (
          <Chip key={t} active={theme === t} onClick={() => setTheme(t)}>
            {tx(themeLabel[t])}
          </Chip>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Select label="Type" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="all">{tx("All types")}</option>
          {(["Funding", "Partner programme", "Company community programme", "Requirement"] as const).map((k) => (
            <option key={k} value={k}>{tx(k)}</option>
          ))}
        </Select>
        <Select label="I can apply" value={who} onChange={(e) => setWho(e.target.value as typeof who)}>
          <option value="all">{tx("Any way")}</option>
          {APPLICANTS.map((a) => (
            <option key={a} value={a}>{tx(applicantLabel[a])}</option>
          ))}
        </Select>
        <label className="flex items-center gap-2 self-end pb-2.5 text-sm font-semibold">
          <input type="checkbox" checked={dhafra} onChange={(e) => setDhafra(e.target.checked)} className="h-4 w-4 accent-terra-500" />
          {tx("Only Al Dhafra programmes")}
        </label>
      </div>
      <p className="text-[13px] text-ink-3">{tx("{v0} of {v1} shown", { v0: list.length, v1: opportunities.length })}</p>
      {list.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((o) => (
            <OppCard key={o.id} opp={o} />
          ))}
        </div>
      ) : (
        <EmptyState icon={<Search className="h-5 w-5" />} title={tx("Nothing matches these filters")} body={tx("Try fewer filters.")} />
      )}
    </div>
  );
}

/* ─────────────── Draft modal ─────────────── */

function DraftModal({ opp, ctx: initial, kind: initialKind, existing, onClose, onSaved }: { opp: Opportunity | null; ctx: DraftContext; kind: "message" | "proposal"; existing?: FundingDraft; onClose: () => void; onSaved: () => void }) {
  const me = useMe();
  const save = useFundingDrafts((s) => s.save);
  const [ctx, setCtx] = useState(initial);
  const [kind, setKind] = useState(initialKind);
  const build = (c: DraftContext, k: "message" | "proposal") => {
    if (k === "message" && opp) return draftMessage(opp, c);
    return { subject: `Proposal: ${c.title || "community event"}`, body: draftProposalDoc(opp, c) };
  };
  const [subject, setSubject] = useState(() => existing?.subject ?? build(initial, initialKind).subject);
  const [body, setBody] = useState(() => existing?.body ?? build(initial, initialKind).body);
  const set = (k: keyof DraftContext, v: string) => setCtx({ ...ctx, [k]: v });
  const rewrite = (k = kind) => {
    const d = build(ctx, k);
    setSubject(d.subject);
    setBody(d.body);
  };
  const orgName = opp?.org ?? existing?.orgName ?? tx("Any supporter");
  const contact = opp?.links[0];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${body}`);
      toast(tx("Copied"));
    } catch {
      toast(tx("Couldn't copy: select the text and copy it yourself"), undefined, "info");
    }
  };
  const doSave = () => {
    save({ id: existing?.id, ownerId: me.id, oppId: opp?.id ?? null, orgName, title: ctx.title || existing?.title || subject, kind, subject, body });
    toast(tx("Saved on this device"));
    onClose();
    onSaved();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={existing ? tx("Your request") : kind === "message" ? tx("Message to {v0}", { v0: orgName }) : tx("Proposal")}
      description={tx("Edit anything. Hayya doesn't send it: you send it yourself, through your email or the organisation's official channel.")}
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          <Button variant="dark" icon={<Save className="h-4 w-4" />} onClick={doSave}>
            {tx("Save")}
          </Button>
          <Button variant="secondary" icon={<ClipboardCopy className="h-4 w-4" />} onClick={copy}>
            {tx("Copy")}
          </Button>
          <a href={mailtoLink(subject, body)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold hover:bg-sand-50">
            <Mail className="h-4 w-4" /> {tx("Open in my email")}
          </a>
          {contact && (
            <a href={contact.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-ink-2 hover:bg-sand-100">
              {tx("Official contact")} <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        {!existing && (
          <div className="grid content-start gap-3">
            {opp && (
              <Tabs
                value={kind}
                onChange={(k) => {
                  setKind(k);
                  rewrite(k);
                }}
                tabs={[
                  { id: "message", label: "Short message" },
                  { id: "proposal", label: "Full proposal" },
                ]}
              />
            )}
            <Input label="Your name" value={ctx.senderName} onChange={(e) => set("senderName", e.target.value)} />
            <Input label="About you (optional)" placeholder={tx("e.g. a student at a university in Al Dhafra")} value={ctx.senderRole} onChange={(e) => set("senderRole", e.target.value)} />
            <Input label="Event name" value={ctx.title} onChange={(e) => set("title", e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Town" value={ctx.town} onChange={(e) => set("town", e.target.value)} />
              <Input label="Date" placeholder={tx("e.g. 10 January 2027")} value={ctx.when} onChange={(e) => set("when", e.target.value)} />
            </div>
            <Textarea label="Short description" rows={2} value={ctx.summary} onChange={(e) => set("summary", e.target.value)} />
            <Input label="Who it's for" value={ctx.audience} onChange={(e) => set("audience", e.target.value)} />
            <Input label="What you're asking for" value={ctx.ask} onChange={(e) => set("ask", e.target.value)} />
            <Button variant="soft" icon={<Sparkles className="h-4 w-4" />} onClick={() => rewrite()}>
              {tx("Rewrite with these details")}
            </Button>
          </div>
        )}
        <div className={cx("grid content-start gap-3", existing && "lg:col-span-2")}>
          <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Textarea label="Message" rows={18} value={body} onChange={(e) => setBody(e.target.value)} className="font-normal" />
          {/\[[a-z][^\]]*\]/i.test(body) && <p className="text-[12.5px] font-semibold text-saffron-500">{tx("Fill in the parts in [square brackets] before you send it.")}</p>}
        </div>
      </div>
    </Modal>
  );
}

/* ─────────────── Saved and guide ─────────────── */

function SavedList({ drafts, onOpen }: { drafts: FundingDraft[]; onOpen: (d: FundingDraft) => void }) {
  const setStatus = useFundingDrafts((s) => s.setStatus);
  const remove = useFundingDrafts((s) => s.remove);
  if (!drafts.length)
    return <EmptyState icon={<FileText className="h-5 w-5" />} title={tx("No saved requests yet")} body={tx("Use the assistant to draft a message, then save it here.")} />;
  return (
    <div className="grid gap-2">
      <p className="text-[12.5px] text-ink-3">{tx("Saved on this device only. Mark what you sent so you know who to follow up with.")}</p>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {drafts.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <button type="button" onClick={() => onOpen(d)} className="min-w-0 flex-1 text-start">
              <span className="block truncate font-semibold hover:underline">{d.subject}</span>
              <span className="block text-[12px] text-ink-3">
                {d.orgName} · {tx(d.kind === "message" ? "Message" : "Proposal")} · {tx("saved {v0}", { v0: timeAgo(d.updatedAt) })}
              </span>
            </button>
            <select aria-label={tx("Status")} value={d.status} onChange={(e) => setStatus(d.id, e.target.value as FundingDraft["status"])} className="h-8 rounded-lg border border-line-strong bg-white px-2 text-[13px]">
              {draftStatuses.map((s) => (
                <option key={s} value={s}>{tx(s)}</option>
              ))}
            </select>
            <button
              type="button"
              aria-label={tx("Delete")}
              onClick={() => {
                if (!confirm(tx("Delete this request? This can't be undone."))) return;
                remove(d.id);
              }}
              className="rounded-lg p-1.5 text-ink-3 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HowToAsk() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-5">
        <h2 className="mb-2 type-section">{tx("Documents to have ready")}</h2>
        <ul className="space-y-1.5 text-sm">
          {documentChecklist.map((d) => (
            <li key={d} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-olive-500" /> {tx(d)}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="p-5">
        <h2 className="mb-2 type-section">{tx("How to approach a sponsor")}</h2>
        <ol className="list-decimal space-y-1.5 ps-5 text-sm">
          {approachSteps.map((d) => (
            <li key={d}>{tx(d)}</li>
          ))}
        </ol>
      </Card>
      <Card className="p-5 md:col-span-2">
        <h2 className="mb-2 type-section">{tx("If you're under 18 or on your own")}</h2>
        <p className="text-sm text-ink-2">{tx("Most grants in Abu Dhabi go to licensed organisations. That doesn't stop you: ask your school, university, a sports club or a registered non-profit to apply with you, or to host the event. Youth councils and volunteering programmes can also back youth-led ideas without a licence.")}</p>
      </Card>
    </div>
  );
}
