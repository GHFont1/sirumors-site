// Keep dated publication evidence after the two-week intake window rolls off.
// API payloads, raw article text and tracking URLs never enter the public archive.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const statuses = new Set(["open", "confirmed", "partial", "disputed", "incorrect"]);
const pageKey = /^[a-z0-9][a-zA-Z0-9_.-]*$/;
const validDate = d => typeof d === "string" && Number.isFinite(Date.parse(d));
const canonical = s => s.trim().toLowerCase().replace(/^the /, "").replace(/\.com$/,"");

export function updateLedger({ prior = { version: 1, records: {} }, rumors, raw, pages, reviews, at }) {
  if (prior.version !== 1 || !prior.records || typeof prior.records !== "object" || Array.isArray(prior.records))
    throw new Error("Invalid prior rumor ledger");
  if (![rumors, raw, pages, reviews].every(Array.isArray) || !validDate(at)) throw new Error("Missing rumor inputs");
  const ledger = structuredClone(prior);
  const byId = new Map(raw.map(s => [s.id, s]));
  const byUrl = new Map(raw.filter(s => s.url).map(s => [s.url, s]));
  function record(id) {
    if (!pageKey.test(id) || !id.startsWith("s-")) throw new Error("Invalid rumor id");
    return ledger.records[id] ??= { firstTracked: at, sources: [], revisions: [] };
  }
  function source(rec, report) {
    if (!report?.source?.trim()) return;
    const key = canonical(report.source);
    const existing = rec.sources.find(s => canonical(s.name) === key);
    const date = validDate(report.publishedAt) && Date.parse(report.publishedAt) <= Date.parse(at)
      ? new Date(report.publishedAt).toISOString() : undefined;
    if (existing && (!date || (existing.date && existing.date <= date))) return;
    const s = existing ?? {name: report.source.trim()};
    if (date) s.date = date;
    if (report.sourceDomain && /^[a-z0-9.-]+$/i.test(report.sourceDomain)) s.domain = report.sourceDomain;
    if (!existing) rec.sources.push(s);
  }
  function observe(id, report, outlets = []) {
    const rec = record(id);
    source(rec, report);
    for (const item of report?.cluster ?? []) {
      const other = item.url && byUrl.get(item.url);
      source(rec, other && other.source === item.source ? other : item);
    }
    for (const name of outlets) source(rec, {source:name});
    rec.sources.sort((a,b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.name.localeCompare(b.name));
  }
  for (const page of pages) {
    if (page.kind === "rumor") observe(page.id, byId.get(page.id.slice(2)), page.outlets);
  }
  for (const story of rumors) observe("s-" + story.id, story);

  // Append-only adjudication. Date-stamped edits require a new review. Never
  // grant accuracy credit to outlets that merely repeated someone else's tip.
  const published = new Set(pages.filter(p => p.ours && p.body?.length).map(p => p.id));
  for (const review of reviews) {
    const {id, also = [], reviewed, status, note, evidence, claim, source: author} = review;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reviewed) || !validDate(reviewed) || !statuses.has(status) ||
        !claim?.trim() || !note?.trim() || !Array.isArray(evidence) || !evidence.length ||
        !evidence.every(e => pageKey.test(e.id) && e.label?.trim()))
      throw new Error("Malformed rumor review for " + id);
    if (["confirmed","incorrect"].includes(status) && evidence.every(e => [id,...also].includes(e.id)))
      throw new Error("A resolution needs follow-up evidence for " + id);
    if (author && ["confirmed","incorrect"].includes(status) && !review.attribution?.trim())
      throw new Error("Source credit needs documented attribution for " + id);
    if (reviewed > at.slice(0,10) || !published.has(id) || evidence.some(e => !published.has(e.id))) continue;
    for (const key of [id, ...also]) {
      if (!published.has(key)) continue;
      const rec = record(key);
      const sameDate = rec.revisions.find(r => r.reviewed === reviewed);
      if (sameDate && JSON.stringify(sameDate) !== JSON.stringify(review)) throw new Error("Add a dated correction for " + key);
      if (!sameDate) rec.revisions.push(review);
      rec.revisions.sort((a,b) => a.reviewed.localeCompare(b.reviewed));
    }
  }
  return ledger;
}

export function persist(dir) {
  const path = join(dir,"rumor-ledger.json");
  const current = read(join(dir,"rumors.json"));
  const file = join(dir,"published-pages.json");
  const ledger = updateLedger({
    prior: existsSync(path) ? read(path) : undefined,
    rumors: current.rumors, raw: read(join(dir,"raw.json")).items,
    pages: existsSync(file) ? read(file).pages : [],
    reviews: read(new URL("../config/rumor-reviews.json", import.meta.url)),
    at: new Date().toISOString(),
  });
  writeFileSync(path + ".tmp", JSON.stringify(ledger));
  renameSync(path + ".tmp", path);
  const records = Object.values(ledger.records);
  console.log("Rumor coverage saved", records.length, "reports,", records.filter(r => r.revisions.length).length, "pages with reviewed claims");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const i = process.argv.indexOf("--data");
  persist(i === -1 ? "data" : process.argv[i+1]);
}
