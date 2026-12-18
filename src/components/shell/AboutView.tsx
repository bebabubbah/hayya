"use client";

import Link from "next/link";
import { tx } from "@/lib/i18n";
import { Card, pageClass } from "@/components/ui/primitives";

// How Hayya could run for real. Plans, not claims: no partnership, endorsement or
// government system access is stated, because none exists yet.

const sections: { title: string; points: string[] }[] = [
  {
    title: "What Hayya is for",
    points: [
      "Young people in Al Dhafra have ideas for events but don't know where to start, who to ask or how to pay for them.",
      "Residents and visitors find out about local events by word of mouth, often too late.",
      "Home businesses and farms want to take part but aren't easy to find.",
      "Hayya puts these together: discover what's on, organise your own event, and find people, businesses and funders to support it.",
    ],
  },
  {
    title: "Who could run it",
    points: [
      "A small youth-led team in Al Dhafra, hosted by an existing licensed body such as a university club, a community centre or a registered non-profit.",
      "That host would own moderation, keep the funding list up to date and be the contact for organisations.",
      "No organisation runs, endorses or funds Hayya today. It is a hackathon prototype.",
    ],
  },
  {
    title: "How local organisations could take part",
    points: [
      "Businesses list themselves for free, answer collaboration requests and offer in-kind support.",
      "Funders and programmes can be added to the funding list with their own verified details; each entry shows when it was last checked.",
      "Community groups can co-host events and share them in the app.",
    ],
  },
  {
    title: "How event funding works",
    points: [
      "Hayya never holds or moves money.",
      "It shows real opportunities, checks the basics of who can apply, and drafts a request. The organiser applies to the funder directly.",
      "Organisers track their budget, in-kind help and what's still needed, so supporters see exactly what their help covers.",
    ],
  },
  {
    title: "How it stays free for people",
    points: [
      "No fees for residents, organisers or businesses, and no adverts.",
      "The app runs on standard web hosting and one small database. A pilot fits within free hosting plans; a long-term service would need a paid plan.",
      "Costs could be covered by a host organisation or a sponsor of the platform itself, never by charging users.",
    ],
  },
  {
    title: "Running costs to plan for",
    points: [
      "Web hosting and the database.",
      "A domain name.",
      "People's time: moderation, support, and checking the funding list every month.",
      "Translation and accessibility checks as the app grows.",
    ],
  },
  {
    title: "How it could grow",
    points: [
      "Start with one or two towns, such as Madinat Zayed and Liwa, with a handful of organisers and businesses.",
      "Add towns one at a time once moderation and support keep up.",
      "Arabic and English from day one; the same app can serve other regions by changing its places and funding list.",
    ],
  },
];

export function AboutView() {
  return (
    <div className={`${pageClass} max-w-3xl`}>
      <h1 className="type-page">{tx("How Hayya could run")}</h1>
      <p className="mt-2 text-[15px] text-ink-2">{tx("What it would take to run Hayya across the UAE for real, starting in Al Dhafra: who, how, and what it costs. These are plans, not existing agreements.")}</p>
      <div className="mt-6 grid gap-4">
        {sections.map((s) => (
          <Card key={s.title} className="p-5">
            <h2 className="type-section">{tx(s.title)}</h2>
            <ul className="mt-2 list-disc space-y-1.5 ps-5 text-[14.5px] text-ink-2">
              {s.points.map((p) => (
                <li key={p}>{tx(p)}</li>
              ))}
            </ul>
          </Card>
        ))}
        <Card className="p-5">
          <h2 className="type-section">{tx("What is real in this prototype")}</h2>
          <ul className="mt-2 list-disc space-y-1.5 ps-5 text-[14.5px] text-ink-2">
            <li>{tx("Real: shared data across devices, accounts with permanent ids, follows, messages, event chats, the funding list from official sources, and the rules-based assistant.")}</li>
            <li>{tx("Demo: the four demo personas, the sample events and businesses, and sign-in, which is on this device only.")}</li>
          </ul>
          <p className="mt-3 text-[13.5px]">
            <Link href="/credits" className="font-semibold text-terra-600 hover:underline">
              {tx("Credits and sources")}
            </Link>
          </p>
        </Card>
      </div>
      <div className="h-12" />
    </div>
  );
}
