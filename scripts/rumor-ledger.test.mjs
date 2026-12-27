import test from "node:test";
import assert from "node:assert/strict";
import { updateLedger } from "./rumor-ledger.mjs";

const at = "2026-12-27T01:00:00Z";
const pages = ["s-a","s-b","r-result"].map(id => ({id, ours:true, kind:id.startsWith("s-") ? "rumor" : "release", body:["Published copy"], outlets:["Undated"]}));
const raw = [
  {id:"a", source:"Later outlet", publishedAt:"2026-12-25T03:00:00Z", url:"https://later.invalid/1", cluster:[{source:"First outlet",url:"https://early.invalid/0"}]},
  {id:"b", source:"First outlet", publishedAt:"2026-12-24T03:00:00Z", url:"https://early.invalid/0"},
];
const data = {at, raw, pages, rumors:[raw[0]], reviews:[]};
const review = {id:"s-a", reviewed:"2026-12-25", status:"partial", claim:"The lab will launch this model.", note:"The name matched.", evidence:[{id:"r-result",label:"Release"}]};

test("publication order uses dated source records before undated names and preserves no outbound links", () => {
  const ledger = updateLedger(data);
  const a = ledger.records["s-a"];
  assert.deepEqual(a.sources.map(s => s.name), ["First outlet","Later outlet","Undated"]);
  assert.ok(!JSON.stringify(ledger).includes("https:"));
  assert.deepEqual(a.revisions, []);
});

test("rolling a feed forward cannot erase previously captured sources, outcomes or tracking dates", () => {
  const first = updateLedger({...data, reviews:[review]});
  assert.deepEqual(updateLedger({...data, reviews:[review], prior:first}), first);
  assert.deepEqual(updateLedger({...data, at:"2027-01-30T00:00:00Z", raw:[], rumors:[], pages:[], prior:first}),first);
});

test("corrections are appended, edits cannot rewrite an earlier decision", () => {
  const first = updateLedger({...data, reviews:[review]});
  const change = {...review, status:"confirmed", correction:"Additional evidence", note:"Verified launch."};
  assert.throws(() => updateLedger({...data, prior:first, reviews:[change]}),/dated correction/);
  const next = updateLedger({...data, prior:first, reviews:[review,{...change, reviewed:"2026-12-26"}]});
  assert.deepEqual(next.records["s-a"].revisions.map(r=>r.status),["partial","confirmed"]);
});

test("no settlement by source volume, title overlap, future or unavailable evidence", () => {
  for (const incomplete of [{...review, reviewed:"2027-01-01"}, {...review, evidence:[{id:"s-missing",label:"N/A"}]}]) {
    const ledger = updateLedger({...data, reviews:[incomplete], rumors:[{...raw[0],status:"confirmed",confidence:100}]});
    assert.deepEqual(ledger.records["s-a"].revisions,[]);
  }
  assert.throws(() => updateLedger({...data, reviews:[{...review,status:"incorrect",evidence:[{id:"s-a",label:"Original"}]}]}),/follow-up/);
  assert.throws(() => updateLedger({...data, reviews:[{...review,status:"confirmed",source:"Later outlet"}]}),/attribution/);
});

test("aliases share dated findings while a damaged prior file fails closed", () => {
  const ledger = updateLedger({...data, reviews:[{...review, also:["s-b"]}]});
  assert.deepEqual(ledger.records["s-a"].revisions,ledger.records["s-b"].revisions);
  assert.throws(()=>updateLedger({...data, prior:{version:1}}), /Invalid prior/);
});
