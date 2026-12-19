// Shared domain model. Every page reads from the same seeded dataset
// (src/data) plus the persisted demo state (src/store), so relationships
// stay consistent: an event's organiser exists, a sponsor is a real listed
// business, a stamp references an event or place, and so on.

export type LatLng = [number, number];

/** Towns in Al Dhafra, where Hayya started. They stay part of the wider UAE map. */
export type DhafraTown =
  | "Liwa"
  | "Madinat Zayed"
  | "Mirfa"
  | "Ruwais"
  | "Ghayathi"
  | "Sila"
  | "Sir Bani Yas"
  | "Delma"
  | "Jebel Dhanna";

/** Cities and areas across the seven emirates (see src/data/uae.ts). */
export type UaeAreaName =
  | "Abu Dhabi city"
  | "Khalifa City"
  | "Saadiyat Island"
  | "Yas Island"
  | "Al Ain"
  | "Deira"
  | "Bur Dubai"
  | "Downtown Dubai"
  | "Jumeirah"
  | "Dubai Marina"
  | "Al Barsha"
  | "Al Qudra"
  | "Hatta"
  | "Sharjah city"
  | "Al Dhaid"
  | "Mleiha"
  | "Khor Fakkan"
  | "Kalba"
  | "Dibba Al Hisn"
  | "Ajman city"
  | "Al Manama"
  | "Masfout"
  | "Umm Al Quwain city"
  | "Falaj Al Mualla"
  | "Ras Al Khaimah city"
  | "Al Jazirah Al Hamra"
  | "Al Marjan Island"
  | "Jebel Jais"
  | "Fujairah city"
  | "Dibba Al Fujairah"
  | "Al Bidyah"
  | "Masafi";

/** A city or area anywhere in the UAE. */
export type Area = DhafraTown | UaeAreaName;

/** Older, emirate-level homes kept so existing accounts stay valid. */
export type Elsewhere = "Abu Dhabi city" | "Al Ain" | "Dubai" | "Sharjah" | "Ajman" | "Umm Al Quwain" | "Ras Al Khaimah" | "Fujairah";

/** A person's home: any listed area in the UAE (or an emirate, for older accounts). */
export type HomeArea = Area | Elsewhere;

/** Where a record comes from. Real public landmarks vs fictional prototype data. */
export type Provenance = "landmark" | "demo";

export type Role = "member" | "organiser" | "business" | "admin";

export interface User {
  id: string;
  name: string;
  handle: string;
  role: Role;
  area: HomeArea;
  age?: number;
  bio: string;
  /** Two-letter initials are rendered on a coloured disc — no real faces. */
  color: string;
  interests: string[];
  xp: number;
  joined: string;
  businessId?: string;
  skills?: string[];
}

// ─── Places ──────────────────────────────────────────────
export type PlaceCategory =
  | "nature"
  | "heritage"
  | "outdoor"
  | "food"
  | "farm"
  | "market"
  | "photography"
  | "family"
  | "beach"
  | "venue";

export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  area: Area;
  coords: LatLng;
  image: string;
  summary: string;
  description: string;
  tags: string[];
  hours?: string;
  bestTime?: string;
  familyFriendly: boolean;
  free: boolean;
  provenance: Provenance;
  /** Approximate pin for fictional venues — never a fabricated street address. */
  approximate: boolean;
  popularity: number;
  gem?: boolean;
  seasonal?: string;
  businessId?: string;
  stampId?: string;
}

// ─── Businesses & products ───────────────────────────────
export type BusinessType =
  | "Home bakery"
  | "Coffee roaster"
  | "Family farm"
  | "Crafts studio"
  | "Traditional kitchen"
  | "Apiary"
  | "Home fragrance"
  | "Equipment rental"
  | "Dairy"
  | "Print & signage";

export type CollabType =
  | "Financial sponsorship"
  | "Food & beverage vendor"
  | "Equipment provider"
  | "Product partner"
  | "Promotional partner"
  | "Co-organiser"
  | "Venue partner";

export interface Business {
  id: string;
  name: string;
  type: BusinessType;
  tagline: string;
  story: string;
  area: Area;
  coords: LatLng;
  image: string;
  ownerName: string;
  homeBased: boolean;
  since: number;
  tags: string[];
  collabTypes: CollabType[];
  rating: number;
  reviews: number;
  delivery: string;
  collection: string;
  responseTime: string;
  sponsorBudget?: [number, number];
}

