"use client";

import { resetAndResync } from "@/lib/sync/client";
import Link from "next/link";
import { LogOut, RefreshCcw, Repeat2, Compass } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useHayya } from "@/store/useHayya";
import { toast } from "@/components/ui/Toast";
import { startTour } from "./Tour";
import { navFor, workspaceNav } from "./nav";
import { InstallApp } from "./InstallApp";
import { LangSwitch } from "./LangSwitch";
import { tx, useT } from "@/lib/i18n";

export function MobileMenu({ open, onClose, onSwitchRole, onSignOut }: { open: boolean; onClose: () => void; onSwitchRole: () => void; onSignOut: () => void }) {
  const role = useHayya((s) => s.role);
  const { t } = useT();
  const ws = workspaceNav[role];
  const { primary, more } = navFor(role);
  const items = ws ? [...primary, ...more, ws] : [...primary, ...more];
  return (
    <Modal open={open} onClose={onClose} title={t("common.menu")} size="sm">
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} onClick={onClose} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-[14px] font-semibold text-ink hover:border-line-strong">
              <Icon className="h-5 w-5 text-terra-500" />
              {t(item.k)}
            </Link>
          );
        })}
      </div>
      <div className="mt-4 grid gap-2">
        <button type="button" onClick={onSwitchRole} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-ink text-[14px] font-semibold text-ivory">
          <Repeat2 className="h-4 w-4" /> {t("shell.switchDemoRole")}
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            setTimeout(startTour, 200);
          }}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white text-[14px] font-semibold text-ink"
        >
          <Compass className="h-4 w-4" /> {tx("Take the tour")}
        </button>
        <button type="button" onClick={onSignOut} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white text-[14px] font-semibold text-ink">
          <LogOut className="h-4 w-4" /> {tx("Sign out")}
        </button>
        <button
          type="button"
          onClick={() => {
            void resetAndResync();
            onClose();
            toast(t("shell.resetDone"), t("shell.resetBody"), "info");
          }}
          className="flex h-10 items-center justify-center gap-1.5 text-[13px] font-medium text-ink-3"
        >
          <RefreshCcw className="h-3.5 w-3.5" /> {t("shell.reset")}
        </button>
        <LangSwitch className="h-11 justify-center" />
        <InstallApp />
        <Link href="/about" onClick={onClose} className="py-1 text-center text-[13px] font-semibold text-ink-2">
          {tx("How Hayya could run")}
        </Link>
      </div>
    </Modal>
  );
}
