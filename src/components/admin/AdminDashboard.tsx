"use client";

import { ModPage, useModMode } from "./kit";
import { ModOverview } from "./ModOverview";
import { DemoOverview } from "./DemoModeration";

/** The moderator's starting point. Signed-in moderators see the server; the demo moderator sees the demo world. */
export function AdminDashboard() {
  const mode = useModMode();
  return (
    <ModPage title="Moderation" description="What needs a decision, what's in progress, and what was decided.">
      {mode === "demo" ? <DemoOverview /> : <ModOverview />}
    </ModPage>
  );
}
