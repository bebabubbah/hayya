"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { newId } from "@/lib/ids";

// Funding requests the organiser drafted. They stay on this device: they can hold personal details
// and are never put in the shared database. Hayya never sends them; the organiser does.

export type DraftStatus = "Draft" | "Sent by me" | "Replied" | "Approved" | "Declined";
export const draftStatuses: DraftStatus[] = ["Draft", "Sent by me", "Replied", "Approved", "Declined"];

export interface FundingDraft {
  id: string;
  ownerId: string;
  oppId: string | null;
  orgName: string;
  title: string;
  kind: "message" | "proposal";
  subject: string;
  body: string;
  status: DraftStatus;
  createdAt: string;
  updatedAt: string;
}

interface FundingDraftsState {
  drafts: FundingDraft[];
  save: (d: Omit<FundingDraft, "id" | "createdAt" | "updatedAt" | "status"> & { id?: string; status?: DraftStatus }) => string;
  setStatus: (id: string, status: DraftStatus) => void;
  remove: (id: string) => void;
}

export const useFundingDrafts = create<FundingDraftsState>()(
  persist(
    (set, get) => ({
      drafts: [],
      save: (d) => {
        const at = new Date().toISOString();
        const existing = d.id ? get().drafts.find((x) => x.id === d.id) : undefined;
        const id = existing?.id ?? newId("fd");
        const rec: FundingDraft = { ...d, id, status: d.status ?? existing?.status ?? "Draft", createdAt: existing?.createdAt ?? at, updatedAt: at };
        set((s) => ({ drafts: [rec, ...s.drafts.filter((x) => x.id !== id)] }));
        return id;
      },
      setStatus: (id, status) => set((s) => ({ drafts: s.drafts.map((x) => (x.id === id ? { ...x, status, updatedAt: new Date().toISOString() } : x)) })),
      remove: (id) => set((s) => ({ drafts: s.drafts.filter((x) => x.id !== id) })),
    }),
    { name: "hayya-funding-v1", storage: createJSONStorage(() => localStorage), skipHydration: true },
  ),
);
