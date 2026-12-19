// Sample activity for the demo world, so every page has something to show: chat messages, direct messages,
// anonymous event ideas, organiser requests and a few past moderation decisions. All people are the
// fictional demo personas.
import type { ChatMessage, ChatReport, Registration } from "@/lib/types";
import type { DmMessage, DmThread, Follow, FollowTarget } from "@/lib/social";
import type { OrganiserRequest } from "@/lib/organisers";
import type { DemoLogEntry, LocalIdea } from "@/store/demoSlice";

export const seedChatRegistrations: Registration[] = [
  { id: "rg-l-star", eventId: "ev-stargazing", userId: "u-layla", at: "2026-12-09T20:00:00+04:00", status: "Going" },
  { id: "rg-c-khalid", eventId: "ev-cinema", userId: "u-khalid", at: "2026-12-15T12:00:00+04:00", status: "Going" },
  { id: "rg-c-fatima", eventId: "ev-cinema", userId: "u-fatima", at: "2026-12-15T13:00:00+04:00", status: "Going" },
  ...["u-reem", "u-alia", "u-hamad"].map((userId, i) => ({ id: `rg-h${i}`, eventId: "ev-heritage", userId, at: `2026-12-1${i}T10:00:00+04:00`, status: "Going" as const })),
];

export const seedChat: ChatMessage[] = [
  { id: "cm-s1", eventId: "ev-stargazing", userId: "u-reem", text: "Is it okay to bring my younger brother? He's 12.", at: "2026-12-12T18:10:00+04:00", kind: "message" },
  { id: "cm-s2", eventId: "ev-stargazing", userId: "u-omar", text: "Yes, families are welcome. Under 16s come with an adult.", at: "2026-12-12T18:25:00+04:00", kind: "message" },
  { id: "cm-s3", eventId: "ev-stargazing", userId: "u-khalid", text: "Anyone driving from Liwa town? I can share my car.", at: "2026-12-13T09:40:00+04:00", kind: "message" },
  { id: "cm-s4", eventId: "ev-stargazing", userId: "u-saeed", text: "Selling cheap telescopes, message me on my number for prices!!", at: "2026-12-13T11:05:00+04:00", kind: "message" },
  { id: "cm-s5", eventId: "ev-stargazing", userId: "u-maryam", text: "Can't wait. Last year's meteor shower was beautiful.", at: "2026-12-13T19:30:00+04:00", kind: "message" },
  { id: "cm-h1", eventId: "ev-heritage", userId: "u-hessa", text: "Welcome everyone. We start with Arabic coffee at the majlis at 4pm.", at: "2026-12-11T12:00:00+04:00", kind: "message" },
  { id: "cm-h2", eventId: "ev-heritage", userId: "u-alia", text: "Will there be sadu weaving for beginners?", at: "2026-12-11T14:20:00+04:00", kind: "message" },
  { id: "cm-h3", eventId: "ev-heritage", userId: "u-hessa", text: "Yes, two short sessions. Materials are provided.", at: "2026-12-11T15:05:00+04:00", kind: "message" },
  { id: "cm-g1", eventId: "ev-geminids", userId: "u-omar", text: "Thank you all for coming. We counted over 60 meteors!", at: "2026-12-14T09:00:00+04:00", kind: "message" },
  { id: "cm-g2", eventId: "ev-geminids", userId: "u-layla", text: "Best night of the year. My photos came out great.", at: "2026-12-14T10:15:00+04:00", kind: "message" },
  { id: "cm-c1", eventId: "ev-cinema", userId: "u-omar", text: "Bring blankets or cushions. Seating is on the grass.", at: "2026-12-16T17:00:00+04:00", kind: "message" },
  { id: "cm-c2", eventId: "ev-cinema", userId: "u-khalid", text: "Is there parking near the screen?", at: "2026-12-16T18:20:00+04:00", kind: "message" },
];

export const seedChatReports: ChatReport[] = [{ id: "cr-seed-1", messageId: "cm-s4", eventId: "ev-stargazing", reporterId: "u-maryam", reason: "Spam or selling", at: "2026-12-13T11:20:00+04:00", status: "Open" }];

export const seedDmThreads: DmThread[] = [
  { id: "dm-u-layla-business-b-nakhla", residentId: "u-layla", targetType: "business", targetId: "b-nakhla", at: "2026-12-12T10:00:00+04:00", lastAt: "2026-12-12T11:15:00+04:00" },
  { id: "dm-u-layla-organiser-u-omar", residentId: "u-layla", targetType: "organiser", targetId: "u-omar", at: "2026-12-13T16:00:00+04:00", lastAt: "2026-12-13T16:40:00+04:00" },
  { id: "dm-u-maryam-organiser-u-omar", residentId: "u-maryam", targetType: "organiser", targetId: "u-omar", at: "2026-12-11T09:00:00+04:00", lastAt: "2026-12-11T10:30:00+04:00" },
];

