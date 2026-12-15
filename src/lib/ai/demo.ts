// Local "demo AI" engine. Deterministic, explainable rules that run without
// any external service. Every result produced here is labelled "Demo AI ·
// local rules" in the UI — it never claims to be a model call.

import type {
  AICheck,
  Business,
  CollabType,
  EventCategory,
  EventPlan,
  HayyaEvent,
  LatLng,
  Place,
  Product,
  ScheduleItem,
  Sighting,
  SightingCategory,
} from "@/lib/types";
import { distanceKm } from "@/lib/format";

// ─── Discovery: natural-language intent ─────────────────────────────
export interface Intent {
  tags: string[];
  timeframe?: "tonight" | "weekend" | "week" | "month";
  family?: boolean;
  free?: boolean;
  homeBased?: boolean;
  wantsProducts?: boolean;
  summary: string;
}

const lexicon: { re: RegExp; tags: string[]; label: string; extra?: Partial<Intent> }[] = [
  { re: /\b(evening|night|tonight|late)\b/, tags: ["evening", "sunset", "stargazing", "coffee"], label: "evening plans", extra: { timeframe: "tonight" } },
  { re: /\b(weekend|saturday|sunday)\b/, tags: ["weekend"], label: "this weekend", extra: { timeframe: "weekend" } },
  { re: /\b(this week|next few days)\b/, tags: [], label: "this week", extra: { timeframe: "week" } },
  { re: /\b(family|families|kids?|children|child)\b/, tags: ["family", "kids", "picnic"], label: "family-friendly", extra: { family: true } },
  { re: /\b(fresh|produce|vegetables?|veg|farm|farms|eggs?)\b/, tags: ["produce", "farm", "farms", "vegetables", "markets"], label: "fresh local produce", extra: { wantsProducts: true } },
  { re: /\b(dates?)\b/, tags: ["dates", "farm"], label: "dates", extra: { wantsProducts: true } },
  { re: /\b(cultur\w*|heritage|tradition\w*|history|historic)\b/, tags: ["heritage", "culture", "history", "crafts"], label: "culture & heritage" },
  { re: /\b(quiet|calm|peaceful|relax\w*)\b/, tags: ["quiet", "coffee", "sunset"], label: "somewhere quiet" },
  { re: /\b(photo\w*|camera|shoot)\b/, tags: ["photography", "sunset", "sunrise", "dunes"], label: "photography" },
  { re: /\b(friends|fun|group|hang ?out)\b/, tags: ["friends", "markets", "youth", "outdoors", "evening", "sports"], label: "fun with friends" },
  { re: /\b(home ?made|home business\w*|home-based|bakery|baked|sweets?)\b/, tags: ["sweets", "catering", "family"], label: "home businesses", extra: { homeBased: true, wantsProducts: true } },
  { re: /\b(coffee|karak|qahwa|tea)\b/, tags: ["coffee", "tea", "hospitality"], label: "coffee", extra: { wantsProducts: true } },
  { re: /\b(food|eat|dinner|breakfast|lunch|hungry)\b/, tags: ["food", "coffee", "markets", "catering"], label: "food" },
  { re: /\bfree\b/, tags: ["free"], label: "free", extra: { free: true } },
  { re: /\b(beach|sea|coast|swim\w*)\b/, tags: ["beach", "sunset"], label: "the coast" },
  { re: /\b(stars?|stargaz\w*|astronom\w*|meteor\w*|sky)\b/, tags: ["stargazing", "astronomy", "evening"], label: "stargazing" },
  { re: /\b(desert|dunes?|sand|camp\w*)\b/, tags: ["dunes", "outdoors", "camping", "stargazing"], label: "the desert" },
  { re: /\b(outdoor\w*|outside|nature|walk|hike)\b/, tags: ["outdoors", "nature", "walk"], label: "outdoors" },
  { re: /\b(craft\w*|handmade|weav\w*|gift\w*)\b/, tags: ["crafts", "gifts", "heritage"], label: "crafts & gifts", extra: { wantsProducts: true } },
  { re: /\b(honey)\b/, tags: ["honey", "gifts"], label: "honey", extra: { wantsProducts: true } },
  { re: /\b(sport\w*|football|game)\b/, tags: ["sports"], label: "sport" },
  { re: /\b(volunteer\w*|clean|sustainab\w*|green)\b/, tags: ["sustainability", "volunteer"], label: "giving back" },
  { re: /\b(business|startup|entrepreneur\w*|pitch)\b/, tags: ["entrepreneurship", "youth"], label: "entrepreneurship" },
  { re: /\b(market|souq|shop\w*|buy)\b/, tags: ["markets"], label: "markets", extra: { wantsProducts: true } },
  { re: /\b(wildlife|animals?|birds?|flamingo\w*|oryx|gazelle)\b/, tags: ["wildlife", "nature"], label: "wildlife" },
];

