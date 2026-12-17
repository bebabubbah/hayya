"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Ban, ChevronLeft, Flag, Info, MessageCircle, ShieldCheck } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { useViewer } from "@/components/events/hooks";
import { Avatar, EmptyState, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { BizLogo } from "@/components/ui/Art";
import { sendError } from "./SocialButtons";
import { canSend, canUnblock, isParticipant, type DmMessage, type DmThread } from "@/lib/social";
import { targetName } from "@/store/socialSlice";
import { businessById } from "@/data/businesses";
import { userById } from "@/data/users";
import type { Viewer } from "@/lib/events/access";
import { cx, fmtDate, fmtTime } from "@/lib/format";
import { tx } from "@/lib/i18n";

/** The other person in a conversation, as the viewer sees them. */
function counterpart(v: Viewer, t: DmThread) {
  if (v.userId === t.residentId) {
    const name = tx(targetName(t.targetType, t.targetId));
    const href = t.targetType === "business" ? `/market/store/${t.targetId}` : `/profile/${t.targetId}`;
    return { name, href, business: t.targetType === "business" ? businessById(t.targetId) : undefined, color: userById(t.targetId)?.color ?? "#6b7446" };
  }
  const u = userById(t.residentId);
  return { name: u ? tx(u.name) : tx("A resident"), href: undefined, business: undefined, color: u?.color ?? "#8a7d72" };
}

function Who({ v, t, size }: { v: Viewer; t: DmThread; size: number }) {
  const c = counterpart(v, t);
  if (c.business) return <BizLogo business={c.business} className={size >= 44 ? "h-11 w-11 text-[15px]" : "h-10 w-10 text-[14px]"} />;
  return <Avatar name={c.name} color={c.color} size={size} />;
}

/** The viewer's conversations, newest first. */
export function useMyThreads() {
  const v = useViewer();
  const threads = useHayya((s) => s.dmThreads);
  return useMemo(() => threads.filter((t) => isParticipant(v, t)).sort((a, b) => b.lastAt.localeCompare(a.lastAt)), [threads, v]);
}

/** The rules, in one place, from the Chats page and each conversation. */
export function ChatRules() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink">
        <Info className="h-4 w-4" /> {tx("How chats work")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} size="sm" title={tx("How chats work")}>
        <ul className="grid gap-3 text-[14px] leading-relaxed text-ink-2">
          <li>
            <strong className="text-ink">{tx("Event chats")}.</strong> {tx("Open to people going or on the waiting list, and the organiser. Everyone except the organiser is anonymous, with a different nickname in each event.")}
          </li>
          <li>
            <strong className="text-ink">{tx("Messages")}.</strong> {tx("Residents can write to a local business or an event organiser. They reply, but can't write to you first. You appear by your profile name.")}
          </li>
          <li>
            <strong className="text-ink">{tx("Safety")}.</strong> {tx("Phone numbers, emails and abusive language are refused. You can report any message or block a conversation. Moderators only see messages that were reported.")}
          </li>
        </ul>
      </Modal>
    </>
  );
}

