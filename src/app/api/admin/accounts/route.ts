import type { NextRequest } from "next/server";
import { handle, json, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";

/** Find accounts by name or id, to add someone to a conversation or contact an organiser. No emails returned. */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const s = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 60);
  const ids = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter((x) => /^u-[0-9a-f-]{36}$/.test(x)).slice(0, 50);
  if (!s && !ids.length) return json({ accounts: [] });
  const rows = ids.length
    ? await q(`select a.id, a.name, a.kind, a.emirate, a.area, o.status as org from hayya_accounts a left join hayya_organiser_apps o on o.account_id = a.id where a.id = any($1::text[])`, [ids])
    : await q(`select a.id, a.name, a.kind, a.emirate, a.area, o.status as org from hayya_accounts a left join hayya_organiser_apps o on o.account_id = a.id where a.name ilike $1 or a.id = $2 order by a.name limit 20`, [`%${s.replace(/[%_]/g, "")}%`, s]);
  return json({ accounts: rows.map((r) => ({ id: r.id, name: r.name, kind: r.kind, organiser: r.org === "approved", area: r.area, emirate: r.emirate })) });
});