export function interpretQuery(raw: string): Intent {
  const q = raw.toLowerCase();
  const intent: Intent = { tags: [], summary: "" };
  const labels: string[] = [];
  for (const entry of lexicon) {
    if (entry.re.test(q)) {
      intent.tags.push(...entry.tags);
      labels.push(entry.label);
      Object.assign(intent, { ...entry.extra, timeframe: intent.timeframe ?? entry.extra?.timeframe });
    }
  }
  // Fallback: use meaningful words as free-text tags
  if (!intent.tags.length) {
    intent.tags = q.split(/[^a-z']+/).filter((w) => w.length > 3 && !STOP.has(w));
  }
  intent.tags = [...new Set(intent.tags)];
  intent.summary = labels.length ? `Looking for ${joinNatural([...new Set(labels)])}` : `Matching “${raw.trim()}” against places, events and makers`;
  return intent;
}

const STOP = new Set(["want", "somewhere", "something", "show", "find", "where", "there", "with", "nice", "some", "near", "nearby", "have", "this", "that", "spend", "place", "places", "good", "best", "them", "what", "around", "selling", "local", "businesses", "events", "activities", "things"]);
const joinNatural = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

const textOf = (...parts: (string | string[] | undefined)[]) => parts.flat().filter(Boolean).join(" ").toLowerCase();

export interface Scored<T> {
  item: T;
  score: number;
  why: string[];
}

function scoreText(tags: string[], itemTags: string[], text: string) {
  let score = 0;
  const why: string[] = [];
  for (const t of tags) {
    if (itemTags.includes(t)) {
      score += 3;
      why.push(t);
    } else if (text.includes(t)) {
      score += 1;
      why.push(t);
    }
  }
  return { score, why: [...new Set(why)].slice(0, 3) };
}

export function rankPlaces(intent: Intent, places: Place[]): Scored<Place>[] {
  return places
    .map((p) => {
      const { score, why } = scoreText(intent.tags, [...p.tags, p.category], textOf(p.name, p.summary, p.description, p.category));
      let s = score;
      if (intent.family && p.familyFriendly) s += 1;
      if (intent.free && p.free) s += 1;
      if (intent.family && !p.familyFriendly) s -= 3;
      return { item: p, score: s + p.popularity / 200, why };
    })
    .filter((r) => r.score >= 1)
    .sort((a, b) => b.score - a.score);
}

export function rankEvents(intent: Intent, events: HayyaEvent[], now: Date): Scored<HayyaEvent>[] {
  const day = 86400e3;
  // Weekend in the UAE is Saturday–Sunday
  const nextSat = new Date(now);
  nextSat.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7));
  nextSat.setHours(0, 0, 0, 0);
  const windows: Record<NonNullable<Intent["timeframe"]>, [number, number]> = {
    tonight: [now.getTime() - 6 * 3600e3, now.getTime() + 7 * day],
    weekend: [nextSat.getTime(), nextSat.getTime() + 2 * day],
    week: [now.getTime(), now.getTime() + 7 * day],
    month: [now.getTime(), now.getTime() + 31 * day],
  };
  return events
    .filter((e) => e.status === "Published")
    .filter((e) => new Date(e.end).getTime() >= now.getTime())
    .map((e) => {
      const { score, why } = scoreText(intent.tags, [...e.tags, e.category.toLowerCase()], textOf(e.title, e.summary, e.category));
      let s = score;
      if (intent.timeframe) {
        const [a, b] = windows[intent.timeframe];
        const st = new Date(e.start).getTime();
        const en = new Date(e.end).getTime();
        if (st <= b && en >= a) {
          s += 3;
          why.unshift(intent.timeframe === "weekend" ? "this weekend" : intent.timeframe === "tonight" ? "coming up soon" : "this week");
        } else s -= 2;
      }
      if (intent.family && e.familyFriendly) s += 1;
      if (intent.family && !e.familyFriendly) s -= 3;
      if (intent.free && e.price === 0) s += 2;
      if (intent.free && e.price > 0) s -= 3;
      return { item: e, score: s + e.interest / 200, why: [...new Set(why)].slice(0, 3) };
    })
    .filter((r) => r.score >= 1.5)
    .sort((a, b) => b.score - a.score);
}

