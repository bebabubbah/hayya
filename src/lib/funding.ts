// The funding assistant: rules and templates, no AI model and no outside service.
// It reads an event idea, matches it against the real opportunities in src/data/funding.ts and drafts a
// message or proposal. It only uses figures the organiser typed; it never invents amounts or contacts.

import { opportunities, type Applicant, type Opportunity, type Theme } from "../data/funding.ts";
import { ideaToPlan, type IdeaPlan } from "./ai/copilot.ts";
import type { EventCategory } from "./types.ts";

export interface FundingInput {
  idea: string;
  /** How the organiser could apply: themselves, through a group, a school… */
  applicant: Applicant[];
  /** Budget lines the organiser typed. Amounts are theirs, never ours. */
  budget: { item: string; amount: number }[];
  /** What they already have (AED), if they said. */
  secured?: number;
  /** What they want to ask for. */
  needs: ("cash" | "in-kind" | "venue" | "volunteers" | "partnership")[];
}

export interface Match {
  opp: Opportunity;
  score: number;
  /** Why it fits, in plain words. */
  reasons: string[];
  /** What stands in the way. */
  blockers: string[];
  canApplyDirectly: boolean;
  nextStep: string;
}

export interface Assessment {
  plan: IdeaPlan;
  themes: Theme[];
  total: number;
  gap: number | null;
  matches: Match[];
  requirements: Opportunity[];
}

const CATEGORY_THEMES: Record<EventCategory, Theme[]> = {
  Sports: ["sports", "recreation"],
  "Culture & heritage": ["culture", "tourism"],
  Markets: ["markets", "tourism"],
  Workshops: ["education"],
  "Food & drink": ["markets", "culture"],
  Youth: ["youth"],
  Family: ["recreation", "community"],
  Photography: ["culture", "tourism"],
  Sustainability: ["environment", "volunteering"],
  Volunteering: ["environment", "volunteering"],
  Entrepreneurship: ["education", "youth"],
  Educational: ["education"],
  Outdoors: ["recreation", "tourism"],
  Community: ["community"],
  Other: ["community"],
};

const TOWNS_IN_GEO = ["Madinat Zayed", "Liwa", "Ruwais", "Mirfa", "Ghayathi", "Sila", "Delma"];

const YOUNG = /young|youth|teen|student|school|universit|college|شباب|طلاب|مدرسة|جامعة/i;

export function themesFor(plan: IdeaPlan, idea: string): Theme[] {
  const t = new Set<Theme>(CATEGORY_THEMES[plan.category] ?? ["community"]);
  if (YOUNG.test(idea) || YOUNG.test(plan.audience)) t.add("youth");
  if (/volunteer|clean|تطوع/i.test(idea)) t.add("volunteering");
  if (/touris|visitor|سياح|زوار/i.test(idea)) t.add("tourism");
  t.add("community");
  return [...t];
}

export const budgetTotal = (b: FundingInput["budget"]) => b.reduce((s, l) => s + (Number.isFinite(l.amount) && l.amount > 0 ? l.amount : 0), 0);

function nextStepFor(o: Opportunity, direct: boolean): string {
  if (o.status === "Closed") return `Watch ${o.org}'s website for the next round; meanwhile, try another option below.`;
  if (!direct) return `Find a partner who can apply: ${o.youthRoute}`;
  return `${o.howToApply[0]}.`;
}

export function assess(input: FundingInput): Assessment {
  const idea = input.idea.trim();
  const plan = ideaToPlan(idea);
  const themes = themesFor(plan, idea);
  const total = budgetTotal(input.budget);
  const gap = total > 0 ? Math.max(0, total - (input.secured ?? 0)) : null;
  const wantsCash = input.needs.includes("cash");
  const area = plan.area;

  const matches: Match[] = [];
  for (const o of opportunities) {
    if (o.kind === "Requirement") continue;
    const shared = o.themes.filter((t) => themes.includes(t));
    if (!shared.length) continue;
    const direct = o.applicants.some((a) => input.applicant.includes(a));
    const reasons: string[] = [];
    const blockers: string[] = [];
    let score = shared.length * 2;

    const fit = shared.filter((t) => t !== "community");
    reasons.push(fit.length ? `Supports ${fit.length > 1 ? "these kinds of events" : "this kind of event"}: ${fit.join(", ")}` : "Supports community activities");
    // A programme tied to one town (e.g. "Madinat Zayed, Al Dhafra") is less useful for an event elsewhere.
    const town = TOWNS_IN_GEO.find((t) => o.geography.startsWith(t));
    if (town && area && town !== area) {
      score -= 4;
      blockers.push(`It's based in ${town}, not ${area}`);
    } else if (/^al dhafra/i.test(o.geography)) {
      score += 2;
      reasons.push(`Works in ${o.geography}`);
    } else if (/abu dhabi/i.test(o.geography)) reasons.push("Covers all of Abu Dhabi, including Al Dhafra");
    if (direct) {
      score += 4;
      reasons.push("You can apply directly");
    } else {
      score -= 1;
      blockers.push("You can't apply on your own: you need a licensed partner");
    }
    const overlapAsk = o.askFor.filter((a) => (input.needs as string[]).includes(a));
    if (overlapAsk.length) {
      score += overlapAsk.length;
      reasons.push(`Can help with: ${overlapAsk.join(", ")}`);
    }
    if (wantsCash && o.kind === "Funding") score += 3;
    if (o.status === "Open") score += 2;
    if (o.status === "Annual") blockers.push(o.statusNote);
    if (o.status === "Closed") {
      score -= 4;
      blockers.push(o.statusNote);
    }
    if (o.status === "Check") blockers.push("No open call is published: confirm on the official site before you rely on it");
    if (o.applicants.length === 1 && o.applicants[0] === "emirati" && !input.applicant.includes("emirati")) score -= 3;
    matches.push({ opp: o, score, reasons, blockers, canApplyDirectly: direct, nextStep: nextStepFor(o, direct) });
  }
  matches.sort((a, b) => b.score - a.score || a.opp.name.localeCompare(b.opp.name));

  const requirements = opportunities.filter((o) => o.kind === "Requirement" && o.themes.some((t) => themes.includes(t)));
  return { plan, themes, total, gap, matches, requirements };
}

