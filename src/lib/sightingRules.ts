// Community sightings on the server: what a submission must contain, how sensitive wildlife is protected,
// and the navigation links to a sighting. Pure, shared by the API and the screens.
import { inUae, nearestArea } from "../data/uae.ts";
import type { SightingCategory } from "./types.ts";

export const SIGHTING_CATEGORIES: SightingCategory[] = ["Sky & weather", "Wildlife", "Landscape", "Photo spot", "Pop-up", "Gathering", "New business"];

/** Photos people may pick instead of uploading (the prototype's stock pictures). */
export const STOCK_SIGHTING_IMAGES = ["/images/sunset.jpg", "/images/rainbow.jpg", "/images/fog.jpg", "/images/camels.jpg", "/images/popup.jpg", "/images/flamingo.jpg"];

const SENSITIVE = /\b(oryx|gazelle|falcon|nest|nesting|houbara|turtle|dugong|eggs?|den|hatchlings?|flamingo colony)\b/i;

/** Wildlife (and anything mentioning nests, eggs or protected species) is shown only as an approximate area. */
export const isSensitive = (category: string, text: string) => category === "Wildlife" || SENSITIVE.test(text);

/** Rounds to a 0.05° grid (about 5 km), so the public pin can't lead anyone to a nest or den. */
export const blur = (c: [number, number]): [number, number] => [Math.round(c[0] * 20) / 20, Math.round(c[1] * 20) / 20];

export interface SightingInput {
  title: string;
  category: SightingCategory;
  description: string;
  image: string;
  lat: number;
  lon: number;
  /** The person chose to show only an approximate area. */
  approximate: boolean;
}

export function checkSighting(raw: unknown): { ok: true; value: SightingInput } | { ok: false; errors: Record<string, string> } {
  const i = (raw ?? {}) as Record<string, unknown>;
  const title = typeof i.title === "string" ? i.title.replace(/\s+/g, " ").trim() : "";
  const description = typeof i.description === "string" ? i.description.trim() : "";
  const category = i.category as SightingCategory;
  const image = typeof i.image === "string" ? i.image : "";
  const lat = Number(i.lat);
  const lon = Number(i.lon);
  const e: Record<string, string> = {};
  if (title.length < 4 || title.length > 80) e.title = "Give it a short title (4 to 80 characters).";
  if (!SIGHTING_CATEGORIES.includes(category)) e.category = "Choose a category.";
  if (description.length < 10 || description.length > 400) e.description = "Add a sentence (10 to 400 characters) so others know what to look for.";
  if (!/^\/api\/files\/f-[0-9a-f]{16,32}$/.test(image) && !STOCK_SIGHTING_IMAGES.includes(image)) e.image = "Add a photo.";
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) e.location = "Choose where you saw it.";
  else if (!inUae([lat, lon])) e.location = "Sightings must be in the UAE.";
  if (Object.keys(e).length) return { ok: false, errors: e };
  return { ok: true, value: { title, category, description, image, lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6, approximate: i.approximate === true } };
}

/** Where a new sighting is stored and shown. */
export function placeSighting(v: SightingInput) {
  const exact: [number, number] = [v.lat, v.lon];
  const approximate = v.approximate || isSensitive(v.category, `${v.title} ${v.description}`);
  const shown = approximate ? blur(exact) : exact;
  const near = nearestArea(exact);
  return { exact, shown, precision: approximate ? ("approximate" as const) : ("exact" as const), emirate: near.emirate, area: near.area.name };
}

// ── Navigation to a sighting ───────────────────────────────

/** Google Maps directions to the sighting (the origin is left to the device, so it never uses the sighting's own place as the start). */
export const googleMapsDirections = (c: [number, number]) => `https://www.google.com/maps/dir/?api=1&destination=${c[0]},${c[1]}`;
/** Waze: navigate to the coordinates. Opens the app where installed, otherwise Waze in the browser. */
export const wazeNavigate = (c: [number, number]) => `https://waze.com/ul?ll=${c[0]},${c[1]}&navigate=yes`;
