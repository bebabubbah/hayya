import { test } from "node:test";
import assert from "node:assert/strict";
import { draftProposal, ideaToPlan } from "../src/lib/ai/copilot.ts";

test("the co-pilot reads the example idea", () => {
  const p = ideaToPlan("I want to organise a traditional cooking workshop for university students in Madinat Zayed.");
  assert.equal(p.title, "Traditional Cooking Workshop");
  assert.equal(p.category, "Workshops");
  assert.equal(p.area, "Madinat Zayed");
  assert.equal(p.audience, "University students");
  assert.equal(p.format, "In person");
  assert.ok(p.risks.some((r) => /allerg/i.test(r)));
  assert.ok(p.collaborationNeeds.includes("Workshop hosts"));
  assert.ok(p.budgetCategories.some((b) => b.category === "Food and refreshments"));
});

test("the co-pilot never invents prices", () => {
  const p = ideaToPlan("host a stargazing night for families in Liwa");
  assert.ok(!/AED|\d+\s*dirham/i.test(JSON.stringify(p)));
  assert.equal(p.area, "Liwa");
  assert.ok(p.resources.some((r) => /telescope/i.test(r)));
});

test("unknown towns are left for the organiser to choose", () => {
  const p = ideaToPlan("a community gathering");
  assert.equal(p.area, null);
  assert.ok(p.assumptions[0].startsWith("No town"));
});

test("online ideas are marked online; school ideas mention consent", () => {
  const p = ideaToPlan("run an online coding class for school students");
  assert.equal(p.format, "Online");
  assert.ok(p.risks.some((r) => /guardian/i.test(r)));
});

test("proposal drafts use the real gap and requests, and mark attendance as the capacity", () => {
  const d = draftProposal({ title: "Night Souq", summary: "A market", audience: "Families", capacity: 200, organiserName: "Omar", gap: 1500, requests: [{ what: "PA system", preference: "In-kind", value: 400 }] });
  assert.equal(d.expectedAttendance, 200);
  assert.ok(d.requested.includes("1,500"));
  assert.equal(d.options[0].tier, "Main event supporter");
  assert.equal(d.options[1].value, 400);
  assert.ok(d.options[1].inKind);
});

test("a drafted proposal's purpose doesn't repeat the event summary", () => {
  const base = { title: "Cup", summary: "16 teams, one afternoon.", audience: "Young people", capacity: 100, organiserName: "Omar", gap: 0, requests: [] };
  const withDescription = draftProposal({ ...base, description: "A youth football day that gives teams from every town a floodlit final." });
  assert.equal(withDescription.purpose, "A youth football day that gives teams from every town a floodlit final.");
  const without = draftProposal(base);
  assert.notEqual(without.purpose, base.summary);
});

test("the co-pilot weighs every theme instead of taking the first word it knows", () => {
  const yoga = ideaToPlan("yoga on the beach in Mirfa");
  assert.equal(yoga.category, "Sports");
  assert.ok(!/clean/i.test(yoga.activities.join(" ")));
  assert.equal(ideaToPlan("a night market with food trucks").category, "Markets");
  assert.equal(ideaToPlan("art exhibition by local students").title, "Art Exhibition");
  assert.equal(ideaToPlan("a beach clean-up in Mirfa").category, "Volunteering");
});

test("the co-pilot understands Arabic ideas and town names", () => {
  const p = ideaToPlan("أمسية شعر نبطي وقهوة للشباب في ليوا");
  assert.equal(p.category, "Culture & heritage");
  assert.equal(p.area, "Liwa");
  assert.equal(p.audience, "Young people aged 16–30");
});
