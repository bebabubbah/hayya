"use client";

// Everyday places from OpenStreetMap plus the visitor's live location.
//
// • Places: a one-time snapshot of OpenStreetMap data for Al Dhafra (cafés, restaurants, groceries, mosques,
//   parks, beaches, fuel, health, stays, sights). Stored as /data/al-dhafra-places.json and loaded on demand.
//   © OpenStreetMap contributors, available under the Open Database Licence (ODbL 1.0). A few landmarks and
//   hotels missing from OpenStreetMap come from Wikidata (CC0). Refresh: node scripts/refresh-al-dhafra-places.mjs
// • Location: the browser's Geolocation API. The position stays in this tab's memory only. It is never
//   saved, never sent to a server and never shown to anyone else. Without it, distances are measured from
//   the demo point in Madinat Zayed.

import { useEffect, useState } from "react";
import { create } from "zustand";
import { Bed, Coffee, Fuel, Landmark, Moon, Mountain, ShoppingBag, ShoppingBasket, Stethoscope, TreePalm, Utensils, Waves, Building2, type LucideIcon } from "lucide-react";
import type { Area, LatLng } from "@/lib/types";
import { HOME, distanceKm } from "@/lib/format";
import { tx, type Key } from "@/lib/i18n";

export type OsmKind = "cafe" | "food" | "grocery" | "shop" | "fuel" | "health" | "mosque" | "worship" | "park" | "beach" | "stay" | "sight" | "service";

export interface OsmPlace {
  id: string;
  k: OsmKind;
  /** Name as mapped (English or the only name); may be empty for unnamed features. */
  n: string;
  /** Arabic name, when mapped. */
  a?: string;
  lat: number;
  lon: number;
  /** Nearest town. */
  t: Area;
  /** OSM sub-type or cuisine, e.g. "coffee_shop", "indian", "viewpoint". */
  s?: string;
  /** opening_hours as mapped (unverified). */
  h?: string;
  w?: string;
}

export interface OsmSnapshot {
  source: string;
  fetched: string;
  places: OsmPlace[];
}

export const kindMeta: Record<OsmKind, { color: string; icon: LucideIcon; key: Key }> = {
  cafe: { color: "#8a5a3b", icon: Coffee, key: "kind.cafe" },
  food: { color: "#c2643f", icon: Utensils, key: "kind.food" },
  grocery: { color: "#6f8a6a", icon: ShoppingBasket, key: "kind.grocery" },
  shop: { color: "#c9912a", icon: ShoppingBag, key: "kind.shop" },
  fuel: { color: "#6b6f78", icon: Fuel, key: "kind.fuel" },
  health: { color: "#b23a48", icon: Stethoscope, key: "kind.health" },
  mosque: { color: "#2f6b5b", icon: Moon, key: "kind.mosque" },
  worship: { color: "#2f6b5b", icon: Landmark, key: "kind.worship" },
  park: { color: "#5f8a3a", icon: TreePalm, key: "kind.park" },
  beach: { color: "#3f8aa0", icon: Waves, key: "kind.beach" },
  stay: { color: "#7a5c99", icon: Bed, key: "kind.stay" },
  sight: { color: "#8a4125", icon: Mountain, key: "kind.sight" },
  service: { color: "#4b5563", icon: Building2, key: "kind.service" },
};

/** The order kinds appear in filter rows. */
export const kindOrder: OsmKind[] = ["cafe", "food", "grocery", "beach", "park", "sight", "mosque", "stay", "fuel", "health", "shop", "service"];

let cache: OsmSnapshot | null = null;
let pending: Promise<OsmSnapshot> | null = null;

export function loadOsmPlaces(): Promise<OsmSnapshot> {
  if (cache) return Promise.resolve(cache);
  pending ??= fetch("/data/al-dhafra-places.json")
    .then((r) => {
      if (!r.ok) throw new Error(`places ${r.status}`);
      return r.json() as Promise<OsmSnapshot>;
    })
    .then((d) => (cache = d))
    .catch((e) => {
      pending = null;
      throw e;
    });
  return pending;
}

/** null while loading, [] if the file could not be loaded. */
export function useOsmPlaces(): OsmPlace[] | null {
  const [data, setData] = useState<OsmPlace[] | null>(cache?.places ?? null);
  useEffect(() => {
    if (cache) return;
    let live = true;
    loadOsmPlaces()
      .then((d) => live && setData(d.places))
      .catch(() => live && setData([]));
    return () => {
      live = false;
    };
  }, []);
  return data;
}

export const osmCoords = (p: OsmPlace): LatLng => [p.lat, p.lon];
/** Ids starting with "q" come from Wikidata; the rest are OpenStreetMap nodes, ways and relations. */
export const isWikidata = (p: OsmPlace) => p.id[0] === "q";
export const osmLink = (p: OsmPlace) =>
  isWikidata(p) ? `https://www.wikidata.org/wiki/Q${p.id.slice(1)}` : `https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[p.id[0] as "n" | "w" | "r"]}/${p.id.slice(1)}`;
export const directionsLink = (c: LatLng) => `https://www.openstreetmap.org/directions?route=;${c[0]},${c[1]}`;

/** Display name in the chosen language, falling back to the kind label for unnamed places. */
export function osmName(p: OsmPlace, lang: "en" | "ar", kindLabel: string) {
  if (lang === "ar") return p.a || p.n || kindLabel;
  return p.n || p.a || kindLabel;
}

/** A readable sub-type: "coffee_shop" → "Coffee shop". Only shown in English (raw OSM values). */
export function osmSubtype(p: OsmPlace) {
  if (!p.s || p.s === "no" || ["cafe", "restaurant", "fast_food", "place_of_worship", "park", "garden", "fuel", "hotel", "beach", "supermarket"].includes(p.s)) return "";
  const s = p.s.replace(/_/g, " ");
  return tx(s[0].toUpperCase() + s.slice(1));
}

// ── Live location ─────────────────────────────────────────────

export type LocStatus = "off" | "asking" | "on" | "denied" | "unavailable" | "unsupported";

interface LocState {
  status: LocStatus;
  pos: LatLng | null;
  accuracy: number | null;
  watchId: number | null;
  start: () => void;
  stop: () => void;
}

export const useLocation = create<LocState>()((set, get) => ({
  status: "off",
  pos: null,
  accuracy: null,
  watchId: null,
  start: () => {
    if (get().watchId !== null) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      set({ status: "unsupported" });
      return;
    }
    set({ status: "asking" });
    const id = navigator.geolocation.watchPosition(
      (p) => set({ status: "on", pos: [p.coords.latitude, p.coords.longitude], accuracy: Math.round(p.coords.accuracy) }),
      (err) => {
        const w = get().watchId;
        if (w !== null) navigator.geolocation.clearWatch(w);
        set({ status: err.code === err.PERMISSION_DENIED ? "denied" : "unavailable", watchId: null, pos: null, accuracy: null });
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 },
    );
    set({ watchId: id });
  },
  stop: () => {
    const w = get().watchId;
    if (w !== null) navigator.geolocation.clearWatch(w);
    set({ status: "off", watchId: null, pos: null, accuracy: null });
  },
}));

/** Where distances are measured from: the live position if shared, else the demo point. */
export function useHere() {
  const pos = useLocation((s) => s.pos);
  const status = useLocation((s) => s.status);
  const here = pos ?? HOME;
  // Far outside Al Dhafra (e.g. testing from abroad) still works: distances are simply large.
  const far = pos ? distanceKm(pos, HOME) > 250 : false;
  return { here, live: Boolean(pos), status, far };
}
