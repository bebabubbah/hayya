import type { Badge, Quest, Reward, Stamp } from "@/lib/types";

export const levels = [
  { name: "Newcomer", min: 0 },
  { name: "Explorer", min: 500 },
  { name: "Trailblazer", min: 1500 },
  { name: "Local Legend", min: 4000 },
] as const;

export function levelFor(xp: number) {
  let idx = 0;
  levels.forEach((l, i) => {
    if (xp >= l.min) idx = i;
  });
  const current = levels[idx];
  const next = levels[idx + 1];
  const progress = next ? (xp - current.min) / (next.min - current.min) : 1;
  return { index: idx, current, next, progress };
}

/** XP is only awarded for verified, meaningful actions — never for raw clicks. */
export const XP = {
  checkIn: 150,
  rsvp: 20,
  supportBusiness: 60,
  sightingApproved: 80,
  quest: 0, // quests define their own reward
  organiseEvent: 300,
  culture: 100,
  ghafLeaf: 15,
  ghafMemory: 60,
} as const;

export const stamps: Stamp[] = [
  { id: "st-stars", name: "Under Liwa Skies", description: "Attended a dark-sky evening in the dunes.", collection: "Desert & Sky", rarity: "Rare", glyph: "Sparkles", color: "#2f3650", source: { kind: "event", id: "ev-stargazing", label: "Liwa Stargazing Night" } },
  { id: "st-moreeb", name: "First Light on Moreeb", description: "Watched sunrise from Moreeb Dune.", collection: "Desert & Sky", rarity: "Uncommon", glyph: "Sunrise", color: "#c2643f", source: { kind: "place", id: "p-moreeb", label: "Moreeb Dune" } },
  { id: "st-fort", name: "Keeper of the Fort", description: "Explored Mezaira'a Fort and its stories.", collection: "Heritage", rarity: "Common", glyph: "Castle", color: "#8a4125", source: { kind: "place", id: "p-mezairaa-fort", label: "Mezaira'a Fort" } },
  { id: "st-heritage", name: "Thread of Sadu", description: "Took part in the Heritage & Crafts Festival.", collection: "Heritage", rarity: "Rare", glyph: "Shapes", color: "#a8512f", source: { kind: "event", id: "ev-heritage", label: "Heritage & Crafts Festival" } },
  { id: "st-pearl", name: "Pearl Diver's Isle", description: "Visited historic Delma Island.", collection: "Coast", rarity: "Legendary", glyph: "Shell", color: "#6f8a6a", source: { kind: "place", id: "p-delma", label: "Delma Island" } },
  { id: "st-island", name: "Island of Oryx", description: "Visited the Sir Bani Yas wildlife reserve.", collection: "Coast", rarity: "Rare", glyph: "TreePalm", color: "#6b7446", source: { kind: "place", id: "p-sirbaniyas", label: "Sir Bani Yas Island" } },
  { id: "st-cleanup", name: "Shoreline Guardian", description: "Volunteered at a beach clean-up.", collection: "Coast", rarity: "Uncommon", glyph: "Waves", color: "#4b7b8a", source: { kind: "event", id: "ev-cleanup", label: "Mirfa Beach Clean-Up" } },
  { id: "st-market", name: "Date Season", description: "Shopped at a Liwa produce market.", collection: "Local Makers", rarity: "Common", glyph: "ShoppingBasket", color: "#c9912a", source: { kind: "place", id: "p-date-market", label: "Date & Produce Market" } },
  { id: "st-makers", name: "Young Makers' Friend", description: "Supported a young creator at their first market.", collection: "Local Makers", rarity: "Uncommon", glyph: "Store", color: "#d07c56", source: { kind: "event", id: "ev-creators", label: "Young Creators Market" } },
  { id: "st-farm", name: "Farm Hands", description: "Spent a morning on a working Liwa farm.", collection: "Local Makers", rarity: "Common", glyph: "Sprout", color: "#6b7446", source: { kind: "place", id: "p-wadi-farm", label: "Al Wadi Family Farm" } },
  { id: "st-qahwa", name: "Finjan Friend", description: "Bought from a local coffee roaster.", collection: "Local Makers", rarity: "Common", glyph: "Coffee", color: "#8a4125", source: { kind: "business", id: "b-qahwa", label: "Qahwat Al Dhafra" } },
  { id: "st-spotter", name: "Sky Spotter", description: "Had a community sighting approved.", collection: "Community", rarity: "Uncommon", glyph: "Telescope", color: "#2f3650", source: { kind: "activity", label: "Approved community sighting" } },
  { id: "st-host", name: "First Host", description: "Organised your first community event.", collection: "Community", rarity: "Rare", glyph: "Flag", color: "#c2643f", source: { kind: "activity", label: "Published an event" } },
  { id: "st-leaf", name: "First Leaf", description: "Opened a falling leaf from the Ghaf tree.", collection: "Ghaf Tree", rarity: "Common", glyph: "Leaf", color: "#6b7446", source: { kind: "activity", label: "Read a daily Ghaf story" } },
  { id: "st-storykeeper", name: "Keeper of Stories", description: "Read ten stories from the Ghaf tree.", collection: "Ghaf Tree", rarity: "Rare", glyph: "BookOpen", color: "#8a4125", source: { kind: "activity", label: "Read 10 Ghaf stories" } },
  { id: "st-wildlife", name: "Desert Neighbours", description: "Met five different wildlife visitors at the tree.", collection: "Ghaf Tree", rarity: "Rare", glyph: "PawPrint", color: "#a8512f", source: { kind: "activity", label: "Meet 5 species at the Ghaf tree" } },
  { id: "st-roots", name: "Roots of the Ghaf", description: "Had a community memory approved.", collection: "Ghaf Tree", rarity: "Uncommon", glyph: "Feather", color: "#c9912a", source: { kind: "activity", label: "Approved Ghaf memory" } },
  { id: "st-geminids", name: "Geminids 2026", description: "Watched the 2026 Geminids peak with the community.", collection: "Desert & Sky", rarity: "Legendary", glyph: "Star", color: "#1f2438", source: { kind: "event", id: "ev-geminids", label: "Geminids Meteor Watch" } },
];

