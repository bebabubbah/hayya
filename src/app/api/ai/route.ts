import { NextResponse } from "next/server";
import { z } from "zod";
import { generatePlan, interpretQuery, sellerCopy, type CopyTask, type PlanInput } from "@/lib/ai/demo";

// One endpoint for the assistant's tasks. Everything is answered by local rules in this repo
// (src/lib/ai/demo.ts): no AI model, no API key, no paid service. Responds with { data, source: "demo" }.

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

  if (body.task === "status") return NextResponse.json({ live: false });

  try {
    switch (body.task) {
      case "intent":
        return NextResponse.json({ data: interpretQuery(body.query), source: "demo" });
      case "plan":
        return NextResponse.json({ data: generatePlan(body.input as unknown as PlanInput), source: "demo" });
      case "copy":
        return NextResponse.json({ data: { text: sellerCopy(body.copyTask as CopyTask, body.product) }, source: "demo" });
    }
  } catch {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
}
