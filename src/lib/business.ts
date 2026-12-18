// Business accounts: what a business fills in, when it can submit, and how an application moves through review.
// Pure and shared: the server enforces these rules (src/app/api/business/…), the onboarding screens show them.
import type { Availability, ProductCategory } from "./types.ts";
import { EMIRATE_IDS, inUae, isAreaOf, isEmirate, type Emirate } from "../data/uae.ts";

export const MIN_PRODUCTS = 4;

export const BUSINESS_CATEGORIES = [
  "Home business",
  "Food & drink",
  "Café or restaurant",
  "Farm & fresh produce",
  "Crafts & handmade",
  "Fashion & accessories",
  "Beauty & fragrance",
  "Retail shop",
  "Tourism & experiences",
  "Events & rentals",
  "Services",
  "Other",
] as const;
export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  "Homemade food",
  "Traditional food",
  "Coffee & beverages",
  "Farm & fresh produce",
  "Handmade crafts",
  "Clothing & accessories",
  "Local products",
  "Gifts & speciality",
  "Event rentals",
];
export const AVAILABILITY: Availability[] = ["In stock", "Limited", "Pre-order", "Seasonal", "Sold out"];

export const LICENCE_AUTHORITIES = [
  "Abu Dhabi Department of Economic Development",
  "Dubai Department of Economy and Tourism",
  "Sharjah Economic Development Department",
  "Ajman Department of Economic Development",
  "Umm Al Quwain Department of Economic Development",
  "Ras Al Khaimah Department of Economic Development",
  "Fujairah Department of Industry and Economy",
  "Free zone authority",
  "Other",
] as const;

export type BusinessStatus = "draft" | "submitted" | "under_review" | "approved" | "changes_requested" | "rejected";

export const STATUS_LABEL: Record<BusinessStatus, string> = {
  draft: "Draft",
  submitted: "Submitted for review",
  under_review: "Under review",
  approved: "Approved",
  changes_requested: "Changes requested",
  rejected: "Rejected",
};

export interface Socials {
  instagram?: string;
  tiktok?: string;
  x?: string;
  facebook?: string;
}

/** The public part of a business. */
export interface BusinessProfile {
  name: string;
  category: BusinessCategory | "";
  description: string;
  email: string;
  phone: string;
  /** Show the email and phone on the public storefront (off by default; enquiries go through Hayya). */
  showContact: boolean;
  website: string;
  socials: Socials;
  emirate: Emirate | "";
  area: string;
  address: string;
  coords: [number, number] | null;
  logo: string;
  cover: string;
}

/** Private: only the business and Hayya's administrators ever see it. */
export interface Verification {
  licenceNumber: string;
  issuingEmirate: Emirate | "";
  authority: string;
  /** Id of a private uploaded file (PDF or image of the licence). */
  licenceFile: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  termsAccepted: boolean;
}

export interface ProductInput {
  name: string;
  category: ProductCategory | "";
  description: string;
  /** Image URLs: uploaded files (/api/files/…). At least one. */
  images: string[];
  price: number | null;
  priceOnRequest: boolean;
  unit: string;
  availability: Availability;
  /** Sizes, flavours, colours or anything else worth knowing (optional, free text). */
  details: string;
}

export const emptyProfile = (): BusinessProfile => ({
  name: "",
  category: "",
  description: "",
  email: "",
  phone: "",
  showContact: false,
  website: "",
  socials: {},
  emirate: "",
  area: "",
  address: "",
  coords: null,
  logo: "",
  cover: "",
});

export const emptyVerification = (): Verification => ({
  licenceNumber: "",
  issuingEmirate: "",
  authority: "",
  licenceFile: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
  termsAccepted: false,
});

export const emptyProduct = (): ProductInput => ({
  name: "",
  category: "",
  description: "",
  images: [],
  price: null,
  priceOnRequest: false,
  unit: "",
  availability: "In stock",
  details: "",
});

// ── Normalising what arrives from a form or a request ─────────────

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : "");
/** Uploaded files are referenced by their own URL; nothing else is accepted as an image. */
export const isFileUrl = (v: unknown): v is string => typeof v === "string" && /^\/api\/files\/f-[0-9a-f]{16,32}$/.test(v);
const fileUrl = (v: unknown) => (isFileUrl(v) ? v : "");

function coords(v: unknown): [number, number] | null {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const [a, b] = v.map(Number);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !inUae([a, b])) return null;
  return [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6];
}

