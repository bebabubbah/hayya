"use client";


import { DemoChatCase, DemoChats } from "./DemoModeration";
import { useModMode } from "./kit";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Flag, Megaphone, MessageSquarePlus, Search, ShieldCheck, Trash2, UserMinus, UserPlus, X } from "lucide-react";
import { api } from "@/lib/platform";
import { MESSAGE_LIMIT } from "@/lib/roles";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { noteText } from "@/components/roles/systemNote";
import { AuditLine, ModPage, ReasonDialog, StatusTag, ago, useAdmin, useApiData, type AuditEntry } from "./kit";

interface ConvRow {
  id: string;
  kind: "direct" | "official" | "announcement";
  title: string;
  status: "active" | "restricted" | "closed";
  openReports: number;
  reports: number;
  members: number;
  lastReport: string | null;
  updatedAt: string;
}

const KIND_LABEL = { direct: "Private conversation", official: "Official conversation", announcement: "Announcement" } as const;
const STATUS_LABEL = { active: "Active", restricted: "Paused", closed: "Closed" } as const;

/**
 * Conversations a moderator may open: ones someone reported, and official or announcement conversations.
 * Private conversations nobody reported are never listed.
 */
function ServerChatQueue() {
  const { isAdmin } = useAdmin();
  const params = useSearchParams();
  const { data, error } = useApiData<{ conversations: ConvRow[] }>(isAdmin ? "/api/admin/chats" : null);
  const [tab, setTab] = useState<"reported" | "official" | "all">("reported");
  const [creating, setCreating] = useState<null | "official" | "announcement">(params.get("contact") ? "official" : null);
  const list = data?.conversations ?? [];
  const shown = list.filter((c) => (tab === "reported" ? c.openReports > 0 : tab === "official" ? c.kind !== "direct" : true));
  return (
    <ModPage
      title="Chats"
      description="Reported conversations and official messages. You can only open a private conversation after someone reports it, and every look is logged."
      actions={
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" icon={<Megaphone className="h-4 w-4" />} onClick={() => setCreating("announcement")}>
            {tx("Announcement")}
          </Button>
          <Button size="sm" icon={<MessageSquarePlus className="h-4 w-4" />} onClick={() => setCreating("official")}>
            {tx("Official message")}
          </Button>
        </div>
      }
    >
      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "reported", label: "Open reports", count: list.filter((c) => c.openReports > 0).length },
          { id: "official", label: "Official and announcements", count: list.filter((c) => c.kind !== "direct").length },
          { id: "all", label: "All", count: list.length },
        ]}
      />
      {error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !data ? (
        <div className="skeleton h-24 rounded-2xl" />
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-6 text-center text-[13.5px] text-ink-2">{tab === "reported" ? tx("No reported conversations.") : tx("Nothing here.")}</p>
      ) : (
        <ul className="grid gap-2">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/chats/${c.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 hover:border-line-strong">
                <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", c.openReports ? "bg-terra-50 text-terra-600" : "bg-sand-100 text-ink-2")}>{c.openReports ? <Flag className="h-4 w-4" /> : c.kind === "announcement" ? <Megaphone className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-semibold text-ink">{tx(c.title)}</p>
                  <p className="truncate text-[12.5px] text-ink-2">
                    {tx(KIND_LABEL[c.kind])} · {tx("{v0} members", { v0: c.members })}
                    {c.openReports > 0 && ` · ${tx("{v0} open reports", { v0: c.openReports })}`}
                  </p>
                </div>
                <div className="text-end">
                  <StatusTag status={c.status} label={STATUS_LABEL[c.status]} />
                  <p className="mt-1 text-[11.5px] text-ink-3">{ago(c.lastReport ?? c.updatedAt)}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-3 rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {creating && <NewConversation kind={creating} onClose={() => setCreating(null)} presetTo={params.get("contact") ?? ""} presetTitle={params.get("title") ?? ""} />}
    </ModPage>
  );
}

interface Person {
  id: string;
  name: string;
  kind: string;
  organiser: boolean;
  area: string | null;
  emirate: string | null;
}

/** Find Hayya accounts by name. */
function PersonPicker({ picked, onPick, multiple }: { picked: Person[]; onPick: (p: Person[]) => void; multiple: boolean }) {
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<Person[]>([]);
  useEffect(() => {
    if (term.trim().length < 2) return;
    const t = setTimeout(() => {
      api<{ accounts: Person[] }>(`/api/admin/accounts?q=${encodeURIComponent(term.trim())}`)
        .then((r) => setFound(r.accounts))
        .catch(() => setFound([]));
    }, 250);
    return () => clearTimeout(t);
  }, [term]);
  const add = (p: Person) => {
    onPick(multiple ? [...picked.filter((x) => x.id !== p.id), p] : [p]);
    setTerm("");
    setFound([]);
  };
  return (
    <div>
      {picked.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {picked.map((p) => (
            <li key={p.id} className="inline-flex items-center gap-1 rounded-full bg-sand-100 py-1 pe-1 ps-3 text-[13px] font-semibold">
              {p.name}
              <button type="button" aria-label={tx("Remove")} onClick={() => onPick(picked.filter((x) => x.id !== p.id))} className="grid h-6 w-6 place-items-center rounded-full hover:bg-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {(multiple || picked.length === 0) && (
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={tx("Search by name")} aria-label={tx("Search by name")} className="h-10 w-full rounded-xl border border-line-strong bg-white pe-3 ps-9 text-[14px] outline-none focus:border-ink" />
        </div>
      )}
      {term.trim().length >= 2 && (
        <ul className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-line bg-white">
          {found.length === 0 ? (
            <li className="p-3 text-[13px] text-ink-3">{tx("No one found.")}</li>
          ) : (
            found.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => add(p)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-[13.5px] hover:bg-sand-50">
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-[12px] text-ink-3">{tx(p.organiser ? "Organiser" : p.kind === "business" ? "Business" : "Resident")}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

function NewConversation({ kind, onClose, presetTo, presetTitle }: { kind: "official" | "announcement"; onClose: () => void; presetTo: string; presetTitle: string }) {
  const router = useRouter();
  const [people, setPeople] = useState<Person[]>([]);
  const [title, setTitle] = useState(presetTitle);
  const [body, setBody] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!/^u-/.test(presetTo)) return;
    api<{ accounts: Person[] }>(`/api/admin/accounts?ids=${presetTo}`)
      .then((r) => setPeople(r.accounts))
      .catch(() => undefined);
  }, [presetTo]);
  const ok = people.length > 0 && title.trim().length >= 3 && body.trim().length >= 2 && reason.trim().length >= 5;
  const send = async () => {
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/api/admin/chats", { body: { kind, title, body, reason, to: people[0]?.id, members: people.map((p) => p.id) } });
      toast(tx("Sent"));
      router.push(`/admin/chats/${r.id}`);
    } catch (e) {
      toast((e as Error).message, undefined, "info");
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={kind === "official" ? tx("Official message") : tx("Announcement")}
      description={kind === "official" ? tx("A conversation between moderation and one person, for example an event's organiser.") : tx("A conversation where only moderation can post, sent to the people you choose.")}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {tx("Cancel")}
          </Button>
          <Button disabled={!ok || busy} onClick={send}>
            {tx("Send")}
          </Button>
        </div>
      }
    >
      <div className="grid gap-3">
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-ink">{kind === "official" ? tx("To") : tx("People")}</p>
          <PersonPicker picked={people} onPick={setPeople} multiple={kind === "announcement"} />
        </div>
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
        <Textarea label="Message" rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={MESSAGE_LIMIT} hint={tx("Sent as Hayya moderation.")} />
        <Input label="Why (audit log only)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
      </div>
    </Modal>
  );
}

interface Case {
  conversation: { id: string; kind: ConvRow["kind"]; title: string; status: ConvRow["status"]; statusReason: string | null; createdAt: string };
  members: { id: string; name: string; moderator: boolean; removed: boolean; blocked: boolean; me: boolean }[];
  messages: { id: string; senderId: string | null; senderName: string; body: string; official: boolean; removed: boolean; removedReason: string | null; at: string }[];
  reports: { id: string; targetType: string; targetId: string; reason: string; reporter: string; status: string; resolution: string | null; resolvedBy: string | null; at: string }[];
  joined: boolean;
}

type Ask =
  | { action: "remove_message"; messageId: string; title: string }
  | { action: "remove_member"; accountId: string; title: string }
  | { action: "add_member"; accountId: string; title: string }
  | { action: "restrict" | "close" | "reopen"; title: string }
  | { action: "resolve_report"; reportId: string; outcome: "resolved" | "dismissed"; title: string };

/** One conversation, its reports and every moderation tool. */
function ServerChatCase() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAdmin();
  const { data, error, reload } = useApiData<Case>(isAdmin ? `/api/admin/chats/${id}` : null);
  const log = useApiData<{ entries: AuditEntry[] }>(isAdmin ? `/api/admin/audit?target=${id}` : null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [adding, setAdding] = useState<Person[]>([]);
  const [post, setPost] = useState("");
  const run = async (body: Record<string, unknown>) => {
    try {
      await api(`/api/admin/chats/${id}`, { body });
      toast(tx("Done"));
      setAsk(null);
      setAdding([]);
      reload();
      log.reload();
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    }
  };
  const c = data?.conversation;
  const reported = new Set(data?.reports.filter((r) => r.status === "open" && r.targetType === "message").map((r) => r.targetId));
  return (
    <ModPage title={c ? c.title : "Conversation"} back={{ href: "/admin/chats", label: "Chats" }}>
      {error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !data || !c ? (
        <div className="skeleton h-80 rounded-2xl" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="flex min-w-0 flex-col rounded-2xl border border-line bg-white">
            <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
              <StatusTag status={c.status} label={STATUS_LABEL[c.status]} />
              <span className="text-[12.5px] text-ink-3">{tx(KIND_LABEL[c.kind])}</span>
              {c.statusReason && <span className="user-text text-[12.5px] text-ink-2">· {c.statusReason}</span>}
              <div className="ms-auto flex flex-wrap gap-1.5">
                {c.status !== "restricted" && c.status !== "closed" && (
                  <Button size="sm" variant="secondary" onClick={() => setAsk({ action: "restrict", title: "Pause this conversation" })}>
                    {tx("Pause")}
                  </Button>
                )}
                {c.status !== "closed" && (
                  <Button size="sm" variant="danger" onClick={() => setAsk({ action: "close", title: "Close this conversation" })}>
                    {tx("Close")}
                  </Button>
                )}
                {c.status !== "active" && (
                  <Button size="sm" variant="secondary" onClick={() => setAsk({ action: "reopen", title: "Reopen this conversation" })}>
                    {tx("Reopen")}
                  </Button>
                )}
              </div>
            </div>
            <ol className="grid max-h-[60vh] gap-3 overflow-y-auto p-4">
              {data.messages.map((m) => (
                <li key={m.id} className={cx("rounded-xl p-3 text-[13.5px]", m.official ? "bg-night-500/5" : reported.has(m.id) ? "bg-terra-50 ring-1 ring-terra-200" : "bg-sand-50")}>
                  <div className="flex items-center gap-2 text-[12px]">
                    <span className="font-semibold text-ink">{tx(m.senderName)}</span>
                    <span className="text-ink-3">{ago(m.at)}</span>
                    {reported.has(m.id) && <span className="font-semibold text-terra-700">{tx("Reported")}</span>}
                    {!m.removed && m.senderId && (
                      <button type="button" onClick={() => setAsk({ action: "remove_message", messageId: m.id, title: "Remove this message" })} className="ms-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-red-700 hover:bg-red-50">
                        <Trash2 className="h-3.5 w-3.5" /> {tx("Remove")}
                      </button>
                    )}
                  </div>
                  {m.removed ? <p className="mt-1 italic text-ink-3">{tx("Removed by a moderator: {v0}", { v0: m.removedReason ?? "" })}</p> : <p className="user-text mt-1 whitespace-pre-line text-ink">{m.senderId ? m.body : noteText(m.body)}</p>}
                </li>
              ))}
            </ol>
            {c.status !== "closed" && (
              <div className="flex gap-2 border-t border-line p-3">
                <textarea value={post} onChange={(e) => setPost(e.target.value)} rows={2} maxLength={MESSAGE_LIMIT} placeholder={tx("Official message from Hayya moderation")} aria-label={tx("Official message from Hayya moderation")} className="min-h-10 flex-1 resize-none rounded-xl border border-line-strong p-2.5 text-[14px] outline-none focus:border-ink" />
                <Button
                  disabled={post.trim().length < 2}
                  onClick={async () => {
                    await run({ action: "post", body: post });
                    setPost("");
                  }}
                >
                  {tx("Send")}
                </Button>
              </div>
            )}
          </section>

          <div className="grid gap-5 self-start">
            <section className="rounded-2xl border border-line bg-white p-4">
              <h2 className="mb-2 text-[15px] font-semibold">{tx("Reports")}</h2>
              {data.reports.length === 0 ? (
                <p className="text-[13px] text-ink-3">{tx("No reports.")}</p>
              ) : (
                <ul className="grid gap-2.5">
                  {data.reports.map((r) => (
                    <li key={r.id} className="rounded-xl border border-line p-3 text-[13px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{tx(r.reason)}</span>
                        <StatusTag status={r.status} label={r.status === "open" ? "Open" : r.status === "resolved" ? "Resolved" : "Dismissed"} />
                      </div>
                      <p className="text-[12px] text-ink-3">
                        {r.reporter} · {ago(r.at)}
                      </p>
                      {r.resolution && <p className="user-text mt-1 text-ink-2">{r.resolution}</p>}
                      {r.status === "open" && (
                        <div className="mt-2 flex gap-1.5">
                          <Button size="sm" variant="olive" onClick={() => setAsk({ action: "resolve_report", reportId: r.id, outcome: "resolved", title: "Mark as dealt with" })}>
                            {tx("Resolve")}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setAsk({ action: "resolve_report", reportId: r.id, outcome: "dismissed", title: "Dismiss this report" })}>
                            {tx("Dismiss")}
                          </Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-white p-4">
              <h2 className="mb-2 text-[15px] font-semibold">{tx("Members")}</h2>
              <ul className="grid gap-1.5">
                {data.members.map((m) => (
                  <li key={m.id} className="flex items-center gap-2 text-[13.5px]">
                    <span className={cx("flex-1 truncate", m.removed && "text-ink-3 line-through")}>
                      {tx(m.name)}
                      {m.moderator && <span className="ms-1 text-[12px] text-ink-3">· {tx("moderation")}</span>}
                      {m.blocked && <span className="ms-1 text-[12px] text-terra-700">· {tx("blocked the other person")}</span>}
                    </span>
                    {!m.removed && !m.moderator && (
                      <button type="button" aria-label={tx("Remove {v0}", { v0: m.name })} onClick={() => setAsk({ action: "remove_member", accountId: m.id, title: tx("Remove {v0}", { v0: m.name }) })} className="grid h-8 w-8 place-items-center rounded-lg text-red-700 hover:bg-red-50">
                        <UserMinus className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {c.kind !== "direct" && (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="mb-1.5 text-[12.5px] font-semibold text-ink-2">{tx("Add someone")}</p>
                  <PersonPicker picked={adding} onPick={setAdding} multiple={false} />
                  {adding[0] && (
                    <Button size="sm" className="mt-2" icon={<UserPlus className="h-4 w-4" />} onClick={() => setAsk({ action: "add_member", accountId: adding[0].id, title: tx("Add {v0}", { v0: adding[0].name }) })}>
                      {tx("Add")}
                    </Button>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-white p-4">
              <h2 className="text-[15px] font-semibold">{tx("Audit log")}</h2>
              <ul className="divide-y divide-line">
                {(log.data?.entries ?? []).map((e) => (
                  <AuditLine key={e.id} e={e} />
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
      <ReasonDialog
        open={!!ask}
        title={ask?.title ?? ""}
        confirm={ask?.action === "reopen" ? "Reopen" : ask?.action === "resolve_report" ? "Save" : ask?.action === "add_member" ? "Add" : "Confirm"}
        danger={ask?.action === "remove_message" || ask?.action === "remove_member" || ask?.action === "close"}
        hint={ask?.action === "resolve_report" ? "Required. Kept with the report and in the audit log." : "Required. Members see a short note in the conversation; the reason is kept in the audit log."}
        onClose={() => setAsk(null)}
        onConfirm={(reason) => (ask ? run({ ...ask, title: undefined, reason }) : undefined)}
      />
    </ModPage>
  );
}

export function ChatQueue() {
  const mode = useModMode();
  const params = useSearchParams();
  return mode === "demo" ? <DemoChats contact={params.get("contact") ?? ""} initialTab={params.get("tab") ?? ""} /> : <ServerChatQueue />;
}

export function ChatCase() {
  const mode = useModMode();
  return mode === "demo" ? <DemoChatCase /> : <ServerChatCase />;
}
