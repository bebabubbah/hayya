"use client";

import { useEffect } from "react";
import { useHayya } from "@/store/useHayya";
import { dubaiDayKey, storyForDay } from "@/lib/ghafSchedule";
import { tx } from "@/lib/i18n";

/**
 * Announces each day's falling leaf once, as an in-app notification, and as a system notification
 * if the visitor opted in. Runs while Hayya is open in a tab: there is no push server, so a closed
 * app gets the news the next time it opens.
 */
export function LeafWatcher() {
  useEffect(() => {
    let timer = 0;
    const check = () => {
      if (!useHayya.persist.hasHydrated()) return;
      const day = dubaiDayKey(new Date());
      const story = storyForDay(day);
      const first = useHayya.getState().announceLeaf(day, story.category);
      if (!first || !useHayya.getState().ghaf.notify) return;
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const title = tx("A leaf has fallen from the ghaf");
      const opts: NotificationOptions = { body: tx("Today's story: {v0}. Tap to catch it.", { v0: tx(story.category) }), icon: "/icons/icon-192.png", tag: `ghaf-${day}` };
      const show = () => {
        new Notification(title, opts);
      };
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker
          .getRegistration()
          .then((r) => (r ? r.showNotification(title, { ...opts, data: { href: "/ghaf" } }) : show()))
          .catch(show);
      } else show();
    };
    const unsub = useHayya.persist.onFinishHydration(check);
    check();
    timer = window.setInterval(check, 60_000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, []);
  return null;
}