export function rankProducts(intent: Intent, products: Product[], businesses: Business[]): Scored<Product>[] {
  return products
    .map((p) => {
      const b = businesses.find((x) => x.id === p.businessId);
      const { score, why } = scoreText(intent.tags, [...p.tags, ...(b?.tags ?? [])], textOf(p.name, p.description, p.category, b?.type));
      let s = score;
      if (intent.homeBased && b?.homeBased) {
        s += 3;
        why.unshift("home business");
      }
      if (intent.homeBased && !b?.homeBased) s -= 2;
      if (p.category === "Event rentals" && !intent.tags.includes("events")) s -= 2;
      return { item: p, score: s + (intent.wantsProducts ? 1 : 0), why: [...new Set(why)].slice(0, 3) };
    })
    .filter((r) => r.score >= 2.5)
    .sort((a, b) => b.score - a.score);
}

// ─── Business matching ──────────────────────────────────────────────
export interface MatchInput {
  title: string;
  category: EventCategory;
  description: string;
  tags: string[];
  coords: LatLng;
  evening: boolean;
  family: boolean;
  needsSponsorship: boolean;
  needsEquipment: boolean;
  needsFood: boolean;
  attendance: number;
}

export interface Match {
  businessId: string;
  score: number;
  type: CollabType;
  reason: string;
  contribution: string;
}

const categoryNeeds: Record<EventCategory, string[]> = {
  "Culture & heritage": ["heritage", "crafts", "coffee", "traditional", "hospitality"],
  Outdoors: ["outdoors", "camping", "equipment", "evening", "coffee"],
  Markets: ["market-vendor", "sweets", "crafts", "coffee", "gifts", "lighting", "print"],
  Workshops: ["education", "workshop", "crafts", "venue"],
  "Food & drink": ["coffee", "sweets", "catering", "produce", "honey", "dairy"],
  Youth: ["youth", "print", "sponsor", "equipment"],
  Family: ["family", "dairy", "sweets", "equipment", "farm"],
  Sports: ["equipment", "catering", "print", "sponsor"],
  Photography: ["print", "outdoors", "coffee", "equipment"],
  Sustainability: ["sustainability", "farm", "education", "honey", "print"],
  Entrepreneurship: ["youth", "print", "sponsor", "design"],
  Educational: ["education", "workshop", "print", "venue"],
  Community: ["hospitality", "coffee", "venue", "print", "family"],
  Volunteering: ["sustainability", "equipment", "catering", "print"],
  Other: ["venue", "print", "coffee"],
};

export function matchBusinesses(input: MatchInput, businesses: Business[]): Match[] {
  const needs = new Set([...categoryNeeds[input.category], ...input.tags]);
  if (input.evening) needs.add("evening");
  if (input.family) needs.add("family");
  if (input.needsEquipment) ["equipment", "lighting", "audio"].forEach((t) => needs.add(t));
  if (input.needsFood) ["coffee", "sweets", "catering"].forEach((t) => needs.add(t));

  return businesses
    .map((b) => {
      const overlap = b.tags.filter((t) => needs.has(t));
      const km = distanceKm(input.coords, b.coords);
      let score = 40 + overlap.length * 9;
      const reasons: string[] = [];
      if (overlap.length) reasons.push(`its focus on ${overlap.slice(0, 3).join(", ").replace(/-/g, " ")} fits a ${input.category.toLowerCase()} event`);
      if (km < 25) {
        score += 12;
        reasons.push(`it's ${Math.round(km)} km from the venue`);
      } else if (km < 80) {
        score += 5;
        reasons.push(`it's within an hour's drive (${Math.round(km)} km)`);
      } else score -= 6;
      if (b.homeBased) {
        score += 3;
        reasons.push("a home business would gain new customers");
      }
      if (input.needsSponsorship && b.sponsorBudget) {
        score += 10;
        reasons.push(`it has sponsored community events before (typically AED ${b.sponsorBudget[0].toLocaleString()}–${b.sponsorBudget[1].toLocaleString()})`);
      }
      if (b.rating >= 4.8) score += 3;

      const type = pickType(b, input);
      const contribution = suggestContribution(b, type, input);
      return {
        businessId: b.id,
        score: Math.max(0, Math.min(98, Math.round(score))),
        type,
        contribution,
        reason: reasons.length ? capitalize(`${b.name} is a strong match because ${joinNatural(reasons)}.`) : `${b.name} could support this event.`,
      };
    })
    .filter((m) => m.score >= 55)
    .sort((a, b) => b.score - a.score);
}

