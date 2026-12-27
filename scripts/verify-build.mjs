#!/usr/bin/env node
// Fails the deploy if the static build is missing pages or real content.
import { verifyHome } from "./verify-home.mjs";
import { readFileSync, existsSync } from "node:fs";
const must = ["about/index.html", "index.html", "news/index.html", "rumors/index.html", "releases/index.html", "codex/index.html", "claude/index.html", "resets/index.html", "models/index.html", "videos/index.html", "trends/index.html", "people/index.html", "c/openai/index.html", "t/robotics/index.html", "rankings/index.html", "odds/index.html", "sitemap.xml"];
const missing = must.filter((p) => !existsSync(`out/${p}`));
if (missing.length) { console.error("missing pages:", missing); process.exit(1); }
const home = readFileSync("out/index.html", "utf8");
const stories = (home.match(/<article/g) || []).length;
if (!home.includes("SI") || stories < 10) { console.error(`home page has only ${stories} stories`); process.exit(1); }
const feed = JSON.parse(readFileSync("data/feed.json", "utf8"));
if (feed.items.length < 100) { console.error(`feed has only ${feed.items.length} items`); process.exit(1); }
const rk = existsSync("data/rankings.json") ? JSON.parse(readFileSync("data/rankings.json", "utf8")) : { boards: [] };
const mk = existsSync("data/markets.json") ? JSON.parse(readFileSync("data/markets.json", "utf8")) : { markets: [] };
const xr = existsSync("data/xresets.json") ? JSON.parse(readFileSync("data/xresets.json", "utf8")) : { events: [] };
// This indexed campaign announcement once disappeared when source ingestion dropped its classification.
const octoberReset = "x-2112432076767289678";
if (xr.tweets?.[octoberReset.slice(2)] && !existsSync(`out/n/${octoberReset}/index.html`)) {
  throw new Error("The October 20 Codex reset source is present but its article is missing");
}
if (xr.events.length < 3) { console.error(`only ${xr.events.length} resets from X`); process.exit(1); }
if (new Set(xr.events.map((e) => e.company ?? "openai")).size < 2) { console.error("resets cover fewer than 2 labs"); process.exit(1); }
if ((rk.frontier ?? []).length < 5) { console.error(`only ${(rk.frontier ?? []).length} frontier models`); process.exit(1); }
for (const m of rk.frontier.slice(0, 5)) if (!existsSync(`out/models/${m.slug}/index.html`)) { console.error(`missing model page ${m.slug}`); process.exit(1); }
if (rk.boards.length < 4 || mk.markets.length < 3) { console.error(`rankings ${rk.boards.length} boards, ${mk.markets.length} markets`); process.exit(1); }
// Search plumbing: every article in the sitemap, plus the news sitemap, RSS and ownership files.
const sm = readFileSync("out/sitemap.xml", "utf8");
const arts = (sm.match(/\/n\//g) || []).length;
if (arts < 50) { console.error(`sitemap lists only ${arts} article pages`); process.exit(1); }
for (const f of ["news-sitemap.xml", "feed.xml", "BingSiteAuth.xml", "robots.txt"]) if (!existsSync(`out/${f}`)) { console.error(`missing ${f}`); process.exit(1); }
if (!readFileSync("out/index.html", "utf8").includes("msvalidate.01")) { console.error("Bing verification tag missing"); process.exit(1); }
import { checkPageLinks } from "./site-links.mjs";
import { readdirSync, statSync } from "node:fs";
const walk = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : []; });
for (const f of walk("out")) checkPageLinks(f, readFileSync(f, "utf8"));
console.log(`verified: ${must.length} key pages, ${stories} stories on home, ${feed.items.length} in feed`);

