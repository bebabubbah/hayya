"use client";

import { DemoCommunity } from "./DemoModeration";
import { useModMode } from "./kit";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Flag, MapPin } from "lucide-react";
import { api } from "@/lib/platform";
import { usePlatform, type ServerSightingView } from "@/lib/platformData";
import { IDEA_STATUS_LABEL, type IdeaStatus } from "@/lib/roles";
import { Button } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { Badge, Tabs } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { SharingModeration } from "@/components/sharing/SharingModeration";
import { MemoryModeration } from "@/components/ghaf/MemoryModeration";
import { cx } from "@/lib/format";
import { useHayya } from "@/store/useHayya";
import { tx } from "@/lib/i18n";
import { HistoryList, ModPage, ReasonDialog, StatusTag, ago, useAdmin, useApiData } from "./kit";

type History = { status: string; note: string; by: string; at: string }[];
type Sighting = ServerSightingView & { history: History };
interface Idea {
  id: string;
  title: string;
  description: string;
  emirate: string;
  area: string;
  category: string;
  details: string;
  status: IdeaStatus;
  reviewNote: string;
  submittedAt: string;
  submitter: string;
  submitterIdeas: number;
  submitterRemoved: number;
  openReports: number;
  consideringCount: number;
  history: History;
}

type Tab = "sightings" | "ideas" | "sharing" | "ghaf";
type Shown = "open" | "decided";

/** One status vocabulary for every community queue. */
const SIGHTING_LABEL: Record<string, string> = { "Pending review": "Pending", Approved: "Approved", Rejected: "Rejected", Removed: "Removed" };
const IDEA_LABEL: Record<IdeaStatus, string> = { pending: "Pending", approved: "Approved", rejected: "Rejected", removed: "Removed" };

type Pending = { kind: "sighting" | "idea"; id: string; action: "reject" | "remove"; title: string } | null;

/** Community submissions waiting for a moderator. Sand to Stars has no approval step, so it isn't here. */
function ServerCommunityQueue() {
  const params = useSearchParams();
  const router = useRouter();
  const openParam = params.get("open") ?? "";
  const initial = (params.get("tab") as Tab) || (openParam.startsWith("idea:") ? "ideas" : "sightings");
  const [tab, setTab] = useState<Tab>(initial);
  const [shown, setShown] = useState<Shown>("open");
  const { isAdmin } = useAdmin();
  const { data, error, reload } = useApiData<{ sightings: Sighting[]; ideas: Idea[] }>(isAdmin ? "/api/admin/community" : null);
  const [pending, setPending] = useState<Pending>(null);
  const reloadMap = usePlatform((s) => s.loadSightings);
  const contributions = useHayyaCount();

  const act = async (kind: "sighting" | "idea", id: string, action: "approve" | "reject" | "remove", note = "") => {
    try {
      await api(kind === "sighting" ? `/api/admin/sightings/${id}` : `/api/admin/ideas/${id}`, { body: { action, note } });
      toast(action === "approve" ? tx("Published") : action === "remove" ? tx("Removed") : tx("Not published"));
      setPending(null);
      reload();
      if (kind === "sighting") void reloadMap(true);
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    }
  };

  const sightings = (data?.sightings ?? []).filter((s) => (shown === "open" ? s.status === "Pending review" : s.status !== "Pending review"));
  const ideas = (data?.ideas ?? []).filter((i) => (shown === "open" ? i.status === "pending" || i.openReports > 0 : i.status !== "pending" && i.openReports === 0));
  const openCounts = { sightings: (data?.sightings ?? []).filter((s) => s.status === "Pending review").length, ideas: (data?.ideas ?? []).filter((i) => i.status === "pending" || i.openReports > 0).length };

  return (
    <ModPage title="Community" description="Shared sightings, event ideas, Sharing Circle and Ghaf Tree memories. Every decision keeps its reason and history.">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={(t) => {
            setTab(t);
            router.replace(`/admin/community?tab=${t}`, { scroll: false });
          }}
          tabs={[
            { id: "sightings", label: "Sightings", count: openCounts.sightings },
            { id: "ideas", label: "Event ideas", count: openCounts.ideas },
            { id: "sharing", label: "Sharing Circle", count: contributions.sharing },
            { id: "ghaf", label: "Ghaf Tree", count: contributions.ghaf },
          ]}
        />
        {(tab === "sightings" || tab === "ideas") && (
          <div className="flex gap-1 rounded-xl bg-sand-100 p-1 text-[12.5px] font-semibold">
            {(["open", "decided"] as const).map((f) => (
              <button key={f} type="button" onClick={() => setShown(f)} className={cx("rounded-lg px-2.5 py-1", shown === f ? "bg-white text-ink shadow-card" : "text-ink-2")}>
                {f === "open" ? tx("To review") : tx("Decided")}
              </button>
            ))}
          </div>
        )}
      </div>

      {(tab === "sightings" || tab === "ideas") && error && <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>}
      {(tab === "sightings" || tab === "ideas") && !data && !error && <div className="skeleton h-40 rounded-2xl" />}

      {tab === "sightings" && data && (
        <List empty={shown === "open" ? "No sightings waiting." : "No decisions yet."}>
          {sightings.map((s) => (
            <SightingCard key={s.id} s={s} highlight={openParam === `sighting:${s.id}`} onApprove={() => act("sighting", s.id, "approve")} onReject={() => setPending({ kind: "sighting", id: s.id, action: "reject", title: s.title })} onRemove={() => setPending({ kind: "sighting", id: s.id, action: "remove", title: s.title })} />
          ))}
        </List>
      )}
      {tab === "ideas" && data && (
        <List empty={shown === "open" ? "No ideas waiting." : "No decisions yet."}>
          {ideas.map((i) => (
            <IdeaCard key={i.id} i={i} highlight={openParam === `idea:${i.id}`} onApprove={() => act("idea", i.id, "approve")} onReject={() => setPending({ kind: "idea", id: i.id, action: "reject", title: i.title })} onRemove={() => setPending({ kind: "idea", id: i.id, action: "remove", title: i.title })} />
          ))}
        </List>
      )}
      {tab === "sharing" && (
        <>
          <DemoNote />
          <SharingModeration />
        </>
      )}
      {tab === "ghaf" && (
        <>
          <DemoNote />
          <MemoryModeration />
        </>
      )}

      <ReasonDialog
        open={!!pending}
        title={pending?.action === "remove" ? "Remove from Hayya" : "Don't publish"}
        description={pending?.title}
        confirm={pending?.action === "remove" ? "Remove" : "Reject"}
        danger
        onClose={() => setPending(null)}
        onConfirm={(reason) => (pending ? act(pending.kind, pending.id, pending.action, reason) : undefined)}
      />
    </ModPage>
  );
}

