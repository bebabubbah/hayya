"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, Flag, MessageSquare, Search, UserCheck, UserPlus, UsersRound } from "lucide-react";
import { api, useAccount } from "@/lib/platform";
import { MESSAGE_LIMIT } from "@/lib/roles";
import { useHayya } from "@/store/useHayya";
import { EventCard } from "@/components/cards/cards";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Avatar, Badge, EmptyState, Tabs, pageClass } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { colorFor } from "@/lib/account";
import { cx, fmtDate } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { ReportDialog } from "./ReportDialog";
import { users } from "@/data/users";
import { viewerFor } from "@/store/eventsSlice";

interface PublicOrganiser {
  id: string;
  name: string;
  emirate: string;
  area: string;
  intro: string;
  eventTypes: string[];
  since: string | null;
  followers?: number;
  /** A demo persona: opens their demo profile, where you can follow and message them. */
  demo?: boolean;
}

const where = (o: Pick<PublicOrganiser, "area" | "emirate">) => [o.area && tx(o.area), o.emirate && tx(o.emirate)].filter(Boolean).join(", ");

/** Approved organisers on Hayya, and who you follow. */
export function OrganiserDirectory() {
  const account = useAccount((s) => s.account);
  const load = useAccount((s) => s.load);
  const [list, setList] = useState<PublicOrganiser[] | null>(null);
  const [tab, setTab] = useState<"all" | "following" | "followers">("all");
  const [people, setPeople] = useState<{ id: string; name: string; area: string; emirate: string }[] | null>(null);
  const [term, setTerm] = useState("");
  useEffect(() => {
    void load();
    api<{ organisers: PublicOrganiser[] }>("/api/organisers")
      .then((r) => setList(r.organisers))
      .catch(() => setList([]));
  }, [load]);
  useEffect(() => {
    if (tab === "all" || !account?.isOrganiser) return;
    let live = true;
    api<{ people: { id: string; name: string; area: string; emirate: string }[] }>(`/api/follows?list=${tab}`)
      .then((r) => live && setPeople(r.people))
      .catch(() => live && setPeople([]));
    return () => {
      live = false;
    };
  }, [tab, account]);
  const role = useHayya((s) => s.role);
  const follows = useHayya((s) => s.follows);
  const me = viewerFor(role).userId;
  // the demo world's organisers, for the demo personas
  const demoOrganisers = useMemo<PublicOrganiser[]>(
    () => (account ? [] : users.filter((u) => u.role === "organiser" && u.id !== me).map((u) => ({ id: u.id, name: u.name, emirate: "", area: u.area, intro: u.bio, eventTypes: u.skills ?? [], since: u.joined, followers: follows.filter((f) => f.targetType === "organiser" && f.targetId === u.id).length, demo: true }))),
    [account, me, follows],
  );
  const all = useMemo(() => (list === null ? null : [...list, ...demoOrganisers]), [list, demoOrganisers]);
  const demoFollowing = !account && role === "organiser";
  const shown = useMemo(() => {
    const t = term.trim().toLowerCase();
    const mine = new Set(follows.filter((f) => f.followerId === me && f.targetType === "organiser").map((f) => f.targetId));
    return (all ?? []).filter((o) => (tab !== "following" || !demoFollowing || mine.has(o.id)) && (!t || `${o.name} ${o.area} ${o.emirate} ${o.eventTypes.join(" ")}`.toLowerCase().includes(t)));
  }, [all, term, tab, demoFollowing, follows, me]);
  return (
    <div className={cx(pageClass, "pb-24")}>
      <h1 className="type-page">{tx("Organisers")}</h1>
      <p className="mb-5 mt-1.5 max-w-2xl text-[13.5px] text-ink-2">{tx("People approved to run events on Hayya. Organisers can follow each other and send messages.")}</p>
      {demoFollowing && (
        <Tabs
          className="mb-4"
          value={tab === "following" ? "following" : "all"}
          onChange={setTab}
          tabs={[
            { id: "all", label: "All organisers" },
            { id: "following", label: "Following" },
          ]}
        />
      )}
      {account?.isOrganiser && (
        <Tabs
          className="mb-4"
          value={tab}
          onChange={(t) => {
            setPeople(null);
            setTab(t);
          }}
          tabs={[
            { id: "all", label: "All organisers" },
            { id: "following", label: "Following" },
            { id: "followers", label: "Followers" },
          ]}
        />
      )}
      {tab === "all" || demoFollowing ? (
        <>
          <div className="relative mb-4 max-w-md">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={tx("Search by name, area or kind of event")} aria-label={tx("Search organisers")} className="h-10 w-full rounded-xl border border-line-strong bg-white pe-3 ps-9 text-[14px] outline-none focus:border-ink" />
          </div>
          {all === null ? (
            <div className="skeleton h-40 rounded-2xl" />
          ) : shown.length === 0 ? (
            <EmptyState icon={<UsersRound className="h-5 w-5" />} title={tab === "following" ? tx("You don't follow any organisers yet") : all.length ? tx("No organisers match") : tx("No approved organisers yet")} />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((o) => (
                <li key={o.id}>
                  <Link href={o.demo ? `/profile/${o.id}` : `/organisers/${o.id}`} className="flex h-full gap-3 rounded-2xl border border-line bg-white p-4 hover:border-line-strong">
                    <Avatar name={o.name} color={o.demo ? (users.find((u) => u.id === o.id)?.color ?? colorFor(o.id)) : colorFor(o.id)} size={44} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{tx(o.name)}</p>
                      <p className="truncate text-[12.5px] text-ink-3">
                        {where(o)}
                        {o.followers ? ` · ${tx("{v0} followers", { v0: o.followers })}` : ""}
                      </p>
                      <p className="user-text mt-1 line-clamp-2 text-[13px] text-ink-2">{o.demo ? tx(o.intro) : o.intro}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : people === null ? (
        <div className="skeleton h-32 rounded-2xl" />
      ) : people.length === 0 ? (
        <EmptyState icon={<UsersRound className="h-5 w-5" />} title={tab === "following" ? tx("You don't follow any organisers yet") : tx("No followers yet")} />
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {people.map((p) => (
            <li key={p.id}>
              <Link href={`/organisers/${p.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-line-strong">
                <Avatar name={p.name} color={colorFor(p.id)} size={36} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="block truncate text-[12.5px] text-ink-3">{where(p)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface Profile {
  organiser: PublicOrganiser;
  followers: number;
  following: number;
  isFollowing: boolean;
  isMe: boolean;
  canConnect: boolean;
}

/** An organiser's public profile: who they are, their published events, and follow or message for other organisers. */
export function OrganiserProfile() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const account = useAccount((s) => s.account);
  const load = useAccount((s) => s.load);
  const [p, setP] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [writing, setWriting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [first, setFirst] = useState("");
  const [busy, setBusy] = useState(false);
  const allEvents = useHayya((s) => s.events);
  const events = useMemo(() => allEvents.filter((e) => e.organiserId === id && e.status === "Approved").sort((a, b) => b.start.localeCompare(a.start)), [allEvents, id]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    api<Profile>(`/api/organisers/${id}`)
      .then(setP)
      .catch((e) => setError((e as Error).message));
  }, [id, account]);

  const follow = async () => {
    if (!p) return;
    try {
      const r = await api<{ following: boolean; followers: number }>("/api/follows", { body: { targetId: id, follow: !p.isFollowing } });
      setP({ ...p, isFollowing: r.following, followers: r.followers });
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    }
  };
  const send = async () => {
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/api/conversations", { body: { to: id, body: first } });
      router.push(`/messages/${r.id}`);
    } catch (e) {
      toast((e as Error).message, undefined, "info");
      setBusy(false);
    }
  };

  if (error)
    return (
      <div className={pageClass}>
        <p className="rounded-2xl bg-sand-50 p-5 text-[14px] text-ink-2">{tx(error)}</p>
      </div>
    );
  if (!p)
    return (
      <div className={pageClass}>
        <div className="skeleton h-60 rounded-3xl" />
      </div>
    );
  const o = p.organiser;
  return (
    <div className={cx(pageClass, "pb-24")}>
      <Link href="/organisers" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Organisers")}
      </Link>
      <section className="flex flex-col gap-5 rounded-[28px] border border-line bg-white p-5 shadow-card sm:flex-row sm:items-start sm:p-7">
        <Avatar name={o.name} color={colorFor(o.id)} size={76} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="type-page">{o.name}</h1>
            <Badge tone="olive">{tx("Organiser")}</Badge>
          </div>
          <p className="text-[13.5px] text-ink-2">
            {where(o)}
            {o.since && ` · ${tx("organiser since {v0}", { v0: fmtDate(o.since) })}`}
          </p>
          <p className="mt-1 text-[13px] text-ink-3">
            {tx("{v0} followers", { v0: p.followers })} · {tx("following {v0}", { v0: p.following })}
          </p>
          {o.intro && <p className="user-text mt-3 max-w-2xl whitespace-pre-line text-[14.5px] text-ink-2">{o.intro}</p>}
          {o.eventTypes.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {o.eventTypes.map((t) => (
                <Badge key={t}>{tx(t)}</Badge>
              ))}
            </div>
          )}
        </div>
        {!p.isMe && (
          <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
            {p.canConnect && (
              <>
                <Button variant={p.isFollowing ? "secondary" : "primary"} icon={p.isFollowing ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />} onClick={follow}>
                  {p.isFollowing ? tx("Following") : tx("Follow")}
                </Button>
                <Button variant="secondary" icon={<MessageSquare className="h-4 w-4" />} onClick={() => setWriting(true)}>
                  {tx("Message")}
                </Button>
              </>
            )}
            {account && (
              <Button variant="ghost" icon={<Flag className="h-4 w-4" />} onClick={() => setReporting(true)}>
                {tx("Report")}
              </Button>
            )}
          </div>
        )}
      </section>
      {!p.canConnect && !p.isMe && <p className="mt-3 text-[12.5px] text-ink-3">{tx("Approved organisers can follow and message each other.")}</p>}

      <section className="mt-8">
        <h2 className="type-section mb-3">{tx("Published events")}</h2>
        {events.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-line-strong bg-white p-5 text-[13.5px] text-ink-2">{tx("No published events yet.")}</p>
        )}
      </section>

      <Modal
        open={writing}
        onClose={() => setWriting(false)}
        title={tx("Message {v0}", { v0: o.name })}
        description={tx("They see your organiser name. Messages stay between the two of you unless one of you reports them.")}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setWriting(false)}>
              {tx("Cancel")}
            </Button>
            <Button disabled={busy || first.trim().length < 2} onClick={send}>
              {tx("Send")}
            </Button>
          </div>
        }
      >
        <Textarea label="Message" rows={4} maxLength={MESSAGE_LIMIT} value={first} onChange={(e) => setFirst(e.target.value)} />
      </Modal>
      <ReportDialog open={reporting} title="Report this organiser" onClose={() => setReporting(false)} send={(reason, details) => api("/api/reports", { body: { targetType: "user", targetId: id, reason, details } })} />
    </div>
  );
}
