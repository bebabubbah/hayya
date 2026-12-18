"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Bell, CalendarDays, Camera, Handshake, Lightbulb, Settings, ShieldCheck, ShoppingBag, Target, X } from "lucide-react";
import { api, useAccount } from "@/lib/platform";
import { localCategory, type PlatformRole } from "@/lib/roles";
import { allowed, platformRole, useNotificationPrefs } from "@/components/roles/notificationPrefs";
import { currentUserId, useHayya } from "@/store/useHayya";
import { isMyNotification } from "@/lib/social";
import type { AppNotification, NotificationKind } from "@/lib/types";
import { cx, timeAgoIn } from "@/lib/format";
import { tx, useT } from "@/lib/i18n";

const kindIcon: Record<NotificationKind, typeof Bell> = {
  idea: Lightbulb,
  collab: Handshake,
  event: CalendarDays,
  stamp: Award,
  sighting: Camera,
  quest: Target,
  market: ShoppingBag,
  system: ShieldCheck,
};
const kindColor: Record<NotificationKind, string> = {
  idea: "bg-saffron-50 text-saffron-500",
  collab: "bg-olive-50 text-olive-600",
  event: "bg-terra-50 text-terra-600",
  stamp: "bg-night-500 text-white",
  sighting: "bg-sage-50 text-sage-500",
  quest: "bg-terra-50 text-terra-600",
  market: "bg-sand-100 text-ink-2",
  system: "bg-sand-100 text-ink-2",
};