export const seedDms: DmMessage[] = [
  { id: "dmm-1", threadId: "dm-u-layla-business-b-nakhla", senderId: "u-layla", text: "Hi, do you have date syrup in the large bottle this week?", at: "2026-12-12T10:00:00+04:00" },
  { id: "dmm-2", threadId: "dm-u-layla-business-b-nakhla", senderId: "u-fatima", text: "Yes, we have the 1 kg bottle. You can pick it up from Thursday.", at: "2026-12-12T11:15:00+04:00" },
  { id: "dmm-3", threadId: "dm-u-layla-organiser-u-omar", senderId: "u-layla", text: "Will the stargazing night run if it's cloudy?", at: "2026-12-13T16:00:00+04:00" },
  { id: "dmm-4", threadId: "dm-u-layla-organiser-u-omar", senderId: "u-omar", text: "If it's cloudy we move it to the next night. Everyone gets a notification.", at: "2026-12-13T16:40:00+04:00" },
  { id: "dmm-5", threadId: "dm-u-maryam-organiser-u-omar", senderId: "u-maryam", text: "Want to team up for a youth market and football day in January?", at: "2026-12-11T09:00:00+04:00" },
  { id: "dmm-6", threadId: "dm-u-maryam-organiser-u-omar", senderId: "u-omar", text: "Good idea. Let's plan it after the stargazing night.", at: "2026-12-11T10:30:00+04:00" },
];

const idea = (id: string, title: string, description: string, area: string, category: string, status: LocalIdea["status"], by: string, at: string, considering: string[] = []): LocalIdea => ({ id, title, description, emirate: "Abu Dhabi", area, category, details: "", status, at, by, considering, saved: [] });

export const seedIdeas: LocalIdea[] = [
  idea("li-seed-1", "Family stargazing night", "A night in the desert with telescopes and someone who explains the stars to families.", "Liwa", "Culture & heritage", "approved", "u-reem", "2026-12-08T20:00:00+04:00", ["u-maryam"]),
  idea("li-seed-2", "Women's walking group at the corniche", "A weekly early-morning walk for women of all ages, with a short stretch at the end.", "Ruwais", "Sports", "approved", "u-alia", "2026-12-09T07:30:00+04:00"),
  idea("li-seed-3", "Coding club for teenagers", "Saturday sessions where teens build simple games and websites together.", "Madinat Zayed", "Educational", "approved", "u-layla", "2026-12-10T16:00:00+04:00", ["u-omar", "u-noura"]),
  idea("li-seed-4", "Date harvest festival", "A day at a local farm to pick dates, taste date sweets and learn how the palms are cared for.", "Liwa", "Food & drink", "approved", "u-hamad", "2026-12-11T09:00:00+04:00"),
  idea("li-seed-5", "Beach clean-up and picnic", "Clean a stretch of beach in the morning, then share a picnic lunch.", "Mirfa", "Volunteering", "pending", "u-saeed", "2026-12-13T08:00:00+04:00"),
  idea("li-seed-6", "Board game evenings", "A quiet evening each month with board games for families and friends.", "Sila", "Community", "pending", "u-layla", "2026-12-13T19:00:00+04:00"),
];

export const seedOrganiserRequests: OrganiserRequest[] = [
  {
    id: "or-u-saeed",
    userId: "u-saeed",
    name: "Saeed Mubarak",
    area: "Ghayathi",
    about: "I coach a small football group for boys in Ghayathi and want to run proper weekend tournaments.",
    status: "Pending",
    at: "2026-12-13T15:00:00+04:00",
    details: {
      publicName: "Saeed Mubarak",
      emirate: "Abu Dhabi",
      area: "Ghayathi",
      intro: "I coach a small football group for boys in Ghayathi and want to run proper weekend tournaments.",
      experience: "Three seasons of friendly matches with about 30 players. I organised the Ramadan cup last year.",
      eventTypes: ["Sports"],
      why: "There is no regular youth tournament in Ghayathi, and families ask for one every year.",
      supporting: "",
    },
  },
  {
    id: "or-u-alia",
    userId: "u-alia",
    name: "Alia Nasser",
    area: "Ruwais",
    about: "I want to run craft workshops for women and girls in Ruwais, starting with sadu weaving.",
    status: "Approved",
    at: "2026-12-05T11:00:00+04:00",
    reviewedAt: "2026-12-06T09:30:00+04:00",
  },
];

export const seedDemoLog: DemoLogEntry[] = [
  { id: "dl-seed-1", actor: "Aisha Salem", action: "organiser.approve", target: "Alia Nasser", at: "2026-12-06T09:30:00+04:00" },
  { id: "dl-seed-2", actor: "Aisha Salem", action: "sighting.approve", target: "Double rainbow after the rain", at: "2026-12-08T16:30:00+04:00" },
  { id: "dl-seed-3", actor: "Aisha Salem", action: "idea.approve", target: "Family stargazing night", at: "2026-12-09T10:00:00+04:00" },
  { id: "dl-seed-4", actor: "Aisha Salem", action: "report.resolved", target: "Spam listing", reason: "Removed a duplicate product post.", at: "2026-12-10T12:00:00+04:00" },
  { id: "dl-seed-5", actor: "Aisha Salem", action: "event.approve", target: "Community Sustainability Day", at: "2026-12-11T14:30:00+04:00" },
];

const follow = (followerId: string, targetType: FollowTarget, targetId: string, at: string): Follow => ({ id: `f-${followerId}-${targetType}-${targetId}`, followerId, targetType, targetId, at });

export const seedFollows: Follow[] = [
  follow("u-layla", "organiser", "u-omar", "2026-12-02T18:00:00+04:00"),
  follow("u-layla", "business", "b-nakhla", "2026-12-03T12:00:00+04:00"),
  follow("u-layla", "organiser", "u-hessa", "2026-12-06T10:00:00+04:00"),
  follow("u-omar", "organiser", "u-maryam", "2026-12-04T09:00:00+04:00"),
  follow("u-omar", "business", "b-nakhla", "2026-12-04T09:05:00+04:00"),
  follow("u-fatima", "organiser", "u-omar", "2026-12-05T15:00:00+04:00"),
  follow("u-aisha", "organiser", "u-omar", "2026-12-05T16:00:00+04:00"),
];