export type ProductCategory =
  | "Homemade food"
  | "Traditional food"
  | "Coffee & beverages"
  | "Farm & fresh produce"
  | "Handmade crafts"
  | "Clothing & accessories"
  | "Local products"
  | "Gifts & speciality"
  | "Event rentals";

export type Availability = "In stock" | "Limited" | "Pre-order" | "Seasonal" | "Sold out";

export interface Product {
  id: string;
  businessId: string;
  name: string;
  category: ProductCategory;
  price: number;
  unit: string;
  image: string;
  description: string;
  availability: Availability;
  tags: string[];
  leadTime?: string;
  featured?: boolean;
  views?: number;
  saves?: number;
}

// ─── Events ─────────────────────────────────────────────
export type EventCategory =
  | "Culture & heritage"
  | "Outdoors"
  | "Markets"
  | "Workshops"
  | "Food & drink"
  | "Youth"
  | "Family"
  | "Sports"
  | "Photography"
  | "Sustainability"
  | "Entrepreneurship"
  | "Educational"
  | "Community"
  | "Volunteering"
  | "Other";

export type EventStatus =
  | "Draft"
  | "Pending review"
  | "Approved"
  | "Rejected"
  | "Published"
  | "Completed";

export interface ScheduleItem {
  time: string;
  title: string;
  detail?: string;
}

export interface EventSponsor {
  businessId: string;
  role: CollabType;
}

export interface HayyaEvent {
  id: string;
  title: string;
  category: EventCategory;
  image: string;
  organiserId: string;
  start: string; // ISO, Asia/Dubai offset
  end: string;
  area: Area;
  venue: string;
  placeId?: string;
  coords: LatLng;
  summary: string;
  description: string;
  schedule: ScheduleItem[];
  price: number; // AED, 0 = free
  capacity: number;
  registered: number;
  sponsors: EventSponsor[];
  accessibility: string[];
  tags: string[];
  status: EventStatus;
  communityCreated: boolean;
  familyFriendly: boolean;
  featured?: boolean;
  stampId?: string;
  interest: number;
  /** Optional details from the event-creation workflow. */
  format?: EventFormat;
  onlineLink?: string;
  language?: string;
  /** Registration rules */
  rsvpRequired?: boolean;
  waitlist?: boolean;
  registrationCloses?: string;
  requirements?: string;
  /** What the organiser is looking for (volunteers, vendors, sponsors…) */
  needs?: CollabNeed[];
  /** What happened, written by the organiser after the event. */
  outcome?: string;
  updatedAt?: string;
}

export type EventFormat = "In person" | "Online" | "Hybrid";
export type CollabNeed = "Volunteers" | "Vendors" | "Sponsors" | "Workshop hosts" | "Speakers" | "Equipment" | "Community partners";

// ─── Community sightings ─────────────────────────────────
export type SightingCategory =
  | "Sky & weather"
  | "Wildlife"
  | "Pop-up"
  | "Gathering"
  | "Photo spot"
  | "New business"
  | "Landscape";

/** Moderation decides visibility; trust says how well-supported it is. */
export type ModerationStatus = "Pending review" | "Approved" | "Rejected";
export type TrustLevel = "Community submitted" | "Community confirmed" | "Officially verified";

export interface AICheck {
  suggestedCategory: SightingCategory;
  duplicateOf?: string;
  flags: string[];
  sensitive: boolean;
  recommendation: "Approve" | "Review closely" | "Reject";
  confidence: number;
  source: AISource;
}

export interface Sighting {
  id: string;
  title: string;
  category: SightingCategory;
  image: string;
  description: string;
  coords: LatLng;
  /** Sensitive wildlife locations are blurred to a ~5 km area. */
  precision: "exact" | "approximate";
  area: Area;
  submittedBy: string;
  submittedAt: string;
  status: ModerationStatus;
  trust: TrustLevel;
  confirmations: number;
  confirmedByMe?: boolean;
  aiCheck?: AICheck;
  rejectionReason?: string;
}

// ─── Organise ────────────────────────────────────────────
export interface EventIdea {
  id: string;
  title: string;
  category: EventCategory;
  image: string;
  concept: string;
  why: string;
  signals: string[];
  audience: string;
  attendance: [number, number];
  venueType: string;
  venuePlaceId?: string;
  budget: [number, number];
  partnerIds: string[];
  timing: string;
  benefit: string;
  createdAt: string;
}

