import type { NextRequest } from "next/server";
import { currentAccount, handle, json, publicMe } from "@/lib/server/auth";
import { dbReady } from "@/lib/server/db";

export const GET = handle(async (req: NextRequest) => {
  if (!dbReady()) return json({ account: null, available: false });
  const me = await currentAccount(req);
  return json({ account: me ? publicMe(me) : null, available: true });
});
