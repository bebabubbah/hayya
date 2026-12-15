"use client";

import { useState, type ReactNode } from "react";
import { Check, ClipboardList, Megaphone, Plus, ShieldAlert, Trash2, Wallet, CalendarClock, ListChecks, Target, MapPin, FileText } from "lucide-react";
import type { EventPlan } from "@/lib/types";
import { aed, cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

/** Fully editable plan. Every change is saved immediately via onChange. */
export function PlanEditor({ plan, onChange, hideBudget }: { plan: EventPlan; onChange: (p: EventPlan) => void; hideBudget?: boolean }) {
  const up = <K extends keyof EventPlan>(k: K, v: EventPlan[K]) => onChange({ ...plan, [k]: v });
  const total = plan.budget.reduce((s, l) => s + (Number(l.amount) || 0), 0);

  return (
    <div className="grid gap-5">
      <Section n={1} icon={<FileText className="h-4 w-4" />} title={tx("Event overview")}>
        <AutoText value={plan.overview} onChange={(v) => up("overview", v)} label={tx("Event overview")} />
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section n={2} icon={<Target className="h-4 w-4" />} title={tx("Target audience")}>
          <AutoText value={plan.audience} onChange={(v) => up("audience", v)} label={tx("Target audience")} rows={2} />
        </Section>
        <Section n={3} icon={<MapPin className="h-4 w-4" />} title={tx("Recommended venue")}>
          <AutoText value={plan.venue} onChange={(v) => up("venue", v)} label={tx("Venue")} rows={2} />
        </Section>
      </div>

      {!hideBudget && (
      <Section n={4} icon={<Wallet className="h-4 w-4" />} title={tx("Estimated budget")} aside={<span className="font-bold tabular-nums">{aed(total)}</span>}>
        <ul className="divide-y divide-line">
          {plan.budget.map((l, i) => (
            <li key={i} className="flex items-center gap-2 py-1.5">
              <input aria-label={tx("Budget item")} value={l.item} onChange={(e) => up("budget", plan.budget.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))} className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5 text-[14px] hover:bg-sand-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-terra-100" />
              <span className="text-[13px] text-ink-3">{tx("AED")}</span>
              <input aria-label={tx("Amount for {v0}", { v0: tx(l.item) })} type="number" min={0} step={10} value={l.amount} onChange={(e) => up("budget", plan.budget.map((x, j) => (j === i ? { ...x, amount: Math.max(0, Number(e.target.value)) } : x)))} className="w-24 rounded-lg border border-line px-2 py-1.5 text-end text-[14px] tabular-nums focus:outline-none focus:ring-2 focus:ring-terra-100" />
              <button type="button" aria-label={tx("Remove {v0}", { v0: tx(l.item) })} onClick={() => up("budget", plan.budget.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-ink-3 hover:bg-red-50 hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <AddButton onClick={() => up("budget", [...plan.budget, { item: "New item", amount: 0 }])}>{tx("Add budget line")}</AddButton>
        <p className="mt-2 text-[12px] text-ink-3">{tx("Estimates only")}</p>
      </Section>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Section n={5} icon={<ListChecks className="h-4 w-4" />} title={tx("Equipment checklist")} aside={<span className="text-[12px] text-ink-3">{plan.equipment.filter((e) => e.done).length}/{plan.equipment.length} {tx("sorted")}</span>}>
          <CheckList items={plan.equipment.map((e) => ({ text: e.item, done: e.done }))} onChange={(items) => up("equipment", items.map((i) => ({ item: i.text, done: i.done })))} addLabel="Add equipment" />
        </Section>
        <Section n={6} icon={<CalendarClock className="h-4 w-4" />} title={tx("Suggested schedule")}>
          <ul className="space-y-1.5">
            {plan.schedule.map((s, i) => (
              <li key={i} className="flex items-center gap-2">
                <input aria-label={tx("Time")} type="time" value={s.time} onChange={(e) => up("schedule", plan.schedule.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))} className="w-[92px] rounded-lg border border-line px-2 py-1.5 text-[13px] tabular-nums" />
                <input aria-label={tx("Activity")} value={s.title} onChange={(e) => up("schedule", plan.schedule.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className="min-w-0 flex-1 rounded-lg px-2 py-1.5 text-[14px] hover:bg-sand-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-terra-100" />
                <button type="button" aria-label={tx("Remove")} onClick={() => up("schedule", plan.schedule.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-ink-3 hover:text-red-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <AddButton onClick={() => up("schedule", [...plan.schedule, { time: plan.schedule.at(-1)?.time ?? "18:00", title: "New activity" }])}>{tx("Add to schedule")}</AddButton>
        </Section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section n={7} icon={<Megaphone className="h-4 w-4" />} title={tx("Promotion strategy")}>
          <TextList items={plan.promotion} onChange={(v) => up("promotion", v)} addLabel="Add idea" />
        </Section>
        <Section n={8} icon={<ClipboardList className="h-4 w-4" />} title={tx("Organising timeline")}>
          <CheckList items={plan.timeline.map((t) => ({ text: `${t.when} — ${t.task}`, done: t.done }))} onChange={(items) => up("timeline", items.map((i) => { const [when, ...rest] = i.text.split(" — "); return { when: rest.length ? when : "Anytime", task: rest.length ? rest.join(" — ") : when, done: i.done }; }))} addLabel="Add task" />
        </Section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section n={9} icon={<Target className="h-4 w-4" />} title={tx("Potential business partners")}>
          {plan.partners.length ? (
            <ul className="space-y-1 text-[14px]">
              {plan.partners.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-olive-500" /> {tx(p)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-2">{tx("See the Partners tab for matches.")}</p>
          )}
        </Section>
        <Section n={10} icon={<ShieldAlert className="h-4 w-4" />} title={tx("Risks & logistics")}>
          <TextList items={plan.risks} onChange={(v) => up("risks", v)} addLabel="Add consideration" />
        </Section>
      </div>
    </div>
  );
}

function Section({ n, icon, title, aside, children }: { n: number; icon: ReactNode; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-terra-50 text-terra-600">{icon}</span>
          <span className="text-ink-3">{n}.</span> {tx(title)}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function AutoText({ value, onChange, label, rows = 3 }: { value: string; onChange: (v: string) => void; label: string; rows?: number }) {
  return <textarea aria-label={label} value={value} rows={rows} onChange={(e) => onChange(e.target.value)} className="w-full resize-y rounded-xl border border-transparent bg-paper/60 px-3 py-2 text-[14px] leading-relaxed text-ink-2 hover:border-line focus:border-terra-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-terra-100" />;
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-semibold text-terra-600 hover:bg-terra-50">
      <Plus className="h-4 w-4" /> {children}
    </button>
  );
}

function TextList({ items, onChange, addLabel }: { items: string[]; onChange: (v: string[]) => void; addLabel: string }) {
  return (
    <>
      <ul className="space-y-1">
        {items.map((t, i) => (
          <li key={i} className="group flex items-start gap-1">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terra-400" />
            <textarea aria-label={tx("Item")} rows={Math.max(1, Math.ceil(t.length / 60))} value={t} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} className="min-w-0 flex-1 resize-none rounded-lg px-2 py-1 text-[14px] text-ink-2 hover:bg-sand-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-terra-100" />
            <button type="button" aria-label={tx("Remove")} onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-ink-3 opacity-60 hover:text-red-600 group-hover:opacity-100">
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      <AddButton onClick={() => onChange([...items, ""])}>{tx(addLabel)}</AddButton>
    </>
  );
}

function CheckList({ items, onChange, addLabel }: { items: { text: string; done: boolean }[]; onChange: (v: { text: string; done: boolean }[]) => void; addLabel: string }) {
  const [draft, setDraft] = useState("");
  return (
    <>
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            <button type="button" role="checkbox" aria-checked={it.done} aria-label={tx(it.text)} onClick={() => onChange(items.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))} className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border", it.done ? "border-olive-500 bg-olive-500 text-white" : "border-line-strong")}>
              {it.done && <Check className="h-3.5 w-3.5" />}
            </button>
            <span className={cx("min-w-0 flex-1 text-[14px]", it.done ? "text-ink-3 line-through" : "text-ink-2")}>{tx(it.text)}</span>
            <button type="button" aria-label={tx("Remove {v0}", { v0: tx(it.text) })} onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-lg p-1 text-ink-3 hover:text-red-600">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          onChange([...items, { text: draft.trim(), done: false }]);
          setDraft("");
        }}
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={addLabel} aria-label={addLabel} className="h-9 min-w-0 flex-1 rounded-lg border border-line px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-terra-100" />
        <button type="submit" className="inline-flex h-9 items-center rounded-lg bg-sand-100 px-3 text-[13px] font-semibold hover:bg-sand-200">
          {tx("Add")}
        </button>
      </form>
    </>
  );
}
