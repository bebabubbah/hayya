"use client";

import { useMemo } from "react";
import { currentUserId, useHayya } from "@/store/useHayya";
import { viewerFor } from "@/store/eventsSlice";
import { canManageEvent, isPublic } from "@/lib/events/access";
import { DEMO_NOW } from "@/lib/format";
import type { ChatMessage, HayyaEvent, Registration, Role } from "@/lib/types";

/** The signed-in person: their own account or the demo persona. */
export function useViewer() {
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  return useMemo(() => viewerFor(role, accountId), [role, accountId]);
}

/** My live (not cancelled) registration for an event, if any. */
export function useMyRegistration(eventId: string): Registration | undefined {
  const v = useViewer();
  return useHayya((s) => s.registrations.find((r) => r.eventId === eventId && r.userId === v.userId && r.status !== "Cancelled"));
}

export function useCanManage(e: HayyaEvent | undefined) {
  const v = useViewer();
  return !!e && canManageEvent(v, e);
}

/** Publicly listed events, soonest first. */
export function usePublicEvents() {
  const events = useHayya((s) => s.events);
  return useMemo(() => events.filter(isPublic).sort((a, b) => a.start.localeCompare(b.start)), [events]);
}

export const isUpcoming = (e: HayyaEvent) => new Date(e.end) >= DEMO_NOW && e.status === "Published";

/** Messages someone can see in a chat: hidden ones and people they blocked are left out. */
export function visibleMessages(chat: ChatMessage[], eventId: string, blocked: string[]) {
  return chat.filter((m) => m.eventId === eventId && !m.hidden && !blocked.includes(`${eventId}:${m.userId}`));
}

export function unreadCount(chat: ChatMessage[], eventId: string, userId: string, lastRead: string | undefined, blocked: string[]) {
  return visibleMessages(chat, eventId, blocked).filter((m) => m.userId !== userId && (!lastRead || m.at > lastRead)).length;
}

/** Directions to a point with Google Maps' documented URL scheme (opens the user's maps app or the website). */
export const directionsUrl = (c: [number, number]) => `https://www.google.com/maps/dir/?api=1&destination=${c[0]},${c[1]}`;

/** The signed-in person's id, read from the store (so it matches what the server rendered during hydration). */
export function useMyId(role?: Role) {
  const current = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  return currentUserId(role ?? current, accountId);
}
