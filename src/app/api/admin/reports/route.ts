import type { NextRequest } from "next/server";
import { handle, json, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";

/** Reports that aren't about a chat (ideas, people), newest first. */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const rows = await q(
    `select r.*, a.name as reporter, i.title as idea_title, u.name as user_name
     from hayya_reports r left join hayya_accounts a on a.id = r.reporter_id
     left join hayya_ideas i on r.target_type = 'idea' and i.id = r.target_id
     left join hayya_accounts u on r.target_type = 'user' and u.id = r.target_id
     where r.conv_id is null order by (r.status = 'open') desc, r.created_at desc limit 200`,
  );
  return json({
    reports: rows.map((r) => ({
      id: r.id,
      targetType: r.target_type,
      targetId: r.target_id,
      label: (r.idea_title as string) ?? (r.user_name as string) ?? r.target_id,
      reason: r.reason,
      reporter: r.reporter ?? "A member",
      status: r.status,
      resolution: r.resolution,
      at: new Date(r.created_at as string).toISOString(),
    })),
  });
});
