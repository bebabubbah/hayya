"use client";

import { Repeat2 } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import type { Role } from "@/lib/types";
import { demoAccounts, userById } from "@/data/users";
import { tx } from "@/lib/i18n";

/** Friendly prompt shown when a page is meant for a different demo role. */
export function RoleHint({ role, message }: { role: Role; message: string }) {
  const current = useHayya((s) => s.role);
  const setRole = useHayya((s) => s.setRole);
  if (current === role) return null;
  const u = userById(demoAccounts[role].userId)!;
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-terra-100 bg-terra-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[14px] text-ink">{tx(message)}</p>
      <Button
        size="sm"
        variant="dark"
        icon={<Repeat2 className="h-4 w-4" />}
        onClick={() => {
          setRole(role);
          toast(tx("Now viewing as {v0}", { v0: tx(u.name) }), tx(demoAccounts[role].label));
        }}
      >
        {tx("Switch to")} {tx(u.name).split(" ")[0]} ({tx(demoAccounts[role].label)})
      </Button>
    </div>
  );
}
