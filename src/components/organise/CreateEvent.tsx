"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CircleAlert, Info, MapPin, Plus, Save, Send, Sparkles, Trash2 } from "lucide-react";
import { currentUserId, uid, useHayya } from "@/store/useHayya";
import { userById } from "@/data/users";
import { places } from "@/data/places";
import { draftFromEvent } from "@/data/eventSupport";
import { areaCentres } from "@/store/eventsSlice";
import { categoryImage, createCategories, templates } from "@/lib/events/categories";
import { lineTotal } from "@/lib/events/funding";
import { DEMO_NOW, aed, cx, fmtDateLong, fmtRange } from "@/lib/format";
import { dubaiDay } from "@/lib/events/discover";
import { tx } from "@/lib/i18n";
import { Button, LinkButton } from "@/components/ui/Button";
import { Input, Select, Textarea, Toggle } from "@/components/ui/Field";
import { Badge, Card, pageClass } from "@/components/ui/primitives";
import { Photo } from "@/components/ui/Photo";
import { toast } from "@/components/ui/Toast";
import { DemoTag } from "@/components/ui/trust";
import { iconSvg } from "@/components/map/mapItems";
import { CalendarDays } from "lucide-react";
import type { Area, BudgetCategory, CollabNeed, DraftBudgetLine, DraftRequest, EventDraft, EventDraftForm, EventFormat, SupportKind } from "@/lib/types";
import { OrganiserCard } from "@/components/profile/OrganiserCard";
import { canSubmitEvent } from "@/lib/events/access";

const LeafletMap = dynamic(() => import("@/components/map/LeafletMap"), { ssr: false, loading: () => <div className="h-full w-full skeleton" /> });

const STEPS = ["Basics", "Date & location", "Attendance", "People", "Budget & funding", "Review"] as const;
const areas: Area[] = ["Madinat Zayed", "Liwa", "Mirfa", "Ruwais", "Ghayathi", "Sila", "Delma"];
const languages = ["Arabic and English", "Arabic", "English"];
const needsList: CollabNeed[] = ["Volunteers", "Vendors", "Sponsors", "Workshop hosts", "Speakers", "Equipment", "Community partners"];
const budgetCats: BudgetCategory[] = ["Venue", "Equipment", "Materials", "Food and refreshments", "Transportation", "Marketing and printing", "Decorations", "Permits and requirements", "Accessibility", "Other"];
const accessOptions = ["Step-free access", "Seating available", "Shaded area", "Women's area", "Prayer space nearby", "Arabic and English signage", "Quiet space"];
const coverChoices = ["/images/heritage.jpg", "/images/workshop.jpg", "/images/dunes.jpg", "/images/souq.jpg", "/images/cleanup.jpg", "/images/exhibition.jpg", "/images/nightmarket.jpg", "/images/football.jpg", "/images/milkyway.jpg", "/images/camping.jpg", "/images/sadu.jpg", "/images/ghaf.jpg"];

export function blankForm(organiserName: string): EventDraftForm {
  const day = dubaiDay(new Date(DEMO_NOW.getTime() + 14 * 86400e3));
  return {
    title: "",
    summary: "",
    description: "",
    category: "Community",
    image: categoryImage.Community,
    language: "Arabic and English",
    organiserName,
    organiserNote: "",
    date: day,
    start: "17:00",
    end: "20:00",
    format: "In person",
    venue: "",
    placeId: "",
    area: "Madinat Zayed",
    coords: null,
    onlineLink: "",
    capacity: 40,
    price: 0,
    rsvpRequired: true,
    waitlist: true,
    registrationCloses: "",
    requirements: "",
    familyFriendly: true,
    accessibility: [],
    needs: [],
    needsNote: "",
    budget: [],
    requests: [],
  };
}

type Errors = Partial<Record<keyof EventDraftForm, string>>;

