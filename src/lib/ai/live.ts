import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

// Live AI via the Claude API. Only used on the server, only when credentials
// are configured. Callers fall back to the local demo engine on any failure.

export const LIVE_MODEL = process.env.HAYYA_AI_MODEL || "claude-opus-5-5";

export function liveEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) && process.env.HAYYA_AI_MODE !== "demo";
}

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

const SYSTEM = `You are the AI assistant inside Hayya, a community discovery and events platform piloting in Al Dhafra, Abu Dhabi (UAE).
You help young organisers and small local businesses. Be warm, concrete and practical; write in British English; respect Emirati culture.
Never invent official partnerships, government endorsements, permits granted or guaranteed income. Money figures are estimates.
Only reference businesses and venues that are given to you in the input.`;

async function structured<T extends z.ZodType>(schema: T, prompt: string): Promise<z.infer<T>> {
  const response = await getClient().messages.parse({
    model: LIVE_MODEL,
    max_tokens: 8000,
    system: SYSTEM,
    output_config: { effort: "low", format: zodOutputFormat(schema) },
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason === "refusal") throw new Error("Model declined the request");
  if (!response.parsed_output) throw new Error("No structured output returned");
  return response.parsed_output as z.infer<T>;
}

export const PlanTextSchema = z.object({
  overview: z.string(),
  audience: z.string(),
  venue: z.string(),
  schedule: z.array(z.object({ time: z.string(), title: z.string() })),
  promotion: z.array(z.string()),
  timeline: z.array(z.object({ when: z.string(), task: z.string() })),
  risks: z.array(z.string()),
});

export function livePlan(input: unknown) {
  return structured(
    PlanTextSchema,
    `Write an editable event plan for this organiser's event. Keep each list to 4–7 items, times as HH:MM (24h).\n\nEVENT INPUT (JSON):\n${JSON.stringify(input, null, 2)}`,
  );
}

export const CopySchema = z.object({ text: z.string() });

export function liveCopy(task: string, product: unknown) {
  const instructions: Record<string, string> = {
    description: "Write an appealing, honest product description (60–90 words) for this listing.",
    title: "Suggest one improved listing title (max 60 characters).",
    translate: "Translate the product name and description into natural Gulf-friendly Modern Standard Arabic.",
    promo: "Write a short promotional post (max 280 characters) for this product.",
    faq: "Write answers to three common customer questions as 'Q: … A: …' pairs separated by blank lines.",
  };
  return structured(CopySchema, `${instructions[task] ?? instructions.description}\n\nLISTING (JSON):\n${JSON.stringify(product, null, 2)}`);
}

export const IntentSchema = z.object({
  tags: z.array(z.string()),
  timeframe: z.enum(["tonight", "weekend", "week", "month", "any"]),
  family: z.boolean(),
  free: z.boolean(),
  homeBased: z.boolean(),
  wantsProducts: z.boolean(),
  summary: z.string(),
});

export function liveIntent(query: string, vocabulary: string[]) {
  return structured(
    IntentSchema,
    `Interpret this search on a local discovery app. Choose tags ONLY from this vocabulary: ${vocabulary.join(", ")}.
Write 'summary' as a short phrase starting with "Looking for".\n\nSEARCH: ${query}`,
  );
}