export interface PlanBudgetLine {
  item: string;
  amount: number;
}

export interface EventPlan {
  eventId: string;
  overview: string;
  audience: string;
  venue: string;
  budget: PlanBudgetLine[];
  equipment: { item: string; done: boolean }[];
  schedule: ScheduleItem[];
  promotion: string[];
  timeline: { when: string; task: string; done: boolean }[];
  partners: string[];
  risks: string[];
  source: AISource;
  generatedAt: string;
}

/** Suggested/Saved/Dismissed are matching states; the rest track a proposal sent through Hayya. */
export type CollabStatus = "Suggested" | "Saved" | "Draft" | "Sent" | "Viewed" | "Interested" | "In discussion" | "Accepted" | "Declined" | "Withdrawn" | "Countered" | "Dismissed";

export interface CollabOffer {
  sponsorAmount?: number;
  vendorFee?: number;
  revenueSharePct?: number;
  contribution?: string;
  benefits?: string;
}

export interface Collaboration {
  id: string;
  eventId: string;
  businessId: string;
  organiserId: string;
  type: CollabType;
  reason: string;
  score: number;
  message?: string;
  offer: CollabOffer;
  status: CollabStatus;
  history: CollabEntry[];
  /** A structured sponsorship proposal, when the organiser has written one. */
  proposal?: SponsorshipProposal;
}

export interface CollabEntry {
  at: string;
  by: string;
  text: string;
  /** status: a change of state; message: a question or reply; offer: in-kind or cash support offered */
  kind?: "status" | "message" | "offer";
  /** who wrote it, for showing the thread from each side */
  side?: "organiser" | "business";
}

export type SponsorTier = "Main event supporter" | "Community supporter" | "In-kind supporter" | "Venue partner" | "Equipment partner";

export interface SponsorOption {
  tier: SponsorTier;
  /** what the organiser is asking for, in their words */
  ask: string;
  /** cash value asked, or the estimated value of in-kind support (AED) */
  value: number;
  inKind: boolean;
  /** how the supporter would be thanked, in the organiser's own words */
  acknowledgement: string;
}

export interface SponsorshipProposal {
  purpose: string;
  audience: string;
  /** always shown as an estimate */
  expectedAttendance: number;
  organiserNote: string;
  requested: string;
  options: SponsorOption[];
  includeBudget: boolean;
  contact: string;
  updatedAt: string;
}

// ─── Event registrations, chat and support ───────────────
export interface Registration {
  id: string;
  eventId: string;
  userId: string;
  at: string;
  status: "Going" | "Waitlist" | "Cancelled";
  attended?: boolean;
}

export interface Announcement {
  id: string;
  eventId: string;
  authorId: string;
  text: string;
  at: string;
}

export interface ChatMessage {
  id: string;
  eventId: string;
  userId: string;
  text: string;
  at: string;
  kind: "message" | "announcement";
  hidden?: boolean;
}

export interface ChatReport {
  id: string;
  messageId: string;
  eventId: string;
  reporterId: string;
  reason: string;
  at: string;
  status: "Open" | "Removed" | "Dismissed";
}

export type BudgetCategory =
  | "Venue"
  | "Equipment"
  | "Materials"
  | "Food and refreshments"
  | "Transportation"
  | "Marketing and printing"
  | "Decorations"
  | "Permits and requirements"
  | "Accessibility"
  | "Other";

export interface BudgetItem {
  id: string;
  eventId: string;
  category: BudgetCategory;
  name: string;
  unitCost: number;
  qty: number;
  notes: string;
  /** Estimated: the organiser's guess. Confirmed: a price the organiser has confirmed with a supplier. */
  priceStatus: "Estimated" | "Confirmed";
}

export type SupportKind = BudgetCategory | "Volunteers" | "Speakers" | "Workshop instructors" | "Professional services";

export interface SupportRequest {
  id: string;
  eventId: string;
  kind: SupportKind;
  what: string;
  why: string;
  qty: number;
  neededBy: string;
  preference: "Cash" | "In-kind" | "Either";
  /** estimated value in AED, 0 if not applicable */
  value: number;
  status: "Open" | "Offered" | "Secured";
  createdAt: string;
}

/**
 * Support from someone else. Pledged: offered, not yet confirmed. Confirmed: agreed in writing
 * (counts as secured). Received: cash actually received or goods actually delivered.
 */
