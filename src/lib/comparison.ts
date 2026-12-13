import { NOW, allReleases, benchmarkRows, boards, companyBySlug, frontier, labAnnouncements, type FrontierModel } from "./data";

type PickModel = Pick<FrontierModel, "slug" | "model" | "orgName" | "company" | "boards"> & {
  href: string; rank?: number; score?: number; launched?: string;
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
  const matched = benchmarkRows.find(m => key(m.model) === key(model));
  if (matched) {
    entries.set(key(model), { ...matched, launched: date, href });
    return;
  }
  const partial: PickModel["boards"] = {};
  for (const b of boards) {
    const row = b.top.find(r => key(r.model) === key(model));
    if (row) partial[b.id] = { pos: row.rank, rating: row.rating, votes: row.votes };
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
export const choices = [...entries.values()];
export const launches = choices.filter(m => m.launched && NOW - Date.parse(m.launched) < 31 * 86400000)
  .sort((a,b) => b.launched!.localeCompare(a.launched!));
export const comparisonDates = Object.fromEntries(boards.map(b => [b.id, b.published]));
