import "server-only";
import type { Me } from "./auth";
import { q } from "./db";

export interface SightingView {
  id: string;
  title: string;
  category: string;
  description: string;
  image: string;
  /** The coordinates everyone sees (an approximate area for sensitive wildlife). */
  coords: [number, number];
  precision: "exact" | "approximate";
  emirate: string;
  area: string;
  status: "Pending review" | "Approved" | "Rejected";
  trust: "Community submitted" | "Community confirmed";
  confirmations: number;
  confirmedByMe: boolean;
  submittedBy: string;
  submittedAt: string;
  mine: boolean;
  /** The exact pin: only for the person who shared it and administrators. */
  exact?: [number, number];
  reviewNote?: string;
  flags?: string[];
}

export const SIGHTING_SELECT = `select s.*, a.name as owner_name,
  (select count(*)::int from hayya_sighting_confirms c where c.sighting_id = s.id) as confirmations,
  exists(select 1 from hayya_sighting_confirms c where c.sighting_id = s.id and c.account_id = $1) as confirmed_by_me
  from hayya_sightings s join hayya_accounts a on a.id = s.owner_id`;

export function viewOf(r: Record<string, unknown>, me: Me | null): SightingView {
  const mine = !!me && me.id === r.owner_id;
  const privileged = mine || !!me?.isAdmin;
  const confirmations = Number(r.confirmations ?? 0);
  return {
    id: r.id as string,
    title: r.title as string,
    category: r.category as string,
    description: r.description as string,
    image: r.image as string,
    coords: [Number(r.public_lat), Number(r.public_lon)],
    precision: r.precision as "exact" | "approximate",
    emirate: r.emirate as string,
    area: r.area as string,
    status: r.status as SightingView["status"],
    trust: confirmations >= 3 ? "Community confirmed" : "Community submitted",
    confirmations,
    confirmedByMe: !!r.confirmed_by_me,
    submittedBy: (r.owner_name as string) ?? "",
    submittedAt: new Date(r.created_at as string).toISOString(),
    mine,
    ...(privileged ? { exact: [Number(r.lat), Number(r.lon)] as [number, number], reviewNote: (r.review_note as string) ?? undefined } : {}),
    ...(me?.isAdmin ? { flags: (typeof r.flags === "string" ? JSON.parse(r.flags) : r.flags) as string[] } : {}),
  };
}

export async function sightingFor(id: string, me: Me | null) {
  const rows = await q(`${SIGHTING_SELECT} where s.id = $2`, [me?.id ?? "", id]);
  return rows[0] ?? null;
}
