"use client";

import type { AISource } from "@/lib/types";

export interface AIResponse<T> {
  data: T;
  source: AISource;
  model?: string;
  note?: string;
}

/**
 * Calls the server AI route. If the server can't be reached (e.g. a static
 * export), runs the provided local fallback and labels the result "demo".
 */
export async function callAI<T>(body: Record<string, unknown>, fallback: () => T): Promise<AIResponse<T>> {
  try {
    const res = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`AI route ${res.status}`);
    return (await res.json()) as AIResponse<T>;
  } catch {
    return { data: fallback(), source: "demo", note: "AI service unreachable — local demo engine used." };
  }
}

let statusPromise: Promise<{ live: boolean; model?: string }> | null = null;
export function aiStatus() {
  statusPromise ??= fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task: "status" }) })
    .then((r) => r.json())
    .catch(() => ({ live: false }));
  return statusPromise;
}