export interface Commitment {
  id: string;
  eventId: string;
  from: string;
  businessId?: string;
  type: "Cash" | "In-kind";
  description: string;
  value: number;
  status: "Pledged" | "Confirmed" | "Received" | "Withdrawn";
  requestId?: string;
  collabId?: string;
  at: string;
}

export interface EventFeedback {
  id: string;
  eventId: string;
  userId: string;
  rating: number;
  text: string;
  at: string;
}

/** An unfinished event in the creation workflow. */
export interface EventDraft {
  id: string;
  ownerId: string;
  step: number;
  updatedAt: string;
  form: EventDraftForm;
  /** set once the draft has become an event */
  eventId?: string;
}

export interface EventDraftForm {
  title: string;
  summary: string;
  description: string;
  category: EventCategory;
  image: string;
  language: string;
  organiserName: string;
  organiserNote: string;
  date: string;
  start: string;
  end: string;
  format: EventFormat;
  venue: string;
  placeId: string;
  area: Area;
  coords: LatLng | null;
  onlineLink: string;
  capacity: number;
  price: number;
  rsvpRequired: boolean;
  waitlist: boolean;
  registrationCloses: string;
  requirements: string;
  familyFriendly: boolean;
  accessibility: string[];
  needs: CollabNeed[];
  needsNote: string;
  template?: string;
  audience?: string;
  /** budget lines and support requests written while drafting; they attach to the event when it is created */
  budget?: DraftBudgetLine[];
  requests?: DraftRequest[];
  /** a plan accepted from the Event Co-Pilot (suggestions the organiser kept) */
  plan?: { checklist: string[]; timeline: { when: string; task: string }[]; risks: string[]; schedule: { at: string; title: string }[]; resources: string[] };
}

export type DraftBudgetLine = Omit<BudgetItem, "eventId">;
export type DraftRequest = Omit<SupportRequest, "eventId" | "status" | "createdAt">;

// ─── Play ───────────────────────────────────────────────
export type Rarity = "Common" | "Uncommon" | "Rare" | "Legendary";

export interface Stamp {
  id: string;
  name: string;
  description: string;
  collection: "Desert & Sky" | "Heritage" | "Coast" | "Local Makers" | "Community" | "Ghaf Tree";
  rarity: Rarity;
  glyph: string; // lucide icon name
  color: string;
  source: { kind: "event" | "place" | "business" | "activity"; id?: string; label: string };
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  glyph: string;
  requirement: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  target: number;
  xp: number;
  glyph: string;
  action: string;
  href: string;
}

export interface Reward {
  id: string;
  businessId: string;
  title: string;
  detail: string;
  cost: number;
}

// ─── Notifications ──────────────────────────────────────
export type NotificationKind =
  | "idea"
  | "collab"
  | "event"
  | "stamp"
  | "sighting"
  | "quest"
  | "market"
  | "system";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** Arabic versions, when the notification was written in both languages. */
  titleAr?: string;
  bodyAr?: string;
  href: string;
  at: string;
  read: boolean;
  roles: Role[];
  /** When set, only these people see it (personal accounts and follow updates); `roles` is then ignored. */
  userIds?: string[];
}

// ─── Commerce ───────────────────────────────────────────
export interface CartLine {
  productId: string;
  qty: number;
}

export interface Enquiry {
  id: string;
  businessId: string;
  from: string;
  kind: "Order request" | "Question" | "Collaboration";
  lines?: CartLine[];
  message: string;
  fulfilment?: "Collection" | "Delivery";
  at: string;
  status: "New" | "Replied" | "Confirmed" | "Closed";
  total?: number;
}

export interface ListingApplication {
  id: string;
  businessName: string;
  type: BusinessType;
  area: Area;
  owner: string;
  summary: string;
  documents: string;
  submittedAt: string;
  status: ModerationStatus;
  /** The moderator's reason, shown to the business. */
  note?: string;
  reviewedAt?: string;
}

export interface ContentReport {
  id: string;
  targetKind: "Sighting" | "Product" | "Event";
  targetId: string;
  targetLabel: string;
  reason: string;
  reportedBy: string;
  at: string;
  status: "Open" | "Resolved" | "Dismissed";
}

// ─── AI provenance ──────────────────────────────────────
/** live = a model call was made; demo = local rules/templates; seeded = preloaded data */
export type AISource = "live" | "demo" | "seeded";
