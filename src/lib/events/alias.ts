// Event-chat pseudonyms: each person gets a stable alias per event (the same person has a different
// alias in another event's chat), so attendees never see each other's names or profiles.

const ADJ = ["Amber", "Silver", "Golden", "Quiet", "Swift", "Desert", "Coastal", "Evening", "Morning", "Starlit", "Sandy", "Palm", "Breezy", "Bright", "Calm", "Dune"];
const NOUN = ["Falcon", "Gazelle", "Oryx", "Heron", "Ghaf", "Dhow", "Lantern", "Comet", "Pearl", "Dune", "Date Palm", "Flamingo", "Hoopoe", "Fox", "Turtle", "Dallah"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}

export interface Alias {
  /** English words, translated for display */
  adj: string;
  noun: string;
  /** a two-digit tag to tell apart people with the same words */
  tag: string;
  /** colour for the alias avatar */
  hue: number;
}

export function aliasFor(eventId: string, userId: string): Alias {
  const h = hash(`${eventId}::${userId}`);
  return { adj: ADJ[h % ADJ.length], noun: NOUN[(h >>> 8) % NOUN.length], tag: String((h >>> 16) % 90 + 10), hue: (h >>> 4) % 360 };
}

export const aliasWords = { ADJ, NOUN };
