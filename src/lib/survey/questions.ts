import type { Role } from "@/lib/types";

// The tour survey's questions for each login, used by the survey in the app and by the server to label the
// answers in the team's Google Sheet. Arabic for every string is in src/lib/i18n/ar-ui.ts.

export interface SurveyQuestions {
  intro: string;
  /** Answered on a five-face scale, very happy to angry. */
  faces: [string, string, string];
  /** Answered on a 0–10 slider; low and high are the end labels. */
  sliders: [SliderQ, SliderQ];
  text: { q: string; placeholder: string };
}
export interface SliderQ {
  q: string;
  low: string;
  high: string;
}

export const SURVEYS: Record<Role, SurveyQuestions> = {
  member: {
    intro: "Six quick questions about Hayya as someone who lives in the UAE. It takes about a minute.",
    faces: [
      "How did your first look around Hayya feel?",
      "How do you feel about Hayya becoming your go-to for what's on near you?",
      "How well does Hayya help you keep in touch with local businesses and makers?",
    ],
    sliders: [
      { q: "How much would you like to organise your own events?", low: "Not at all", high: "I'd love to" },
      { q: "How connected do you feel to your local community right now?", low: "Not connected", high: "Very connected" },
    ],
    text: { q: "Is there anything you'd like us to improve?", placeholder: "Anything that was confusing, missing or could be better…" },
  },
  organiser: {
    intro: "Six quick questions about organising events with Hayya. It takes about a minute.",
    faces: [
      "How did the tour of Hayya's organising tools feel?",
      "How do you feel about running your events through Hayya every time?",
      "How well does Hayya help you work with local businesses and sponsors?",
    ],
    sliders: [
      { q: "How many more events would you like to organise?", low: "Just this one", high: "As many as I can" },
      { q: "How easy is it today to keep your guests and the community up to date?", low: "Very hard", high: "Very easy" },
    ],
    text: { q: "What would make organising with Hayya better?", placeholder: "A tool you were missing, a step that felt slow…" },
  },
  business: {
    intro: "Six quick questions about reaching your customers through Hayya. It takes about a minute.",
    faces: [
      "How did your first look at Hayya feel as a business?",
      "How do you feel about using Hayya regularly to reach customers?",
      "How well does Hayya help you stay in touch with your customers and followers?",
    ],
    sliders: [
      { q: "How keen are you to host or sponsor your own events?", low: "Not keen", high: "Very keen" },
      { q: "How well are you reaching your local community today?", low: "Hardly at all", high: "Very well" },
    ],
    text: { q: "What would help your business more on Hayya?", placeholder: "Better listings, more ways to talk to customers…" },
  },
  admin: {
    intro: "Six quick questions about looking after the Hayya community. It takes about a minute.",
    faces: [
      "How did the tour feel from a moderator's side?",
      "How do you feel about using Hayya's moderation tools day to day?",
      "How well does Hayya keep residents and businesses connected safely?",
    ],
    sliders: [
      { q: "How much should Hayya encourage residents to organise their own events?", low: "Much less", high: "Much more" },
      { q: "How connected does the community on Hayya seem to you?", low: "Not connected", high: "Very connected" },
    ],
    text: { q: "What should we improve for admins or the community?", placeholder: "Something to review faster, a rule that's missing…" },
  },
};

/** The five faces, very happy (5) to angry (1). */
export const FACE_LABELS: Record<number, { label: string; emoji: string }> = {
  5: { label: "Love it", emoji: "😄" },
  4: { label: "Good", emoji: "🙂" },
  3: { label: "Okay", emoji: "😐" },
  2: { label: "Not great", emoji: "🙁" },
  1: { label: "Frustrated", emoji: "😠" },
};

/** Sheet tab name for each login. */
export const ROLE_TABS: Record<Role, string> = {
  member: "Community members",
  organiser: "Organisers",
  business: "Business owners",
  admin: "Admins",
};
