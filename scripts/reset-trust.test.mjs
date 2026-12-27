import test from "node:test";
import assert from "node:assert/strict";
import { classify, events, nextDeadline, pushTitle, scope } from "./resets-core.mjs";
import { releaseWindow } from "../src/lib/releaseWindow.mjs";

const plus = { id: "2136995950824673692", company: "openai", handle: "thsottiaux", at: "2026-12-27T01:21:52.000Z", text: "Plus reset got a bit stuck, but done now. Tomorrow there is another one to celebrate the holidays. Lands by 4pm PST." };
const reply = { ...plus, id: "2136995593327456383", at: "2026-12-27T01:20:27.000Z", text: "Was stuck, got through", curated: "regular" };

test("the explicit plan report replaces a weak quote, preserving one alert ID", () => {
  const list = events([plus,reply]);
  assert.equal(list.length,1);
  const [e] = list;
  assert.equal(e.id, "x-"+reply.id);
  assert.equal(e.date, plus.at);
  assert.equal(e.status,"done");
  assert.equal(e.audience,"ChatGPT Plus");
  assert.equal(e.quote,plus.text);
  assert.ok(e.correction);
  assert.equal(e.nextBy,"2026-12-28T00:00:00.000Z");
  assert.match(pushTitle({...plus,kind:"done"},"Codex"), /^ChatGPT Plus/);
  assert.doesNotMatch(pushTitle({...reply,kind:"done",banked:true},"Codex"), /your account/);
});
test("tomorrow follows the explicit UTC offset and never assumes an unstated zone", () => {
  const p = {...plus, at:"2026-06-27T01:00:00Z", text:"Second reset landing tomorrow by 12:30pm PDT"};
  assert.equal(nextDeadline(p),"2026-06-27T19:30:00.000Z");
  assert.equal(nextDeadline({...p,text:p.text.slice(0,-4)}),undefined);
  assert.equal(nextDeadline({...p,handle:"unverified"}),undefined);
});
test("omit routine FAQ mentions, retain subscriber scope, avoid universal wording", () => {
  const nous = {company:"nous",handle:"nousresearch",at:plus.at,id:"2136577944524915026", text:"We've reset weekly limits for all Nous Portal subscribers."};
  assert.equal(classify({...nous,id:"a",text:"When does my usage reset?"}),null);
  assert.equal(classify({...nous,id:"2115131295319662938"}),null);
  const [e]=events([nous]);
  assert.equal(e.product,"Nous Portal");
  assert.equal(e.audience,"Nous Portal subscribers");
  assert.match(e.title,/weekly limits/);
  assert.ok(e.correction);
  const generic = {...nous,company:"anthropic",id:"c",text:"We've reset usage limits."};
  assert.equal(scope(generic),undefined);
  assert.doesNotMatch(events([generic])[0].title,/all users/);
});
test("the reported completion is preferred over a longer announcement", () => {
  const [result]=events([{...plus,id:"1",text:"Reset landing tomorrow by 4pm PST. More details soon."},{...reply,id:"2",at:"2026-12-27T04:00:00.000Z",text:"Reset just dropped."}]);
  assert.equal(result.quote,"Reset just dropped.");
  assert.equal(result.id,"x-1");
});
test("retire past dates across all feeds and require three distinct prior intervals", () => {
  const rows=["01","02","02","04","08"].map(day=>({date:"2026-01-"+day}));
  const now=Date.parse("2026-01-10T23:59:59.999Z");
  const active=releaseWindow(rows,now);
  assert.equal(active.expectedNext,"2026-01-10");
  assert.equal(active.gapCount,3);
  assert.equal(active.windowStart,"2026-01-09");
  assert.equal(active.windowEnd,"2026-01-12");
  assert.equal(releaseWindow(rows,now+1).expectedNext,null);
  assert.equal(releaseWindow(rows,now+1).expiredEstimate,"2026-01-10");
  assert.equal(releaseWindow(rows,now,true).expectedNext,null);
  assert.equal(releaseWindow(rows.slice(0,4),now-864000000).expectedNext,null);
});

import { reviewedSource, withHistory } from "./reset-history.mjs";
test("verified history keeps products separate, two same-day grants, no duplicate followups",()=>{
 const rows=withHistory([]);
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 assert.ok(rows.every((r,i)=>!i||r.date<=rows[i-1].date));
 assert.equal(rows.filter(r=>r.company==="google"&&r.product.includes("Antigravity")&&r.date.startsWith("2026-05-22")).length,2);
 assert.ok(rows.filter(r=>r.company==="google").length>=20);
 assert.ok(rows.filter(r=>r.company==="anthropic"&&r.banked).length>=4);
 assert.match(rows.find(r=>r.id==="claude-holiday-2026").detail,/Expired/);
 assert.ok(reviewedSource({id:"2136144788642513305"}));
 assert.ok(reviewedSource({id:"2064467657483829441"}));
 assert.ok(reviewedSource({id:"2064464557951852643"}));
});
test("automatic, saved, future and combined grants stay distinct",()=>{
 const event=(text,props={})=>events([{...plus,id:"1",text,...props}])[0];
 assert.equal(event("This is a hard reset because users had stacked banked resets.",{curated:"regular"}).banked,false);
 assert.equal(event("A full reset and one into the reset bank",{curated:"regular"}).alsoBanked,true);
 assert.equal(event("We've reset 5-hour and weekly rate limits for all users.",{company:"anthropic"}).banked,false);
 assert.equal(event("We've given subscribers a reset. Use it anytime.",{company:"anthropic"}).banked,true);
 assert.equal(event("Resetting Gemini quota on Antigravity",{company:"google"}).product,"Gemini in Antigravity");
 assert.equal(event("When do Gemini quotas reset?",{company:"google"}),undefined);
 assert.equal(event("Shhhhhh",{curated:"banked",id:"2105120226027450685"}),undefined);
});

import { discover } from "./reset-discovery.mjs";
test("a missing profile can recover from a verified post, never from an index alone",async()=>{
 const id="2136233307503525905";
 const link="https://x.com/_mohansolo/status/"+id;
 function reader(name){
   return async url=>{
     if(url.includes("reset-tracker.com"))throw Error("unavailable");
     if(url.includes("gemini-resets.com"))return JSON.stringify({data:[link,link,link.replace(id,"2136233307503525904")].map(url=>({source:{url}}))});
     assert.equal(url,"https://api.fxtwitter.com/_mohansolo/status/"+id);
     return JSON.stringify({tweet:{id,author:{screen_name:name},created_timestamp:1711111111,text:"Resetting Gemini quotas on Antigravity."}});
   }
 }
 assert.equal((await discover({},reader("other"),()=>{})).length,0);
 const [r,...rest]=await discover({},reader("_mohansolo"),()=>{});
 assert.equal(r.url,link);
 assert.equal(rest.length,0);
});
