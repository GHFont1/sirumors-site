import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Terms } from "./modelTasks";
import { NOW, allReleases, partialResults, boards, companyBySlug, frontier, labAnnouncements, type FrontierModel } from "./data";

const market = (() => {
  try {
    const file = join(process.env.SIR_DATA || join(/*turbopackIgnore: true*/ process.cwd(),"data"),"model-market.json");
    const data = JSON.parse(readFileSync(file,"utf8")) as {at:string;models:Record<string,Terms>};
    if (NOW - Date.parse(data.at) < 24 * 3600000) return data;
  } catch { /* Ranking evidence remains available if the optional catalog is down. */ }
})();
export const marketAt = market?.at ?? "";
export type PickModel = Pick<FrontierModel, "slug" | "model" | "orgName" | "company" | "boards"> & {
  href: string; api?: Terms; rank?: number; score?: number; launched?: string;
};
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const entries = new Map<string, PickModel>();
for (const {slug, model, orgName, company, boards, rank, score} of frontier) {
  entries.set(key(model), {slug, model, orgName, company, boards, rank, score, href: `/models/${slug}/`});
}
function include(model: string, company: string | null, orgName: string, date: string, href: string) {
  const existing = entries.get(key(model));
  if (existing) {
    existing.launched ??= date;
    return;
  }
  const slug = model.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
  const matched = partialResults.find(m => key(m.model) === key(model));
  const partial: PickModel["boards"] = {...matched?.boards};
  for (const b of boards) {
    const row = b.top.find(r => key(r.model) === key(model));
    if (row && !partial[b.id]) partial[b.id] = { pos: row.rank, rating: row.rating, votes: row.votes };
  }
  entries.set(key(model), {slug, model, company, orgName, launched: date, href, boards: partial});
}
for (const r of allReleases()) {
  if (r.source !== "official" || !r.page || Date.parse(r.date) > NOW || NOW - Date.parse(r.date) > 90 * 86400000) continue;
  for (const model of r.models ?? []) include(model, r.company, companyBySlug(r.company)?.name ?? r.company, r.date, r.page);
}
for (const a of labAnnouncements) {
  const company = ({OpenAI:"openai", Anthropic:"anthropic", "Google DeepMind":"google"} as Record<string,string>)[a.lab];
  for (const model of a.models ?? []) include(model, company ?? null, a.lab, a.date, `/releases/#lab-${a.id}`);
}
for (const m of partialResults) {
  const best = Object.entries(m.boards).sort((a,b)=>a[1].pos-b[1].pos)[0];
  if (!best || best[1].pos > 10 || entries.has(key(m.model))) continue;
  entries.set(key(m.model), {...m, href: `/rankings/#${best[0]}`});
}
export const choices: PickModel[] = [...entries.values()].map(m => ({
  ...m, api: market?.models[m.slug],
}));
export const launches = choices.filter(m => m.launched && NOW - Date.parse(m.launched) < 31 * 86400000)
  .sort((a,b) => b.launched!.localeCompare(a.launched!));
export const comparisonDates = Object.fromEntries(boards.map(b => [b.id, b.published]));
