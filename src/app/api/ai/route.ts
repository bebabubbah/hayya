import { NextResponse } from "next/server";
import { z } from "zod";
import { generatePlan, interpretQuery, sellerCopy, type CopyTask, type PlanInput } from "@/lib/ai/demo";
import { LIVE_MODEL, liveCopy, liveEnabled, liveIntent, livePlan } from "@/lib/ai/live";

// One endpoint for every AI task. Responds with { data, source, model?, note? }
// where source is "live" (a Claude call was made) or "demo" (local rules).

const Body = z.discriminatedUnion("task", [
  z.object({ task: z.literal("status") }),
  z.object({ task: z.literal("intent"), query: z.string().min(1).max(300), vocabulary: z.array(z.string()).max(200) }),
  z.object({ task: z.literal("plan"), input: z.record(z.string(), z.unknown()) }),
  z.object({
    task: z.literal("copy"),
    copyTask: z.enum(["description", "title", "translate", "promo", "faq"]),
    product: z.object({ name: z.string().max(120), description: z.string().max(2000), category: z.string(), price: z.number(), unit: z.string(), businessName: z.string(), area: z.string() }),
  }),
]);

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const live = liveEnabled();
  if (body.task === "status") return NextResponse.json({ live, model: live ? LIVE_MODEL : undefined });

  const demo = () => {
    switch (body.task) {
      case "intent":
        return interpretQuery(body.query);
      case "plan":
        return generatePlan(body.input as unknown as PlanInput);
      case "copy":
        return { text: sellerCopy(body.copyTask as CopyTask, body.product) };
    }
  };

  if (!live) {
    try {
      return NextResponse.json({ data: demo(), source: "demo" });
    } catch {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
  }

  try {
    switch (body.task) {
      case "intent": {
        const r = await liveIntent(body.query, body.vocabulary);
        return NextResponse.json({ data: { ...r, timeframe: r.timeframe === "any" ? undefined : r.timeframe }, source: "live", model: LIVE_MODEL });
      }
      case "plan": {
        // Budget lines and equipment checklist stay rule-based (deterministic
        // numbers); the model writes the narrative parts of the plan.
        const base = generatePlan(body.input as unknown as PlanInput);
        const text = await livePlan(body.input);
        return NextResponse.json({
          data: { ...base, ...text, timeline: text.timeline.map((t) => ({ ...t, done: false })), source: "live" },
          source: "live",
          model: LIVE_MODEL,
        });
      }
      case "copy":
        return NextResponse.json({ data: await liveCopy(body.copyTask, body.product), source: "live", model: LIVE_MODEL });
    }
  } catch (err) {
    console.error("[hayya ai] live call failed, using demo engine:", err instanceof Error ? err.message : err);
    return NextResponse.json({ data: demo(), source: "demo", note: "Live AI was unavailable, so the local demo engine answered." });
  }
}