export function normaliseProfile(input: unknown): BusinessProfile {
  const i = (input ?? {}) as Record<string, unknown>;
  const s = (i.socials ?? {}) as Record<string, unknown>;
  const emirate = isEmirate(i.emirate) ? i.emirate : "";
  const area = str(i.area, 60);
  return {
    name: str(i.name, 60),
    category: (BUSINESS_CATEGORIES as readonly string[]).includes(i.category as string) ? (i.category as BusinessCategory) : "",
    description: text(i.description, 1200),
    email: str(i.email, 120).toLowerCase(),
    phone: str(i.phone, 24),
    showContact: i.showContact === true,
    website: str(i.website, 200),
    socials: { instagram: str(s.instagram, 120), tiktok: str(s.tiktok, 120), x: str(s.x, 120), facebook: str(s.facebook, 200) },
    emirate,
    area: emirate && isAreaOf(emirate, area) ? area : "",
    address: str(i.address, 200),
    coords: coords(i.coords),
    logo: fileUrl(i.logo),
    cover: fileUrl(i.cover),
  };
}

export function normaliseVerification(input: unknown): Verification {
  const i = (input ?? {}) as Record<string, unknown>;
  return {
    licenceNumber: str(i.licenceNumber, 40),
    issuingEmirate: isEmirate(i.issuingEmirate) ? i.issuingEmirate : "",
    authority: (LICENCE_AUTHORITIES as readonly string[]).includes(i.authority as string) ? (i.authority as string) : "",
    licenceFile: fileUrl(i.licenceFile),
    contactName: str(i.contactName, 60),
    contactPhone: str(i.contactPhone, 24),
    contactEmail: str(i.contactEmail, 120).toLowerCase(),
    termsAccepted: i.termsAccepted === true,
  };
}

export function normaliseProduct(input: unknown): ProductInput {
  const i = (input ?? {}) as Record<string, unknown>;
  const price = i.price === null || i.price === "" || i.price === undefined ? null : Number(i.price);
  const images = Array.isArray(i.images) ? [...new Set(i.images.filter(isFileUrl))].slice(0, 6) : [];
  return {
    name: str(i.name, 80),
    category: PRODUCT_CATEGORIES.includes(i.category as ProductCategory) ? (i.category as ProductCategory) : "",
    description: text(i.description, 800),
    images,
    price: price !== null && Number.isFinite(price) && price > 0 && price < 1_000_000 ? Math.round(price * 100) / 100 : null,
    priceOnRequest: i.priceOnRequest === true,
    unit: str(i.unit, 30),
    availability: AVAILABILITY.includes(i.availability as Availability) ? (i.availability as Availability) : "In stock",
    details: text(i.details, 400),
  };
}

