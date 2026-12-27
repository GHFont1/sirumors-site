// FrontierCode 2.0 Main. Consume the publisher's JSON, never execute page scripts.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const source = "https://cognition.com/frontiercode";
const bundled = new URL("../config/coding-runs.json", import.meta.url);
const read = path => JSON.parse(readFileSync(path, "utf8"));
const key = row => JSON.stringify([row.model, row.effort, row.harness]);
const named = s => typeof s === "string" && s.trim().length > 0;
const fraction = n => Number.isFinite(n) && n >= 0 && n <= 1;

// Anthropic's Dec 21, 2026 system card, §8.4, p. 223. Scope the qualification
// to this exact run so a later rerun cannot inherit it automatically.
// https://assets.claude.com/7996e9381a207d0a7254bfc3aa6d8a39cb4f5fa9.pdf#page=223
function qualification(row) {
  if (row.model === "Claude Opus 5.6" && row.harness === "Claude Code" &&
      row.effort === "max" && row.score === 56.04 && row.outputTokens === 269536) {
    row.note = "Anthropic reports 629 of 660 attempts graded across 129 of 132 tasks. The average cost may be understated.";
  }
  return row;
}

function validateRows(rows) {
  if (!Array.isArray(rows) || !rows.length) throw Error("No coding runs");
  const keys = new Set();
  let last = Infinity;
  for (const r of rows) {
    if (![r.model, r.harness, r.effort].every(named) || keys.has(key(r)) ||
        !Number.isFinite(r.score) || !Number.isFinite(r.passRate) ||
        r.score < 0 || r.passRate > 100 || r.score > r.passRate || r.score > last ||
        !Number.isSafeInteger(r.outputTokens) || r.outputTokens <= 0 ||
        !Number.isFinite(r.cost) || r.cost < 0 || (r.note != null && !named(r.note)))
      throw Error("Invalid, duplicate or out-of-order run: " + key(r));
    keys.add(key(r));
    last = r.score;
  }
  return keys;
}

export function parseFrontier(html) {
  if (!html.includes('"name":"FrontierCode 2.0 Leaderboard"')) throw Error("Review FrontierCode version");
  const chunks = [...html.matchAll(/<script\b[^>]*>self\.__next_f\.push\((\[1,.*?\])\)<\/script>/gs)];
  const records = chunks.map(m => JSON.parse(m[1])[1]).join("").split("\n");
  const line = records.find(r => r.includes('"id":"leaderboard"') && r.includes('"payload"'));
  if (!line) throw Error("Missing leaderboard");
  const p = JSON.parse(line.slice(line.indexOf("[")))[3]?.children?.[3]?.payload;
  if (p?.subsets?.main !== 132 || Object.keys(p.subsets).length !== 1)
    throw Error("Review FrontierCode Main task count or subsets");
  if (!Array.isArray(p.models) || new Set(p.models).size !== p.models.length ||
      p.models.length !== Object.keys(p.data).length) throw Error("Incomplete model set");
  const rows = p.models.flatMap(model => {
    const efforts = p.efforts[model];
    const runs = p.data[model];
    if (!Array.isArray(efforts) || !efforts.length || !runs || efforts.length !== Object.keys(runs).length)
      throw Error("Incomplete effort set for " + model);
    return efforts.map(effort => {
      const m = runs[effort]?.main;
      if (!m || !fraction(m.new_score) || !fraction(m.correct))
        throw Error("Missing or invalid Main score for " + model);
      // Composite score and functional pass rate are different publisher metrics.
      return qualification({ model, effort, harness: p.harness[model],
        score: +(m.new_score * 100).toFixed(2), passRate: +(m.correct * 100).toFixed(2),
        outputTokens: m.tokens, cost: m.cost });
    });
  }).sort((a,b) => b.score - a.score);
  validateRows(rows);
  return rows;
}

function check(snapshot, now, previous) {
  const at = Date.parse(snapshot.retrievedAt);
  if (snapshot.source !== source || !Number.isFinite(at) || at > now ||
      new Date(at).toISOString() !== snapshot.retrievedAt) throw Error("Invalid source or retrieval time");
  const keys = validateRows(snapshot.rows);
  if (previous) {
    if (at < Date.parse(previous.retrievedAt)) throw Error("Older FrontierCode snapshot");
    const missing = previous.rows.find(row => !keys.has(key(row)));
    if (missing) throw Error("Missing previous run: " + key(missing));
  }
  return snapshot;
}

export async function refresh(dir, request = fetch, now = Date.now()) {
  const path = join(dir, "coding-runs.json");
  const seed = check(read(bundled), now);
  let best = seed;
  if (existsSync(path)) {
    try {
      best = check(read(path), now, seed);
    } catch (e) { console.warn("[coding-runs] Ignoring invalid cache:", e.message); }
    if (best !== seed && best.retrievedAt.slice(0,10) === new Date(now).toISOString().slice(0,10))
      return best;
  }
  const prior = best;
  try {
    const r = await request(source, { signal: AbortSignal.timeout(25000),
      headers: { "user-agent": "SI Rumors (https://sirumors.com/)", "cache-control": "no-cache" } });
    if (!r.ok || (r.url && r.url !== source)) throw Error("Unexpected response: " + r.status);
    const rows = parseFrontier(await r.text());
    const date = Date.parse(r.headers.get("date"));
    const age = Number(r.headers.get("age") ?? 0);
    // A CDN can serve the same board for days. Allow unchanged rows, but don't
    // replace a newer board with different data from an older cached response.
    if (JSON.stringify(rows) !== JSON.stringify(prior.rows) &&
        (!Number.isFinite(date) || !Number.isFinite(age) || age < 0 ||
          date - age * 1000 < Date.parse(prior.retrievedAt) - 1000))
      throw Error("Stale or undated leaderboard response");
    best = check({ source, retrievedAt: new Date(now).toISOString(), rows }, now, prior);
  } catch (e) {
    console.warn("[coding-runs]", e.message, "Keeping", prior.retrievedAt);
    if (prior !== seed) return prior;
  }
  mkdirSync(dir, { recursive: true });
  const temp = path + "." + process.pid + ".tmp";
  writeFileSync(temp, JSON.stringify(best, null, 2) + "\n");
  renameSync(temp, path);
  return best;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const flag = process.argv.indexOf("--data");
  const snapshot = await refresh(flag < 0 ? "data" : process.argv[flag + 1]);
  console.log("[coding-runs]", snapshot.rows.length, "runs from", snapshot.retrievedAt);
}
