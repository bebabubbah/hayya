"use client";

import { currentUserId, useHayya } from "@/store/useHayya";
import { demoAccounts, userById } from "@/data/users";
import { tx, useT } from "@/lib/i18n";
import { livesInDhafra } from "@/lib/account";

/** The signed-in person, for display: their own account or the demo persona. */
export function useMe() {
  const role = useHayya((s) => s.role);
  const accountId = useHayya((s) => s.accountId);
  const profile = useHayya((s) => (s.accountId ? s.profiles.find((p) => p.id === s.accountId) : undefined));
  const { t, tv } = useT();
  if (accountId) {
    return { id: accountId, name: profile?.name ?? "", first: (profile?.name ?? "").split(" ")[0], color: profile?.color ?? "#c2643f", area: profile?.area, label: role === "organiser" ? tx("Organiser") : livesInDhafra(profile?.area) ? t("role.resident") : tx("Visitor"), own: true, role };
  }
  const u = userById(demoAccounts[role].userId)!;
  return { id: currentUserId(role, null), name: tv(u.name), first: tv(u.name).split(" ")[0], color: u.color, area: u.area, label: t(`role.${role}`), own: false, role };
}
