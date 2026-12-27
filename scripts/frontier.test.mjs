// node --test scripts/frontier.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { frontierList, frontierResults } from "./frontier.mjs";

const row = (model_name, rating, category = "overall") => ({ model_name, organization: "lab", license: "Proprietary", rating, vote_count: 1000, category });
// 25 filler models per board so the zero point (20th place) is realistic.
const filler = (hi, step, cat) => Array.from({ length: 25 }, (_, i) => row(`Filler ${i + 1}`, hi - step * (i + 1), cat));
const cache = () => ({
  text: [row("Worker (Max)", 1400), row("Chatter", 1560), row("Old Worker", 1300), ...filler(1550, 3, "overall"),
    row("Worker (Max)", 1400, "hard_prompts"), row("Chatter", 1560, "hard_prompts"), ...filler(1550, 3, "hard_prompts")],
  webdev: [row("Worker (xHigh)", 1822), row("Worker (High)", 1700), row("Old Worker", 1764), row("New Worker", 1759), row("Chatter", 1500), ...filler(1760, 6, "overall")],
  agent: [row("Worker (Max)", 27.4), row("Old Worker", 14.6), row("New Worker", 13.9), row("Chatter", 3), ...filler(14, 0.4, "overall")],
});

test("the model that leads coding and agents is #1, whatever its chat placing", () => {
  const list = frontierList(cache());
  assert.equal(list[0].model, "Worker");
  assert.equal(list[0].score, 100);
  assert.ok(list[0].boards.overall.pos > 20, "its low chat placing is still recorded for display");
});

test("a chat leader that is weak at coding and agents does not top the list", () => {
  const list = frontierList(cache());
  const chatter = list.find((m) => m.model === "Chatter");
  assert.equal(chatter.boards.overall.pos, 1);
  assert.ok(chatter.rank > 5 && chatter.score < 0);
});

test("a chat placing never changes the score, inside or outside any cutoff", () => {
  const a = frontierList(cache());
  const c = cache();
  c.text = c.text.map((r) => (r.model_name === "Old Worker" ? { ...r, rating: 1559 } : r));
  const b = frontierList(c);
  const s = (l) => l.find((m) => m.model === "Old Worker").score;
  assert.equal(s(a), s(b));
});

test("a near-tie in rating is a near-tie in score", () => {
  const list = frontierList(cache());
  const a = list.find((m) => m.model === "Old Worker"), b = list.find((m) => m.model === "New Worker");
  assert.ok(a.score > b.score && a.score - b.score < 4, `gap ${a.score - b.score}`);
});

test("variants collapse to the best one and a model must be on both scored boards", () => {
  const c = cache();
  c.agent = c.agent.filter((r) => r.model_name !== "Chatter");
  const list = frontierList(c);
  assert.equal(list.filter((m) => m.model === "Worker").length, 1);
  assert.equal(list.find((m) => m.model === "Worker").boards.coding.rating, 1822);
  assert.equal(list.find((m) => m.model === "Chatter"), undefined);
});

test("retain the best tested setting, sample, bounds and exact calculation inputs", () => {
  const c = cache();
  Object.assign(c.webdev[0], {rating_lower: 1810, rating_upper: 1840});
  Object.assign(c.agent[0], {vote_count: 4321, score_ci_lower: .25, score_ci_upper: .30});
  const {ranked, scales} = frontierResults(c);
  const {coding, agent, overall} = ranked[0].boards;
  assert.equal(coding.raw, "Worker (xHigh)");
  assert.deepEqual([coding.lower, coding.upper], [1810, 1840]);
  assert.equal(agent.raw, "Worker (Max)");
  assert.deepEqual([agent.lower, agent.upper, agent.votes], [25, 30, 4321]);
  assert.equal(overall.points, undefined);
  assert.equal(scales.coding.zeroPosition, 20);
  for (const m of ranked) {
    const points = ["coding", "agent"].map(id => {
      const {top, zero} = scales[id];
      return Math.max(-50, 100 * (m.boards[id].value - zero) / (top - zero));
    });
    assert.equal(Math.round(5 * (points[0] + points[1])) / 10, m.score);
  }
});

test("keep a lone agent result outside the top eight without assigning a combined rank", () => {
  const c = cache();
  c.agent.push(row("New arrival (High)", 5.7));
  const {ranked, partial} = frontierResults(c);
  const arrival = partial.find(m => m.model === "New Arrival");
  assert.equal(ranked.some(m => m.model === "New Arrival"), false);
  assert.equal(arrival.rank, undefined);
  assert.ok(arrival.boards.agent.pos > 8);
  assert.equal(arrival.boards.coding, undefined);
});
