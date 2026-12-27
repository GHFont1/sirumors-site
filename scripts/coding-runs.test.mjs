import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseFrontier, refresh, source } from "./coding-runs.mjs";

const seed = JSON.parse(readFileSync(new URL("../config/coding-runs.json",import.meta.url)));
const now = Date.parse(seed.retrievedAt) + 86400000;
const temp = t => {
  const dir = mkdtempSync(join(tmpdir(), "coding-runs-"));
  t.after(() => rmSync(dir, { recursive:true, force:true }));
  return dir;
};
const file = dir => join(dir, "coding-runs.json");
const saved = dir => JSON.parse(readFileSync(file(dir)));
const response = (html, time = now) => new Response(html, { headers:{date:new Date(time).toUTCString()} });

function page(rows, tweak = () => {}) {
  const p = {subsets:{main:132}, models:[], harness:{}, efforts:{}, data:{}};
  for (const r of rows) {
    if (!p.data[r.model]) {
      p.models.push(r.model);
      p.efforts[r.model] = [];
      p.harness[r.model] = r.harness;
      p.data[r.model] = {};
    }
    p.efforts[r.model].push(r.effort);
    p.data[r.model][r.effort] = {main:{
      new_score:r.score/100, correct:r.passRate/100, tokens:r.outputTokens, cost:r.cost
    }};
  }
  tweak(p);
  const record = '38:' + JSON.stringify(["$", "section", null, {
    id:"leaderboard", children:["$", "$L56", null, {payload:p}]
  }]) + "\n";
  const script = text => '<script>self.__next_f.push(' + JSON.stringify([1,text]) + ')</script>';
  return '{"name":"FrontierCode 2.0 Leaderboard"}' + script(record.slice(0,80)) + script(record.slice(80));
}

test("bundled 2.0 Main captures separate score, pass rate, output, cost and partial-run caveat", () => {
  assert.equal(seed.source,source);
  assert.ok(seed.rows.length >= 166);
  assert.ok(new Set(seed.rows.map(r=>r.model)).size >= 41);
  const rows = parseFrontier(page(seed.rows));
  const opus = rows.find(r=>r.model==="Claude Opus 5.6" && r.effort==="xhigh");
  assert.deepEqual(opus, { model:"Claude Opus 5.6", effort:"xhigh", harness:"Claude Code",
    score:57.6, passRate:62.27, outputTokens:60472, cost:3.116 });
  assert.match(rows.find(r=>r.model==="Claude Opus 5.6" && r.effort==="max").note, /629 of 660/);
  assert.equal(rows.at(-1).score,0);
  assert.ok(rows.every((r,i)=>!i || r.score<=rows[i-1].score));
});

test("rejects changed suite, missing entries, malformed scores and unknown usage", () => {
  const sample = seed.rows.slice(0,2);
  assert.throws(()=>parseFrontier(page(sample).replace("2.0","2.1")),/version/);
  assert.throws(()=>parseFrontier(page(sample,p=>p.subsets.main=133)),/task count/);
  assert.throws(()=>parseFrontier(page(sample,p=>p.models.pop())),/model set/);
  assert.throws(()=>parseFrontier(page(sample,p=>p.efforts[sample[0].model].pop())),/effort set/);
  for (const invalid of [{score:120},{passRate:null,score:10},{cost:-1},{outputTokens:null},{outputTokens:1.5},{harness:""}])
    assert.throws(()=>parseFrontier(page([{...sample[0],...invalid}])));
});

test("first outage uses bundled provenance and can recover from corrupt disk data",async t=>{
  const dir=temp(t);
  for (const corrupt of [false,true]) {
    if (corrupt) writeFileSync(file(dir), "{");
    await refresh(dir, async()=>new Response("",{status:503}), now);
    assert.deepEqual(saved(dir),seed);
  }
});

test("new complete snapshot persists, refreshes daily, preserves prior records on stale or partial reads",async t=>{
  const dir=temp(t);
  const rows=[...seed.rows,{...seed.rows[0],model:"New model"}];
  const updated=await refresh(dir, async()=>response(page(rows)),now);
  assert.equal(updated.rows.length,rows.length);
  assert.equal(updated.retrievedAt,new Date(now).toISOString());
  let calls=0;
  await refresh(dir, async()=>{calls++; return response(page(rows))},now);
  assert.equal(calls,0);
  const next=now+86400000;
  for (const fake of [
    ()=>response(page(seed.rows),next),
    ()=>response(page([{...rows[0],cost:1},...rows.slice(1)]),now-3600000),
    ()=>new Response("unexpected page"),
    ()=>{throw Error("offline")}
  ]) {
    await refresh(dir,fake,next);
    assert.deepEqual(saved(dir),updated);
  }
});
