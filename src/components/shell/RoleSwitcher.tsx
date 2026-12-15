"use client";

import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/primitives";
import { DemoTag } from "@/components/ui/trust";
import { toast } from "@/components/ui/Toast";
import { useHayya } from "@/store/useHayya";
import { demoAccounts, userById } from "@/data/users";
import type { Role } from "@/lib/types";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

const landing: Record<Role, string> = {
  member: "/",
  organiser: "/organise",
  business: "/business",
  admin: "/admin",
};

export function RoleSwitcher({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const setRole = useHayya((s) => s.setRole);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-baseline gap-2">
          {tx("Switch role")} <DemoTag />
        </span>
      }
      size="md"
    >
      <div className="grid gap-2.5">
        {(Object.keys(demoAccounts) as Role[]).map((r) => {
          const acc = demoAccounts[r];
          const u = userById(acc.userId)!;
          const active = r === role;
          return (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRole(r);
                onClose();
                router.push(landing[r]);
                toast(tx("Now viewing as {v0}", { v0: tx(u.name) }), tx(acc.label));
              }}
              className={cx(
                "flex items-center gap-3.5 rounded-2xl border p-3.5 text-start transition-all",
                active ? "border-terra-400 bg-terra-50/60 ring-4 ring-terra-100" : "border-line bg-white hover:border-line-strong",
              )}
            >
              <Avatar name={u.name} color={u.color} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ink">{tx(acc.label)}</span>
                <span className="block text-[13px] text-ink-2">{tx(u.name)}</span>
              </span>
              {active && <Check className="h-5 w-5 text-terra-600" />}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
