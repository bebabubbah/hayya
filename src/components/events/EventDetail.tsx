"use client";

import { FollowButton, MessageButton } from "@/components/social/SocialButtons";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Accessibility, CalendarDays, CalendarX, Check, ChevronLeft, Clock, Globe2, Handshake, Hourglass, Languages, Link2, MapPin, Megaphone, MessagesSquare, Navigation, QrCode, Settings2, Share2, Stamp as StampIcon, Star, Ticket, Users } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { userById } from "@/data/users";
import { businessById } from "@/data/businesses";
import { stamps } from "@/data/play";
import { DEMO_NOW, aed, fmtDateLong, fmtRange, fmtTime, relDays } from "@/lib/format";
import { Photo } from "@/components/ui/Photo";
import { Avatar, Badge, EmptyState, Progress, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { DemoTag, StatusPill } from "@/components/ui/trust";
import { BizLogo } from "@/components/ui/Art";
import { Modal } from "@/components/ui/Modal";
import { SaveButton } from "@/components/cards/SaveButton";
import { StampArt } from "@/components/play/StampArt";
import { toast } from "@/components/ui/Toast";
import { iconSvg } from "@/components/map/mapItems";
import { tx } from "@/lib/i18n";
import { EventCard, Rail } from "@/components/cards/cards";
import { Textarea } from "@/components/ui/Field";
import { isPublic } from "@/lib/events/access";
import { clockTime, formatOf } from "@/lib/events/discover";
import { directionsUrl, isUpcoming, useCanManage, useMyRegistration, usePublicEvents, useViewer } from "./hooks";
import type { HayyaEvent } from "@/lib/types";

const LeafletMap = dynamic(() => import("@/components/map/LeafletMap"), { ssr: false, loading: () => <div className="h-full w-full skeleton" /> });

export function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const event = useHayya((s) => s.events.find((e) => e.id === id));
  const reg = useMyRegistration(id);
  const going = reg?.status === "Going";
  const waitlisted = reg?.status === "Waitlist";
  const manages = useCanManage(event);
  const checkedIn = useHayya((s) => s.checkins.includes(id));
  const toggleRsvp = useHayya((s) => s.toggleRsvp);
  const checkIn = useHayya((s) => s.checkIn);
  const recordShare = useHayya((s) => s.recordShare);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const viewerRef = useViewer();

  if (!event || (!isPublic(event) && !manages))
    return (
      <div className={pageClass}>
        <EmptyState icon={<CalendarX className="h-5 w-5" />} title={tx("Event not found")} action={<LinkButton href="/events">{tx("Browse events")}</LinkButton>} />
      </div>
    );

  const org = userById(event.organiserId);
  const isOrganiser = manages;
  const format = formatOf(event);
  const closed = !!event.registrationCloses && new Date(`${event.registrationCloses}T23:59:59+04:00`) < DEMO_NOW;
  const ended = event.status === "Completed" || new Date(event.end) < DEMO_NOW;
  const live = event.status === "Published";
  const full = event.registered >= event.capacity;
  const stamp = event.stampId ? stamps.find((s) => s.id === event.stampId) : undefined;
  const viewer = viewerRef;
  const url = typeof window !== "undefined" ? `${window.location.origin}/events/${event.id}` : `/events/${event.id}`;

  return (
    <div>
      <div className="relative h-[260px] overflow-hidden bg-night-900 sm:h-[380px]">
        <Photo src={event.image} alt={tx(event.title)} sizes="100vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
        <div className="absolute start-4 top-4 sm:start-8">
          <Link href="/events" className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-[13px] font-semibold backdrop-blur hover:bg-white">
            <ChevronLeft className="h-4 w-4" /> {tx("Events")}
          </Link>
        </div>
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto max-w-[1320px] px-4 pb-6 text-ivory sm:px-6 lg:px-8">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="white">{tx(event.category)}</Badge>
              {event.status !== "Published" && <StatusPill status={event.status} className="bg-white" />}
              {event.communityCreated && <Badge tone="saffron">{tx("Community-created")}</Badge>}
            </div>
            <h1 className="mt-2 max-w-3xl font-display text-[32px] font-semibold leading-[1.05] sm:text-[46px]">{tx(event.title)}</h1>
            <p className="mt-2 max-w-2xl text-[15px] text-ivory/85">{tx(event.summary)}</p>
          </div>
        </div>
      </div>

      <div className={pageClass}>
        {event.status !== "Published" && event.status !== "Completed" && (
          <div className="mb-6 rounded-2xl border border-saffron-100 bg-saffron-50 p-4 text-sm">
            <b>{tx(event.status)}.</b>{" "}
            {event.status === "Draft" ? tx("Only you can see this.") : event.status === "Pending review" ? null : tx("A moderator asked for changes.")}
            {isOrganiser && (
              <Link href={`/organise/events/${event.id}`} className="ms-2 font-semibold text-ink underline">
                {tx("Open in Organise")}
              </Link>
            )}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-8">
            <section>
              <h2 className="mb-2 font-display text-2xl font-semibold">{tx("About this event")}</h2>
              <p className="text-[15px] leading-relaxed text-ink-2">{tx(event.description)}</p>
              <div className="mt-3">
                <DemoTag label="Prototype event — not an officially confirmed listing" />
              </div>
              {(event.requirements || event.language) && (
                <dl className="mt-4 grid gap-2 sm:grid-cols-2">
                  {event.language && (
                    <div className="rounded-xl bg-sand-50 px-3 py-2 text-[13.5px]">
                      <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-3"><Languages className="h-3.5 w-3.5" /> {tx("Language")}</dt>
                      <dd>{tx(event.language)}</dd>
                    </div>
                  )}
                  {event.requirements && (
                    <div className="rounded-xl bg-sand-50 px-3 py-2 text-[13.5px]">
                      <dt className="text-[12px] font-semibold text-ink-3">{tx("Good to know before you come")}</dt>
                      <dd>{tx(event.requirements)}</dd>
                    </div>
                  )}
                </dl>
              )}
            </section>

            {event.outcome && (
              <section className="rounded-2xl border border-line bg-white p-4">
                <h2 className="mb-1 font-display text-xl font-semibold">{tx("How it went")}</h2>
                <p className="text-[14.5px] leading-relaxed text-ink-2">{event.outcome}</p>
                <p className="mt-1 text-[12px] text-ink-3">{tx("Written by the organiser")}</p>
              </section>
            )}

            <Announcements event={event} canRead={!!reg || manages} />

            {event.schedule.length > 0 && (
              <section>
                <h2 className="mb-3 font-display text-2xl font-semibold">{tx("Programme")}</h2>
                <ol className="relative space-y-0 border-s-2 border-dashed border-sand-300 ps-6">
                  {event.schedule.map((s, i) => (
                    <li key={i} className="relative pb-5 last:pb-0">
                      <span className="absolute -start-[33px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-terra-500 bg-ivory" />
                      <p className="text-[13px] font-bold tabular-nums text-terra-600">{clockTime(s.time, event.start.slice(11, 16))}</p>
                      <p className="font-semibold">{tx(s.title)}</p>
                      {s.detail && <p className="text-[13.5px] text-ink-2">{tx(s.detail)}</p>}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {format === "Online" ? (
              <section>
                <h2 className="mb-2 font-display text-2xl font-semibold">{tx("Location")}</h2>
                <p className="flex items-center gap-2 text-sm text-ink-2"><Globe2 className="h-4 w-4" /> {tx("Online")}</p>
                {(going || manages) && event.onlineLink && <p className="mt-1 break-all text-sm font-semibold">{event.onlineLink}</p>}
              </section>
            ) : (
            <section>
              <h2 className="mb-3 font-display text-2xl font-semibold">{tx("Location")}</h2>
              <div className="h-[260px] overflow-hidden rounded-2xl border border-line">
                <LeafletMap className="h-full w-full" center={event.coords} zoom={11} markers={[{ id: event.id, coords: event.coords, color: "#c2643f", svg: iconSvg(CalendarDays), label: event.title }]} />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-2">
                <MapPin className="h-4 w-4" /> {tx(event.venue)}, {tx(event.area)} · <Link className="font-semibold text-ink underline-offset-2 hover:underline" href={`/map?event=${event.id}`}>{tx("View on Live Map")}</Link>
                {!event.placeId && <span className="text-ink-3">· {tx("Pin placed by the organiser")}</span>}
              </p>
              <a href={directionsUrl(event.coords)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:underline">
                <Navigation className="h-4 w-4" /> {tx("Directions in Google Maps")}
              </a>
            </section>
            )}

            {event.sponsors.length > 0 && (
              <section id="partners">
                <h2 className="mb-3 flex items-baseline gap-2 font-display text-2xl font-semibold">{tx("Sponsors & partners")} <DemoTag /></h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {event.sponsors.map((sp) => {
                    const b = businessById(sp.businessId);
                    if (!b) return null;
                    return (
                      <Link key={sp.businessId} href={`/market/store/${b.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:shadow-card">
                        <BizLogo business={b} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{tx(b.name)}</p>
                          <p className="flex items-center gap-1 text-[12.5px] text-ink-2">
                            <Handshake className="h-3.5 w-3.5" /> {tx(sp.role)}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {event.accessibility.length > 0 && (
              <section>
                <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-semibold">
                  <Accessibility className="h-6 w-6 text-olive-500" /> {tx("Accessibility")}
                </h2>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {event.accessibility.map((a) => (
                    <li key={a} className="flex items-start gap-2 rounded-xl bg-olive-50 px-3 py-2 text-[13.5px] text-ink">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-olive-600" /> {tx(a)}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {org && (
              <section>
                <h2 className="mb-3 font-display text-2xl font-semibold">{tx("Organiser")}</h2>
                <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-start">
                <Link href={`/profile/${org.id}`} className="flex min-w-0 flex-1 items-start gap-4">
                  <Avatar name={org.name} color={org.color} size={52} />
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {tx(org.name)}
                      {org.age ? <span className="font-normal text-ink-3">, {org.age}</span> : null}
                    </p>
                    <p className="text-[13px] text-ink-3">
                      @{org.handle} · {tx(org.area)}
                    </p>
                    <p className="mt-1 text-[14px] text-ink-2">{tx(org.bio)}</p>
                    <p className="mt-1.5 text-[13px] font-semibold text-ink underline-offset-2 hover:underline">{tx("View organiser portfolio →")}</p>
                  </div>
                </Link>
                <div className="flex shrink-0 gap-2">
                  <FollowButton type="organiser" targetId={org.id} size="sm" />
                  <MessageButton type="organiser" targetId={org.id} size="sm" />
                </div>
                </div>
              </section>
            )}

            {ended && <Feedback event={event} />}
          </div>

          {/* ── Action card ── */}
          <aside className="h-fit space-y-4 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
              <p className="text-[13px] font-semibold text-terra-600">{ended ? tx("Ended") : relDays(event.start)}</p>
              <p className="mt-1 flex items-start gap-2 font-semibold">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" /> {fmtDateLong(event.start)}
              </p>
              <p className="mt-1 flex items-start gap-2 text-sm text-ink-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" /> {fmtRange(event.start, event.end).split(" · ").slice(-1)[0]}
              </p>
              <p className="mt-1 flex items-start gap-2 text-sm text-ink-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" /> {tx(event.venue)}, {tx(event.area)}
              </p>
              <p className="mt-1 flex items-start gap-2 text-sm text-ink-2">
                <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" /> {event.price ? tx("{v0} · paid at the event", { v0: aed(event.price) }) : event.rsvpRequired === false ? tx("Free · no registration needed") : tx("Free · registration required")}
              </p>
              {format !== "In person" && (
                <p className="mt-1 flex items-start gap-2 text-sm text-ink-2">
                  <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" /> {tx(format)}
                </p>
              )}
              {event.registrationCloses && live && !ended && (
                <p className="mt-1 flex items-start gap-2 text-sm text-ink-2">
                  <Hourglass className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" /> {closed ? tx("Registration closed") : tx("Registration closes {v0}", { v0: fmtDateLong(`${event.registrationCloses}T12:00:00+04:00`) })}
                </p>
              )}

              {live && (
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-[12.5px]">
                    <span className="flex items-center gap-1 font-semibold">
                      <Users className="h-3.5 w-3.5" /> {event.registered} {tx("going")}
                    </span>
                    <span className="text-ink-3">{Math.max(0, event.capacity - event.registered)} {tx("spots left")}</span>
                  </div>
                  <Progress value={event.registered / event.capacity} label={tx("Capacity")} />
                </div>
              )}

              <div className="mt-5 grid gap-2">
                {live && !ended && (
                  <Button
                    size="lg"
                    variant={reg ? "secondary" : "dark"}
                    disabled={!reg && (closed || (full && !event.waitlist))}
                    onClick={() => {
                      const now = toggleRsvp(event.id);
                      const st = useHayya.getState().registrations.find((r) => r.eventId === event.id && r.userId === viewer.userId && r.status !== "Cancelled")?.status;
                      if (now && st === "Waitlist") toast(tx("You're on the waiting list"), undefined, "info");
                      else if (now) toast(tx("You're going!"), undefined);
                      else if (reg) toast(tx("RSVP cancelled"), undefined, "info");
                      else toast(tx("Couldn't register"), tx("Full or closed."), "info");
                    }}
                    icon={reg ? <Check className="h-4 w-4" /> : undefined}
                  >
                    {going ? tx("You're going · Cancel") : waitlisted ? tx("On the waiting list · Leave") : closed ? tx("Registration closed") : full ? (event.waitlist ? tx("Join the waiting list") : tx("Event full")) : event.price ? tx("Register") : tx("RSVP")}
                  </Button>
                )}
                {(reg || manages) && (live || event.status === "Completed") ? (
                  <LinkButton href={`/chats/${event.id}`} size="lg" variant="secondary" icon={<MessagesSquare className="h-4 w-4" />}>
                    {tx("Join Event Chat")}
                  </LinkButton>
                ) : live && !ended ? (
                  <p className="flex items-center gap-1.5 rounded-xl bg-sand-50 px-3 py-2 text-[12.5px] text-ink-2">
                    <MessagesSquare className="h-3.5 w-3.5 shrink-0" /> {tx("RSVP to join the event chat.")}
                  </p>
                ) : null}
                {manages && (
                  <LinkButton href={`/organise/events/${event.id}`} variant="ghost" icon={<Settings2 className="h-4 w-4" />}>
                    {tx("Manage this event")}
                  </LinkButton>
                )}
                {going && !checkedIn && !ended && (
                  <Button size="lg" variant="dark" icon={<QrCode className="h-4 w-4" />} onClick={() => setCheckinOpen(true)}>
                    {tx("Check in at the event")}
                  </Button>
                )}
                {checkedIn && (
                  <div className="flex items-center gap-2 rounded-xl bg-olive-50 px-3 py-2.5 text-sm font-semibold text-olive-600">
                    <Check className="h-4 w-4" /> {tx("Checked in")}{stamp ? ` ${tx("· {v0} stamp collected", { v0: tx(stamp.name) })}` : ""}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <SaveButton kind="events" id={event.id} label={tx(event.title)} variant="inline" className="w-full justify-center" />
                  <Button variant="secondary" icon={<Share2 className="h-4 w-4" />} onClick={() => setShareOpen(true)}>
                    {tx("Share")}
                  </Button>
                </div>
              </div>
            </div>

            {stamp && (
              <div className="flex items-center gap-4 rounded-3xl border border-line bg-paper p-4">
                <StampArt stamp={stamp} size={64} locked={!checkedIn} />
                <div>
                  <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.12em] text-ink-3">
                    <StampIcon className="h-3.5 w-3.5" /> {tx("Passport stamp")}
                  </p>
                  <p className="font-semibold">{tx(stamp.name)}</p>
                  <p className="text-[12.5px] text-ink-2">
                    {tx(stamp.rarity)} {tx("· +150 XP when you check in")}
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>

        <Similar event={event} />
      </div>

      <Modal
        open={checkinOpen}
        onClose={() => setCheckinOpen(false)}
        size="sm"
        title={tx("Event check-in")}
        footer={
          <Button
            onClick={() => {
              checkIn(event.id);
              setCheckinOpen(false);
            }}
            icon={<QrCode className="h-4 w-4" />}
          >
            {tx("Simulate QR scan")}
          </Button>
        }
      >
        <div className="flex flex-col items-center py-2">
          <div className="grid grid-cols-7 gap-1 rounded-2xl border border-line bg-white p-4" aria-hidden="true">
            {Array.from({ length: 49 }, (_, i) => (
              <span key={i} className="h-4 w-4 rounded-[3px]" style={{ background: [0, 1, 2, 7, 14, 15, 16, 4, 5, 6, 13, 20, 27, 34, 41, 42, 43, 44, 35, 28, 21, 9, 24, 31, 38, 17, 46, 11, 25, 33].includes(i) ? "#2b2420" : "#efe7da" }} />
            ))}
          </div>
          <p className="mt-3 text-center text-[13px] text-ink-2">
            {tx(event.title)} · {fmtTime(event.start)}
          </p>
        </div>
      </Modal>

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} size="sm" title={tx("Share this event")}>
        <div className="flex gap-2">
          <input readOnly value={url} className="h-11 min-w-0 flex-1 rounded-xl border border-line-strong bg-white px-3 text-sm" aria-label={tx("Event link")} />
          <Button
            icon={<Link2 className="h-4 w-4" />}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
              } catch {
                /* clipboard may be unavailable; the link is still shown */
              }
              recordShare(event.id);
              setShareOpen(false);
              toast(tx("Link copied"));
            }}
          >
            {tx("Copy")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function Announcements({ event, canRead }: { event: HayyaEvent; canRead: boolean }) {
  const all = useHayya((s) => s.announcements);
  const list = useMemo(() => all.filter((a) => a.eventId === event.id), [all, event.id]);
  if (!list.length) return null;
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-semibold">
        <Megaphone className="h-5 w-5 text-ink-3" /> {tx("Updates from the organiser")}
      </h2>
      {canRead ? (
        <ul className="space-y-2">
          {list.map((a) => (
            <li key={a.id} className="rounded-2xl border border-line bg-white px-4 py-3">
              <p className="text-[14.5px]">{a.text}</p>
              <p className="mt-1 text-[12px] text-ink-3">{fmtDateLong(a.at)} · {fmtTime(a.at)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-2">{tx("{v0} update(s)", { v0: list.length })}</p>
      )}
    </section>
  );
}

function Feedback({ event }: { event: HayyaEvent }) {
  const v = useViewer();
  const feedback = useHayya((s) => s.feedback);
  const all = useMemo(() => feedback.filter((f) => f.eventId === event.id), [feedback, event.id]);
  const went = useHayya((s) => s.registrations.some((r) => r.eventId === event.id && r.userId === v.userId && r.status === "Going"));
  const leave = useHayya((s) => s.leaveFeedback);
  const mine = all.find((f) => f.userId === v.userId);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [text, setText] = useState(mine?.text ?? "");
  const avg = all.length ? all.reduce((n, f) => n + f.rating, 0) / all.length : 0;
  if (!went && !all.length) return null;
  return (
    <section>
      <h2 className="mb-1 font-display text-2xl font-semibold">{tx("Feedback")}</h2>
      {all.length > 0 && (
        <p className="mb-3 text-sm text-ink-2">
          {tx("{v0}/5 · {v1} rating(s)", { v0: avg.toFixed(1), v1: all.length })}
        </p>
      )}
      {went && (
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="mb-2 text-sm font-semibold">{mine ? tx("Your feedback (you can update it)") : tx("You went. How was it?")}</p>
          <div className="mb-2 flex gap-1" role="radiogroup" aria-label={tx("Rating")}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}`} onClick={() => setRating(n)} className="rounded-md p-1 hover:bg-sand-100">
                <Star className={n <= rating ? "h-6 w-6 fill-saffron-400 text-saffron-500" : "h-6 w-6 text-ink-3"} />
              </button>
            ))}
          </div>
          <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={tx("What worked? What could be better?")} />
          <Button
            className="mt-2"
            variant="dark"
            size="sm"
            disabled={!rating}
            onClick={() => {
              if (leave(event.id, rating, text)) toast(tx("Thanks for your feedback"));
            }}
          >
            {mine ? tx("Update feedback") : tx("Send feedback")}
          </Button>
        </div>
      )}
    </section>
  );
}

function Similar({ event }: { event: HayyaEvent }) {
  const all = usePublicEvents();
  const list = all.filter((e) => e.id !== event.id && isUpcoming(e) && (e.category === event.category || e.area === event.area)).slice(0, 8);
  if (!list.length) return null;
  return (
    <section className="mt-12">
      <h2 className="mb-4 font-display text-2xl font-semibold">{tx("Similar events")}</h2>
      <Rail>
        {list.map((e) => (
          <EventCard key={e.id} event={e} />
        ))}
      </Rail>
    </section>
  );
}
