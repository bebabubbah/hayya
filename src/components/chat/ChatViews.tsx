"use client";

import { ServerConversations } from "@/components/roles/Conversations";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Ban, ChevronLeft, EyeOff, Flag, Megaphone, MessagesSquare, Send, ShieldCheck } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { aliasFor } from "@/lib/events/alias";
import { canJoinChat, canManageEvent } from "@/lib/events/access";
import { chatAccess } from "@/store/demoSlice";
import { DEMO_NOW, cx, fmtDate, fmtTime } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { Photo } from "@/components/ui/Photo";
import { Badge, EmptyState, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import type { ChatMessage, HayyaEvent } from "@/lib/types";
import { unreadCount, useViewer, visibleMessages } from "@/components/events/hooks";
import { ChatRules, DmInboxList, useMyThreads } from "@/components/social/DmViews";
import { SectionTip } from "@/components/ui/SectionTip";

const NONE: string[] = [];

const aliasName = (eventId: string, userId: string) => {
  const a = aliasFor(eventId, userId);
  return `${tx(a.adj)} ${tx(a.noun)} ${a.tag}`;
};

function AliasDot({ eventId, userId, size = 34 }: { eventId: string; userId: string; size?: number }) {
  const a = aliasFor(eventId, userId);
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
      style={{ width: size, height: size, background: `hsl(${a.hue} 38% 48%)` }}
    >
      {a.adj[0]}
      {a.noun[0]}
    </span>
  );
}

/** Events whose chat I can open: ones I registered for and ones I manage. */
function useMyChats() {
  const v = useViewer();
  const events = useHayya((s) => s.events);
  const regs = useHayya((s) => s.registrations);
  const removed = useHayya((s) => s.chatRemoved);
  const added = useHayya((s) => s.chatAdded);
  return useMemo(
    () =>
      events.filter((e) => {
        if ((removed[e.id] ?? []).includes(v.userId)) return false;
        if ((added[e.id] ?? []).includes(v.userId)) return true;
        const registered = regs.some((r) => r.eventId === e.id && r.userId === v.userId && r.status !== "Cancelled");
        return (registered || canManageEvent(v, e)) && canJoinChat(v, e, registered) && (e.status === "Published" || e.status === "Completed");
      }),
    [events, regs, v, removed, added],
  );
}

