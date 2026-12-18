import "server-only";
import { createHmac } from "node:crypto";

// Ideas are anonymous. The author's account id is stored only so the author can see their own ideas and so
// repeated abuse can be stopped. It is never sent to organisers. Moderators see an opaque reference
// (the same for all of one person's ideas) instead of a name, which is enough to spot spam.

const ref = (authorId: string) => `M-${createHmac("sha256", process.env.SESSION_SECRET || process.env.DATABASE_URL || "hayya").update(`idea-author:${authorId}`).digest("hex").slice(0, 6).toUpperCase()}`;

const iso = (v: unknown) => new Date(v as string).toISOString();

/** What organisers (and anyone else who isn't the author) may see. No author, no account, no exact time. */
export const ideaForOrganiser = (r: Record<string, unknown>, mark?: { saved: boolean; considering: boolean }, consideringCount = 0) => ({
  id: r.id as string,
  title: r.title as string,
  description: r.description as string,
  emirate: r.emirate as string,
  area: (r.area as string) || "",
  category: r.category as string,
  details: (r.details as string) || "",
  // the day only, so the time can't be matched to someone's activity
  submittedOn: iso(r.created_at).slice(0, 10),
  saved: !!mark?.saved,
  considering: !!mark?.considering,
  consideringCount,
});

/** For the author themselves. */
export const ideaForAuthor = (r: Record<string, unknown>) => ({ ...ideaForOrganiser(r), status: r.status as string, reviewNote: (r.review_note as string) || "" });

/** For moderators: the content, status and an anonymous submitter reference. */
export const ideaForModerator = (r: Record<string, unknown>, authorIdeas: number, authorRemoved: number) => ({
  ...ideaForOrganiser(r),
  status: r.status as string,
  reviewNote: (r.review_note as string) || "",
  submittedAt: iso(r.created_at),
  submitter: ref(r.author_id as string),
  submitterIdeas: authorIdeas,
  submitterRemoved: authorRemoved,
});