function pickType(b: Business, input: MatchInput): CollabType {
  if (input.needsSponsorship && b.collabTypes.includes("Financial sponsorship") && b.sponsorBudget) return "Financial sponsorship";
  if (input.needsEquipment && b.collabTypes.includes("Equipment provider")) return "Equipment provider";
  if (input.needsFood && b.collabTypes.includes("Food & beverage vendor")) return "Food & beverage vendor";
  return b.collabTypes[0];
}

function suggestContribution(b: Business, type: CollabType, input: MatchInput): string {
  const guests = input.attendance;
  switch (type) {
    case "Financial sponsorship":
      return `AED ${(b.sponsorBudget?.[0] ?? 500).toLocaleString()}–${(b.sponsorBudget?.[1] ?? 1000).toLocaleString()} in exchange for a promotional booth and logo placement`;
    case "Equipment provider":
      return b.type === "Print & signage" ? "Banners and wayfinding at youth-organiser rates" : `Seating, lighting or AV for ~${guests} guests at a youth-organiser discount`;
    case "Food & beverage vendor":
      return `A vendor stall serving ${guests} guests; suggested participation fee AED ${guests > 300 ? 150 : 80}–${guests > 300 ? 250 : 120}`;
    case "Venue partner":
      return "Host the event on site in exchange for co-branding";
    case "Co-organiser":
      return "Co-design the programme and share ticket revenue";
    case "Promotional partner":
      return "Promote to their customers and display event posters";
    default:
      return "Supply products for tastings, prizes or goodie bags";
  }
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ─── Event plan generator ───────────────────────────────────────────
export interface PlanInput {
  eventId: string;
  title: string;
  category: EventCategory;
  description: string;
  audience: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  venue: string;
  attendance: number;
  budget: number;
  paid: boolean;
  price: number;
  equipment: string[];
  sponsorship: string;
  partnerNames: string[];
  outdoor: boolean;
}

export function generatePlan(i: PlanInput): EventPlan {
  const evening = Number(i.startTime.split(":")[0]) >= 16;
  const guests = i.attendance;
  const budget = Math.max(300, i.budget);
  const shares: [string, number][] = [
    [i.outdoor ? "Equipment hire (seating, lighting, shade)" : "Venue setup & AV", 0.34],
    ["Hospitality (water, qahwa, dates)", 0.18],
    ["Printing & signage", 0.1],
    ["Safety, first aid & permits", 0.14],
    ["Volunteer kit & thank-yous", 0.08],
    ["Activities & materials", 0.1],
    ["Contingency", 0.06],
  ];
  const lines = shares.map(([item, pct]) => ({ item, amount: Math.round((budget * pct) / 10) * 10 }));

  const equipment = [
    ...new Set([
      ...i.equipment,
      ...(i.outdoor ? ["Shade or windbreaks", "Ground mats & majlis seating", "Portable lighting"] : ["Projector & screen", "Chairs in rows"]),
      ...(evening ? ["Warm lighting / festoons", "Red torches for walkways"] : ["Water station & cups"]),
      "First-aid kit",
      "PA speaker & microphone",
      "Waste & recycling bins",
      "Welcome signage",
    ]),
  ].map((item) => ({ item, done: false }));

  return {
    eventId: i.eventId,
    overview: `${i.title} is a ${i.category.toLowerCase()} event at ${i.venue} for around ${guests} people. ${i.description.trim() || "It brings people together around something local and shared."} ${i.paid ? `Tickets at AED ${i.price} help cover costs.` : "Entry is free, with costs covered by partners and vendor fees."}`,
    audience: i.audience || "Young people and families from across Al Dhafra",
    venue: `${i.venue}. ${i.outdoor ? "Check vehicle access, flat ground and a clear area for parking. Visit at the same time of day beforehand." : "Confirm capacity, accessibility and booking times with the venue manager."}`,
    budget: lines,
    equipment,
    schedule: buildSchedule(i.startTime, i.category),
    promotion: [
      "Publish the event on Hayya at least 3 weeks before — it appears in What's Happening, the map and matching members' recommendations",
      "Ask each partner business to share the event with their customers",
      `Short vertical video teaser ${evening ? "filmed at the venue at the same hour" : "showing the venue and activity"}`,
      "Posters at the town's cafés, community majlis and schools",
      "Reminder notification to RSVPs two days before and on the morning",
    ],
    timeline: [
      { when: "4 weeks before", task: "Confirm venue booking and any permissions needed", done: false },
      { when: "3 weeks before", task: "Send collaboration requests to partner businesses", done: false },
      { when: "3 weeks before", task: "Submit the event for community review and publish", done: false },
      { when: "2 weeks before", task: "Confirm equipment and volunteer roles", done: false },
      { when: "1 week before", task: "Site visit, safety walk-through and final run-sheet", done: false },
      { when: "Day before", task: "Brief volunteers; check weather and wind", done: false },
      { when: "After the event", task: "Thank partners, share photos and attendance numbers", done: false },
    ],
    partners: i.partnerNames,
    risks: [
      ...(i.outdoor ? ["Weather & wind: have a postponement date and tell attendees early", "Soft sand access: mark parking and a firm walking route"] : []),
      ...(evening ? ["Low light: lit walkways and a clear meeting point", "Temperatures drop after 9pm in winter — remind guests to bring layers"] : ["Heat & sun: shade and water every 30 minutes of activity"]),
      "Food safety: vendors should hold the relevant food-handling permits",
      "Under-18s: guardian consent for participants and volunteers",
      `Crowd: cap RSVPs at ${guests} and keep a check-in list`,
      "Permissions: confirm with the venue and relevant local authority before promoting",
    ],
    source: "demo",
    generatedAt: new Date().toISOString(),
  };
}

function buildSchedule(start: string, cat: EventCategory): ScheduleItem[] {
  const [h, m] = start.split(":").map(Number);
  const at = (mins: number) => {
    const t = h * 60 + m + mins;
    return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  };
  const core: Record<string, string[]> = {
    Markets: ["Stalls open", "Maker stories on the small stage", "Live music", "Best stall award"],
    Outdoors: ["Arrival & welcome qahwa", "Guided activity", "Free exploration", "Closing circle"],
    Workshops: ["Welcome & introductions", "Hands-on session 1", "Break", "Hands-on session 2 & show-and-tell"],
    "Food & drink": ["Stalls open", "Tasting session", "Cooking demo", "Live music"],
    Sports: ["Registration & warm-up", "Group stage", "Knockouts", "Final & awards"],
    Photography: ["Meet & briefing", "Shoot", "Second location", "Review & feedback"],
  };
  const steps = core[cat] ?? ["Arrival & welcome", "Main programme", "Community time", "Thanks & close"];
  return steps.map((title, idx) => ({ time: at(idx * 50), title }));
}

// ─── Seller copy ──────────────────────────────────────
export type CopyTask = "description" | "title" | "translate" | "promo" | "faq";

export function sellerCopy(task: CopyTask, p: { name: string; description: string; category: string; price: number; unit: string; businessName: string; area: string }): string {
  const base = p.description.trim().replace(/\s+/g, " ");
  switch (task) {
    case "description":
      return `${base ? base.replace(/\.?$/, ".") + " " : ""}Made in small batches by ${p.businessName} in ${p.area}, using local ingredients where we can. Order ahead for collection or ask about delivery — and tell us if it's a gift, we'll wrap it.`;
    case "title": {
      const adj = /date|luqaimat|maamoul|cake|bread/i.test(p.name) ? "Fresh" : /honey|coffee|bakhoor|attar/i.test(p.name) ? "Small-batch" : "Handmade";
      return `${adj} ${p.name} · ${p.area}`;
    }
    case "translate":
      return ARABIC_SAMPLES[p.category] ?? `${p.name} — منتج محلي من ${p.area}. اطلبه الآن من ${p.businessName}.`;
    case "promo":
      return `✨ ${p.name} is back at ${p.businessName}! ${base.split(".")[0]}. AED ${p.price} / ${p.unit}. Order on Hayya and support a local maker in ${p.area}.`;
    case "faq":
      return `Q: How fresh is it?\nA: Made to order — we never sell yesterday's batch.\n\nQ: Can I collect?\nA: Yes, collection times are on our storefront.\n\nQ: Do you cater for events?\nA: Yes — send us an enquiry with the date and number of guests.`;
  }
}

const ARABIC_SAMPLES: Record<string, string> = {
  "Homemade food": "حلويات منزلية طازجة تُحضّر حسب الطلب بمكونات محلية من ليوا. متوفرة للاستلام أو التوصيل.",
  "Traditional food": "أطباق إماراتية تقليدية بوصفات الجدات، تُحضّر طازجة يومياً.",
  "Coffee & beverages": "قهوة عربية محمّصة بعناية مع الهيل والزعفران، مثالية للمجالس والضيافة.",
  "Farm & fresh produce": "منتجات طازجة من مزرعة عائلية في ليوا، تُقطف صباح يوم التوصيل.",
  "Handmade crafts": "حرفة يدوية تراثية منسوجة بأيدي حرفيات من الظفرة.",
};

// ─── Moderation assistant ───────────────────────────────────────────
const sensitiveWords = /\b(oryx|gazelle|falcon nest|nest|houbara|turtle|dugong|eggs? laid|den)\b/i;
const phone = /(\+?971|\b05\d)[\s-]?\d{1,3}[\s-]?\d{3}[\s-]?\d{3,4}/;
const link = /https?:\/\/|www\./i;
const spammy = /\b(buy now|discount code|follow me|dm me|whatsapp|giveaway)\b/i;

export function moderateSighting(s: Pick<Sighting, "title" | "description" | "category" | "coords" | "submittedAt">, existing: Sighting[]): AICheck {
  const text = `${s.title} ${s.description}`;
  const flags: string[] = [];
  const suggestedCategory = suggestCategory(text) ?? s.category;
  const sensitive = s.category === "Wildlife" || sensitiveWords.test(text);
  if (phone.test(text)) flags.push("Contains a phone number");
  if (link.test(text)) flags.push("Contains an external link");
  if (spammy.test(text)) flags.push("Promotional or spam-like wording");
  if (sensitive) flags.push("Sensitive wildlife — public pin blurred to ~5 km");
  if (s.description.trim().length < 15) flags.push("Very short description");
  const dup = existing.find(
    (e) => e.status !== "Rejected" && e.category === s.category && distanceKm(e.coords, s.coords) < 3 && Math.abs(Date.parse(e.submittedAt) - Date.parse(s.submittedAt)) < 3 * 86400e3,
  );
  if (dup) flags.push(`Possible duplicate of “${dup.title}”`);
  const serious = flags.filter((f) => !f.startsWith("Sensitive") && !f.startsWith("Very short")).length;
  return {
    suggestedCategory,
    duplicateOf: dup?.id,
    flags,
    sensitive,
    recommendation: serious >= 2 ? "Reject" : serious === 1 || dup ? "Review closely" : "Approve",
    confidence: Math.round((0.92 - flags.length * 0.08) * 100) / 100,
    source: "demo",
  };
}

function suggestCategory(text: string): SightingCategory | null {
  const t = text.toLowerCase();
  if (/rainbow|meteor|stars?|moon|cloud|storm|fog|sky|fireball/.test(t)) return "Sky & weather";
  if (/flamingo|oryx|gazelle|bird|fox|camel herd|wildlife|turtle/.test(t)) return "Wildlife";
  if (/pop-?up|stall|cart|truck/.test(t)) return "Pop-up";
  if (/opened|new shop|new café|new cafe|launch/.test(t)) return "New business";
  if (/gathering|majlis|crowd|celebrat/.test(t)) return "Gathering";
  if (/photo|view|spot|golden hour/.test(t)) return "Photo spot";
  return null;
}
