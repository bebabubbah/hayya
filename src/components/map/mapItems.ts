import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CalendarDays, Camera, Coffee, Landmark, Mountain, ShoppingBasket, Sprout, Store, TreePalm, Waves, type LucideIcon } from "lucide-react";
import type { Business, HayyaEvent, LatLng, Place, Sighting } from "@/lib/types";
import type { Key } from "@/lib/i18n";
import { kindMeta, type OsmKind, type OsmPlace } from "@/lib/nearby";
import { shopFilterOf, type PlatformBusiness } from "@/lib/platformData";

export type FilterKey = "places" | "events" | "food" | "farms" | "business" | "markets" | "sightings" | "heritage" | "outdoor" | `osm-${OsmKind}`;

export type HayyaFilterKey = Exclude<FilterKey, `osm-${string}`>;

export const filterDefs: { key: HayyaFilterKey; label: Key; color: string; icon: LucideIcon }[] = [
  { key: "places", label: "mapf.places", color: "#6b7446", icon: TreePalm },
  { key: "events", label: "mapf.events", color: "#c2643f", icon: CalendarDays },
  { key: "food", label: "mapf.food", color: "#a8512f", icon: Coffee },
  { key: "farms", label: "mapf.farms", color: "#6f8a6a", icon: Sprout },
  { key: "business", label: "mapf.business", color: "#c9912a", icon: Store },
  { key: "markets", label: "mapf.markets", color: "#d07c56", icon: ShoppingBasket },
  { key: "sightings", label: "mapf.sightings", color: "#2f3650", icon: Camera },
  { key: "heritage", label: "mapf.heritage", color: "#8a4125", icon: Landmark },
  { key: "outdoor", label: "mapf.outdoor", color: "#4b7b8a", icon: Mountain },
];

const svgCache = new Map<LucideIcon, string>();
export function iconSvg(icon: LucideIcon) {
  let s = svgCache.get(icon);
  if (!s) {
    s = renderToStaticMarkup(createElement(icon, { width: "100%", height: "100%", strokeWidth: 2.2, color: "currentColor" }));
    svgCache.set(icon, s);
  }
  return s;
}

export type MapItem =
  | { id: string; kind: "place"; ref: Place; coords: LatLng; filters: FilterKey[]; title: string }
  | { id: string; kind: "event"; ref: HayyaEvent; coords: LatLng; filters: FilterKey[]; title: string }
  | { id: string; kind: "business"; ref: Business; coords: LatLng; filters: FilterKey[]; title: string }
  | { id: string; kind: "sighting"; ref: Sighting; coords: LatLng; filters: FilterKey[]; title: string }
  | { id: string; kind: "osm"; ref: OsmPlace; coords: LatLng; filters: FilterKey[]; title: string }
  | { id: string; kind: "shop"; ref: PlatformBusiness; coords: LatLng; filters: FilterKey[]; title: string };

/** An approved business on Hayya. */
export const shopFilters = (b: PlatformBusiness): FilterKey[] => ["business", ...shopFilterOf(b.profile.category)];

export function placeFilters(p: Place): FilterKey[] {
  const f: FilterKey[] = [];
  if (["nature", "beach", "family", "photography"].includes(p.category)) f.push("places");
  if (p.category === "food") f.push("food");
  if (p.category === "farm") f.push("farms");
  if (p.category === "market") f.push("markets");
  if (p.category === "heritage") f.push("heritage", "places");
  if (["outdoor", "photography", "nature"].includes(p.category)) f.push("outdoor");
  if (p.businessId) f.push("business");
  if (p.category === "venue") f.push("places");
  return [...new Set(f)];
}

export function eventFilters(e: HayyaEvent): FilterKey[] {
  const f: FilterKey[] = ["events"];
  if (e.category === "Culture & heritage") f.push("heritage");
  if (e.category === "Markets" || e.category === "Food & drink") f.push("markets");
  if (e.category === "Outdoors" || e.category === "Photography") f.push("outdoor");
  return f;
}

export function businessFilters(b: Business): FilterKey[] {
  const f: FilterKey[] = ["business"];
  if (["Coffee roaster", "Home bakery", "Traditional kitchen"].includes(b.type)) f.push("food");
  if (["Family farm", "Dairy", "Apiary"].includes(b.type)) f.push("farms");
  return f;
}

export function markerStyle(item: MapItem): { color: string; icon: LucideIcon } {
  if (item.kind === "event") return { color: "#c2643f", icon: CalendarDays };
  if (item.kind === "sighting") return { color: "#2f3650", icon: Camera };
  if (item.kind === "business" || item.kind === "shop") return { color: "#c9912a", icon: Store };
  if (item.kind === "osm") return { color: kindMeta[item.ref.k].color, icon: kindMeta[item.ref.k].icon };
  const p = item.ref;
  const map: Partial<Record<Place["category"], { color: string; icon: LucideIcon }>> = {
    heritage: { color: "#8a4125", icon: Landmark },
    food: { color: "#a8512f", icon: Coffee },
    farm: { color: "#6f8a6a", icon: Sprout },
    market: { color: "#d07c56", icon: ShoppingBasket },
    beach: { color: "#4b7b8a", icon: Waves },
    outdoor: { color: "#4b7b8a", icon: Mountain },
    photography: { color: "#4b7b8a", icon: Camera },
  };
  return map[p.category] ?? { color: "#6b7446", icon: TreePalm };
}
