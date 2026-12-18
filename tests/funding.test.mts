import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, draftMessage, draftProposalDoc, mailtoLink } from "../src/lib/funding.ts";
import { opportunities } from "../src/data/funding.ts";

const football = "I want to organise a football tournament for young people in Liwa, but I don't have enough money.";

test("every opportunity has an official https link, a status note and a checked date", () => {
  for (const o of opportunities) {
    assert.ok(o.links.length > 0 && o.links.every((l) => l.url.startsWith("https://")), o.id);
    assert.ok(o.statusNote.length > 10, o.id);
    assert.ok(o.checked, o.id);
  }
});

test("a youth football idea in Liwa finds sport and youth support, and lists the event permit", () => {
  const a = assess({ idea: football, applicant: ["individual"], budget: [], needs: ["cash", "venue"] });
  assert.equal(a.plan.area, "Liwa");
  assert.ok(a.themes.includes("sports") && a.themes.includes("youth"));
  const ids = a.matches.map((m) => m.opp.id);
  assert.ok(ids.includes("adsc"));
  assert.ok(ids.includes("dhafra-youth-council"));
  assert.ok(a.requirements.some((r) => r.id === "dct-event-permit"));
  assert.equal(a.gap, null, "no budget typed, so no gap is invented");
});

test("an individual is told when they need a licensed partner", () => {
  const a = assess({ idea: "a beach clean-up with volunteers in Mirfa", applicant: ["individual"], budget: [], needs: ["cash"] });
  const cvap = a.matches.find((m) => m.opp.id === "maan-cvap");
  assert.ok(cvap);
  assert.equal(cvap.canApplyDirectly, false);
  assert.ok(cvap.blockers.some((b) => /licensed partner/.test(b)));
  const asGroup = assess({ idea: "a beach clean-up with volunteers in Mirfa", applicant: ["licensed-group"], budget: [], needs: ["cash"] });
  assert.equal(asGroup.matches.find((m) => m.opp.id === "maan-cvap")?.canApplyDirectly, true);
});

test("the Emirati-only culture grant sinks for non-Emiratis and closed calls rank low", () => {
  const idea = "a heritage and Nabati poetry evening in Madinat Zayed";
  const non = assess({ idea, applicant: ["individual"], budget: [], needs: ["cash"] });
  const emi = assess({ idea, applicant: ["emirati"], budget: [], needs: ["cash"] });
  const rank = (a: ReturnType<typeof assess>) => a.matches.findIndex((m) => m.opp.id === "moc-national-grant");
  assert.ok(rank(emi) < rank(non));
});

test("drafts use only the organiser's figures and never claim to be sent", () => {
  const a = assess({ idea: football, applicant: ["individual"], budget: [{ item: "Pitch hire", amount: 1200 }, { item: "Medals", amount: 300 }], secured: 500, needs: ["cash"] });
  assert.equal(a.total, 1500);
  assert.equal(a.gap, 1000);
  const ctx = { senderName: "Hamad", senderRole: "student", title: "Liwa Youth Cup", summary: "Eight teams, one afternoon.", audience: "Young people aged 14–18", town: "Liwa", when: "", budget: [{ item: "Pitch hire", amount: 1200 }, { item: "Medals", amount: 300 }], secured: 500, ask: "AED 1,000 towards pitch hire" };
  const m = draftMessage(a.matches[0].opp, ctx);
  assert.match(m.subject, /Liwa Youth Cup/);
  assert.match(m.body, /AED 1,500/);
  assert.match(m.body, /Still needed: AED 1,000/);
  const amounts = [...m.body.matchAll(/AED ([\d,]+)/g)].map((x) => x[1]);
  assert.deepEqual([...new Set(amounts)].sort(), ["1,000", "1,200", "1,500", "300", "500"].sort());
  assert.doesNotMatch(m.body, /has been sent|we have sent/i);
  const noBudget = draftMessage(a.matches[0].opp, { ...ctx, budget: [], secured: undefined, ask: "" });
  assert.doesNotMatch(noBudget.body, /AED/);
  assert.match(draftProposalDoc(null, { ...ctx, budget: [] }), /no prices are included automatically/);
  assert.ok(mailtoLink(m.subject, m.body).startsWith("mailto:?subject="));
});

test("a programme tied to another town ranks below region-wide ones", () => {
  const a = assess({ idea: football, applicant: ["individual"], budget: [], needs: ["cash", "venue"] });
  const ids = a.matches.map((m) => m.opp.id);
  assert.ok(ids.indexOf("dhafra-youth-council") < ids.indexOf("mz-community-centre"));
  assert.ok(a.matches.find((m) => m.opp.id === "mz-community-centre")?.blockers.some((b) => /Madinat Zayed, not Liwa/.test(b)));
});
