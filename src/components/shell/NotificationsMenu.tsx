"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Bell, CalendarDays, Camera, Handshake, Lightbulb, ShieldCheck, ShoppingBag, Target } from "lucide-react";
import { currentUserId, useHayya } from "@/store/useHayya";
import { isMyNotification } from "@/lib/social";
import type { AppNotification, NotificationKind } from "@/lib/types";
import { cx, timeAgoIn } from "@/lib/format";
import { useT } from "@/lib/i18n";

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

export function NotificationRow({ n, onOpen }: { n: AppNotification; onOpen: (n: AppNotification) => void }) {
  const Icon = kindIcon[n.kind];
  const { t, pick, lang } = useT();
  return (
    <button type="button" onClick={() => onOpen(n)} className={cx("flex w-full gap-3 rounded-xl px-3 py-3 text-start transition-colors hover:bg-sand-50", !n.read && "bg-terra-50/40")}>
      <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", kindColor[n.kind])}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={cx("text-[13.5px] leading-snug", n.read ? "font-medium text-ink-2" : "font-bold text-ink")}>{pick(n.title, n.titleAr)}</span>
          {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-terra-500" aria-label={t("notif.unreadDot")} />}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[12.5px] text-ink-2">{pick(n.body, n.bodyAr)}</span>
        <span className="mt-1 block text-[11px] font-medium text-ink-3">{timeAgoIn(n.at, lang)}</span>
      </span>
    </button>
  );
}

export function NotificationsMenu() {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const all = useHayya((s) => s.notifications);
  const markRead = useHayya((s) => s.markRead);
  const markAllRead = useHayya((s) => s.markAllRead);
  const [open, setOpen] = useState(false);
  const { t } = useT();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const accountId = useHayya((s) => s.accountId);
  const me = currentUserId(role, accountId);
  const mine = all.filter((n) => isMyNotification(n, role, me, !!accountId)).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((n) => !n.read).length;
  const list = filter === "unread" ? mine.filter((n) => !n.read) : mine;

  const openN = (n: AppNotification) => {
    markRead(n.id);
    setOpen(false);
    router.push(n.href);
  };

  return (
    <div className="relative">
      <button
      data-tour="notifications"
        type="button"
        onClick={() => setOpen((v) => !v)}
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
          <div className="fixed inset-x-3 top-16 z-[1301] max-h-[75dvh] animate-fade-up overflow-hidden rounded-2xl border border-line bg-white shadow-pop sm:absolute sm:inset-x-auto sm:end-0 sm:top-12 sm:w-[400px]">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="font-display text-lg font-semibold">{t("notif.title")}</p>
              <button type="button" onClick={() => markAllRead(role)} className="text-[12.5px] font-semibold text-terra-600 hover:text-terra-700 disabled:text-ink-3" disabled={!unread}>
                {t("notif.markAll")}
              </button>
            </div>
            <div className="flex gap-1 px-3 pt-2">
              {(["all", "unread"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFilter(f)} className={cx("rounded-full px-3 py-1 text-[12.5px] font-semibold capitalize", filter === f ? "bg-ink text-ivory" : "text-ink-2 hover:bg-sand-100")}>
                  {t(f === "all" ? "notif.all" : "notif.unread")} {f === "unread" && unread > 0 ? `(${unread})` : ""}
                </button>
              ))}
            </div>
            <div className="max-h-[60dvh] overflow-y-auto p-1.5">
              {list.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-ink-2">{t("notif.caughtUp")}</p>
              ) : (
                list.map((n) => <NotificationRow key={n.id} n={n} onOpen={openN} />)
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
