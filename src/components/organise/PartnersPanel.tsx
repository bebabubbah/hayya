"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bookmark, ChevronDown, Handshake, History, Send, Sparkles, Star, X } from "lucide-react";
import { uid, useHayya } from "@/store/useHayya";
import { businesses, businessById } from "@/data/businesses";
import { demoAccounts, userById } from "@/data/users";
import { matchBusinesses } from "@/lib/ai/demo";
import { eventToMatchInput } from "@/lib/organise";
import type { CollabOffer, CollabType, Collaboration, HayyaEvent } from "@/lib/types";
import { aed, cx, timeAgo } from "@/lib/format";
import { Badge } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { AIBadge, StatusPill } from "@/components/ui/trust";
import { BizLogo } from "@/components/ui/Art";
import { toast } from "@/components/ui/Toast";
import { tx } from "@/lib/i18n";

export function PartnersPanel({ event }: { event: HayyaEvent }) {
  const allCollabs = useHayya((s) => s.collaborations);
  const collabs = useMemo(() => allCollabs.filter((c) => c.eventId === event.id), [allCollabs, event.id]);
  const meta = useHayya((s) => s.draftMeta[event.id]);
  const products = useHayya((s) => s.products);
  const upsert = useHayya((s) => s.upsertCollab);
  const [expanded, setExpanded] = useState<string | null>(null);

  const matches = useMemo(() => matchBusinesses(eventToMatchInput(event, meta), businesses), [event, meta]);
  const byBiz = (id: string) => collabs.find((c) => c.businessId === id);
  const active = collabs.filter((c) => !["Suggested", "Saved", "Dismissed"].includes(c.status));
  const suggestions = matches.filter((m) => {
    const c = byBiz(m.businessId);
    return !c || c.status === "Saved" || c.status === "Suggested";
  });

  const save = (m: (typeof matches)[number]) => {
    const existing = byBiz(m.businessId);
    upsert({ ...(existing ?? baseCollab(event, m)), status: "Saved" });
    toast(tx("Saved as potential partner"));
  };
  const decline = (m: (typeof matches)[number]) => {
    const existing = byBiz(m.businessId);
    upsert({ ...(existing ?? baseCollab(event, m)), status: "Dismissed" });
    toast(tx("Suggestion hidden"), undefined, "info");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-semibold">{tx("Suggested local partners")}</h3>
          </div>
          <AIBadge source="demo" />
        </div>
        <div className="space-y-3">
          {suggestions.map((m) => {
            const b = businessById(m.businessId)!;
            const saved = byBiz(m.businessId)?.status === "Saved";
            const prods = products.filter((p) => p.businessId === b.id).slice(0, 3);
            const open = expanded === b.id;
            return (
              <article key={b.id} className="rounded-3xl border border-line bg-white p-4 shadow-card">
                <div className="flex gap-3">
                  <BizLogo business={b} className="h-16 w-16 text-[21px]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link href={`/market/store/${b.id}`} className="font-semibold hover:underline">
                          {tx(b.name)}
                        </Link>
                        <p className="text-[12.5px] text-ink-3">
                          {tx(b.type)} · {tx(b.area)} · <Star className="inline h-3 w-3 fill-saffron-400 text-saffron-400" /> {b.rating}
                        </p>
                      </div>
                      <MatchScore score={m.score} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge tone="olive" icon={<Handshake className="h-3 w-3" />}>
                        {tx(m.type)}
                      </Badge>
                      {saved && <Badge tone="terra">{tx("Saved")}</Badge>}
                    </div>
                  </div>
                </div>
                <p className="mt-3 rounded-xl bg-paper p-3 text-[13.5px] text-ink">
                  <span className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">
                    <Sparkles className="h-3 w-3 text-terra-500" /> {tx("Why they fit")}
                  </span>
                  {tx(m.reason)}
                </p>
                <button type="button" onClick={() => setExpanded(open ? null : b.id)} aria-expanded={open} className="mt-2 flex items-center gap-1 text-[12.5px] font-semibold text-ink-2 hover:text-ink">
                  <ChevronDown className={cx("h-4 w-4 transition-transform", open && "rotate-180")} /> {tx("Suggested contribution & products")}
                </button>
                {open && (
                  <div className="mt-2 animate-fade-up space-y-2 text-[13px]">
                    <p>
                      <b>{tx("Suggested contribution:")}</b> {tx(m.contribution)}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {prods.map((p) => (
                        <Badge key={p.id}>{tx(p.name)}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <LinkButton size="sm" variant="dark" href={`/organise/events/${event.id}/proposal?to=${b.id}&type=${encodeURIComponent(m.type)}`} icon={<Send className="h-3.5 w-3.5" />}>
                    {tx("Write a proposal")}
                  </LinkButton>
                  {!saved && (
                    <Button size="sm" variant="secondary" icon={<Bookmark className="h-3.5 w-3.5" />} onClick={() => save(m)}>
                      {tx("Save")}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" icon={<X className="h-3.5 w-3.5" />} onClick={() => decline(m)}>
                    {tx("Not a fit")}
                  </Button>
                </div>
              </article>
            );
          })}
          {suggestions.length === 0 && <p className="rounded-2xl bg-paper p-6 text-center text-sm text-ink-2">{tx("No more suggestions")}</p>}
        </div>
      </div>

      <aside className="h-fit space-y-3 lg:sticky lg:top-24">
        <h3 className="flex items-center gap-2 font-display text-xl font-semibold">
          <History className="h-5 w-5 text-ink-3" /> {tx("Requests & status")}
        </h3>
        {active.length === 0 && <p className="rounded-2xl border border-dashed border-line-strong p-5 text-sm text-ink-2">{tx("No requests yet")}</p>}
        {active.map((c) => {
          const b = businessById(c.businessId)!;
          const last = c.history[c.history.length - 1];
          const hasAccount = c.businessId === userById(demoAccounts.business.userId)?.businessId;
          return (
            <Link key={c.id} href={`/proposals/${c.id}`} className="block rounded-2xl border border-line bg-white p-3.5 shadow-card hover:shadow-lift">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{tx(b.name)}</p>
                  <p className="text-[12px] text-ink-3">{tx(c.type)}</p>
                </div>
                <StatusPill status={c.status} />
              </div>
              <OfferSummary offer={c.offer} />
              {last && (
                <p className="mt-2 line-clamp-2 text-[12px] text-ink-2">
                  <span className="font-semibold">{last.by}</span>: {tx(last.text)} <span className="text-ink-3">· {timeAgo(last.at)}</span>
                </p>
              )}
              {!hasAccount && ["Sent", "Viewed"].includes(c.status) && (
                <p className="mt-2 text-[11.5px] italic text-ink-3">{tx("Can't reply (demo business)")}</p>
              )}
            </Link>
          );
        })}
      </aside>

    </div>
  );
}

function baseCollab(event: HayyaEvent, m: { businessId: string; type: CollabType; reason: string; score: number }): Collaboration {
  return { id: uid("c"), eventId: event.id, businessId: m.businessId, organiserId: event.organiserId, type: m.type, reason: m.reason, score: m.score, offer: {}, status: "Suggested", history: [] };
}

export function OfferSummary({ offer }: { offer: CollabOffer }) {
  const parts = [
    offer.sponsorAmount ? tx("Sponsorship {v0}", { v0: aed(offer.sponsorAmount) }) : null,
    offer.vendorFee ? tx("Vendor fee {v0}", { v0: aed(offer.vendorFee) }) : null,
    offer.revenueSharePct ? tx("{v0}% revenue share", { v0: offer.revenueSharePct }) : null,
    offer.contribution ? offer.contribution : null,
  ].filter(Boolean);
  if (!parts.length && !offer.benefits) return null;
  return (
    <div className="mt-2 text-[12.5px] text-ink-2">
      {parts.length > 0 && <p className="font-semibold text-ink">{parts.join(" · ")}</p>}
      {offer.benefits && <p>{tx("In return:")} {tx(offer.benefits)}</p>}
    </div>
  );
}

function MatchScore({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-1.5" title={tx("Match score from local rules")}>
      <div className="relative h-9 w-9">
        <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90" aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="none" stroke="#efe7da" strokeWidth="4" />
          <circle cx="18" cy="18" r="15" fill="none" stroke="#6b7446" strokeWidth="4" strokeDasharray={`${(score / 100) * 94.2} 94.2`} strokeLinecap="round" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold">{score}</span>
      </div>
      <span className="text-[11px] font-semibold leading-tight text-ink-3">
        {tx("match")}
        <br />
        {tx("score")}
      </span>
    </div>
  );
}