export function validate(f: EventDraftForm, step: number): Errors {
  const e: Errors = {};
  const today = dubaiDay(DEMO_NOW);
  if (step === 0) {
    if (f.title.trim().length < 4) e.title = "Give your event a title (at least 4 characters).";
    if (f.summary.trim().length < 10) e.summary = "Add a one-line description (at least 10 characters).";
  }
  if (step === 1) {
    if (!f.date || f.date < today) e.date = "Choose a date from today onwards.";
    if (!f.start || !f.end || f.end <= f.start) e.end = "The end time must be after the start time.";
    if (f.format !== "Online") {
      if (!f.venue.trim()) e.venue = "Add the venue name.";
      if (!f.coords) e.coords = "Place a pin on the map, or choose a known place.";
    }
  }
  if (step === 2) {
    if (!(f.capacity >= 1)) e.capacity = "Set how many people can come.";
    if (f.price < 0) e.price = "The price can't be negative.";
    if (f.registrationCloses && f.registrationCloses > f.date) e.registrationCloses = "Registration must close on or before the event date.";
  }
  return e;
}

export function CreateEvent() {
  const sp = useSearchParams();
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const me = currentUserId(role, accountId);
  const persona = userById(me);
  const drafts = useHayya((s) => s.drafts);
  const events = useHayya((s) => s.events);
  const saveDraft = useHayya((s) => s.saveDraft);
  const publishDraft = useHayya((s) => s.publishDraft);
  const deleteDraft = useHayya((s) => s.deleteDraft);

  // Work out which draft this page edits, once per URL.
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState<string | null>(null);
  const key = sp.toString();
  const loaded = useRef<string | null>(null);

  useEffect(() => {
    if (loaded.current === `${key}|${me}`) return;
    const did = sp.get("draft");
    const editId = sp.get("edit");
    const tpl = sp.get("template");
    let d: EventDraft | undefined = did ? drafts.find((x) => x.id === did && x.ownerId === me) : undefined;
    if (!d && editId) {
      const ev = events.find((x) => x.id === editId);
      if (ev && (ev.organiserId === me || role === "admin")) {
        d = drafts.find((x) => x.eventId === editId && x.ownerId === me) ?? { ...draftFromEvent(ev, me, 0), id: uid("dr") };
        d.form.organiserName ||= persona?.name ?? "";
      }
    }
    if (!d && (did || editId)) {
      // the hydrated store may not be ready on the first pass
      if (!useHayya.persist.hasHydrated()) return;
    }
    if (!d) {
      const form = blankForm(persona?.name ?? "");
      const t = templates.find((x) => x.id === tpl);
      if (t) Object.assign(form, { category: t.category, image: categoryImage[t.category], needs: t.needs, familyFriendly: t.familyFriendly, template: t.id });
      // from the idea box or a community idea
      const idea = sp.get("idea")?.trim().slice(0, 800);
      if (idea) Object.assign(form, { title: (sp.get("title") ?? idea).trim().slice(0, 80), description: idea });
      d = { id: uid("dr"), ownerId: me, step: 0, updatedAt: new Date().toISOString(), form };
    }
    loaded.current = `${key}|${me}`;
    setDraft(d);
    setErrors({});
  }, [key, me, drafts, events, role, persona, sp]);

  const stored = !!draft && drafts.some((d) => d.id === draft.id);

  // Autosave once the draft has a title, so leaving the page never loses work.
  useEffect(() => {
    if (!draft || draft.form.title.trim().length < 2) return;
    const t = setTimeout(() => {
      if (saveDraft(draft)) setSaved(new Date().toISOString());
    }, 600);
    return () => clearTimeout(t);
  }, [draft, saveDraft]);

  if (!draft) return <div className={pageClass}><div className="h-96 rounded-3xl skeleton" /></div>;

  const f = draft.form;
  const step = draft.step;
  const editing = !!draft.eventId;
  // members plan and save drafts; submitting a new event needs a moderator-approved organiser
  const blocked = !editing && !canSubmitEvent({ userId: me, role });
  const set = (patch: Partial<EventDraftForm>) => {
    setDraft((d) => (d ? { ...d, form: { ...d.form, ...patch } } : d));
    // an error goes away as soon as the person edits that field
    const touched = Object.keys(patch).filter((k) => k in errors);
    if (touched.length) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !touched.includes(k))) as Errors);
  };
  const go = (n: number) => {
    if (n > step) {
      for (let i = step; i < n; i++) {
        const errs = validate(f, i);
        if (Object.keys(errs).length) {
          setErrors(errs);
          setDraft((d) => (d ? { ...d, step: i } : d));
          return;
        }
      }
    }
    setErrors({});
    setDraft((d) => (d ? { ...d, step: n } : d));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const firstInvalid = [0, 1, 2].find((i) => Object.keys(validate(f, i)).length > 0);

  const submit = () => {
    if (firstInvalid !== undefined) return go(firstInvalid);
    saveDraft(draft);
    const id = publishDraft(draft.id);
    if (!id) return toast(tx("Couldn't save the event"), undefined, "info");
    const ev = useHayya.getState().events.find((e) => e.id === id);
    toast(
      editing ? tx("Changes saved") : ev?.status === "Published" ? tx("Event published") : tx("Submitted for review"),
      undefined,
    );
    router.push(`/organise/events/${id}`);
  };

  return (
    <div className={cx(pageClass, "max-w-4xl")}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href="/organise" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> {tx("Organise")}
        </Link>
        <p className="text-[12.5px] text-ink-3" aria-live="polite">
          {saved || stored ? <span className="inline-flex items-center gap-1"><Check className="h-3.5 w-3.5 text-olive-600" /> {tx("Draft saved")}</span> : null}
        </p>
      </div>
      <h1 className="type-page">{editing ? tx("Edit event") : tx("Create an event")}</h1>
      {f.template && !editing && <p className="mt-1 text-sm text-ink-2">{tx("Template: {v0}", { v0: tx(templates.find((t) => t.id === f.template)?.title ?? "") })}</p>}

      {blocked && <OrganiserCard compact className="mt-4" />}

      {/* Progress */}
      <ol className="no-scrollbar -mx-4 mt-5 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label={tx("Steps")}>
        {STEPS.map((label, i) => (
          <li key={label} className="min-w-[96px] flex-1">
            <button type="button" onClick={() => go(i)} aria-current={i === step ? "step" : undefined} className="w-full text-start">
              <span className={cx("block h-1.5 rounded-full", i < step ? "bg-olive-500" : i === step ? "bg-ink" : "bg-sand-200")} />
              <span className={cx("mt-1.5 block text-[12px] font-semibold", i === step ? "text-ink" : "text-ink-3")}>
                {i + 1}. {tx(label)}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <Card className="mt-6 p-5 sm:p-7">
        {step === 0 && <Basics f={f} set={set} errors={errors} />}
        {step === 1 && <WhenWhere f={f} set={set} errors={errors} />}
        {step === 2 && <Attendance f={f} set={set} errors={errors} />}
        {step === 3 && <People f={f} set={set} editing={editing} eventId={draft.eventId} />}
        {step === 4 && <Budget f={f} set={set} editing={editing} eventId={draft.eventId} />}
        {step === 5 && <Review f={f} goTo={go} invalid={firstInvalid} />}
      </Card>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {step > 0 && (
            <Button variant="secondary" onClick={() => go(step - 1)} icon={<ArrowLeft className="h-4 w-4" />}>
              {tx("Back")}
            </Button>
          )}
          {stored && !editing && (
            <Button
              variant="ghost"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                if (!confirm(tx("Delete this draft? This can't be undone."))) return;
                deleteDraft(draft.id);
                toast(tx("Draft deleted"), undefined, "info");
                router.push("/organise");
              }}
            >
              {tx("Delete draft")}
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            icon={<Save className="h-4 w-4" />}
            disabled={f.title.trim().length < 2}
            onClick={() => {
              if (saveDraft(draft)) {
                setSaved(new Date().toISOString());
                toast(tx("Draft saved"));
              }
            }}
          >
            {tx("Save draft")}
          </Button>
          {step < STEPS.length - 1 ? (
            <Button variant="dark" onClick={() => go(step + 1)} iconRight={<ArrowRight className="h-4 w-4" />}>
              {tx("Next")}
            </Button>
          ) : (
            <Button variant="dark" onClick={submit} disabled={blocked} title={blocked ? tx("Only approved organisers can submit events") : undefined} icon={<Send className="h-4 w-4" />}>
              {editing ? tx("Save changes") : role === "admin" ? tx("Publish") : tx("Submit for review")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

type StepProps = { f: EventDraftForm; set: (p: Partial<EventDraftForm>) => void; errors: Errors };

function StepTitle({ title }: { title: string }) {
  return (
    <div className="mb-5">
      <h2 className="font-display text-[22px] font-semibold">{tx(title)}</h2>
    </div>
  );
}

function Basics({ f, set, errors }: StepProps) {
  return (
    <div className="grid gap-4">
      <StepTitle title="The basics" />
      <Input label="Event title" value={f.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} error={errors.title} placeholder={tx("e.g. Traditional cooking workshop")} />
      <Input label="Short description" value={f.summary} maxLength={140} onChange={(e) => set({ summary: e.target.value })} error={errors.summary} />
      <Textarea label="Full description" rows={5} value={f.description} maxLength={2000} onChange={(e) => set({ description: e.target.value })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Category" value={f.category} onChange={(e) => { const c = e.target.value as EventDraftForm["category"]; set({ category: c, image: coverChoices.includes(f.image) && f.image !== categoryImage[f.category] ? f.image : categoryImage[c] }); }}>
          {createCategories.map((c) => (
            <option key={c} value={c}>{tx(c)}</option>
          ))}
        </Select>
        <Select label="Language" value={f.language} onChange={(e) => set({ language: e.target.value })}>
          {languages.map((l) => (
            <option key={l} value={l}>{tx(l)}</option>
          ))}
        </Select>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold">{tx("Cover image")}</legend>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {[...new Set([categoryImage[f.category], ...coverChoices])].map((src) => (
            <button key={src} type="button" onClick={() => set({ image: src })} aria-pressed={f.image === src} className={cx("relative aspect-[4/3] overflow-hidden rounded-xl ring-offset-2", f.image === src && "ring-2 ring-ink")}>
              <Photo src={src} alt="" sizes="120px" />
              {f.image === src && <Check className="absolute end-1 top-1 h-5 w-5 rounded-full bg-ink p-0.5 text-ivory" />}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Organiser name shown on the event" value={f.organiserName} maxLength={60} onChange={(e) => set({ organiserName: e.target.value })} />
        <Input label="Who is the event for?" value={f.audience ?? ""} maxLength={80} onChange={(e) => set({ audience: e.target.value })} placeholder={tx("e.g. Families, university students")} />
      </div>
    </div>
  );
}

function WhenWhere({ f, set, errors }: StepProps) {
  const known = useMemo(() => [...places].sort((a, b) => tx(a.name).localeCompare(tx(b.name))), []);
  const online = f.format === "Online";
  return (
    <div className="grid gap-4">
      <StepTitle title="Date and location" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Date" type="date" value={f.date} min={dubaiDay(DEMO_NOW)} onChange={(e) => set({ date: e.target.value })} error={errors.date} />
        <Input label="Starts" type="time" value={f.start} onChange={(e) => set({ start: e.target.value })} />
        <Input label="Ends" type="time" value={f.end} onChange={(e) => set({ end: e.target.value })} error={errors.end} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold">{tx("Format")}</legend>
        <div className="flex flex-wrap gap-2">
          {(["In person", "Online", "Hybrid"] as EventFormat[]).map((x) => (
            <button key={x} type="button" aria-pressed={f.format === x} onClick={() => set({ format: x })} className={cx("rounded-full border px-4 py-2 text-sm font-semibold", f.format === x ? "border-ink bg-ink text-ivory" : "border-line-strong bg-white")}>
              {tx(x)}
            </button>
          ))}
        </div>
      </fieldset>
      {f.format !== "In person" && (
        <Input label="Online link" value={f.onlineLink} maxLength={200} onChange={(e) => set({ onlineLink: e.target.value })} hint="Shown to people who RSVP." placeholder="https://" />
      )}
      {!online && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Choose a known place (optional)"
              value={f.placeId}
              onChange={(e) => {
                const p = places.find((x) => x.id === e.target.value);
                if (p) set({ placeId: p.id, venue: tx(p.name), coords: p.coords, area: p.area as Area });
                else set({ placeId: "" });
              }}
            >
              <option value="">{tx("Somewhere else")}</option>
              {known.map((p) => (
                <option key={p.id} value={p.id}>{tx(p.name)} · {tx(p.area)}</option>
              ))}
            </Select>
            <Select label="Town" value={f.area} onChange={(e) => set({ area: e.target.value as Area })}>
              {areas.map((a) => (
                <option key={a} value={a}>{tx(a)}</option>
              ))}
            </Select>
          </div>
          <Input label="Venue name" value={f.venue} maxLength={100} onChange={(e) => set({ venue: e.target.value, placeId: f.placeId && e.target.value !== f.venue ? "" : f.placeId })} error={errors.venue} />
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">{tx("Location on the map")}</p>
            <div className="h-[280px] overflow-hidden rounded-2xl border border-line">
              <LeafletMap
                className="h-full w-full"
                center={f.coords ?? areaCentres[f.area] ?? areaCentres["Madinat Zayed"]}
                zoom={f.coords ? 14 : 11}
                markers={f.coords ? [{ id: "pin", coords: f.coords, color: "#2b2420", svg: iconSvg(CalendarDays), label: f.venue || tx("Your event") }] : []}
                picked={f.coords}
                onPick={(c) => set({ coords: c, placeId: "" })}
                focus={{ key: `${f.area}|${f.placeId}`, to: f.coords ?? areaCentres[f.area] ?? areaCentres["Madinat Zayed"], zoom: f.coords ? 14 : 11 }}
              />
            </div>
            <p className={cx("mt-1.5 flex items-center gap-1.5 text-[12.5px]", errors.coords ? "font-medium text-red-700" : "text-ink-3")}>
              <MapPin className="h-3.5 w-3.5" /> {errors.coords ? tx(errors.coords) : f.coords ? tx("Pin placed. Tap the map to move it.") : tx("Tap the map where the event happens.")}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function Attendance({ f, set, errors }: StepProps) {
  return (
    <div className="grid gap-4">
      <StepTitle title="Attendance" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Maximum attendees" type="number" min={1} max={5000} value={f.capacity} onChange={(e) => set({ capacity: Number(e.target.value) })} error={errors.capacity} />
        <Input label="Ticket price (AED, 0 = free)" type="number" min={0} max={2000} value={f.price} onChange={(e) => set({ price: Math.max(0, Number(e.target.value)) })} error={errors.price} />
      </div>
      {f.price > 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-saffron-50 px-3 py-2 text-[13px] text-ink-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0" /> {tx("Collected at the event. Hayya takes no payments.")}
        </p>
      )}
      <Toggle checked={f.rsvpRequired} onChange={(v) => set({ rsvpRequired: v })} label={tx("Ask people to RSVP")} />
      <Toggle checked={f.waitlist} onChange={(v) => set({ waitlist: v })} label={tx("Waiting list when full")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Registration closes (optional)" type="date" value={f.registrationCloses} max={f.date} onChange={(e) => set({ registrationCloses: e.target.value })} error={errors.registrationCloses} />
        <Input label="Age or requirements (optional)" value={f.requirements} maxLength={160} onChange={(e) => set({ requirements: e.target.value })} placeholder={tx("e.g. Ages 16+, bring a water bottle")} />
      </div>
      <Toggle checked={f.familyFriendly} onChange={(v) => set({ familyFriendly: v })} label={tx("Family friendly")} />
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold">{tx("Accessibility")}</legend>
        <div className="flex flex-wrap gap-2">
          {accessOptions.map((a) => {
            const on = f.accessibility.includes(a);
            return (
              <button key={a} type="button" aria-pressed={on} onClick={() => set({ accessibility: on ? f.accessibility.filter((x) => x !== a) : [...f.accessibility, a] })} className={cx("rounded-full border px-3 py-1.5 text-[13px] font-semibold", on ? "border-olive-500 bg-olive-50 text-olive-600" : "border-line-strong bg-white text-ink-2")}>
                {on && <Check className="me-1 inline h-3.5 w-3.5" />}
                {tx(a)}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

function People({ f, set, editing, eventId }: { f: EventDraftForm; set: StepProps["set"]; editing: boolean; eventId?: string }) {
  const people = (f.requests ?? []).filter((r) => ["Volunteers", "Speakers", "Workshop instructors", "Professional services"].includes(r.kind));
  return (
    <div className="grid gap-4">
      <StepTitle title="People and partners" />
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold">{tx("I'm looking for")}</legend>
        <div className="flex flex-wrap gap-2">
          {needsList.map((n) => {
            const on = f.needs.includes(n);
            return (
              <button key={n} type="button" aria-pressed={on} onClick={() => set({ needs: on ? f.needs.filter((x) => x !== n) : [...f.needs, n] })} className={cx("rounded-full border px-3 py-1.5 text-[13px] font-semibold", on ? "border-ink bg-ink text-ivory" : "border-line-strong bg-white text-ink-2")}>
                {tx(n)}
              </button>
            );
          })}
        </div>
      </fieldset>
      {editing ? (
        <p className="rounded-xl bg-sand-50 px-3 py-3 text-sm text-ink-2">
                    <Link className="font-semibold text-ink underline" href={`/organise/events/${eventId}?tab=people`}>{tx("Open workspace")}</Link>
        </p>
      ) : (
        <RequestEditor title="Roles to fill" kinds={["Volunteers", "Speakers", "Workshop instructors", "Professional services"]} list={people} all={f.requests ?? []} set={(requests) => set({ requests })} />
      )}
    </div>
  );
}

function Budget({ f, set, editing, eventId }: { f: EventDraftForm; set: StepProps["set"]; editing: boolean; eventId?: string }) {
  const lines = f.budget ?? [];
  const total = lines.reduce((n, b) => n + lineTotal(b), 0);
  const resourceReqs = (f.requests ?? []).filter((r) => !["Volunteers", "Speakers", "Workshop instructors", "Professional services"].includes(r.kind));
  if (editing)
    return (
      <div>
        <StepTitle title="Budget and funding" />
        <p className="rounded-xl bg-sand-50 px-3 py-3 text-sm text-ink-2">
                    <Link className="font-semibold text-ink underline" href={`/organise/events/${eventId}?tab=budget`}>{tx("Open the budget planner")}</Link>
        </p>
      </div>
    );
  const update = (i: number, p: Partial<DraftBudgetLine>) => set({ budget: lines.map((b, j) => (j === i ? { ...b, ...p } : b)) });
  return (
    <div className="grid gap-5">
      <StepTitle title="Budget and funding" />
      <div className="space-y-2">
        {lines.map((b, i) => (
          <div key={b.id} className="grid grid-cols-2 gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1.4fr_1.6fr_0.9fr_0.6fr_auto]">
            <Select aria-label={tx("Category")} value={b.category} onChange={(e) => update(i, { category: e.target.value as BudgetCategory })}>
              {budgetCats.map((c) => (
                <option key={c} value={c}>{tx(c)}</option>
              ))}
            </Select>
            <Input aria-label={tx("Item")} placeholder={tx("Item")} value={b.name} maxLength={80} onChange={(e) => update(i, { name: e.target.value })} />
            <Input aria-label={tx("Cost per unit (AED)")} type="number" min={0} value={b.unitCost} onChange={(e) => update(i, { unitCost: Math.max(0, Number(e.target.value)) })} />
            <Input aria-label={tx("Quantity")} type="number" min={1} value={b.qty} onChange={(e) => update(i, { qty: Math.max(1, Number(e.target.value)) })} />
            <Button variant="ghost" aria-label={tx("Remove")} onClick={() => set({ budget: lines.filter((_, j) => j !== i) })} icon={<Trash2 className="h-4 w-4" />} />
            <label className="col-span-2 flex items-center gap-2 text-[12.5px] text-ink-2 sm:col-span-5">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={b.priceStatus === "Confirmed"} onChange={(e) => update(i, { priceStatus: e.target.checked ? "Confirmed" : "Estimated" })} />
              {tx("Price confirmed with the supplier")}
              {b.notes && <span className="text-ink-3">· {tx(b.notes)}</span>}
            </label>
          </div>
        ))}
        <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => set({ budget: [...lines, { id: uid("bl"), category: "Equipment", name: "", unitCost: 0, qty: 1, notes: "", priceStatus: "Estimated" }] })}>
          {tx("Add a cost")}
        </Button>
        {lines.length > 0 && <p className="text-sm font-semibold">{tx("Estimated total: {v0}", { v0: aed(total) })}</p>}
      </div>
      <RequestEditor title="Support you'd like to ask for" kinds={budgetCats} list={resourceReqs} all={f.requests ?? []} set={(requests) => set({ requests })} showValue />
    </div>
  );
}

function RequestEditor({ title, kinds, list, all, set, showValue }: { title: string; kinds: SupportKind[]; list: DraftRequest[]; all: DraftRequest[]; set: (r: DraftRequest[]) => void; showValue?: boolean }) {
  const update = (id: string, p: Partial<DraftRequest>) => set(all.map((r) => (r.id === id ? { ...r, ...p } : r)));
  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold">{tx(title)}</p>
      <div className="space-y-2">
        {list.map((r) => (
          <div key={r.id} className="grid gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1fr_1.6fr_0.6fr_auto]">
            <Select aria-label={tx("Type")} value={r.kind} onChange={(e) => update(r.id, { kind: e.target.value as SupportKind })}>
              {kinds.map((k) => (
                <option key={k} value={k}>{tx(k)}</option>
              ))}
            </Select>
            <Input aria-label={tx("What you need")} placeholder={tx("What you need")} value={r.what} maxLength={120} onChange={(e) => update(r.id, { what: e.target.value })} />
            <Input aria-label={tx("How many")} type="number" min={1} value={r.qty} onChange={(e) => update(r.id, { qty: Math.max(1, Number(e.target.value)) })} />
            <Button variant="ghost" aria-label={tx("Remove")} onClick={() => set(all.filter((x) => x.id !== r.id))} icon={<Trash2 className="h-4 w-4" />} />
            <Input className="sm:col-span-2" aria-label={tx("Why it matters")} placeholder={tx("Why it matters (optional)")} value={r.why} maxLength={160} onChange={(e) => update(r.id, { why: e.target.value })} />
            {showValue && (
              <div className="grid grid-cols-2 gap-2 sm:col-span-2">
                <Select aria-label={tx("Cash or in-kind")} value={r.preference} onChange={(e) => update(r.id, { preference: e.target.value as DraftRequest["preference"] })}>
                  <option value="In-kind">{tx("In-kind")}</option>
                  <option value="Cash">{tx("Cash")}</option>
                  <option value="Either">{tx("Either")}</option>
                </Select>
                <Input aria-label={tx("Estimated value (AED)")} type="number" min={0} value={r.value} onChange={(e) => update(r.id, { value: Math.max(0, Number(e.target.value)) })} />
              </div>
            )}
          </div>
        ))}
        <Button
          variant="secondary"
          size="sm"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => set([...all, { id: uid("rq"), kind: kinds[0], what: "", why: "", qty: 1, neededBy: "", preference: "In-kind", value: 0 }])}
        >
          {tx("Add")}
        </Button>
      </div>
    </div>
  );
}

function Review({ f, goTo, invalid }: { f: EventDraftForm; goTo: (n: number) => void; invalid?: number }) {
  const start = `${f.date}T${f.start}:00+04:00`;
  const end = `${f.date}T${f.end}:00+04:00`;
  const total = (f.budget ?? []).reduce((n, b) => n + lineTotal(b), 0);
  const rows: [string, string, number][] = [
    ["When", f.date ? `${fmtDateLong(start)} · ${fmtRange(start, end).split(" · ").slice(-1)[0]}` : "—", 1],
    ["Where", f.format === "Online" ? tx("Online") : `${f.venue || "—"}, ${tx(f.area)}${f.format === "Hybrid" ? ` · ${tx("and online")}` : ""}`, 1],
    ["Attendance", `${f.capacity} ${tx("places")} · ${f.price ? aed(f.price) : tx("Free")}${f.waitlist ? ` · ${tx("waiting list")}` : ""}`, 2],
    ["Language", tx(f.language), 0],
    ["Looking for", f.needs.length ? f.needs.map((n) => tx(n)).join(", ") : "—", 3],
    ["Budget", (f.budget ?? []).length ? tx("{v0} item(s) · {v1}", { v0: (f.budget ?? []).length, v1: aed(total) }) : "—", 4],
    ["Support requests", String((f.requests ?? []).filter((r) => r.what.trim()).length || "—"), 4],
  ];
  return (
    <div>
      <StepTitle title="Review and submit" />
      {invalid !== undefined && (
        <button type="button" onClick={() => goTo(invalid)} className="mb-4 flex w-full items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-start text-sm text-red-700">
          <CircleAlert className="h-4 w-4 shrink-0" /> {tx("Step {v0} needs attention before you can submit.", { v0: invalid + 1 })}
        </button>
      )}
      <div className="overflow-hidden rounded-2xl border border-line">
        <div className="relative aspect-[16/7] bg-sand-100">
          <Photo src={f.image} alt="" sizes="800px" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
          <div className="absolute inset-x-4 bottom-3 text-ivory">
            <Badge tone="white">{tx(f.category)}</Badge>
            <p className="mt-1 font-display text-[24px] font-semibold leading-tight">{f.title || tx("Untitled event")}</p>
            <p className="text-sm text-ivory/85">{f.summary}</p>
          </div>
        </div>
        <dl className="divide-y divide-line">
          {rows.map(([k, v, s]) => (
            <div key={k} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
              <dt className="w-28 shrink-0 text-ink-3">{tx(k)}</dt>
              <dd className="flex-1">{v}</dd>
              <button type="button" onClick={() => goTo(s)} className="text-[12.5px] font-semibold text-ink-2 underline-offset-2 hover:underline">
                {tx("Edit")}
              </button>
            </div>
          ))}
        </dl>
      </div>
      {f.description && <p className="mt-4 whitespace-pre-wrap text-[14px] text-ink-2">{f.description}</p>}
      {f.plan && (
        <p className="mt-4 flex items-center gap-1.5 text-[13px] text-ink-2">
          <Sparkles className="h-4 w-4" /> {tx("Co-Pilot plan included")}
        </p>
      )}
      <p className="mt-4"><DemoTag /></p>
    </div>
  );
}

export function NewEventLink({ className }: { className?: string }) {
  return (
    <LinkButton href="/organise/new" variant="dark" icon={<Plus className="h-4 w-4" />} className={className}>
      {tx("Create an Event")}
    </LinkButton>
  );
}