function useHayyaCount() {
  const sharing = useHayya((s) => s.contributions.filter((c) => c.status === "Pending" || c.status === "Needs review").length);
  const ghaf = useHayya((s) => s.memories.filter((m) => m.status === "Pending review").length);
  return { sharing, ghaf };
}

function DemoNote() {
  return <p className="mb-3 rounded-xl bg-sand-50 p-3 text-[12.5px] text-ink-2">{tx("These come from the demo world on this device. Decisions are saved with it, not on the server.")}</p>;
}

function List({ empty, children }: { empty: string; children: React.ReactNode[] }) {
  if (!children.length) return <p className="rounded-2xl border border-dashed border-line-strong bg-white p-6 text-center text-[13.5px] text-ink-2">{tx(empty)}</p>;
  return <div className="grid gap-4 lg:grid-cols-2">{children}</div>;
}

function useScrollTo(on: boolean) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (on) ref.current?.scrollIntoView({ block: "center" });
  }, [on]);
  return ref;
}

function SightingCard({ s, highlight, onApprove, onReject, onRemove }: { s: Sighting; highlight: boolean; onApprove: () => void; onReject: () => void; onRemove: () => void }) {
  const ref = useScrollTo(highlight);
  return (
    <article ref={ref} className={cx("overflow-hidden rounded-2xl border bg-white", highlight ? "border-terra-400 ring-2 ring-terra-200" : "border-line")}>
      <div className="flex gap-4 p-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sand-100">{s.image && <Photo src={s.image} alt="" sizes="96px" />}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusTag status={s.status} label={SIGHTING_LABEL[s.status]} />
            <Badge>{tx(s.category)}</Badge>
            {s.precision === "approximate" && (
              <Badge tone="saffron" icon={<MapPin className="h-3 w-3" />}>
                {tx("Location blurred")}
              </Badge>
            )}
          </div>
          <p className="mt-1 font-semibold leading-tight text-ink">{s.title}</p>
          <p className="text-[12.5px] text-ink-3">
            {s.submittedBy} · {tx(s.area)}, {tx(s.emirate)} · {ago(s.submittedAt)}
          </p>
          <p className="user-text mt-1.5 line-clamp-3 text-[13.5px] text-ink-2">{s.description}</p>
        </div>
      </div>
      {s.flags && s.flags.length > 0 && (
        <ul className="mx-4 mb-3 grid gap-1 rounded-xl bg-saffron-50 p-3 text-[12.5px]">
          {s.flags.map((f) => (
            <li key={f} className="flex gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-saffron-500" /> {tx(f)}
            </li>
          ))}
        </ul>
      )}
      <details className="mx-4 mb-3 text-[13px]">
        <summary className="cursor-pointer font-semibold text-ink-2">{tx("History")}</summary>
        <div className="mt-2">
          <HistoryList items={s.history} />
        </div>
      </details>
      <div className="flex flex-wrap gap-2 border-t border-line bg-paper/60 p-3">
        <Link href={`/sightings/${s.id}`} className="me-auto self-center text-[13px] font-semibold text-terra-600">
          {tx("Open")}
        </Link>
        {(s.status === "Pending review" || s.status === "Rejected") && (
          <Button size="sm" variant="olive" onClick={onApprove}>
            {tx("Approve")}
          </Button>
        )}
        {s.status === "Pending review" && (
          <Button size="sm" variant="danger" onClick={onReject}>
            {tx("Reject")}
          </Button>
        )}
        {s.status === "Approved" && (
          <Button size="sm" variant="danger" onClick={onRemove}>
            {tx("Remove")}
          </Button>
        )}
      </div>
    </article>
  );
}

