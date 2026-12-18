"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { BadgeCheck, ChevronLeft, EyeOff, MapPin, ThumbsUp, Trash2 } from "lucide-react";
import { api, useAccount } from "@/lib/platform";
import { toSighting, usePlatform, type PlatformSighting, type ServerSightingView } from "@/lib/platformData";
import { useHayya } from "@/store/useHayya";
import { emirateOfArea } from "@/data/uae";
import type { Sighting } from "@/lib/types";
import { NavigateToSighting } from "./NavigateToSighting";
import { Badge, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { toast } from "@/components/ui/Toast";
import { timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";

/** One sighting on its own page: photo, where it is, how to get there, and the owner's controls. */
export function SightingDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const local = useHayya((s) => s.sightings.find((x) => x.id === id));
  const confirmLocal = useHayya((s) => s.confirmSighting);
  const account = useAccount((s) => s.account);
  const upsert = usePlatform((s) => s.upsertSighting);
  const remove = usePlatform((s) => s.removeSighting);
  const [server, setServer] = useState<PlatformSighting | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (local) return;
    api<{ sighting: ServerSightingView }>(`/api/sightings/${id}`)
      .then((r) => setServer(toSighting(r.sighting)))
      .catch(() => setMissing(true));
  }, [id, local, account?.id]);

  const s: (Sighting & Partial<PlatformSighting>) | null = local ?? server;
  if (!s && missing)
    return (
      <div className={pageClass}>
        <p className="rounded-2xl bg-sand-50 p-6 text-[14px] text-ink-2">{tx("This sighting doesn't exist or isn't public.")}</p>
        <LinkButton href="/map?layer=sightings" variant="secondary" className="mt-4">
          {tx("Back to the map")}
        </LinkButton>
      </div>
    );
  if (!s)
    return (
      <div className={pageClass}>
        <div className="skeleton h-96 rounded-2xl" />
      </div>
    );

  const isServer = s.source === "server";
  const mine = isServer ? !!s.mine : s.submittedBy === "me";
  const approximate = s.precision === "approximate";
  const emirate = s.emirate || emirateOfArea(s.area) || "";

  const replace = (v: ServerSightingView) => {
    const next = toSighting(v);
    setServer(next);
    upsert(next);
  };
  const confirm = async () => {
    if (!isServer) return confirmLocal(s.id);
    if (!account) return toast(tx("Sign in to confirm sightings"), undefined, "info");
    try {
      replace((await api<{ sighting: ServerSightingView }>(`/api/sightings/${s.id}/confirm`, { method: "POST" })).sighting);
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    }
  };
  const hideExact = async () => {
    setBusy(true);
    try {
      replace((await api<{ sighting: ServerSightingView }>(`/api/sightings/${s.id}`, { method: "PATCH", body: { approximate: true } })).sighting);
      toast(tx("Only the approximate area is shown now"));
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    } finally {
      setBusy(false);
    }
  };
  const del = async () => {
    if (!window.confirm(tx("Delete this sighting and its photo? This can't be undone."))) return;
    setBusy(true);
    try {
      await api(`/api/sightings/${s.id}`, { method: "DELETE" });
      remove(s.id);
      toast(tx("Sighting deleted"));
      router.push("/map?layer=sightings");
    } catch (e) {
      toast((e as Error).message, undefined, "info");
      setBusy(false);
    }
  };

  return (
    <div className={`${pageClass} pb-24`}>
      <Link href={`/map?layer=sightings`} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Map")}
      </Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand-100 sm:aspect-[16/9]">
            <Photo src={s.image} alt={s.title} />
          </div>
          <p className="mt-4 text-[12.5px] font-semibold text-terra-700">{tx(s.category)}</p>
          <h1 className="type-page mt-1">{isServer ? s.title : tx(s.title)}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ink-2">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" /> {tx(s.area)}
              {emirate && emirate !== s.area ? `, ${tx(emirate)}` : ""}
            </span>
            <span>
              {tx("Shared by {v0}", { v0: mine ? tx("you") : s.byName ?? s.submittedBy })} · {timeAgo(s.submittedAt)}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {s.status === "Approved" ? (
              <Badge tone={s.trust === "Community confirmed" ? "olive" : "neutral"}>{tx(s.trust)}</Badge>
            ) : (
              <Badge tone={s.status === "Rejected" ? "red" : "saffron"}>{tx(s.status)}</Badge>
            )}
            {approximate && <Badge>{tx("Approximate area")}</Badge>}
          </div>
          {s.status === "Rejected" && (s.reviewNote || s.rejectionReason) && (
            <p className="mt-3 rounded-xl bg-red-50 p-3 text-[13.5px] text-red-700">
              {tx("Not published: {v0}", { v0: s.reviewNote || s.rejectionReason || "" })}
            </p>
          )}
          {s.status === "Pending review" && <p className="mt-3 rounded-xl bg-sand-50 p-3 text-[13.5px] text-ink-2">{tx("Only you can see this until a moderator checks it.")}</p>}
          <p className="user-text mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink">{isServer ? s.description : tx(s.description)}</p>
        </div>

        <aside className="grid gap-4 self-start">
          {s.status === "Approved" && <NavigateToSighting coords={s.coords} approximate={approximate} />}
          {s.status === "Approved" && !mine && (
            <Button variant={s.confirmedByMe ? "secondary" : "olive"} disabled={s.confirmedByMe} onClick={confirm} icon={s.confirmedByMe ? <BadgeCheck className="h-4 w-4" /> : <ThumbsUp className="h-4 w-4" />}>
              {s.confirmedByMe ? tx("You confirmed this") : tx("I saw this too")} · {s.confirmations}
            </Button>
          )}
          <LinkButton href={`/map?layer=sightings&sighting=${s.id}`} variant="secondary">
            {tx("Show on the map")}
          </LinkButton>
          {mine && isServer && (
            <section className="rounded-2xl border border-line bg-white p-3.5">
              <h2 className="text-[14px] font-semibold">{tx("Your sighting")}</h2>
              {s.exact && (
                <p className="mt-1 text-[12.5px] text-ink-2" dir="ltr">
                  {tx("Exact pin (only you see this)")}: {s.exact[0].toFixed(5)}, {s.exact[1].toFixed(5)}
                </p>
              )}
              <div className="mt-3 grid gap-2">
                {!approximate && (
                  <Button variant="secondary" disabled={busy} onClick={hideExact} icon={<EyeOff className="h-4 w-4" />}>
                    {tx("Show only the approximate area")}
                  </Button>
                )}
                <Button variant="danger" disabled={busy} onClick={del} icon={<Trash2 className="h-4 w-4" />}>
                  {tx("Delete sighting")}
                </Button>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
