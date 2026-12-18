"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Ban, ChevronLeft, Flag, Megaphone, MoreHorizontal, Send, ShieldCheck } from "lucide-react";
import { api, useAccount } from "@/lib/platform";
import { MESSAGE_LIMIT } from "@/lib/roles";
import { DmRoom } from "@/components/social/DmViews";
import { Avatar, pageClass } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { colorFor } from "@/lib/account";
import { cx, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { ReportDialog } from "./ReportDialog";
import { noteText } from "./systemNote";

const ago = (iso: string) => timeAgo(iso, new Date());

interface Row {
  id: string;
  kind: "direct" | "official" | "announcement";
  title: string;
  status: "active" | "restricted" | "closed";
  blocked: boolean;
  last: { body: string; sender: string } | null;
  unread: number;
  updatedAt: string;
}

/** Conversations stored on the server: organiser messages and official messages from moderation. */
export function ServerConversations() {
  const account = useAccount((s) => s.account);
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    if (!account) return;
    api<{ conversations: Row[] }>("/api/conversations")
      .then((r) => setRows(r.conversations))
      .catch(() => setRows([]));
  }, [account]);
  if (!account || !rows || rows.length === 0) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[15px] font-bold text-ink">{tx("Organiser and official messages")}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {rows.map((c) => (
          <li key={c.id}>
            <Link href={`/messages/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sand-50">
              {c.kind === "direct" ? (
                <Avatar name={c.title} color={colorFor(c.title)} size={44} />
              ) : (
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-night-500 text-white">{c.kind === "announcement" ? <Megaphone className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{tx(c.title)}</p>
                <p className={cx("truncate text-[13px]", c.unread ? "font-semibold text-ink" : "text-ink-3")}>
                  {c.status === "closed" ? tx("Closed by moderation") : c.last ? `${tx(c.last.sender)}: ${c.last.body}` : tx("No messages yet")}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-[11.5px] text-ink-3">{ago(c.updatedAt)}</span>
                {c.unread > 0 && <span className="rounded-full bg-terra-500 px-1.5 text-[11px] font-semibold leading-[18px] text-white tabular-nums">{c.unread}</span>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface Room {
  conversation: { id: string; kind: Row["kind"]; title: string; status: Row["status"]; statusReason: string | null };
  members: { id: string; name: string; moderator: boolean }[];
  me: { id: string; blocked: boolean; canPost: boolean };
  other: { id: string; name: string } | null;
  messages: { id: string; senderId: string | null; senderName: string; body: string; official: boolean; removed: boolean; removedReason: string | null; at: string }[];
}

/** /messages/[id]: server conversations have ids starting "cv-"; everything else is a demo direct message. */
export function MessageRoute() {
  const { id } = useParams<{ id: string }>();
  return id.startsWith("cv-") ? <ConversationRoom id={id} /> : <DmRoom />;
}

function ConversationRoom({ id }: { id: string }) {
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const loadMe = useAccount((s) => s.load);
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState<{ messageId?: string } | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void loadMe();
  }, [loadMe]);
  const load = useCallback(() => {
    api<Room>(`/api/conversations/${id}`)
      .then((r) => {
        setRoom(r);
        void api(`/api/conversations/${id}/read`, { body: {} }).catch(() => undefined);
      })
      .catch((e) => setError((e as Error).message));
  }, [id]);
  useEffect(() => {
    if (!account) return;
    load();
    // new messages arrive while the page is open
    const t = setInterval(() => document.visibilityState === "visible" && load(), 15_000);
    return () => clearInterval(t);
  }, [account, load]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [room?.messages.length]);

  const send = async () => {
    setBusy(true);
    try {
      await api(`/api/conversations/${id}/messages`, { body: { body: text } });
      setText("");
      load();
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    } finally {
      setBusy(false);
    }
  };
  const block = async (blocked: boolean) => {
    setMenu(false);
    try {
      await api(`/api/conversations/${id}/block`, { body: { blocked } });
      toast(blocked ? tx("Blocked") : tx("Unblocked"), blocked ? tx("They can't send you messages here. You can unblock any time.") : undefined);
      load();
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className={cx(pageClass, "max-w-3xl pb-24")}>
      <Link href="/chats" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Chats")}
      </Link>
      {children}
    </div>
  );
  if (status === "ready" && !account) return shell(<p className="rounded-2xl bg-sand-50 p-5 text-[14px] text-ink-2">{tx("Sign in to see this conversation.")}</p>);
  if (error) return shell(<p className="rounded-2xl bg-sand-50 p-5 text-[14px] text-ink-2">{tx(error)}</p>);
  if (!room) return shell(<div className="skeleton h-96 rounded-2xl" />);
  const c = room.conversation;
  const official = c.kind !== "direct";
  return shell(
    <section className="flex min-h-[60vh] flex-col overflow-hidden rounded-2xl border border-line bg-white">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        {official ? (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-night-500 text-white">{c.kind === "announcement" ? <Megaphone className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}</span>
        ) : (
          <Avatar name={c.title} color={colorFor(room.other?.id ?? c.title)} size={40} />
        )}
        <div className="min-w-0 flex-1">
          {room.other ? (
            <Link href={`/organisers/${room.other.id}`} className="block truncate font-semibold hover:underline">
              {room.other.name}
            </Link>
          ) : (
            <p className="truncate font-semibold">{tx(c.title)}</p>
          )}
          <p className="text-[12px] text-ink-3">{official ? tx("From Hayya moderation") : tx("Organiser to organiser · only the two of you")}</p>
        </div>
        <div className="relative">
          <button type="button" onClick={() => setMenu((m) => !m)} aria-label={tx("More")} aria-expanded={menu} className="grid h-9 w-9 place-items-center rounded-full hover:bg-sand-100">
            <MoreHorizontal className="h-5 w-5" />
          </button>
          {menu && (
            <div className="absolute end-0 top-10 z-20 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-card">
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  setReport({});
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-start text-[14px] hover:bg-sand-50"
              >
                <Flag className="h-4 w-4" /> {tx("Report conversation")}
              </button>
              {c.kind === "direct" && (
                <button type="button" onClick={() => block(!room.me.blocked)} className="flex w-full items-center gap-2 px-3 py-2.5 text-start text-[14px] text-red-700 hover:bg-red-50">
                  <Ban className="h-4 w-4" /> {room.me.blocked ? tx("Unblock") : tx("Block")}
                </button>
              )}
            </div>
          )}
        </div>
      </header>
      {c.status !== "active" && (
        <p className="border-b border-line bg-saffron-50 px-4 py-2 text-[13px] text-ink-2">
          {c.status === "closed" ? tx("Moderation closed this conversation.") : tx("Moderation paused this conversation.")} {c.statusReason && <span className="user-text">{c.statusReason}</span>}
        </p>
      )}
      <ol className="flex-1 space-y-3 overflow-y-auto p-4">
        {room.messages.length === 0 && <li className="text-center text-[13px] text-ink-3">{tx("No messages yet")}</li>}
        {room.messages.map((m) => {
          const mine = m.senderId === room.me.id;
          if (!m.senderId)
            return (
              <li key={m.id} className="mx-auto max-w-md rounded-xl bg-sand-50 px-3 py-2 text-center text-[12.5px] text-ink-2">
                <ShieldCheck className="me-1 inline h-3.5 w-3.5" /> {noteText(m.body)}
              </li>
            );
          return (
            <li key={m.id} className={cx("group flex flex-col", mine ? "items-end" : "items-start")}>
              <span className="mb-0.5 text-[11.5px] text-ink-3">
                {m.official ? <span className="font-semibold text-night-500">{tx("Hayya moderation")}</span> : mine ? tx("You") : m.senderName} · {ago(m.at)}
              </span>
              <div className={cx("max-w-[85%] rounded-2xl px-3.5 py-2 text-[14px]", m.official ? "bg-night-500/10 text-ink" : mine ? "bg-ink text-ivory" : "bg-sand-100 text-ink")}>
                {m.removed ? <em className="text-ink-3">{tx("Removed by a moderator")}</em> : <span className="user-text whitespace-pre-line">{m.body}</span>}
              </div>
              {!mine && !m.official && !m.removed && (
                <button type="button" onClick={() => setReport({ messageId: m.id })} className="mt-0.5 text-[11.5px] font-semibold text-ink-3 opacity-70 hover:text-red-700 group-hover:opacity-100">
                  {tx("Report")}
                </button>
              )}
            </li>
          );
        })}
        <div ref={end} />
      </ol>
      {room.me.canPost && !(c.kind === "announcement") ? (
        <form
          className="flex items-end gap-2 border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) void send();
          }}
        >
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={MESSAGE_LIMIT} placeholder={room.me.blocked ? tx("You blocked this person. Unblock to write.") : tx("Write a message")} disabled={room.me.blocked} aria-label={tx("Write a message")} className="max-h-40 min-h-10 flex-1 resize-none rounded-xl border border-line-strong p-2.5 text-[14px] outline-none focus:border-ink disabled:bg-sand-50" />
          <button type="submit" disabled={busy || !text.trim() || room.me.blocked} aria-label={tx("Send")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-terra-500 text-white disabled:opacity-40">
            <Send className="h-4 w-4 rtl:-scale-x-100" />
          </button>
        </form>
      ) : (
        <p className="border-t border-line p-3 text-center text-[12.5px] text-ink-3">{c.kind === "announcement" ? tx("Only moderation posts here.") : tx("You can't send messages here right now.")}</p>
      )}
      <ReportDialog open={!!report} title={report?.messageId ? "Report this message" : "Report this conversation"} onClose={() => setReport(null)} send={(reason, details) => api(`/api/conversations/${id}/report`, { body: { reason, details, messageId: report?.messageId } })} />
    </section>,
  );
}
