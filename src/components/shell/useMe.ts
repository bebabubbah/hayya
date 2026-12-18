"use client";

import { currentUserId, useHayya } from "@/store/useHayya";
import { demoAccounts, userById } from "@/data/users";
import { tx, useT } from "@/lib/i18n";
import { useAccount } from "@/lib/platform";
import { colorFor } from "@/lib/account";

/** The signed-in person, for display: their own account or the demo persona. */
export function useMe() {
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const profile = useHayya((s) => (s.accountId ? s.profiles.find((p) => p.id === s.accountId) : undefined));
  const server = useAccount((s) => s.account);
  const { t, tv } = useT();
  // A real business or administrator account: show who they are, not the demo persona for that workspace.
  if (!accountId && server && ((role === "business" && server.kind === "business") || (role === "admin" && server.isAdmin))) {
    return { id: currentUserId(role, null), name: server.name, first: server.name.split(" ")[0], color: colorFor(server.id), area: server.area, label: t(`role.${role}`), own: true, role };
  }
  if (accountId) {
    return { id: accountId, name: profile?.name ?? "", first: (profile?.name ?? "").split(" ")[0], color: profile?.color ?? "#c2643f", area: profile?.area, label: role === "organiser" ? tx("Organiser") : t("role.resident"), own: true, role };
  }
  const u = userById(demoAccounts[role].userId)!;
  return { id: currentUserId(role, null), name: tv(u.name), first: tv(u.name).split(" ")[0], color: u.color, area: u.area, label: t(`role.${role}`), own: false, role };
}
