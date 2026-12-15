import type { HayyaEvent } from "@/lib/types";
import type { MatchInput } from "@/lib/ai/demo";

export function eventToMatchInput(e: HayyaEvent, extra?: { needsSponsorship?: boolean; needsEquipment?: boolean; needsFood?: boolean }): MatchInput {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", hour12: false }).format(new Date(e.start)));
  return {
    title: e.title,
    category: e.category,
    description: e.description,
    tags: e.tags,
    coords: e.coords,
    evening: hour >= 16,
    family: e.familyFriendly,
    needsSponsorship: extra?.needsSponsorship ?? e.price === 0,
    needsEquipment: extra?.needsEquipment ?? true,
    needsFood: extra?.needsFood ?? true,
    attendance: e.capacity,
  };
}

/** Organiser-side metadata captured by the wizard, stored alongside a draft. */
export interface DraftMeta {
  audience: string;
  budget: number;
  equipment: string[];
  needsSponsorship: boolean;
  needsEquipment: boolean;
  needsFood: boolean;
  ideaId?: string;
}