// Stamps the demo member already holds at launch (with earned dates)
export const initialStamps: { stampId: string; at: string }[] = [
  { stampId: "st-fort", at: "2026-10-18T10:00:00+04:00" },
  { stampId: "st-market", at: "2026-11-07T09:00:00+04:00" },
  { stampId: "st-farm", at: "2026-11-22T09:30:00+04:00" },
  { stampId: "st-qahwa", at: "2026-12-01T19:00:00+04:00" },
  { stampId: "st-geminids", at: "2026-12-13T23:30:00+04:00" },
];

export const badges: Badge[] = [
  { id: "bd-first", name: "First Discovery", description: "Saved or visited your first place.", glyph: "Compass", requirement: "Save 1 place" },
  { id: "bd-supporter", name: "Local Supporter", description: "Supported three independent businesses.", glyph: "HeartHandshake", requirement: "Order from 3 businesses" },
  { id: "bd-explorer", name: "Event Explorer", description: "Checked in to three community events.", glyph: "Ticket", requirement: "3 event check-ins" },
  { id: "bd-contributor", name: "Community Contributor", description: "Had a community sighting approved.", glyph: "Camera", requirement: "1 approved sighting" },
  { id: "bd-organiser", name: "Young Organiser", description: "Published your first event.", glyph: "Flag", requirement: "Publish 1 event" },
  { id: "bd-culture", name: "Culture Keeper", description: "Collected every Heritage stamp.", glyph: "Landmark", requirement: "All Heritage stamps" },
  { id: "bd-gem", name: "Hidden Gem Finder", description: "Saved five local gems.", glyph: "Gem", requirement: "Save 5 local gems" },
  { id: "bd-night", name: "Night Owl", description: "Attended two evening events under the stars.", glyph: "Moon", requirement: "2 night events" },
  { id: "bd-coast", name: "Coastline Collector", description: "Collected every Coast stamp.", glyph: "Waves", requirement: "All Coast stamps" },
  { id: "bd-connector", name: "Connector", description: "Had a business accept a collaboration request.", glyph: "Handshake", requirement: "1 accepted collaboration" },
  { id: "bd-quest", name: "Quest Streak", description: "Completed three weekly quests.", glyph: "Flame", requirement: "3 quests" },
  { id: "bd-storyteller", name: "Ghaf Storyteller", description: "Read ten stories from the Ghaf tree.", glyph: "BookOpen", requirement: "Read 10 Ghaf stories" },
  { id: "bd-naturalist", name: "Young Naturalist", description: "Met every wildlife visitor at the Ghaf tree.", glyph: "PawPrint", requirement: "Meet all 9 species" },
  { id: "bd-trail", name: "Trailblazer", description: "Reached the Trailblazer level.", glyph: "Mountain", requirement: "1,500 XP" },
];