export interface DraftContext {
  senderName: string;
  senderRole: string;
  title: string;
  summary: string;
  audience: string;
  town: string;
  when: string;
  /** The organiser's own figures only. */
  budget: FundingInput["budget"];
  secured?: number;
  ask: string;
}

const aedFmt = (n: number) => `AED ${Math.round(n).toLocaleString("en-US")}`;

function benefitLine(ctx: DraftContext) {
  const where = ctx.town && ctx.town !== "Al Dhafra" ? `${ctx.town} and the wider Al Dhafra region` : "the Al Dhafra region";
  return `It gives ${ctx.audience.toLowerCase() || "residents"} in ${where} something to take part in close to home, run by and for the local community.`;
}

function budgetLines(ctx: DraftContext): string[] {
  const total = budgetTotal(ctx.budget);
  if (!total) return [];
  const lines = ctx.budget.filter((l) => l.amount > 0).map((l) => `- ${l.item}: ${aedFmt(l.amount)} (my estimate)`);
  lines.push(`- Total: ${aedFmt(total)}`);
  if (ctx.secured) lines.push(`- Already secured: ${aedFmt(ctx.secured)}`, `- Still needed: ${aedFmt(Math.max(0, total - ctx.secured))}`);
  return lines;
}

/** A short first message to one organisation. Everything stays editable; nothing is sent by Hayya. */
export function draftMessage(o: Opportunity, ctx: DraftContext): { subject: string; body: string } {
  const title = ctx.title.trim() || "a community event";
  // Don't repeat the town when the event's name already says it ("Liwa Stargazing Night in Liwa").
  const town = ctx.town && !title.toLowerCase().includes(ctx.town.toLowerCase()) ? ctx.town : "";
  const subject = `Support request: ${title}${town ? `, ${town}` : ""}`;
  const team = o.org.replace(/\s*\([^)]*\)/g, "");
  const budget = budgetLines(ctx);
  const body = [
    `Dear ${team} team,`,
    "",
    `My name is ${ctx.senderName || "[your name]"}${ctx.senderRole ? `, ${ctx.senderRole}` : ""}. I am organising ${title}${town ? ` in ${town}` : ""}${ctx.when ? ` on ${ctx.when}` : ""}.`,
    "",
    ctx.summary.trim() || "[One or two sentences about the event.]",
    benefitLine(ctx),
    "",
    `Who it's for: ${ctx.audience || "[audience]"}.`,
    ...(budget.length ? ["", "Budget:", ...budget] : []),
    "",
    `I would like to ask whether ${team} could support the event with ${ctx.ask.trim() || "[what you are asking for]"}. I learned about your ${o.name.toLowerCase()} and believe the event fits its aims.`,
    "",
    "I would be glad to share a full proposal or meet at a time that suits you.",
    "",
    "Thank you for considering this request.",
    "",
    "Kind regards,",
    ctx.senderName || "[your name]",
    "[phone or email]",
  ].join("\n");
  return { subject, body };
}

/** A longer proposal with the usual sections. */
export function draftProposalDoc(o: Opportunity | null, ctx: DraftContext, plan?: IdeaPlan): string {
  const budget = budgetLines(ctx);
  const title = ctx.title.trim() || "Community event";
  return [
    `${title}`,
    `Proposal${o ? ` to ${o.org}` : ""}`,
    "",
    "1. Summary",
    ctx.summary.trim() || "[What, where, when and who it's for.]",
    "",
    "2. Why it matters for Al Dhafra",
    benefitLine(ctx),
    "",
    "3. Who it's for",
    ctx.audience || "[audience]",
    "",
    "4. What will happen",
    ...(plan ? plan.structure.map((s) => `- ${s.at}: ${s.title}`) : ["[Programme of the day]"]),
    "",
    "5. Budget",
    ...(budget.length ? budget : ["[Add your own estimates: no prices are included automatically.]"]),
    "",
    "6. What we are asking for",
    ctx.ask.trim() || "[cash, an item, a venue, volunteers…]",
    "",
    "7. Safety and permissions",
    ...(plan ? plan.risks.slice(0, 4).map((r) => `- ${r}`) : ["- [Permits, first aid, consent for under-18s]"]),
    "",
    "8. How we will thank supporters",
    "- Thanked by name at the event and on the Hayya event page, with your permission",
    "- A short report with attendance and photos afterwards",
    "",
    "Contact",
    `${ctx.senderName || "[your name]"}${ctx.senderRole ? `, ${ctx.senderRole}` : ""}`,
    "[phone or email]",
  ].join("\n");
}

/** A mailto link with no address: the person chooses the recipient from the official contact page. */
export const mailtoLink = (subject: string, body: string) => `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