// Check the actual exported HTML, including inherited metadata.
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (new Set(urls).size !== urls.length) throw new Error("Duplicate sitemap URL");
for (const url of urls) {
  const head = readFileSync(`out${new URL(url).pathname}index.html`, "utf8").split("</head>")[0];
  if (!head.includes(`rel="canonical" href="${url}"`) || /name="robots" content="[^"]*noindex/i.test(head))
    throw new Error(`Sitemap destination is not self-canonical and indexable: ${url}`);
}
for (const event of xr.events) {
  if (!sm.includes(`<loc>https://sirumors.com/n/${event.id}/</loc>`)) throw new Error(`Missing reset: ${event.id}`);
}
for (const [slug, company] of [["codex", "openai"], ["claude", "anthropic"]]) {
  const html = readFileSync(`out/${slug}/index.html`, "utf8");
  for (const banked of [false, true]) {
    const latest = xr.events.find(e => e.company === company && e.status === "done" && e.banked === banked);
    const label = banked ? "Last banked credit" : "Latest reset report";
    if (latest && !html.includes(`href="/n/${latest.id}/">${label}`)) throw new Error(`${slug}: incorrect ${label}`);
  }
}
console.log(`Verified ${urls.length} sitemap destinations and ${xr.events.length} reset records`);
const archive = JSON.parse(readFileSync("out/data/published-pages.json", "utf8"));
const prior = existsSync("data/published-pages.json") ? JSON.parse(readFileSync("data/published-pages.json","utf8")) : { pages: [], models: [] };
const restored = JSON.parse(readFileSync("config/recovered-pages.json","utf8"));
const paths = new Set(urls.map(u => new URL(u).pathname));
const archived = new Set([...archive.pages.map(p => `/n/${p.id.replace(/[^a-zA-Z0-9._-]/g, "-")}/`), ...archive.models.map(m => `/models/${m.slug}/`)]);
for (const snapshot of [prior, restored, archive]) {
  for (const path of [...snapshot.pages.map(p => `/n/${p.id.replace(/[^a-zA-Z0-9._-]/g, "-")}/`), ...snapshot.models.map(m => `/models/${m.slug}/`)]) {
    if (!paths.has(path) || !archived.has(path)) throw new Error(`Lost published page: ${path}`);
  }
}
console.log(`Archive covers ${archived.size} published pages`);
const yearLinks = new Set([...paths].filter(path => /^\/archive\/\d{4}\/$/.test(path)).flatMap(path =>
  [...readFileSync(`out${path}index.html`, "utf8").matchAll(/href="(\/n\/[^"]+\/)"/g)].map(m => m[1])));
for (const path of paths) if (path.startsWith("/n/") && !yearLinks.has(path)) throw new Error(`Missing archive link to ${path}`);
// A confirmed launch must be selectable even before the scoring boards catch up.
const htmlFor = path => readFileSync(`out/${path}/index.html`, "utf8").split("</main>")[0];
for (const path of ["compare","outages"]) if (!paths.has(`/${path}/`)) throw new Error("Missing tool "+path);
const picker = htmlFor("compare").match(/<select[^>]*id="pick0"[^>]*>([\s\S]*?)<\/select>/)?.[1];
if (!picker) throw new Error("Missing comparison picker");
const modelKey = name => name.toLowerCase().replace(/[^a-z0-9]/g,"");
if (existsSync("data/lab-announcements.json")) {
  const announcements = JSON.parse(readFileSync("data/lab-announcements.json","utf8"));
  for (const m of announcements.flatMap(a => a.models ?? [])) {
    if (!modelKey(picker).includes(modelKey(m))) throw new Error("Missing comparison choice "+m);
  }
}
for (const r of xr.events.slice(0,5)) {
  if (!htmlFor("n/"+r.id).includes(`dateTime="${r.date}"`)) throw new Error("Missing reset time "+r.id);
}
const liveResets = JSON.parse(readFileSync("out/data/reset-times.json", "utf8"));
if (liveResets.latest[0]?.id !== xr.events[0]?.id || liveResets.at !== xr.fetchedAt) throw new Error("Reset dashboard feed mismatch");

// The displayed placements and downloadable audit must come from the same snapshot.
const evidence = JSON.parse(readFileSync("out/data/benchmarks.json", "utf8"));
// Reports are snapshots. A missing result must remain absent, never a zero
// synthesized to fill the second column of a comparison.
const reports = evidence.launchReports;
const runs = evidence.codingRuns?.rows;
if (!reports?.length || !runs?.length || !htmlFor("compare").includes('aria-label="Comparison view"'))
  throw new Error("Missing comparison reports, measured runs or controls");
const reportKeys = new Set();
for (const report of reports) {
  const key = report.lab+"-"+report.date;
  if (!report.title || !report.tests?.length || !report.url?.startsWith("https://") ||
      !Number.isFinite(Date.parse(report.date)) || reportKeys.has(key))
    throw new Error("Invalid or duplicate launch report "+key);
  reportKeys.add(key);
  for (const test of report.tests) {
    if (!test.name || !test.topic || !Object.keys(test.results).length)
      throw new Error("Missing launch test "+key);
    for (const [slug, row] of Object.entries(test.results)) {
      if (!slug || !Number.isFinite(row.score) || row.score<0 || row.score>100 ||
          ("cost" in row && (!Number.isFinite(row.cost) || row.cost<0)) ||
          ("outputTokens" in row && (!Number.isSafeInteger(row.outputTokens) || row.outputTokens<=0)))
        throw new Error("Invalid launch result "+key+" "+test.name+" "+slug);
    }
  }
}
for (const [i,r] of runs.entries()) {
  if (!r.model || !r.effort || !r.harness || !Number.isSafeInteger(r.outputTokens) || r.outputTokens<=0 ||
      ![r.score,r.passRate,r.cost].every(Number.isFinite) || r.score<0 || r.score>r.passRate ||
      r.passRate>100 || r.cost<0 || (i>0 && runs[i-1].score<r.score))
    throw new Error("Invalid measured coding run "+i);
}
console.log("Verified",reports.length,"launch reports and",runs.length,"coding runs");
const ranked = rk.benchmarkRows ?? rk.frontier;
if (evidence.ranked.length !== ranked.length || !htmlFor("models").includes('id="method"'))
  throw new Error("Missing rankings or methodology");
for (const [i, m] of ranked.entries()) {
  const modelPage = htmlFor("models/" + m.slug);
  const row = evidence.ranked[i];
  if (row.slug !== m.slug || row.rank !== i + 1 || !modelPage.includes('id="benchmarks"') || !modelPage.includes('id="pick1"') ||
      !modelPage.includes('href="/data/benchmarks.json"') ||
      (i < 10 && !home.includes(`href="/models/${m.slug}/#benchmarks"`)))
    throw new Error("Missing benchmark evidence for " + m.slug);
  const points = ["coding", "agent"].map(id => {
    const {scale, published} = evidence.boards[id];
    const result = row.boards[id];
    if (!scale || !result.raw || !Number.isFinite(result.value) || result.pos !== m.boards[id].pos ||
        published !== rk.boards.find(b => b.id === id)?.published)
      throw new Error(`Invalid ${id} evidence for ${m.slug}`);
    return Math.max(-50, (result.value - scale.zero) / (scale.top - scale.zero) * 100);
  });
  if (Math.round((points[0] + points[1]) * 5) / 10 !== m.score)
    throw new Error("Calculation mismatch for " + m.slug);
}
console.log("Verified benchmark inputs and model links for", ranked.length, "models");

// Discovery and credibility checks. Keep the history navigable across snapshots.
for (const name of ["briefing","rumors","models","rankings","compare","releases","resets"]) {
  if (!paths.has("/"+name+"/")) throw new Error("Missing hub: "+name);
}
const search = JSON.parse(readFileSync("out/data/search.json", "utf8"));
for (const item of search) {
  if (!paths.has(item.path)) throw new Error("Unpublished search destination: "+item.path);
}
for (const p of [...paths].filter(s=>s.startsWith("/versus/"))) {
  if (!home.includes('href="'+p+'"') || !htmlFor(p.slice(1,-1)).includes('id="discussion"'))
    throw new Error("Unlinked model comparison: "+p);
}
for (const [name,marker] of [["models",'id="finder"'],["rumors",'id="history"'],["rumors",'id="sources"'],["rankings",'id="speed"'],["rankings",'id="value"']]) {
  if (!htmlFor(name).includes(marker)) throw new Error("Missing "+name+" "+marker);
}
if (xr.events.some(r=>r.id==="x-2136577944524915026" && !r.title.includes("Portal"))) throw new Error("Nous audience regression");
if (!home.includes("Since last visit") || !home.includes('href="/briefing/"')) throw new Error("Missing daily tools");
console.log("Verified",search.length,"search destinations and", [...paths].filter(s=>s.startsWith("/versus/")).length, "comparison pages");

const { generatedAt:builtAt, resets:mobile, resetRevision } = JSON.parse(readFileSync("out/data/app-v1.json", "utf8"));
const history = JSON.parse(readFileSync("config/reset-history.json","utf8"));
if(resetRevision!==2||mobile.length!==xr.events.length||new Set(mobile.map(r=>r.id)).size!==mobile.length ||
    history.some(h=>!mobile.some(r=>r.id===h.id && r.date===h.date && r.product===h.product && r.banked===h.banked && r.detail===h.detail)))
  throw Error("Mobile history is missing a reviewed reset or its scope");
console.log("Verified chronological cards and recent reset dates:", verifyHome(home,xr.events,builtAt,xr.fetchedAt));
