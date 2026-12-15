// Event categories offered when creating an event, and a cover photo for each (from the app's own image set).
import type { EventCategory } from "../types";

export const createCategories: EventCategory[] = [
  "Culture & heritage",
  "Educational",
  "Sports",
  "Workshops",
  "Food & drink",
  "Outdoors",
  "Family",
  "Youth",
  "Community",
  "Volunteering",
  "Markets",
  "Photography",
  "Sustainability",
  "Entrepreneurship",
  "Other",
];

export const categoryImage: Record<EventCategory, string> = {
  Markets: "/images/nightmarket.jpg",
  Outdoors: "/images/dunes.jpg",
  "Culture & heritage": "/images/heritage.jpg",
  "Food & drink": "/images/souq.jpg",
  Family: "/images/cinema.jpg",
  Workshops: "/images/workshop.jpg",
  Sustainability: "/images/ghaf.jpg",
  Photography: "/images/photowalk.jpg",
  Youth: "/images/exhibition.jpg",
  Sports: "/images/football.jpg",
  Entrepreneurship: "/images/exhibition.jpg",
  Educational: "/images/workshop.jpg",
  Community: "/images/heritage.jpg",
  Volunteering: "/images/cleanup.jpg",
  Other: "/images/dunes.jpg",
};

/** Templates on the Organise hub: one workflow, different starting points. */
export const templates: { id: string; title: string; blurb: string; category: EventCategory; needs: import("../types").CollabNeed[]; familyFriendly: boolean }[] = [
  { id: "event", title: "An event", blurb: "Anything people can come to", category: "Community", needs: [], familyFriendly: true },
  { id: "workshop", title: "A workshop", blurb: "Teach or learn a skill together", category: "Workshops", needs: ["Workshop hosts", "Equipment"], familyFriendly: false },
  { id: "gathering", title: "A community gathering", blurb: "A majlis, a meal, a neighbourhood meet-up", category: "Community", needs: ["Vendors"], familyFriendly: true },
  { id: "cultural", title: "A cultural activity", blurb: "Heritage, poetry, crafts, music", category: "Culture & heritage", needs: ["Speakers", "Community partners"], familyFriendly: true },
  { id: "volunteering", title: "A volunteering activity", blurb: "A clean-up, planting, helping out", category: "Volunteering", needs: ["Volunteers", "Equipment"], familyFriendly: true },
  { id: "youth", title: "A youth-led initiative", blurb: "Your idea, run by young people", category: "Youth", needs: ["Volunteers", "Sponsors"], familyFriendly: false },
];
