import type { NextRequest } from "next/server";
import { handle, json, readJson, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";

// Small interface choices kept with the account, so they follow the person to any device:
// which optional boxes they dismissed (e.g. the "Have an idea?" box on the organiser dashboard).

const KNOWN = ["organise-idea-box"];

export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const r = await one<{ ui_prefs: unknown }>(`select ui_prefs from hayya_accounts where id = $1`, [me.id]);
  const p = (typeof r?.ui_prefs === "string" ? JSON.parse(r.ui_prefs) : r?.ui_prefs) as { dismissed?: string[] } | null;
  return json({ dismissed: (p?.dismissed ?? []).filter((x) => KNOWN.includes(x)) });
});

/** { id, dismissed: boolean } — dismiss or restore one box. */
export const PUT = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await readJson(req);
  const id = String(b.id ?? "");
  if (!KNOWN.includes(id)) return json({ dismissed: [] }, 400);
  const r = await one<{ ui_prefs: unknown }>(`select ui_prefs from hayya_accounts where id = $1`, [me.id]);
  const p = ((typeof r?.ui_prefs === "string" ? JSON.parse(r.ui_prefs) : r?.ui_prefs) ?? {}) as { dismissed?: string[] };
  const set = new Set((p.dismissed ?? []).filter((x) => KNOWN.includes(x)));
  if (b.dismissed === false) set.delete(id);
  else set.add(id);
  await q(`update hayya_accounts set ui_prefs = $2::jsonb where id = $1`, [me.id, JSON.stringify({ ...p, dismissed: [...set] })]);
  return json({ dismissed: [...set] });
});