function IdeaCard({ i, highlight, onApprove, onReject, onRemove }: { i: Idea; highlight: boolean; onApprove: () => void; onReject: () => void; onRemove: () => void }) {
  const ref = useScrollTo(highlight);
  return (
    <article ref={ref} className={cx("flex flex-col rounded-2xl border bg-white", highlight ? "border-terra-400 ring-2 ring-terra-200" : "border-line")}>
      <div className="p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusTag status={i.status} label={IDEA_LABEL[i.status]} />
          <Badge>{tx(i.category)}</Badge>
          {i.openReports > 0 && (
            <Badge tone="red" icon={<Flag className="h-3 w-3" />}>
              {tx("{v0} open reports", { v0: i.openReports })}
            </Badge>
          )}
        </div>
        <p className="mt-1.5 font-semibold leading-tight text-ink">{i.title}</p>
        <p className="text-[12.5px] text-ink-3">
          {[i.area && tx(i.area), tx(i.emirate)].filter(Boolean).join(", ")} · {ago(i.submittedAt)}
        </p>
        <p className="user-text mt-1.5 whitespace-pre-line text-[13.5px] text-ink-2">{i.description}</p>
        {i.details && <p className="user-text mt-1.5 whitespace-pre-line text-[13px] text-ink-3">{i.details}</p>}
        <p className="mt-3 rounded-xl bg-sand-50 p-2.5 text-[12px] text-ink-2">
          {tx("Anonymous submitter {v0}: {v1} ideas, {v2} not published or removed.", { v0: i.submitter, v1: i.submitterIdeas, v2: i.submitterRemoved })}
        </p>
        {i.status !== "pending" && <p className="mt-2 text-[12px] text-ink-3">{tx(IDEA_STATUS_LABEL[i.status])}</p>}
        <details className="mt-3 text-[13px]">
          <summary className="cursor-pointer font-semibold text-ink-2">{tx("History")}</summary>
          <div className="mt-2">
            <HistoryList items={i.history} />
          </div>
        </details>
      </div>
      <div className="mt-auto flex flex-wrap justify-end gap-2 border-t border-line bg-paper/60 p-3">
        {(i.status === "pending" || i.status === "rejected") && (
          <Button size="sm" variant="olive" onClick={onApprove}>
            {tx("Approve")}
          </Button>
        )}
        {i.status === "pending" && (
          <Button size="sm" variant="danger" onClick={onReject}>
            {tx("Reject")}
          </Button>
        )}
        {i.status === "approved" && (
          <Button size="sm" variant="danger" onClick={onRemove}>
            {tx("Remove")}
          </Button>
        )}
      </div>
    </article>
  );
}

export function CommunityQueue() {
  const mode = useModMode();
  const params = useSearchParams();
  return mode === "demo" ? <DemoCommunity initial={params.get("tab") ?? ""} /> : <ServerCommunityQueue />;
}
