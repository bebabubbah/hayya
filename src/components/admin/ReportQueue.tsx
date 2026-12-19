"use client";


import { DemoHistory, DemoReports } from "./DemoModeration";
import { useModMode } from "./kit";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/platform";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { tx } from "@/lib/i18n";
import { AuditLine, ModPage, ReasonDialog, StatusTag, ago, useAdmin, useApiData, type AuditEntry } from "./kit";

interface Report {
  id: string;
  targetType: string;
  targetId: string;
  label: string;
  reason: string;
  reporter: string;
  status: "open" | "resolved" | "dismissed";
  resolution: string | null;
  at: string;
}

const TARGET = { idea: "Event idea", user: "Person" } as Record<string, string>;
const linkFor = (r: Report) => (r.targetType === "idea" ? `/admin/community?tab=ideas&open=idea:${r.targetId}` : r.targetType === "user" ? `/organisers/${r.targetId}` : null);

/** Reports about ideas and people. Chat reports are handled under Chats. */
function ServerReportQueue() {
  const { isAdmin } = useAdmin();
  const { data, error, reload } = useApiData<{ reports: Report[] }>(isAdmin ? "/api/admin/reports" : null);
  const [tab, setTab] = useState<"open" | "closed">("open");
  const [ask, setAsk] = useState<{ r: Report; outcome: "resolved" | "dismissed" } | null>(null);
  const list = data?.reports ?? [];
  const shown = list.filter((r) => (tab === "open" ? r.status === "open" : r.status !== "open"));
  return (
    <ModPage title="Reports" description="Reports about event ideas and people. Reports inside conversations are under Chats.">
      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "open", label: "Open", count: list.filter((r) => r.status === "open").length },
          { id: "closed", label: "Settled", count: list.filter((r) => r.status !== "open").length },
        ]}
      />
      {error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !data ? (
        <div className="skeleton h-24 rounded-2xl" />
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-6 text-center text-[13.5px] text-ink-2">{tx("No reports here.")}</p>
      ) : (
        <ul className="grid gap-2">
          {shown.map((r) => {
            const href = linkFor(r);
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusTag status={r.status} label={r.status === "open" ? "Open" : r.status === "resolved" ? "Resolved" : "Dismissed"} />
                  <span className="text-[12.5px] text-ink-3">
                    {tx(TARGET[r.targetType] ?? r.targetType)} · {r.reporter} · {ago(r.at)}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] font-semibold text-ink">{r.label}</p>
                <p className="text-[13px] text-ink-2">{tx(r.reason)}</p>
                {r.resolution && <p className="user-text mt-1 text-[13px] text-ink-3">{r.resolution}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {href && (
                    <Link href={href} className="me-auto text-[13px] font-semibold text-terra-600">
                      {tx("Open")}
                    </Link>
                  )}
                  {r.status === "open" && (
                    <>
                      <Button size="sm" variant="olive" onClick={() => setAsk({ r, outcome: "resolved" })}>
                        {tx("Resolve")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setAsk({ r, outcome: "dismissed" })}>
                        {tx("Dismiss")}
                      </Button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <ReasonDialog
        open={!!ask}
        title={ask?.outcome === "dismissed" ? "Dismiss this report" : "Mark as dealt with"}
        description={ask?.r.label}
        confirm="Save"
        hint="Required. Kept with the report and in the audit log."
        onClose={() => setAsk(null)}
        onConfirm={async (note) => {
          if (!ask) return;
          try {
            await api(`/api/admin/reports/${ask.r.id}`, { body: { outcome: ask.outcome, note } });
            toast(tx("Saved"));
            setAsk(null);
            reload();
          } catch (e) {
            toast((e as Error).message, undefined, "info");
          }
        }}
      />
    </ModPage>
  );
}

/** Everything moderators did, newest first. */
function ServerAuditHistory() {
  const { isAdmin } = useAdmin();
  const { data, error } = useApiData<{ entries: AuditEntry[] }>(isAdmin ? "/api/admin/audit" : null);
  const [kind, setKind] = useState<"all" | "decisions" | "chats">("all");
  const list = (data?.entries ?? []).filter((e) => (kind === "all" ? true : kind === "chats" ? e.action.startsWith("chat.") : !e.action.startsWith("chat.")));
  return (
    <ModPage title="History" description="Who did what, to which record, when and why. Entries can't be edited or deleted.">
      <Tabs
        className="mb-4"
        value={kind}
        onChange={setKind}
        tabs={[
          { id: "all", label: "All" },
          { id: "decisions", label: "Decisions" },
          { id: "chats", label: "Chat actions" },
        ]}
      />
      {error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !data ? (
        <div className="skeleton h-40 rounded-2xl" />
      ) : list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-6 text-center text-[13.5px] text-ink-2">{tx("No decisions yet.")}</p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white px-4">
          {list.map((e) => (
            <AuditLine key={e.id} e={e} />
          ))}
        </ul>
      )}
    </ModPage>
  );
}

export function ReportQueue() {
  const mode = useModMode();
  return mode === "demo" ? <DemoReports /> : <ServerReportQueue />;
}

export function AuditHistory() {
  const mode = useModMode();
  return mode === "demo" ? <DemoHistory /> : <ServerAuditHistory />;
}
