"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, ChevronLeft, Flag, Lightbulb, Search, Sparkles, Users } from "lucide-react";
import { api, useAccount } from "@/lib/platform";
import { EMIRATES } from "@/data/uae";
import { IDEA_CATEGORIES } from "@/lib/roles";
import { Button, LinkButton } from "@/components/ui/Button";
import { Badge, Chip, EmptyState, pageClass } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { cx, fmtDate } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { ReportDialog } from "./ReportDialog";
import { useHayya } from "@/store/useHayya";
import { viewerFor } from "@/store/eventsSlice";

export interface Idea {
  id: string;
  title: string;
  description: string;
  emirate: string;
  area: string;
  category: string;
  details: string;
  submittedOn: string;
  saved: boolean;
  considering: boolean;
  consideringCount: number;
  /** From the demo world on this device. */
  local?: boolean;
}

/**
 * Approved organiser accounts get ideas from the server. In the demo world (organiser or moderator persona)
 * they come from demo residents on this device, after the demo moderator approved them.
 */
export function useIdeas() {
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const load = useAccount((s) => s.load);
  const role = useHayya((s) => s.role);
  const local = useHayya((s) => s.localIdeas);
  const markLocal = useHayya((s) => s.markLocalIdea);
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    void load();
  }, [load]);
  const server = !!account && (account.isOrganiser || account.isAdmin);
  const demo = !server && (role === "organiser" || role === "admin");
  const me = viewerFor(role).userId;
  const localIdeas = useMemo<Idea[]>(
    () =>
      local
        .filter((i) => i.status === "approved")
        .map((i) => ({ id: i.id, title: i.title, description: i.description, emirate: i.emirate, area: i.area, category: i.category, details: i.details, submittedOn: i.at.slice(0, 10), saved: (i.saved ?? []).includes(me), considering: i.considering.includes(me), consideringCount: i.considering.length, local: true })),
    [local, me],
  );
  const allowed = server || demo;
  useEffect(() => {
    if (!server) return;
    api<{ ideas: Idea[] }>("/api/ideas")
      .then((r) => setIdeas(r.ideas))
      .catch((e) => setError((e as Error).message));
  }, [server]);
  const mark = async (id: string, patch: { saved?: boolean; considering?: boolean }) => {
    if (demo) {
      const i = localIdeas.find((x) => x.id === id);
      if (i && patch.saved !== undefined && patch.saved !== i.saved) markLocal(id, "saved");
      if (i && patch.considering !== undefined && patch.considering !== i.considering) markLocal(id, "considering");
      return;
    }
    try {
      const r = await api<{ saved: boolean; considering: boolean; consideringCount: number }>(`/api/ideas/${id}/mark`, { body: patch });
      setIdeas((l) => l?.map((i) => (i.id === id ? { ...i, ...r } : i)) ?? null);
      return r;
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    }
  };
  return { ready: status === "ready", allowed, ideas: demo ? localIdeas : ideas, error: demo ? "" : error, mark, demo };
}

const where = (i: Pick<Idea, "area" | "emirate">) => [i.area && tx(i.area), tx(i.emirate)].filter(Boolean).join(", ");

function NotForDemo() {
  return <p className="rounded-2xl border border-dashed border-line-strong bg-white p-5 text-[13.5px] text-ink-2">{tx("Ideas from the community are for approved organisers.")}</p>;
}

