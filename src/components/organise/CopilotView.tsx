"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, HandCoins, Lightbulb, Plus, Sparkles, X } from "lucide-react";
import { currentUserId, uid, useHayya } from "@/store/useHayya";
import { userById } from "@/data/users";
import { ideaToPlan, type IdeaPlan } from "@/lib/ai/copilot";
import { categoryImage } from "@/lib/events/categories";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { Button, LinkButton } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Badge, Card, pageClass } from "@/components/ui/primitives";
import { DemoTag } from "@/components/ui/trust";
import { toast } from "@/components/ui/Toast";
import { areaCentres } from "@/store/eventsSlice";
import { blankForm } from "./CreateEvent";

const examples = [
  "I want to organise a traditional cooking workshop for university students in Madinat Zayed.",
  "A beach clean-up in Mirfa with families on a Saturday morning",
  "An evening of Nabati poetry and qahwa for young people in Liwa",
  "A coding club for teenagers in Ruwais after school",
];

export function CopilotView() {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const saveDraft = useHayya((s) => s.saveDraft);
  // An idea typed on the Organise page arrives as ?idea=…: start with it planned.
  const fromLink = (useSearchParams().get("idea") ?? "").slice(0, 400);
  const [idea, setIdea] = useState(fromLink);
  const [plan, setPlan] = useState<IdeaPlan | null>(() => (fromLink.trim().length >= 8 ? ideaToPlan(fromLink) : null));
  const [tooShort, setTooShort] = useState(false);

  const run = (text = idea) => {
    if (text.trim().length < 8) {
      setTooShort(true);
      return;
    }
    setTooShort(false);
    setIdea(text);
    setPlan(ideaToPlan(text));
    requestAnimationFrame(() => document.getElementById("copilot-plan")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const toDraft = () => {
    if (!plan) return;
    const me = currentUserId(role);
    const form = blankForm(userById(me)?.name ?? "");
    Object.assign(form, {
      title: plan.title,
      summary: plan.summary,
      description: [plan.summary, "", ...plan.activities.map((a) => `• ${a}`)].join("\n"),
      category: plan.category,
      image: categoryImage[plan.category],
      format: plan.format,
      area: plan.area ?? form.area,
      coords: null,
      audience: plan.audience,
      needs: plan.collaborationNeeds,
      budget: plan.budgetCategories.map((b) => ({ id: uid("bl"), category: b.category, name: b.category, unitCost: 0, qty: 1, notes: b.note, priceStatus: "Estimated" as const })),
      requests: plan.volunteerRoles.map((r) => ({ id: uid("rq"), kind: "Volunteers" as const, what: r, why: "", qty: 1, neededBy: "", preference: "In-kind" as const, value: 0 })),
      plan: { checklist: plan.checklist, timeline: plan.timeline, risks: plan.risks, schedule: plan.structure, resources: plan.resources },
    });
    if (plan.area && areaCentres[plan.area]) form.area = plan.area;
    const id = uid("dr");
    saveDraft({ id, ownerId: me, step: 0, updatedAt: new Date().toISOString(), form });
    toast(tx("Draft created"));
    router.push(`/organise/new?draft=${id}`);
  };

  const upList = (k: keyof IdeaPlan, list: string[]) => setPlan((p) => (p ? { ...p, [k]: list } : p));

  return (
    <div className={cx(pageClass, "max-w-4xl")}>
      <h1 className="flex items-center gap-2 type-page">
        <Sparkles className="h-6 w-6" /> {tx("Event Co-Pilot")} <DemoTag label="Suggested by local rules, not an AI model" />
      </h1>

      <Card className="mt-5 p-4 sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <Textarea label="Your idea" rows={3} value={idea} maxLength={400} onChange={(e) => {
              setIdea(e.target.value);
              if (tooShort) setTooShort(false);
            }}
            placeholder={`${tx("For example:")} ${tx(examples[0])}`}
            error={tooShort ? "Write a few words about your idea first, or tap an example." : undefined}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="submit" variant="dark" icon={<Lightbulb className="h-4 w-4" />}>
              {tx("Suggest a plan")}
            </Button>
            <span className="text-[12px] text-ink-3">{tx("Try:")}</span>
            {examples.slice(1).map((x) => (
              <button key={x} type="button" onClick={() => run(tx(x))} className="rounded-full border border-line px-2.5 py-1 text-[12px] text-ink-2 hover:bg-sand-50">
                {tx(x).slice(0, 38)}…
              </button>
            ))}
          </div>
        </form>
      </Card>

      {plan && (
        <div id="copilot-plan" className="mt-6 grid scroll-mt-20 gap-4">
          <Card className="grid gap-3 p-5 sm:grid-cols-2">
            <Input label="Working title" value={plan.title} onChange={(e) => setPlan({ ...plan, title: e.target.value })} />
            <Input label="Audience" value={plan.audience} onChange={(e) => setPlan({ ...plan, audience: e.target.value })} />
            <Textarea className="sm:col-span-2" label="Summary" rows={2} value={plan.summary} onChange={(e) => setPlan({ ...plan, summary: e.target.value })} />
            <p className="text-[13px] text-ink-2 sm:col-span-2">
              {tx("Category")}: <b>{tx(plan.category)}</b> · {tx("Format")}: <b>{tx(plan.format)}</b> · {tx("Town")}: <b>{plan.area ? tx(plan.area) : tx("not mentioned")}</b>
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="mb-2 font-semibold">{tx("Suggested structure")}</h2>
            <ol className="space-y-1 text-sm">
              {plan.structure.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-16 shrink-0 tabular-nums text-ink-3">{tx(s.at)}</span> {tx(s.title)}
                </li>
              ))}
            </ol>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <EditableList title="Activities" items={plan.activities} onChange={(l) => upList("activities", l)} />
            <EditableList title="Checklist" items={plan.checklist} onChange={(l) => upList("checklist", l)} />
            <EditableList title="Resources" items={plan.resources} onChange={(l) => upList("resources", l)} />
            <EditableList title="Volunteer roles" items={plan.volunteerRoles} onChange={(l) => upList("volunteerRoles", l)} />
            <EditableList title="Risks to plan for" items={plan.risks} onChange={(l) => upList("risks", l)} />
            <Card className="p-5">
              <h2 className="mb-2 font-semibold">{tx("Budget headings")}</h2>
              <ul className="space-y-1.5 text-sm">
                {plan.budgetCategories.map((b) => (
                  <li key={b.category}>
                    <b>{tx(b.category)}</b> <span className="text-ink-2">· {tx(b.note)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-2 font-semibold">{tx("Timeline")}</h2>
              <ul className="space-y-1 text-sm">
                {plan.timeline.map((t, i) => (
                  <li key={i}>
                    <span className="text-ink-3">{tx(t.when)}:</span> {tx(t.task)}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-5">
              <h2 className="mb-2 font-semibold">{tx("Collaboration needs")}</h2>
              <div className="flex flex-wrap gap-1.5">
                {plan.collaborationNeeds.map((n) => (
                  <Badge key={n}>{tx(n)}</Badge>
                ))}
              </div>
              {plan.assumptions.length > 0 && (
                <>
                  <h3 className="mb-1 mt-4 text-[13px] font-semibold">{tx("What the Co-Pilot assumed")}</h3>
                  <ul className="list-disc space-y-0.5 ps-5 text-[13px] text-ink-2">
                    {plan.assumptions.map((a, i) => (
                      <li key={i}>{tx(a)}</li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>

          <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur lg:bottom-4">
            <LinkButton href={`/organise/funding?idea=${encodeURIComponent(idea.slice(0, 400))}`} variant="secondary" icon={<HandCoins className="h-4 w-4" />}>
              {tx("Find funding for this idea")}
            </LinkButton>
            <Button variant="dark" onClick={toDraft} iconRight={<ArrowRight className="h-4 w-4" />}>
              {tx("Create a draft event")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function EditableList({ title, items, onChange }: { title: string; items: string[]; onChange: (l: string[]) => void }) {
  const [add, setAdd] = useState("");
  return (
    <Card className="p-5">
      <h2 className="mb-2 font-semibold">{tx(title)}</h2>
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li key={i} className="group flex items-start gap-2 text-sm">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-3" />
            <span className="flex-1">{tx(it)}</span>
            <button type="button" aria-label={tx("Remove")} onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded p-0.5 text-ink-3 hover:text-red-600">
              <X className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!add.trim()) return;
          onChange([...items, add.trim()]);
          setAdd("");
        }}
      >
        <input value={add} onChange={(e) => setAdd(e.target.value)} placeholder={tx("Add your own")} aria-label={tx("Add to {v0}", { v0: tx(title) })} className="h-9 min-w-0 flex-1 rounded-lg border border-line px-2.5 text-sm" />
        <Button type="submit" size="sm" variant="secondary" aria-label={tx("Add")} icon={<Plus className="h-4 w-4" />} />
      </form>
    </Card>
  );
}
