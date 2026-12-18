"use client";

// The browser side of Hayya's accounts and platform data (businesses, products, sightings, uploads).
// The server decides everything: who is signed in, what they may change and what is public. This file only
// calls it and keeps the signed-in account in memory for the screens.

import { create } from "zustand";
import { tx } from "./i18n";

export type AccountKind = "resident" | "business" | "organiser";

export interface PlatformAccount {
  id: string;
  email: string;
  kind: AccountKind;
  name: string;
  emirate: string | null;
  area: string | null;
  isAdmin: boolean;
  /** Their organiser application status; only "approved" makes them an organiser. */
  organiserStatus?: string | null;
  isOrganiser?: boolean;
  joined?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Record<string, string> = {},
    public blockers: string[] = [],
  ) {
    // Server and client messages are written in English; show them in the reader's language.
    super(tx(message));
  }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      headers: init.body !== undefined ? { "content-type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("You seem to be offline. Check your connection and try again.", 0);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new ApiError((data.error as string) ?? "Something went wrong.", res.status, (data.errors as Record<string, string>) ?? {}, (data.blockers as string[]) ?? []);
  return data as T;
}

interface AccountState {
  status: "idle" | "loading" | "ready";
  /** false when the server has no database (accounts can't be used, demo mode only) */
  available: boolean;
  account: PlatformAccount | null;
  load: (force?: boolean) => Promise<PlatformAccount | null>;
  set: (a: PlatformAccount | null) => void;
  signOut: () => Promise<void>;
}

export const useAccount = create<AccountState>()((set, get) => ({
  status: "idle",
  available: true,
  account: null,
  load: async (force = false) => {
    if (!force && get().status !== "idle") return get().account;
    set({ status: "loading" });
    try {
      const r = await api<{ account: PlatformAccount | null; available: boolean }>("/api/auth/me");
      set({ status: "ready", account: r.account, available: r.available });
      return r.account;
    } catch {
      set({ status: "ready", account: null });
      return null;
    }
  },
  set: (account) => set({ account, status: "ready" }),
  signOut: async () => {
    await api("/api/auth/signout", { method: "POST" }).catch(() => {});
    set({ account: null, status: "ready" });
  },
}));

// ── Uploads ─────────────────────────────────────────────

/** Resize a photo on the device (longest side `max` px, JPEG) so uploads stay small. */
export async function resizeImage(file: File, max = 1600, quality = 0.82): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    let scale = Math.min(1, max / Math.max(img.width, img.height));
    let out = "";
    for (let attempt = 0; attempt < 4; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      out = canvas.toDataURL("image/jpeg", quality);
      if (out.length * 0.75 < 1_400_000) break;
      scale *= 0.75;
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const readAsDataUrl = (file: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });

export type UploadPurpose = "logo" | "cover" | "product" | "sighting" | "licence";

/** Upload a picture (or, for a licence, a PDF) and get back its URL on Hayya. */
export async function upload(file: File, purpose: UploadPurpose): Promise<{ url: string; mime: string }> {
  const isPdf = file.type === "application/pdf";
  if (isPdf && purpose !== "licence") throw new ApiError("Choose an image (JPG, PNG or WebP).", 415);
  if (!isPdf && !file.type.startsWith("image/")) throw new ApiError(purpose === "licence" ? "Choose a PDF or an image of the licence." : "Choose an image (JPG, PNG or WebP).", 415);
  if (file.size > 15 * 1024 * 1024) throw new ApiError("That file is over 15 MB.", 413);
  if (isPdf && file.size > 3_000_000) throw new ApiError("That PDF is over 3 MB. Upload a photo of the licence instead.", 413);
  const data = isPdf ? await readAsDataUrl(file) : await resizeImage(file, purpose === "logo" ? 600 : 1600);
  const r = await api<{ url: string; mime: string }>("/api/files", { body: { purpose, data, name: file.name } });
  return r;
}
