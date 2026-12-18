"use client";

// Platform data the screens share: approved businesses with their products, and community sightings.
// Loaded from the server once per visit and refreshed after a change.

import { useEffect } from "react";
import { create } from "zustand";
import { api } from "./platform";
import type { BusinessProfile, BusinessStatus, ProductInput } from "./business";
import type { LatLng, Sighting, SightingCategory } from "./types";

export interface PlatformProduct extends ProductInput {
  id: string;
  businessId: string;
}

export interface PlatformBusiness {
  id: string;
  status: BusinessStatus;
  approvedAt: string | null;
  profile: BusinessProfile;
}

/** A sighting from the server, in the shape the map already uses. */
export interface PlatformSighting extends Sighting {
  source: "server";
  emirate: string;
  byName: string;
  mine: boolean;
  exact?: LatLng;
  reviewNote?: string;
}

export interface ServerSightingView {
  id: string;
  title: string;
  category: string;
  description: string;
  image: string;
  coords: LatLng;
  precision: "exact" | "approximate";
  emirate: string;
  area: string;
  status: "Pending review" | "Approved" | "Rejected" | "Removed";
  trust: "Community submitted" | "Community confirmed";
  confirmations: number;
  confirmedByMe: boolean;
  submittedBy: string;
  submittedAt: string;
  mine: boolean;
  exact?: LatLng;
  reviewNote?: string;
  flags?: string[];
}

export function toSighting(v: ServerSightingView): PlatformSighting {
  return {
    id: v.id,
    title: v.title,
    category: v.category as SightingCategory,
    image: v.image,
    description: v.description,
    coords: v.coords,
    precision: v.precision,
    area: v.area as Sighting["area"],
    submittedBy: v.mine ? "me" : v.submittedBy,
    submittedAt: v.submittedAt,
    // a removed sighting reads as not published for its owner
    status: v.status === "Removed" ? "Rejected" : v.status,
    trust: v.trust,
    confirmations: v.confirmations,
    confirmedByMe: v.confirmedByMe,
    rejectionReason: v.status === "Rejected" || v.status === "Removed" ? v.reviewNote : undefined,
    source: "server",
    emirate: v.emirate,
    byName: v.submittedBy,
    mine: v.mine,
    exact: v.exact,
    reviewNote: v.reviewNote,
  };
}

interface PlatformState {
  businesses: PlatformBusiness[];
  products: PlatformProduct[];
  sightings: PlatformSighting[];
  loaded: { businesses: boolean; sightings: boolean };
  loadBusinesses: (force?: boolean) => Promise<void>;
  loadSightings: (force?: boolean) => Promise<void>;
  upsertSighting: (s: PlatformSighting) => void;
  removeSighting: (id: string) => void;
}

let bizInflight: Promise<void> | null = null;
let sightInflight: Promise<void> | null = null;

export const usePlatform = create<PlatformState>()((set, get) => ({
  businesses: [],
  products: [],
  sightings: [],
  loaded: { businesses: false, sightings: false },
  loadBusinesses: async (force = false) => {
    if (get().loaded.businesses && !force) return;
    bizInflight ??= api<{ businesses: PlatformBusiness[]; products: PlatformProduct[] }>("/api/businesses")
      .then((r) => set((s) => ({ businesses: r.businesses, products: r.products, loaded: { ...s.loaded, businesses: true } })))
      .catch(() => set((s) => ({ loaded: { ...s.loaded, businesses: true } })))
      .finally(() => (bizInflight = null));
    return bizInflight;
  },
  loadSightings: async (force = false) => {
    if (get().loaded.sightings && !force) return;
    sightInflight ??= api<{ sightings: ServerSightingView[] }>("/api/sightings")
      .then((r) => set((s) => ({ sightings: r.sightings.map(toSighting), loaded: { ...s.loaded, sightings: true } })))
      .catch(() => set((s) => ({ loaded: { ...s.loaded, sightings: true } })))
      .finally(() => (sightInflight = null));
    return sightInflight;
  },
  upsertSighting: (x) => set((s) => ({ sightings: [x, ...s.sightings.filter((y) => y.id !== x.id)] })),
  removeSighting: (id) => set((s) => ({ sightings: s.sightings.filter((y) => y.id !== id) })),
}));

/** Approved businesses and their products (loads once). */
export function useApprovedBusinesses() {
  const businesses = usePlatform((s) => s.businesses);
  const products = usePlatform((s) => s.products);
  const loaded = usePlatform((s) => s.loaded.businesses);
  const load = usePlatform((s) => s.loadBusinesses);
  useEffect(() => {
    void load();
  }, [load]);
  return { businesses, products, loaded };
}

/** Shared community sightings (approved, plus your own) (loads once). */
export function usePlatformSightings() {
  const sightings = usePlatform((s) => s.sightings);
  const loaded = usePlatform((s) => s.loaded.sightings);
  const load = usePlatform((s) => s.loadSightings);
  useEffect(() => {
    void load();
  }, [load]);
  return { sightings, loaded };
}

/** Product categories map to the marketplace's filters; a business's own category decides its map filters. */
export const shopFilterOf = (category: string): ("food" | "farms")[] => {
  if (["Food & drink", "Café or restaurant", "Home business"].includes(category)) return ["food"];
  if (category === "Farm & fresh produce") return ["farms"];
  return [];
};
