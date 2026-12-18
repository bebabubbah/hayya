"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, useAccount } from "@/lib/platform";
import type { BusinessProfile, BusinessStatus, ChecklistItem, Verification } from "@/lib/business";
import type { PlatformProduct } from "@/lib/platformData";

export interface MyBusiness {
  business: {
    id: string;
    status: BusinessStatus;
    profile: BusinessProfile;
    verification: Verification;
    history: { at: string; by: "business" | "admin"; status: BusinessStatus; note?: string }[];
    submittedAt: string | null;
    approvedAt: string | null;
    updatedAt: string;
  };
  products: PlatformProduct[];
  checklist: ChecklistItem[];
  blockers: string[];
}

/** The signed-in business's application, products and checklist, from the server. */
export function useMyBusiness() {
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const load = useAccount((s) => s.load);
  const [data, setData] = useState<MyBusiness | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(async () => {
    try {
      setData(await api<MyBusiness>("/api/business/me"));
      setError(null);
    } catch (e) {
      setError(e as ApiError);
    }
  }, []);

  const isBusiness = account?.kind === "business";
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isBusiness) void reload();
  }, [isBusiness, reload]);

  return { account, accountStatus: status, isBusiness, data, error, reload, setData };
}