export const quests: Quest[] = [
  { id: "q-biz", title: "Discover two independent businesses", description: "Open two storefronts you haven't visited before.", target: 2, xp: 80, glyph: "Store", action: "Browse marketplace", href: "/market" },
  { id: "q-event", title: "Attend one local event", description: "RSVP and check in at any community event.", target: 1, xp: 150, glyph: "Ticket", action: "Find an event", href: "/events" },
  { id: "q-culture", title: "Visit a cultural location", description: "Save a heritage place and plan a visit.", target: 1, xp: 60, glyph: "Landmark", action: "Open the map", href: "/map?filter=heritage" },
  { id: "q-home", title: "Support a home business", description: "Send an order request to a home-based seller.", target: 1, xp: 100, glyph: "Home", action: "Shop home businesses", href: "/market?home=1" },
  { id: "q-sighting", title: "Share one useful discovery", description: "Submit a sighting that passes community review.", target: 1, xp: 80, glyph: "Camera", action: "Add a sighting", href: "/map?submit=1" },
  { id: "q-new", title: "Explore somewhere new", description: "Save three places you haven't saved before.", target: 3, xp: 50, glyph: "Compass", action: "Discover places", href: "/" },
  { id: "q-ghaf-today", title: "Catch today's falling leaf", description: "Open today's story from the Ghaf tree.", target: 1, xp: 30, glyph: "Leaf", action: "Visit the Ghaf tree", href: "/ghaf" },
  { id: "q-ghaf-stories", title: "Read five Ghaf stories", description: "Read five different stories from the tree or its archive.", target: 5, xp: 100, glyph: "BookOpen", action: "Open the archive", href: "/ghaf/journal#archive" },
  { id: "q-wildlife", title: "Discover three species", description: "Meet three different daily wildlife visitors in the Ghaf journal.", target: 3, xp: 90, glyph: "PawPrint", action: "See today's visitor", href: "/ghaf/journal" },
  { id: "q-memory", title: "Share a memory", description: "Submit a family story, recipe or memory for review.", target: 1, xp: 50, glyph: "Feather", action: "Share a memory", href: "/ghaf/journal?share=1#memories" },
  { id: "q-invite", title: "Invite a friend to an event", description: "Share an event link with a friend.", target: 1, xp: 40, glyph: "Send", action: "Share an event", href: "/events" },
];

export const rewards: Reward[] = [
  { id: "rw-qahwa", businessId: "b-qahwa", title: "Free finjan & dates", detail: "At the Qahwat Al Dhafra tasting room", cost: 300 },
  { id: "rw-nakhla", businessId: "b-nakhla", title: "10% off luqaimat boxes", detail: "On your next order from Nakhla", cost: 250 },
  { id: "rw-sahra", businessId: "b-sahra", title: "Free telescope night", detail: "One night of telescope hire", cost: 900 },
  { id: "rw-sadu", businessId: "b-sadu", title: "Weaving circle seat", detail: "A free place at a beginner circle", cost: 1200 },
  { id: "rw-nahla", businessId: "b-nahla", title: "Honey tasting flight", detail: "Four-honey flight at the apiary shop", cost: 400 },
];

export const leaderboardFriends = ["u-reem", "u-saeed", "u-khalid", "u-alia"];