export function ChatInbox() {
  const v = useViewer();
  const list = useMyChats();
  const threads = useMyThreads();
  const chat = useHayya((s) => s.chat);
  const read = useHayya((s) => s.chatRead);
  const blocks = useHayya((s) => s.chatBlocks[v.userId] ?? NONE);
  const regs = useHayya((s) => s.registrations);

  const rows = list
    .map((e) => {
      const msgs = visibleMessages(chat, e.id, blocks);
      const last = msgs[msgs.length - 1];
      return { e, last, unread: unreadCount(chat, e.id, v.userId, read[`${v.userId}:${e.id}`], blocks) };
    })
    .sort((a, b) => (b.last?.at ?? b.e.start).localeCompare(a.last?.at ?? a.e.start));

  return (
    <div className={cx(pageClass, "max-w-3xl")}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="type-page">{tx("Chats")}</h1>
        <ChatRules />
      </div>
      <SectionTip id="chats" title="Two kinds of chat" className="mb-6">
        Event chats are for everyone going to an event and are anonymous, except the organiser. Messages are one-to-one and show your name. Only residents can start a message to a business.
      </SectionTip>
      <ServerConversations />
      {threads.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-[15px] font-bold text-ink">{tx("Messages")}</h2>
          <DmInboxList />
        </section>
      )}
      {threads.length > 0 && <h2 className="mb-3 text-[15px] font-bold text-ink">{tx("Event chats")}</h2>}
      {rows.length === 0 ? (
        <EmptyState
          icon={<MessagesSquare className="h-5 w-5" />}
          title={tx("No event chats yet")}
          action={<LinkButton href="/events" variant="dark">{tx("Find an event")}</LinkButton>}
        />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {rows.map(({ e, last, unread }) => {
            const reg = regs.find((r) => r.eventId === e.id && r.userId === v.userId && r.status !== "Cancelled");
            const ended = new Date(e.end) < DEMO_NOW || e.status === "Completed";
            const status = canManageEvent(v, e) ? tx("Organiser") : ended ? tx("Ended") : reg?.status === "Waitlist" ? tx("Waiting list") : tx("Going");
            return (
              <li key={e.id}>
                <Link href={`/chats/${e.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sand-50">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                    <Photo src={e.image} alt="" sizes="48px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold">{tx(e.title)}</p>
                      <Badge className="shrink-0">{status}</Badge>
                    </div>
                    <p className={cx("truncate text-[13px]", unread ? "font-semibold text-ink" : "text-ink-3")}>
                      {last ? `${last.kind === "announcement" ? `${tx("Announcement")}: ` : ""}${last.text}` : tx("No messages yet · {v0}", { v0: fmtDate(e.start) })}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {last && <span className="text-[11.5px] text-ink-3">{fmtDate(last.at)}</span>}
                    {unread > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-bold text-ivory" aria-label={tx("{v0} unread", { v0: unread })}>
                        {unread}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function ChatRoom() {
  const { eventId } = useParams<{ eventId: string }>();
  const v = useViewer();
  const event = useHayya((s) => s.events.find((e) => e.id === eventId));
  const reg = useHayya((s) => s.registrations.find((r) => r.eventId === eventId && r.userId === v.userId && r.status !== "Cancelled"));
  const chat = useHayya((s) => s.chat);
  const blocks = useHayya((s) => s.chatBlocks[v.userId] ?? NONE);
  const send = useHayya((s) => s.sendChat);
  const markRead = useHayya((s) => s.markChatRead);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const msgs = useMemo(() => visibleMessages(chat, eventId, blocks), [chat, eventId, blocks]);
  const access = useHayya((s) => chatAccess(s, eventId, v.userId));
  const allowed = access !== "removed" && (access === "added" || (!!event && canJoinChat(v, event, !!reg) && (event.status === "Published" || event.status === "Completed")));
  const closed = access === "closed";

  useEffect(() => {
    if (!allowed) return;
    markRead(eventId);
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs.length, allowed, eventId, markRead]);

  if (!event || !allowed)
    return (
      <div className={cx(pageClass, "max-w-3xl")}>
        <EmptyState
          icon={<MessagesSquare className="h-5 w-5" />}
          title={access === "removed" ? tx("A moderator removed you from this chat") : tx("This chat is for people going to the event")}
          body={access === "removed" ? tx("You can still go to the event.") : tx("RSVP to join.")}
          action={event ? <LinkButton href={`/events/${event.id}`} variant="dark">{tx("Open the event")}</LinkButton> : <LinkButton href="/chats">{tx("Back to chats")}</LinkButton>}
        />
      </div>
    );

  const manages = canManageEvent(v, event);
  const ended = new Date(event.end) < DEMO_NOW || event.status === "Completed";

  const submit = () => {
    const r = send(event.id, text);
    if (r === "ok") {
      setText("");
      setError("");
    } else if (r === "personal") setError(tx("No phone numbers, emails or addresses."));
    else if (r === "abusive") setError(tx("Not sent: breaks the guidelines."));
    else if (r === "denied") setError(tx("You can't post in this chat."));
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-64px)] w-full max-w-3xl flex-col px-0 sm:px-6 lg:h-[100dvh] lg:py-6">
      <header className="flex items-center gap-3 border-b border-line bg-white px-4 py-3 sm:rounded-t-2xl sm:border sm:border-b-0">
        <Link href="/chats" className="rounded-lg p-1.5 hover:bg-sand-100" aria-label={tx("Back to chats")}>
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl">
          <Photo src={event.image} alt="" sizes="40px" />
        </div>
        <div className="min-w-0 flex-1">
          <Link href={`/events/${event.id}`} className="block truncate font-semibold hover:underline">
            {tx(event.title)}
          </Link>
          <p className="truncate text-[12px] text-ink-3">
            {fmtDate(event.start)} · {manages ? tx("You are the organiser") : tx("You appear as {v0}", { v0: aliasName(event.id, v.userId) })}
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto border-line bg-sand-50/60 px-4 py-4 sm:border-x" aria-live="polite">
        <p className="mx-auto mb-4 flex max-w-md items-center justify-center gap-1.5 text-[11.5px] text-ink-3">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-olive-600" />
          {tx("Everyone here is anonymous except the organiser")}
        </p>
        {msgs.length === 0 && <p className="py-10 text-center text-sm text-ink-3">{tx("No messages yet")}</p>}
        <ul className="space-y-3">
          {msgs.map((m) => (
            <Message key={m.id} m={m} event={event} mine={m.userId === v.userId} manages={manages} />
          ))}
        </ul>
        <div ref={endRef} />
      </div>

      <div className="border-t border-line bg-white px-3 py-3 sm:rounded-b-2xl sm:border">
        {closed ? (
          <p className="text-center text-sm text-ink-3">{tx("A moderator closed this chat. It's read-only.")}</p>
        ) : ended && !manages ? (
          <p className="text-center text-sm text-ink-3">{tx("This event has ended. The chat is read-only.")}</p>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label className="sr-only" htmlFor="chat-input">{tx("Message")}</label>
            <textarea
              id="chat-input"
              rows={1}
              value={text}
              maxLength={600}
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
            <Button type="submit" variant="dark" disabled={!text.trim()} aria-label={tx("Send")} icon={<Send className="flip-rtl h-4 w-4" />}>
              <span className="hidden sm:inline">{tx("Send")}</span>
            </Button>
          </form>
        )}
        {error && <p className="mt-2 text-[12.5px] text-red-700" role="alert">{error}</p>}
      </div>
    </div>
  );
}

function Message({ m, event, mine, manages }: { m: ChatMessage; event: HayyaEvent; mine: boolean; manages: boolean }) {
  const report = useHayya((s) => s.reportMessage);
  const block = useHayya((s) => s.toggleBlock);
  const hide = useHayya((s) => s.hideMessage);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const fromOrganiser = m.userId === event.organiserId;
  const name = fromOrganiser ? tx("Organiser") : aliasName(event.id, m.userId);

  if (m.kind === "announcement")
    return (
      <li className="rounded-2xl border border-saffron-100 bg-saffron-50 px-4 py-3">
        <p className="mb-1 flex items-center gap-1.5 text-[12px] font-bold text-saffron-500">
          <Megaphone className="h-3.5 w-3.5" /> {tx("Announcement from the organiser")} · {fmtTime(m.at)}
        </p>
        <p className="text-[14.5px] text-ink">{m.text}</p>
      </li>
    );

  return (
    <li className={cx("group flex gap-2", mine && "flex-row-reverse")}>
      {fromOrganiser ? (
        <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-ink text-ivory" aria-hidden="true">
          <ShieldCheck className="h-4 w-4" />
        </span>
      ) : (
        <AliasDot eventId={event.id} userId={m.userId} />
      )}
      <div className={cx("max-w-[78%]", mine && "text-end")}>
        <p className="mb-0.5 text-[11.5px] text-ink-3">
          {mine ? tx("You") : name} · {fmtDate(m.at)} {fmtTime(m.at)}
        </p>
        <p className={cx("inline-block whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-start text-[14.5px]", mine ? "bg-ink text-ivory" : "bg-white text-ink shadow-card")}>{m.text}</p>
        {!mine && (
          <div className="mt-1 flex gap-3 text-[11.5px] text-ink-3 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button type="button" className="inline-flex items-center gap-1 hover:text-ink" onClick={() => setReporting(true)}>
              <Flag className="h-3 w-3" /> {tx("Report")}
            </button>
            {!fromOrganiser && (
              <button
                type="button"
                className="inline-flex items-center gap-1 hover:text-ink"
                onClick={() => {
                  block(event.id, m.userId);
                  toast(tx("Blocked in this chat"), tx("You won't see their messages here."), "info");
                }}
              >
                <Ban className="h-3 w-3" /> {tx("Block")}
              </button>
            )}
            {manages && (
              <button type="button" className="inline-flex items-center gap-1 hover:text-ink" onClick={() => hide(m.id)}>
                <EyeOff className="h-3 w-3" /> {tx("Hide for everyone")}
              </button>
            )}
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
