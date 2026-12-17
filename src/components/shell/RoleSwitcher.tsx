"use client";

import { useMemo } from "react";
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
import { ROLE_LANDING } from "@/lib/session";
import { loadAccount } from "@/lib/account";


export function RoleSwitcher({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const role = useHayya((s) => s.role);
  const setRole = useHayya((s) => s.setRole);
  const accountId = useHayya((s) => s.accountId);
  const signInAccount = useHayya((s) => s.signInAccount);
  // the device's own account (read only once the switcher is open, in the browser)
  const own = useMemo(() => (open ? loadAccount() : null), [open]);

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
        {own && (
          <button
            type="button"
            onClick={() => {
              signInAccount(own);
              onClose();
              router.push("/");
              toast(tx("Signed in as {v0}", { v0: own.name }), tx("Your account"));
            }}
            className={cx(
              "flex items-center gap-3.5 rounded-2xl border p-3.5 text-start transition-all",
              accountId === own.id ? "border-terra-400 bg-terra-50/60 ring-4 ring-terra-100" : "border-line bg-white hover:border-line-strong",
            )}
          >
            <Avatar name={own.name} color={own.color} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">{tx("Your account")}</span>
              <span className="block text-[13px] text-ink-2">{own.name}</span>
            </span>
            {accountId === own.id && <Check className="h-5 w-5 text-terra-600" />}
          </button>
        )}
        {(Object.keys(demoAccounts) as Role[]).map((r) => {
          const acc = demoAccounts[r];
          const u = userById(acc.userId)!;
          const active = r === role && !accountId;
          return (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRole(r);
                onClose();
                router.push(ROLE_LANDING[r]);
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
