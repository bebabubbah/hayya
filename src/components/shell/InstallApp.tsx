"use client";

import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Registers the service worker (production only). */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

/** "Install app" button: uses the browser's install prompt, or shows iPhone instructions. Hidden once installed. */
export function InstallApp({ className }: { className?: string }) {
  const [deferred, setDeferred] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    // Reading browser-only facts after mount keeps server and client HTML identical.
    queueMicrotask(() => {
      setInstalled(standalone);
      setIos(isIos);
    });
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (deferred) {
            await deferred.prompt();
            const { outcome } = await deferred.userChoice;
            if (outcome === "accepted") setInstalled(true);
            setDeferred(null);
          } else setHelp(true);
        }}
        className={cx("flex w-full items-center justify-center gap-2 rounded-xl bg-terra-500 px-3 py-2.5 text-[13.5px] font-semibold text-white hover:bg-terra-600", className)}
      >
        <Download className="h-4 w-4" /> {tx("Install the app")}
      </button>
      <Modal open={help} onClose={() => setHelp(false)} title={tx("Install Hayya")} size="sm">
        {ios ? (
          <ol className="space-y-3 text-[14.5px] text-ink-2">
            <li>
              {tx("1. Tap")} <Share className="mx-1 inline h-4 w-4 align-[-2px]" /> <b>{tx("Share")}</b> {tx("in Safari's toolbar.")}
            </li>
            <li>
              {tx("2. Choose")} <b>{tx("Add to Home Screen")}</b>.
            </li>
            <li>
              {tx("3. Tap")} <b>{tx("Add")}</b>.
            </li>
          </ol>
        ) : (
          <div className="space-y-4 text-[14.5px] text-ink-2">
            <div>
              <p className="font-semibold text-ink">{tx("Chrome or Edge (Mac, Windows, Android)")}</p>
              <p className="mt-1">
                {tx("Click the install icon")} <Download className="mx-1 inline h-4 w-4 align-[-2px]" /> {tx("at the right of the address bar. Or open the")} <b>⋮</b> {tx("menu →")} <b>{tx("Cast, save and share")}</b> → <b>{tx("Install page as app…")}</b> {tx("(on Android:")} <b>{tx("Add to Home screen")}</b>).
              </p>
            </div>
            <div>
              <p className="font-semibold text-ink">{tx("Safari on Mac")}</p>
              <p className="mt-1">
                <b>{tx("File")}</b> → <b>{tx("Add to Dock…")}</b>
              </p>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
