"use client";


import { DemoOrganisers, DemoOrganiserReview } from "./DemoModeration";
import { useModMode } from "./kit";
import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { api } from "@/lib/platform";
import { REVIEW_LABEL, type OrganiserApplication, type ReviewAction, type ReviewStatus } from "@/lib/roles";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Tabs } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { HistoryList, ModPage, StatusTag, ago, useAdmin, useApiData } from "./kit";
import { tx } from "@/lib/i18n";

interface Row {
  id: string;
  status: ReviewStatus;
  name: string;
  accountName: string;
  emirate: string;
  area: string;
  eventTypes: string[];
  submittedAt: string | null;
  updatedAt: string;
}

type Filter = "submitted" | "under_review" | "changes_requested" | "approved" | "rejected";

/** Applications from residents who want to organise events. */
function ServerOrganiserQueue() {
  const { isAdmin } = useAdmin();
  const { data, error } = useApiData<{ applications: Row[] }>(isAdmin ? "/api/admin/organisers" : null);
  const [filter, setFilter] = useState<Filter>("submitted");
  const list = data?.applications ?? [];
  const shown = list.filter((a) => a.status === filter);
  return (
    <ModPage title="Organiser applications" description="Approving gives the person organiser tools. They keep their resident account.">
      <Tabs
        className="mb-4"
        value={filter}
        onChange={setFilter}
        tabs={(["submitted", "under_review", "changes_requested", "approved", "rejected"] as Filter[]).map((f) => ({ id: f, label: REVIEW_LABEL[f], count: list.filter((a) => a.status === f).length }))}
      />
      {error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !data ? (
        <div className="skeleton h-24 rounded-2xl" />
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-6 text-center text-[13.5px] text-ink-2">{tx("Nothing here.")}</p>
      ) : (
        <ul className="grid gap-2">
          {shown.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/organisers/${a.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 hover:border-line-strong">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-semibold text-ink">{a.name || a.accountName}</p>
                  <p className="truncate text-[12.5px] text-ink-2">
                    {[a.area && tx(a.area), a.emirate && tx(a.emirate)].filter(Boolean).join(", ")} · {a.eventTypes.map((t) => tx(t)).join(", ") || "—"}
                  </p>
                </div>
                <div className="text-end">
                  <StatusTag status={a.status} label={REVIEW_LABEL[a.status]} />
                  <p className="mt-1 text-[11.5px] text-ink-3">{ago(a.submittedAt ?? a.updatedAt)}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-3 rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ModPage>
  );
}

interface Detail {
  application: { id: string; status: ReviewStatus; data: OrganiserApplication; history: { at: string; by: string; status: ReviewStatus; note?: string }[]; submitted_at: string | null; accountId: string };
  account: { name: string; email: string; kind: string; created_at: string } | null;
  problems: Record<string, string>;
}

/** One organiser application, with every answer, its history and the decision. */
function ServerOrganiserReview() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin, account: me } = useAdmin();
  const { data, error, reload } = useApiData<Detail>(isAdmin ? `/api/admin/organisers/${id}` : null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const act = async (action: ReviewAction) => {
    setBusy(true);
    try {
      const r = await api<{ status: ReviewStatus }>(`/api/admin/organisers/${id}`, { body: { action, note } });
      toast(tx("Saved"), tx(REVIEW_LABEL[r.status]));
      setNote("");
      reload();
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    } finally {
      setBusy(false);
    }
  };
  const a = data?.application;
  const d = a?.data;
  const s = a?.status;
  const own = !!a && a.accountId === me?.id;
  return (
    <ModPage title={d?.publicName || "Organiser application"} back={{ href: "/admin/organisers", label: "Organiser applications" }}>
      {error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !a || !d ? (
        <div className="skeleton h-80 rounded-2xl" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="min-w-0 rounded-2xl border border-line bg-white p-5">
            <StatusTag status={a.status} label={REVIEW_LABEL[a.status]} />
            {Object.keys(data.problems).length > 0 && (
              <ul className="mt-3 grid gap-1 rounded-xl bg-saffron-50 p-3 text-[13px] text-ink-2">
                {Object.values(data.problems).map((p) => (
                  <li key={p} className="flex gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-saffron-500" /> {tx(p)}
                  </li>
                ))}
              </ul>
            )}
            <dl className="mt-4 grid gap-x-6 gap-y-3 text-[13.5px] sm:grid-cols-[170px_1fr]">
              <dt className="text-ink-3">{tx("Public name")}</dt>
              <dd className="font-semibold">{d.publicName}</dd>
              <dt className="text-ink-3">{tx("Account")}</dt>
              <dd>
                {data.account?.name} · {data.account && tx("joined {v0}", { v0: ago(data.account.created_at) })}
              </dd>
              <dt className="text-ink-3">{tx("Contact (private)")}</dt>
              <dd dir="ltr" className="text-start">
                {d.contactEmail}
                {d.contactPhone && ` · ${d.contactPhone}`}
              </dd>
              <dt className="text-ink-3">{tx("Where")}</dt>
              <dd>{[d.area && tx(d.area), d.emirate && tx(d.emirate)].filter(Boolean).join(", ") || "—"}</dd>
              <dt className="text-ink-3">{tx("Event types")}</dt>
              <dd>{d.eventTypes.map((t) => tx(t)).join(", ") || "—"}</dd>
              <dt className="text-ink-3">{tx("About them")}</dt>
              <dd className="user-text whitespace-pre-line">{d.intro || "—"}</dd>
              <dt className="text-ink-3">{tx("Experience")}</dt>
              <dd className="user-text whitespace-pre-line">{d.experience || "—"}</dd>
              <dt className="text-ink-3">{tx("Why they want to organise")}</dt>
              <dd className="user-text whitespace-pre-line">{d.why || "—"}</dd>
              <dt className="text-ink-3">{tx("Anything else")}</dt>
              <dd className="user-text whitespace-pre-line">{d.supporting || "—"}</dd>
            </dl>
          </section>
          <div className="grid gap-5 self-start lg:sticky lg:top-24">
            <section className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-[15px] font-semibold">{tx("Decision")}</h2>
              {own ? (
                <p className="mt-2 text-[13px] text-ink-2">{tx("This is your own application. Another moderator must decide on it.")}</p>
              ) : (
                <>
                  <Textarea className="mt-3" label="Note to the applicant" rows={3} value={note} onChange={(e) => setNote(e.target.value)} hint="Required when asking for changes or declining. Say what to fix next." />
                  <div className="mt-3 grid gap-2">
                    {s === "submitted" && (
                      <Button variant="secondary" disabled={busy} onClick={() => act("start_review")}>
                        {tx("Start review")}
                      </Button>
                    )}
                    {(s === "submitted" || s === "under_review") && (
                      <Button variant="olive" disabled={busy} onClick={() => act("approve")}>
                        {tx("Approve organiser")}
                      </Button>
                    )}
                    {(s === "submitted" || s === "under_review") && (
                      <Button variant="secondary" disabled={busy || note.trim().length < 5} onClick={() => act("request_changes")}>
                        {tx("Request changes")}
                      </Button>
                    )}
                    {(s === "submitted" || s === "under_review" || s === "approved") && (
                      <Button variant="danger" disabled={busy || note.trim().length < 5} onClick={() => act("reject")}>
                        {s === "approved" ? tx("Remove organiser access") : tx("Decline")}
                      </Button>
                    )}
                    {(s === "changes_requested" || s === "rejected") && <p className="text-[13px] text-ink-3">{tx("Waiting for the applicant to update and send it again.")}</p>}
                  </div>
                </>
              )}
            </section>
            <section className="rounded-2xl border border-line bg-white p-5">
              <h2 className="mb-3 text-[15px] font-semibold">{tx("History")}</h2>
              <HistoryList items={a.history.map((h) => ({ status: REVIEW_LABEL[h.status], note: h.note, by: h.by === "moderator" ? "Moderator" : "Applicant", at: h.at }))} />
            </section>
          </div>
        </div>
      )}
    </ModPage>
  );
}

export function OrganiserQueue() {
  const mode = useModMode();
  return mode === "demo" ? <DemoOrganisers /> : <ServerOrganiserQueue />;
}

export function OrganiserReview() {
  const mode = useModMode();
  return mode === "demo" ? <DemoOrganiserReview /> : <ServerOrganiserReview />;
}
