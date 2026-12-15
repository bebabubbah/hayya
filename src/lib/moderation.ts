// Automatic pre-checks for community contributions, in English and Arabic.
// They only spot patterns and send a contribution to a human moderator with reasons attached.
// They are NOT fact-checking: a historical claim is flagged for a person to check, never judged true or false.

import type { FlagKind } from "@/data/sharing";

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
/** Arabic-Indic digits to Latin, and Arabic letter variants folded, so one pattern covers both. */
export function normalise(s: string) {
  return s
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[إأآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[ً-ْ]/g, "")
    .toLowerCase();
}

const has = (text: string, list: (string | RegExp)[]) => list.some((p) => (typeof p === "string" ? text.includes(p) : p.test(text)));

// Kept short on purpose: the goal is to route to a person, not to police every word.
const PROFANITY: (string | RegExp)[] = [/\bf+u+c+k/, /\bshit/, /\bbitch/, /\bbastard/, /\basshole/, /\bcrap\b/, "يلعن", "تبا لك", "حقير", "وسخ", "كلب ابن"];
const HARASSMENT: (string | RegExp)[] = [
  /\byou(?:'re| are) (?:stupid|ugly|an idiot|useless|worthless)/,
  /\b(?:idiot|stupid|loser)\b/,
  /\bshame on (?:him|her|them)\b/,
  /\b(?:expose|exposing) (?:him|her|them)\b/,
  "غبي",
  "فضحه",
  "فضحها",
  "يا حمار",
];
const HATE: (string | RegExp)[] = [
  /\b(?:all|those|these) (?:foreigners|expats|indians|pakistanis|filipinos|arabs|westerners|africans|women|men|jews|christians|muslims|hindus)\b.{0,40}\b(?:are|should|must|never)\b/,
  /\bgo back to (?:your|their) country\b/,
  "كل الاجانب",
  "ارجعوا لبلادكم",
];
const SPAM: (string | RegExp)[] = [/https?:\/\//, /\bwww\./, /\.(?:com|net|ae|shop|store)\b/, /!{3,}/, /\bwhats ?app\b/, /\bcall now\b/, /\bdm (?:me|us)\b/, /\bdiscount\b/, /\blimited (?:stock|offer)\b/, "واتساب", "عرض محدود", "خصم"];
const COMMERCE: (string | RegExp)[] = [/\baed\s?\d/, /\d+\s?(?:aed|dhs?|dirhams?)\b/, /\b(?:for sale|selling|sell|price|prices|buy now|per kilo|per kg)\b/, "درهم", "للبيع", "ابيع", "نبيع", "بسعر", "السعر", "اسعار"];
const PERSONAL: (string | RegExp)[] = [
  /(?:\+?971|00971|\b0)\s?5\d[\s-]?\d{3}[\s-]?\d{4}/,
  /\b\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/,
  /[\w.+-]+@[\w-]+\.[\w.]+/,
  /\b(?:villa|house|flat|apartment|building)\s?(?:no\.?|number|#)?\s?\d+/,
  /\bstreet\s?\d+/,
  /\bemirates id\b|\b784-?\d{4}/,
  "فيلا رقم",
  "شقة رقم",
  "رقم البيت",
  "شارع رقم",
  "رقم تلفوني",
  "رقم الهوية",
];
const PRIVACY: (string | RegExp)[] = [/\bwithout (?:asking|permission|telling)\b/, /\bsecretly\b/, /\bdidn'?t (?:ask|tell)\b/, /\bmy (?:neighbou?r|classmate|teacher|colleague)'?s? (?:photo|picture|address|number)/, "بدون علمه", "بدون علمها", "بدون اذن", "صورته بدون", "صورتها بدون"];
const COPYRIGHT: (string | RegExp)[] = [/\bcopied from\b/, /\bfrom (?:the internet|google|instagram|tiktok|facebook|youtube)\b/, /©|\ball rights reserved\b/, /\blyrics\b/, "منقول", "من النت", "من جوجل", "حقوق النشر"];
const HISTORY: (string | RegExp)[] = [
  /\b1[5-9]\d\d\b/,
  /\b(?:the )?(?:first|oldest|only|last) (?:one )?(?:in|of) (?:the )?(?:whole |entire )?(?:region|country|uae|emirates|area|gulf|world)\b/,
  /\bhistorically\b|\bin ancient times\b|\bfor (?:centuries|thousands of years)\b|\bbuilt (?:in|by)\b|\bfounded\b/,
  "اول واحد",
  "الاقدم",
  "اقدم بيت",
  "اقدم بئر",
  "اقدم مسجد",
  "اقدم شجرة",
  "منذ قرون",
  "تاريخيا",
  "بني عام",
  "بناه",
  "تاسس",
  /عام 1[5-9]\d\d/,
];

export interface CheckInput {
  title: string;
  description: string;
  honours?: string;
  hasPhoto: boolean;
  hasAudio: boolean;
}

/** Returns the reasons a moderator should look closely. An empty list still goes to review. */
export function autoCheck(input: CheckInput): FlagKind[] {
  const text = normalise(`${input.title}\n${input.description}\n${input.honours ?? ""}`);
  const flags: FlagKind[] = [];
  if (has(text, PROFANITY)) flags.push("language");
  if (has(text, HARASSMENT)) flags.push("harassment");
  if (has(text, HATE)) flags.push("hate");
  const letters = (input.title + input.description).replace(/[^A-Za-z]/g, "");
  const caps = letters.replace(/[^A-Z]/g, "").length;
  if (has(text, SPAM) || (letters.length > 24 && caps / letters.length > 0.6)) flags.push("spam");
  if (has(text, PERSONAL)) flags.push("personal");
  if (has(text, PRIVACY)) flags.push("privacy");
  if (has(text, COPYRIGHT)) flags.push("copyright");
  if (has(text, HISTORY)) flags.push("history");
  if (has(text, COMMERCE)) flags.push("commerce");
  // Images and recordings can't be checked automatically here, so a person always looks at them.
  if (input.hasPhoto || input.hasAudio) flags.push("media");
  return flags;
}

/** Phone numbers, email addresses, home addresses or ID numbers in a message (English or Arabic). */
export const hasPersonalInfo = (text: string) => has(normalise(text), PERSONAL);