// ── Checks ─────────────────────────────────────────────

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** UAE numbers: +971 / 00971 / 0, then 8–9 digits (spaces and dashes allowed). */
export const isUaePhone = (p: string) => /^(?:\+971|00971|0)\d{8,9}$/.test(p.replace(/[\s-]/g, ""));
const isUrl = (u: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(u);

export type Problems = Record<string, string>;

export function detailsProblems(p: BusinessProfile): Problems {
  const e: Problems = {};
  if (p.name.length < 2) e.name = "Enter your business name.";
  if (!p.category) e.category = "Choose a category.";
  if (p.description.length < 40) e.description = "Describe your business in at least 40 characters.";
  if (!EMAIL.test(p.email)) e.email = "Enter a business email, like hello@yourbusiness.ae.";
  if (!isUaePhone(p.phone)) e.phone = "Enter a UAE number, like 050 123 4567 or +971 50 123 4567.";
  if (p.website && !isUrl(p.website)) e.website = "Enter the full address, starting with https://";
  return e;
}

export function locationProblems(p: BusinessProfile): Problems {
  const e: Problems = {};
  if (!p.emirate) e.emirate = "Choose an emirate.";
  if (!p.area) e.area = "Choose a city or area.";
  if (p.address.length < 6) e.address = "Enter the full address.";
  if (!p.coords) e.coords = "Place the pin on the map.";
  return e;
}

export function imageProblems(p: BusinessProfile): Problems {
  const e: Problems = {};
  if (!p.logo) e.logo = "Add a logo or profile picture.";
  if (!p.cover) e.cover = "Add a cover picture.";
  return e;
}

export function verificationProblems(v: Verification): Problems {
  const e: Problems = {};
  if (!/^[A-Za-z0-9/-]{3,40}$/.test(v.licenceNumber.replace(/\s/g, ""))) e.licenceNumber = "Enter the trade licence number as it appears on the licence.";
  if (!v.issuingEmirate) e.issuingEmirate = "Choose the emirate that issued the licence.";
  if (!v.authority) e.authority = "Choose the issuing authority.";
  if (!v.licenceFile) e.licenceFile = "Upload a copy of the trade licence.";
  if (v.contactName.length < 2) e.contactName = "Enter the name of the person we can contact.";
  if (!isUaePhone(v.contactPhone)) e.contactPhone = "Enter a UAE number for verification.";
  if (!EMAIL.test(v.contactEmail)) e.contactEmail = "Enter an email for verification.";
  if (!v.termsAccepted) e.termsAccepted = "Agree to the business terms to continue.";
  return e;
}

export function productProblems(p: ProductInput): Problems {
  const e: Problems = {};
  if (p.name.length < 2) e.name = "Enter the product name.";
  if (!p.category) e.category = "Choose a category.";
  if (p.description.length < 15) e.description = "Describe the product in at least 15 characters.";
  if (p.images.length < 1) e.images = "Add at least one photo.";
  if (!p.priceOnRequest && p.price === null) e.price = "Enter a price, or choose price on request.";
  return e;
}

export const isValidProduct = (p: ProductInput) => Object.keys(productProblems(normaliseProduct(p))).length === 0;
export const validProductCount = (list: ProductInput[]) => list.filter(isValidProduct).length;

export type StepId = "details" | "location" | "images" | "products" | "verification";

export interface ChecklistItem {
  id: StepId;
  label: string;
  done: boolean;
  /** e.g. "2/4" for products */
  progress?: string;
}

export function checklist(profile: BusinessProfile, verification: Verification, products: ProductInput[]): ChecklistItem[] {
  const n = validProductCount(products);
  return [
    { id: "details", label: "Business details", done: !Object.keys(detailsProblems(profile)).length },
    { id: "location", label: "Business location", done: !Object.keys(locationProblems(profile)).length },
    { id: "images", label: "Logo and cover", done: !Object.keys(imageProblems(profile)).length },
    { id: "products", label: "Products added", done: n >= MIN_PRODUCTS, progress: `${Math.min(n, MIN_PRODUCTS)}/${MIN_PRODUCTS}` },
    { id: "verification", label: "Verification information", done: !Object.keys(verificationProblems(verification)).length },
  ];
}

/** Why the application can't be submitted yet (empty when it can). */
export function submitBlockers(status: BusinessStatus, profile: BusinessProfile, verification: Verification, products: ProductInput[]): string[] {
  const out: string[] = [];
  if (!canSubmitFrom(status)) out.push(status === "approved" ? "This business is already approved." : "This application is already with the reviewers.");
  for (const c of checklist(profile, verification, products)) {
    if (!c.done) out.push(c.id === "products" ? `Add at least ${MIN_PRODUCTS} complete products (${c.progress}).` : `Complete: ${c.label}.`);
  }
  return out;
}

/** The business can still change its application (not while a reviewer has it). */
export const canEdit = (s: BusinessStatus) => s === "draft" || s === "changes_requested" || s === "rejected" || s === "approved";
/** Can (re)submit for review. */
export const canSubmitFrom = (s: BusinessStatus) => s === "draft" || s === "changes_requested" || s === "rejected";
/** Fields that are locked once Hayya has approved the business (changing them needs a new review). */
export const LOCKED_WHEN_APPROVED: (keyof BusinessProfile)[] = ["name"];

export type AdminAction = "start_review" | "approve" | "request_changes" | "reject";

const NEXT: Record<AdminAction, { from: BusinessStatus[]; to: BusinessStatus; needsNote: boolean }> = {
  start_review: { from: ["submitted"], to: "under_review", needsNote: false },
  approve: { from: ["submitted", "under_review"], to: "approved", needsNote: false },
  request_changes: { from: ["submitted", "under_review", "approved"], to: "changes_requested", needsNote: true },
  reject: { from: ["submitted", "under_review", "approved"], to: "rejected", needsNote: true },
};

/** The status an administrator's action leads to, or an error. */
export function adminTransition(from: BusinessStatus, action: AdminAction, note: string): { ok: true; to: BusinessStatus } | { ok: false; error: string } {
  const rule = NEXT[action];
  if (!rule) return { ok: false, error: "Unknown action" };
  if (!rule.from.includes(from)) return { ok: false, error: `Can't ${action.replace("_", " ")} an application that is ${STATUS_LABEL[from].toLowerCase()}.` };
  if (rule.needsNote && note.trim().length < 5) return { ok: false, error: "Tell the business what to change (at least a few words)." };
  return { ok: true, to: rule.to };
}

/** Only approved businesses have a public storefront. */
export const isPublic = (s: BusinessStatus) => s === "approved";

export const EMIRATE_CHOICES = EMIRATE_IDS;