/** A few of the newest ideas on the Organise dashboard. */
export function CommunityIdeas() {
  const { ready, allowed, ideas, error } = useIdeas();
  return (
    <section className="mb-10">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="type-section">{tx("Ideas from the community")}</h2>
          <p className="mt-1 text-[12.5px] text-ink-3">{tx("Events residents would like to see. Who suggested them stays private.")}</p>
        </div>
        {allowed && (
          <Link href="/organise/ideas" className="shrink-0 text-sm font-semibold text-terra-600 hover:text-terra-700">
            {tx("Explore all ideas")}
          </Link>
        )}
      </div>
      {!ready ? (
        <div className="skeleton h-28 rounded-2xl" />
      ) : !allowed ? (
        <NotForDemo />
      ) : error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !ideas ? (
        <div className="skeleton h-28 rounded-2xl" />
      ) : ideas.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-5 text-[13.5px] text-ink-2">{tx("No ideas yet. When residents suggest events and a moderator approves them, they show up here.")}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-3">
          {ideas.slice(0, 3).map((i) => (
            <li key={i.id}>
              <IdeaTile i={i} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A small box on the organiser's home page: the newest few ideas, each opening the full idea. */
export function HomeIdeas() {
  const { ready, allowed, ideas } = useIdeas();
  if (!ready || !allowed) return null;
  const list = (ideas ?? []).slice(0, 3);
  return (
    <section aria-labelledby="home-ideas" className="rounded-[28px] border border-saffron-100 bg-saffron-50/60 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="home-ideas" className="flex items-center gap-2 text-[17px] font-semibold text-ink">
            <Lightbulb className="h-5 w-5 text-saffron-500" /> {tx("Ideas from the community")}
          </h2>
          <p className="mt-0.5 text-[12.5px] text-ink-3">{tx("Events residents would like to see. Who suggested them stays private.")}</p>
        </div>
        <Link href="/organise/ideas" className="shrink-0 text-[13px] font-semibold text-terra-600 hover:text-terra-700">
          {tx("See all")}
        </Link>
      </div>
      {!ideas ? (
        <div className="skeleton mt-3 h-20 rounded-2xl" />
      ) : list.length === 0 ? (
        <p className="mt-3 text-[13.5px] text-ink-2">{tx("No ideas yet. When residents suggest events and a moderator approves them, they show up here.")}</p>
      ) : (
        <ul className="mt-3 grid gap-2 md:grid-cols-3">
          {list.map((i) => (
            <li key={i.id}>
              <Link href={`/organise/ideas/${i.id}`} className="flex h-full flex-col rounded-2xl bg-white p-3 shadow-card hover:ring-1 hover:ring-line-strong">
                <span className="text-[12px] font-semibold text-saffron-500">{tx(i.category)}</span>
                <span className="mt-0.5 line-clamp-2 text-[14px] font-semibold leading-snug text-ink">{i.title}</span>
                <span className="mt-auto pt-1 text-[12px] text-ink-3">{where(i)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function IdeaTile({ i }: { i: Idea }) {
  return (
    <Link href={`/organise/ideas/${i.id}`} className="flex h-full flex-col rounded-2xl border border-line bg-white p-4 hover:border-line-strong">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge>{tx(i.category)}</Badge>
        {i.saved && <BookmarkCheck className="h-4 w-4 text-terra-600" aria-label={tx("Saved")} />}
        {i.considering && <Badge tone="olive">{tx("You're considering it")}</Badge>}
      </div>
      <p className="mt-2 font-semibold leading-tight text-ink">{i.title}</p>
      <p className="user-text mt-1 line-clamp-2 text-[13px] text-ink-2">{i.description}</p>
      <p className="mt-auto pt-2 text-[12px] text-ink-3">
        {where(i)}
        {i.consideringCount > 0 && ` · ${tx("{v0} considering", { v0: i.consideringCount })}`}
      </p>
    </Link>
  );
}

/** All approved ideas: search, filter, save and mark as under consideration. */
export function IdeasBrowser() {
  const { ready, allowed, ideas, error } = useIdeas();
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("");
  const [emirate, setEmirate] = useState("");
  const [only, setOnly] = useState<"" | "saved" | "considering">("");
  const shown = useMemo(() => {
    const t = term.trim().toLowerCase();
    return (ideas ?? []).filter((i) => (!t || `${i.title} ${i.description} ${i.area}`.toLowerCase().includes(t)) && (!category || i.category === category) && (!emirate || i.emirate === emirate) && (!only || i[only]));
  }, [ideas, term, category, emirate, only]);
  return (
    <div className={cx(pageClass, "pb-24")}>
      <Link href="/organise" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Organise")}
      </Link>
      <h1 className="type-page">{tx("Ideas from the community")}</h1>
      <p className="mb-5 mt-1.5 max-w-2xl text-[13.5px] text-ink-2">{tx("Residents suggest events anonymously and a moderator checks each one. Pick one up, or save it for later.")}</p>
      {!ready ? (
        <div className="skeleton h-60 rounded-2xl" />
      ) : !allowed ? (
        <NotForDemo />
      ) : (
        <>
          <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
              <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={tx("Search ideas")} aria-label={tx("Search ideas")} className="h-10 w-full rounded-xl border border-line-strong bg-white pe-3 ps-9 text-[14px] outline-none focus:border-ink" />
            </div>
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={tx("Category")} className="h-10 rounded-xl border border-line-strong bg-white px-3 text-[14px]">
              <option value="">{tx("All categories")}</option>
              {IDEA_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {tx(c)}
                </option>
              ))}
            </select>
            <select value={emirate} onChange={(e) => setEmirate(e.target.value)} aria-label={tx("Emirate")} className="h-10 rounded-xl border border-line-strong bg-white px-3 text-[14px]">
              <option value="">{tx("All emirates")}</option>
              {EMIRATES.map((e) => (
                <option key={e.id} value={e.id}>
                  {tx(e.id)}
                </option>
              ))}
            </select>
          </div>
          <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
            <Chip active={only === ""} onClick={() => setOnly("")}>
              {tx("All")}
            </Chip>
            <Chip active={only === "saved"} onClick={() => setOnly("saved")} icon={<Bookmark className="h-3.5 w-3.5" />}>
              {tx("Saved")}
            </Chip>
            <Chip active={only === "considering"} onClick={() => setOnly("considering")} icon={<Sparkles className="h-3.5 w-3.5" />}>
              {tx("Considering")}
            </Chip>
          </div>
          {error ? (
            <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
          ) : !ideas ? (
            <div className="skeleton h-60 rounded-2xl" />
          ) : shown.length === 0 ? (
            <EmptyState icon={<Lightbulb className="h-5 w-5" />} title={ideas.length ? tx("No ideas match") : tx("No ideas yet")} />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((i) => (
                <li key={i.id}>
                  <IdeaTile i={i} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

/** One idea, with what the organiser can do with it. Starting a plan never creates an event on its own. */
export function IdeaDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ready, allowed, ideas, error, mark } = useIdeas();
  const [reporting, setReporting] = useState(false);
  const i = ideas?.find((x) => x.id === id);
  const start = async () => {
    if (!i) return;
    if (!i.considering) await mark(i.id, { considering: true });
    router.push(`/organise/new?title=${encodeURIComponent(i.title)}&idea=${encodeURIComponent(i.description.slice(0, 800))}`);
  };
  return (
    <div className={cx(pageClass, "max-w-3xl pb-24")}>
      <Link href="/organise/ideas" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Ideas from the community")}
      </Link>
      {!ready || (allowed && !ideas && !error) ? (
        <div className="skeleton h-60 rounded-2xl" />
      ) : !allowed ? (
        <NotForDemo />
      ) : !i ? (
        <p className="rounded-2xl bg-sand-50 p-5 text-[13.5px] text-ink-2">{tx(error || "This idea isn't available any more.")}</p>
      ) : (
        <article className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{tx(i.category)}</Badge>
            <span className="text-[12.5px] text-ink-3">
              {where(i)} · {tx("suggested {v0}", { v0: fmtDate(`${i.submittedOn}T12:00:00+04:00`) })}
            </span>
          </div>
          <h1 className="type-page mt-2">{i.title}</h1>
          <p className="user-text mt-3 whitespace-pre-line text-[15px] text-ink">{i.description}</p>
          {i.details && <p className="user-text mt-3 whitespace-pre-line text-[14px] text-ink-2">{i.details}</p>}
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-sand-50 p-3 text-[13px] text-ink-2">
            <Users className="h-4 w-4 shrink-0 text-ink-3" />
            {i.consideringCount === 0 ? tx("No organiser has picked this up yet.") : i.considering && i.consideringCount === 1 ? tx("Only you are considering this so far.") : tx("{v0} organisers are considering this. Check you're not planning the same event, or team up.", { v0: i.consideringCount })}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button icon={<Sparkles className="h-4 w-4" />} onClick={start}>
              {tx("Start planning")}
            </Button>
            <Button variant="secondary" icon={i.saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />} onClick={() => mark(i.id, { saved: !i.saved })}>
              {i.saved ? tx("Saved") : tx("Save")}
            </Button>
            <Button variant="secondary" onClick={() => mark(i.id, { considering: !i.considering })}>
              {i.considering ? tx("Stop considering") : tx("Mark as considering")}
            </Button>
            <LinkButton href="/organise/new" variant="ghost">
              {tx("Create an event from scratch")}
            </LinkButton>
            {!i.local && <button type="button" onClick={() => setReporting(true)} className="ms-auto inline-flex items-center gap-1.5 self-center text-[13px] font-semibold text-ink-3 hover:text-red-700">
              <Flag className="h-4 w-4" /> {tx("Report")}
            </button>}
          </div>
          <p className="mt-3 text-[12px] text-ink-3">{tx("Starting a plan opens the Organise an event page with this idea filled in. Nothing is published until you submit it.")}</p>
        </article>
      )}
      <ReportDialog open={reporting} title="Report this idea" onClose={() => setReporting(false)} send={(reason, details) => api(`/api/ideas/${id}/report`, { body: { reason: details ? `${reason}: ${details}` : reason } })} />
    </div>
  );
}