export function NotificationRow({ n, onOpen, onDismiss }: { n: AppNotification; onOpen: (n: AppNotification) => void; onDismiss?: (n: AppNotification) => void }) {
  const Icon = kindIcon[n.kind];
  const { t, pick, lang } = useT();
  return (
    <div className={cx("group relative flex rounded-xl transition-colors hover:bg-sand-50", !n.read && "bg-terra-50/40")}>
      <button type="button" onClick={() => onOpen(n)} className="flex min-w-0 flex-1 gap-3 px-3 py-3 text-start">
        <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", kindColor[n.kind])}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className={cx("text-[13.5px] leading-snug", n.read ? "font-medium text-ink-2" : "font-bold text-ink")}>{pick(n.title, n.titleAr)}</span>
            {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-terra-500" aria-label={t("notif.unreadDot")} />}
          </span>
          <span className="mt-0.5 line-clamp-2 block text-[12.5px] text-ink-2">{pick(n.body, n.bodyAr)}</span>
          <span className="mt-1 block text-[11px] font-medium text-ink-3">{server(n) ? timeAgoIn(n.at, lang, new Date()) : timeAgoIn(n.at, lang)}</span>
        </span>
      </button>
      {onDismiss && (
        <button type="button" onClick={() => onDismiss(n)} aria-label={tx("Dismiss")} className="me-1 mt-2 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-white hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Server notifications carry ids starting "in-" or "n-…" from the database; local ones are made on this device. */
const SERVER = "srv:";
const server = (n: AppNotification) => n.id.startsWith(SERVER);

interface InboxItem {
  id: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  category: string | null;
  role: string | null;
  created_at: string;
}

const KIND_OF: Record<string, NotificationKind> = {
  my_submissions: "sighting",
  sighting_submissions: "sighting",
  orders: "market",
  order_requests: "market",
  enquiries: "market",
  collab_requests: "collab",
  ideas_new: "idea",
  idea_submissions: "idea",
  registrations: "event",
  events_joined: "event",
  events_new: "event",
  passport: "stamp",
};

/** The signed-in account's notifications on the server, for the view they're using. */
function useInbox(role: PlatformRole, enabled: boolean) {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = () =>
      api<{ items: InboxItem[] }>(`/api/inbox?role=${role}`)
        .then((r) => live && setItems(r.items))
        .catch(() => undefined);
    void load();
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 60_000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [role, enabled, tick]);
  return { items: enabled ? items : [], setItems, reload: () => setTick((x) => x + 1) };
}

export function NotificationsMenu() {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const all = useHayya((s) => s.notifications);
  const markRead = useHayya((s) => s.markRead);
  const markAllRead = useHayya((s) => s.markAllRead);
  const dismiss = useHayya((s) => s.dismissNotification);
  const clearRead = useHayya((s) => s.clearReadNotifications);
  const account = useAccount((s) => s.account);
  const [open, setOpen] = useState(false);
  const { t } = useT();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const accountId = useHayya((s) => s.accountId);
  const pRole = platformRole(role);
  const prefs = useNotificationPrefs((s) => s.prefs);
  const prefsOwner = useNotificationPrefs((s) => s.owner);
  const loadPrefs = useNotificationPrefs((s) => s.load);
  const prefRoles = useNotificationPrefs((s) => s.roles);
  // a server account is in use when it's the active personal account, or the business / moderator view of it
  const serverOn = !!account && (account.id === accountId || (role === "business" && account.kind === "business") || (role === "admin" && account.isAdmin));
  const inbox = useInbox(pRole, serverOn);
  useEffect(() => {
    const owner = serverOn ? account!.id : "device";
    if (prefsOwner !== owner || (!serverOn && !prefRoles.includes(pRole))) void loadPrefs(serverOn ? account!.id : null, pRole);
  }, [serverOn, account, prefsOwner, prefRoles, loadPrefs, pRole]);

  const me = currentUserId(role, accountId);
  const local = all.filter((n) => isMyNotification(n, role, me, !!accountId) && !n.href.includes("#fundraising") && allowed(prefs, pRole, localCategory(pRole, n.kind, n.href)));
  const fromServer: AppNotification[] = inbox.items.map((i) => ({ id: SERVER + i.id, kind: (i.category && KIND_OF[i.category]) || "system", title: tx(i.title), body: tx(i.body), href: i.href || "/", at: i.created_at, read: i.read, roles: [role] }));
  const mine = [...fromServer, ...local].sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((n) => !n.read).length;
  const list = filter === "unread" ? mine.filter((n) => !n.read) : mine;

  const openN = (n: AppNotification) => {
    if (server(n)) {
      const id = n.id.slice(SERVER.length);
      inbox.setItems((l) => l.map((x) => (x.id === id ? { ...x, read: true } : x)));
      void api("/api/inbox", { body: { id } }).catch(() => undefined);
    } else markRead(n.id);
    setOpen(false);
    router.push(n.href);
  };
  const dismissN = (n: AppNotification) => {
    if (server(n)) {
      const id = n.id.slice(SERVER.length);
      inbox.setItems((l) => l.filter((x) => x.id !== id));
      void api("/api/inbox", { method: "DELETE", body: { id } }).catch(() => inbox.reload());
    } else dismiss(n.id);
  };
  const readAll = () => {
    markAllRead(role);
    if (serverOn) {
      inbox.setItems((l) => l.map((x) => ({ ...x, read: true })));
      void api("/api/inbox", { body: { role: pRole } }).catch(() => undefined);
    }
  };
  const clear = () => {
    clearRead();
    if (serverOn) {
      inbox.setItems((l) => l.filter((x) => !x.read));
      void api("/api/inbox", { method: "DELETE", body: { clear: "read" } }).catch(() => inbox.reload());
    }
  };

  return (
    <div className="relative">
      <button
      data-tour="notifications"
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open && serverOn) inbox.reload();
        }}
        aria-label={t("notif.aria", { n: unread })}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink-2 hover:text-ink"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && <span className="absolute -end-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-terra-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[1300]" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="fixed inset-x-3 top-16 z-[1301] flex max-h-[75dvh] animate-fade-up flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-pop sm:absolute sm:inset-x-auto sm:end-0 sm:top-12 sm:w-[400px]">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="font-display text-lg font-semibold">{t("notif.title")}</p>
              <button type="button" onClick={readAll} className="text-[12.5px] font-semibold text-terra-600 hover:text-terra-700 disabled:text-ink-3" disabled={!unread}>
                {t("notif.markAll")}
              </button>
            </div>
            <div className="flex items-center gap-1 px-3 pt-2">
              {(["all", "unread"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFilter(f)} className={cx("rounded-full px-3 py-1 text-[12.5px] font-semibold capitalize", filter === f ? "bg-ink text-ivory" : "text-ink-2 hover:bg-sand-100")}>
                  {t(f === "all" ? "notif.all" : "notif.unread")} {f === "unread" && unread > 0 ? `(${unread})` : ""}
                </button>
              ))}
              <button type="button" onClick={clear} disabled={!mine.some((n) => n.read)} className="ms-auto rounded-full px-3 py-1 text-[12.5px] font-semibold text-ink-2 hover:bg-sand-100 disabled:text-ink-3 disabled:hover:bg-transparent">
                {tx("Clear read")}
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
              {list.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-ink-2">{t("notif.caughtUp")}</p>
              ) : (
                list.map((n) => <NotificationRow key={n.id} n={n} onOpen={openN} onDismiss={dismissN} />)
              )}
            </div>
            <Link href="/settings/notifications" onClick={() => setOpen(false)} className="flex items-center justify-center gap-1.5 border-t border-line px-4 py-2.5 text-[13px] font-semibold text-ink-2 hover:bg-sand-50 hover:text-ink">
              <Settings className="h-4 w-4" /> {tx("Notification settings")}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
