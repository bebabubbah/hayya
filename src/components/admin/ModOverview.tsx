"use client";

import Link from "next/link";
import { Award, Camera, Flag, Lightbulb, MessageSquareWarning, Sparkles, Store } from "lucide-react";
import { AttentionCard, AuditLine, ModeratorsOnly, useAdmin, useApiData, type Summary } from "./kit";
import { tx } from "@/lib/i18n";

/** The moderator's starting point: what waits for a decision, what is in progress, and recent decisions. */
export function ModOverview() {
  const { ready, isAdmin } = useAdmin();
  const { data, error } = useApiData<Summary>(isAdmin ? "/api/admin/summary" : null);
  if (!ready) return <div className="skeleton h-40 rounded-2xl" />;
  if (!isAdmin) return <ModeratorsOnly />;
  if (error) return <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>;
  if (!data) return <div className="skeleton h-40 rounded-2xl" />;
  const c = data.counts;
  const waiting = c.businesses_new + c.organisers_new + c.sightings + c.ideas + c.chat_reports + c.other_reports;
  const inProgress = c.businesses_reviewing + c.organisers_reviewing;
  return (
    <div className="grid gap-8">
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="type-section">{tx("Waiting for a decision")}</h2>
          <span className="text-[12.5px] font-semibold text-ink-3">{waiting ? tx("{v0} items", { v0: waiting }) : tx("All clear")}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <AttentionCard href="/admin/businesses" label="Business applications" value={c.businesses_new} hint="submitted" icon={<Store className="h-4 w-4" />} />
          <AttentionCard href="/admin/organisers" label="Organiser applications" value={c.organisers_new} hint="submitted" icon={<Sparkles className="h-4 w-4" />} />
          <AttentionCard href="/admin/community?tab=sightings" label="Sightings" value={c.sightings} hint="pending review" icon={<Camera className="h-4 w-4" />} />
          <AttentionCard href="/admin/community?tab=ideas" label="Event ideas" value={c.ideas} hint="pending review" icon={<Lightbulb className="h-4 w-4" />} />
          <AttentionCard href="/admin/chats" label="Chat reports" value={c.chat_reports} hint="open" icon={<MessageSquareWarning className="h-4 w-4" />} />
          <AttentionCard href="/admin/reports" label="Other reports" value={c.other_reports} hint="open" icon={<Flag className="h-4 w-4" />} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section>
          <h2 className="type-section mb-3">{tx("In progress")}</h2>
          <ul className="grid gap-2">
            <ProgressRow href="/admin/businesses" label="Businesses under review" n={c.businesses_reviewing} />
            <ProgressRow href="/admin/organisers" label="Organisers under review" n={c.organisers_reviewing} />
            <ProgressRow href="/admin/quests" label="Quests running this week" n={c.quests_live} icon={<Award className="h-4 w-4 text-saffron-500" />} />
          </ul>
          {inProgress === 0 && <p className="mt-2 text-[12.5px] text-ink-3">{tx("Nothing is half-reviewed.")}</p>}
        </section>
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="type-section">{tx("Recent decisions")}</h2>
            <Link href="/admin/history" className="text-[13px] font-semibold text-terra-600">
              {tx("Full history")}
            </Link>
          </div>
          {data.recent.length ? (
            <ul className="divide-y divide-line rounded-2xl border border-line bg-white px-4">
              {data.recent.map((e) => (
                <AuditLine key={e.id} e={e} />
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed border-line-strong bg-white p-5 text-center text-[13.5px] text-ink-2">{tx("No decisions yet.")}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function ProgressRow({ href, label, n, icon }: { href: string; label: string; n: number; icon?: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-[13.5px] font-semibold text-ink hover:border-line-strong">
        <span className="flex items-center gap-2">
          {icon ?? <span className="h-2 w-2 rounded-full bg-night-500" aria-hidden="true" />} {tx(label)}
        </span>
        <span className="tabular-nums text-ink-2">{n}</span>
      </Link>
    </li>
  );
}
