import type { NextRequest } from "next/server";
import { handle, json, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { parseApp } from "@/lib/server/organisers";

/** Organiser applications for moderators: everything except drafts, newest activity first. */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const rows = await q(`select o.*, a.name as account_name from hayya_organiser_apps o join hayya_accounts a on a.id = o.account_id where o.status <> 'draft' order by o.updated_at desc limit 300`);
  return json({
    applications: rows.map((r) => {
      const a = parseApp(r);
      return { id: a.id, status: a.status, name: a.data.publicName, accountName: r.account_name, emirate: a.data.emirate, area: a.data.area, eventTypes: a.data.eventTypes, submittedAt: a.submitted_at ? new Date(a.submitted_at).toISOString() : null, updatedAt: new Date(a.updated_at).toISOString() };
    }),
  });
});