export function DmInboxList() {
  const v = useViewer();
  const list = useMyThreads();
  const dms = useHayya((s) => s.dms);
  const read = useHayya((s) => s.dmRead);
  if (!list.length) return null;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
      {list.map((t) => {
        const msgs = dms.filter((m) => m.threadId === t.id && !m.hidden);
        const last = msgs[msgs.length - 1];
        const seen = read[`${v.userId}:${t.id}`] ?? "";
        const unread = msgs.filter((m) => m.senderId !== v.userId && m.at > seen).length;
        const c = counterpart(v, t);
        return (
          <li key={t.id}>
            <Link href={`/messages/${t.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sand-50">
              <Who v={v} t={t} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{c.name}</p>
                <p className={cx("truncate text-[13px]", unread ? "font-semibold text-ink" : "text-ink-3")}>{t.blockedBy ? tx("Blocked") : last ? `${last.senderId === v.userId ? `${tx("You")}: ` : ""}${last.text}` : ""}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {last && <span className="text-[11.5px] text-ink-3">{fmtDate(last.at)}</span>}
                {unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-bold text-ivory">{unread}</span>}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function DmRoom() {
  const { id } = useParams<{ id: string }>();
  const v = useViewer();
  const thread = useHayya((s) => s.dmThreads.find((t) => t.id === id));
  const all = useHayya((s) => s.dms);
  const send = useHayya((s) => s.sendDm);
  const markRead = useHayya((s) => s.markThreadRead);
  const setBlocked = useHayya((s) => s.setThreadBlocked);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const msgs = useMemo(() => all.filter((m) => m.threadId === id && !m.hidden), [all, id]);
  const allowed = !!thread && isParticipant(v, thread);

  useEffect(() => {
    if (!allowed) return;
    markRead(id);
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs.length, allowed, id, markRead]);

  if (!thread || !allowed)
    return (
      <div className={cx(pageClass, "max-w-3xl")}>
        <EmptyState icon={<MessageCircle className="h-5 w-5" />} title={tx("This conversation isn't available")} action={<LinkButton href="/chats">{tx("Back to chats")}</LinkButton>} />
      </div>
    );

  const c = counterpart(v, thread);
  const blocked = !!thread.blockedBy;

  const submit = () => {
    const r = send(thread.id, text);
    if (r === "ok") {
      setText("");
      setError("");
    } else setError(sendError(r));
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-64px)] w-full max-w-3xl flex-col px-0 sm:px-6 lg:h-[100dvh] lg:py-6">
      <header className="flex items-center gap-3 border-b border-line bg-white px-4 py-3 sm:rounded-t-2xl sm:border sm:border-b-0">
        <Link href="/chats" className="rounded-lg p-1.5 hover:bg-sand-100" aria-label={tx("Back to chats")}>
          <ChevronLeft className="flip-rtl h-5 w-5" />
        </Link>
        <Who v={v} t={thread} size={40} />
        <div className="min-w-0 flex-1">
          {c.href ? (
            <Link href={c.href} className="block truncate font-semibold hover:underline">
              {c.name}
            </Link>
          ) : (
            <p className="truncate font-semibold">{c.name}</p>
          )}
          <p className="truncate text-[12px] text-ink-3">{v.userId === thread.residentId ? (thread.targetType === "business" ? tx("Local business") : tx("Event organiser")) : tx("Resident")}</p>
        </div>
        {!blocked ? (
          <Button
            size="sm"
            variant="ghost"
            icon={<Ban className="h-4 w-4" />}
            onClick={() => {
              setBlocked(thread.id, true);
              toast(tx("Conversation blocked"), tx("Nobody can send messages here until you unblock it."), "info");
            }}
          >
            {tx("Block")}
          </Button>
        ) : canUnblock(v, thread) ? (
          <Button size="sm" variant="ghost" onClick={() => setBlocked(thread.id, false)}>
            {tx("Unblock")}
          </Button>
        ) : null}
      </header>

      <div className="flex-1 overflow-y-auto border-line bg-sand-50/60 px-4 py-4 sm:border-x" aria-live="polite">
        <p className="mx-auto mb-4 flex max-w-md items-center justify-center gap-1.5 text-[11.5px] text-ink-3">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-olive-600" />
          {tx("No phone numbers or emails")}
        </p>
        <ul className="space-y-3">
          {msgs.map((m) => (
            <DmBubble key={m.id} m={m} mine={m.senderId === v.userId} name={m.senderId === v.userId ? tx("You") : c.name} />
          ))}
        </ul>
        <div ref={endRef} />
      </div>

      <div className="border-t border-line bg-white px-3 py-3 sm:rounded-b-2xl sm:border">
        {!canSend(v, thread) ? (
          <p className="text-center text-sm text-ink-3">{tx("This conversation is blocked.")}</p>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label className="sr-only" htmlFor="dm-input">
              {tx("Message")}
            </label>
            <textarea
              id="dm-input"
              rows={1}
              value={text}
              maxLength={1000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder={tx("Write a message")}
              className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-line-strong bg-white px-3 py-2.5 text-[15px] outline-none focus:border-ink"
            />
            <Button type="submit" variant="dark" disabled={!text.trim()}>
              {tx("Send")}
            </Button>
          </form>
        )}
        {error && (
          <p className="mt-2 text-[12.5px] text-red-700" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function DmBubble({ m, mine, name }: { m: DmMessage; mine: boolean; name: string }) {
  const report = useHayya((s) => s.reportDm);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <li className={cx("group flex", mine && "justify-end")}>
      <div className={cx("max-w-[78%]", mine && "text-end")}>
        <p className="mb-0.5 text-[11.5px] text-ink-3">
          {name} · {fmtDate(m.at)} {fmtTime(m.at)}
        </p>
        <p className={cx("inline-block whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-start text-[14.5px]", mine ? "bg-ink text-ivory" : "bg-white text-ink shadow-card")}>{m.text}</p>
        {!mine && (
          <div className="mt-1 text-[11.5px] text-ink-3 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button type="button" className="inline-flex items-center gap-1 hover:text-ink" onClick={() => setReporting(true)}>
              <Flag className="h-3 w-3" /> {tx("Report")}
            </button>
          </div>
        )}
      </div>
      <Modal
        open={reporting}
        onClose={() => setReporting(false)}
        size="sm"
        title={tx("Report this message")}
        footer={
          <Button
            variant="dark"
            onClick={() => {
              report(m.id, reason);
              setReporting(false);
              setReason("");
              toast(tx("Reported"), tx("Thanks. A moderator will look at it."));
            }}
          >
            {tx("Send report")}
          </Button>
        }
      >
        <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tx("What's wrong with it? (optional)")} />
      </Modal>
    </li>
  );
}
