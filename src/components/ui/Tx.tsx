"use client";

import { tx } from "@/lib/i18n";

/** Translated text for components that may also be rendered from server code. */
export function Tx({ children }: { children: string }) {
  return <>{tx(children)}</>;
}
