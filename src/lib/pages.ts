import { rumorBadge } from "./rumorHistory";
import { resetPageTitle } from "./resetSeo";
import { priorPages, NOW, foldedInto, allReleases, companyBySlug, pageId, releaseLines, resetHistory, rumors, stories, videos, type Story } from "./data";
import { allUpdates, cleanTitle } from "./updates";
import { majorOutlets } from "./major";
import { daysBetween, fmtDate, fmtResetDate, fmtResetDeadline, resetDay } from "./format";

// One page on our own site for every story, release, reset, tool update and video,
// so nothing a reader clicks leaves sirumors.com.

export type PageItem = {
  id: string;
  kind: "story" | "rumor" | "release" | "reset" | "update" | "video";
  badge: string;
  headline: string;
  /** The title search engines see, when it should differ from the on-page headline. */
  seoTitle?: string;
  dek?: string;
  body: string[];
  date: string;
  company?: string;
  companies: string[];
  topics: string[];
  people: string[];
  image?: string;
  /** Outlets that reported it, as names only. */
  outlets: string[];
  facts: [string, string][];
  quote?: { text: string; by: string };
  story?: Story;
  youtubeId?: string;
  ours: boolean;
};

const sentences = (t: string) => t.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-Z“"])/).filter(Boolean);
/** Feed text as short paragraphs, minus "Read more", "The post ... appeared first on" and the like. */
function paras(t?: string) {
  if (!t) return [];
  const clean = t.replace(/The post .* appeared first on .*$/i, "").replace(/\b(Read more|Continue reading|Click here)\b.*$/i, "").replace(/\[…\]|\[\.\.\.\]/g, "…").trim();
  const s = sentences(clean);
  const out: string[] = [];
  for (let i = 0; i < s.length; i += 2) out.push(s.slice(i, i + 2).join(" "));
  return out.slice(0, 4);
}

function storyItem(s: Story, also: Story[]): PageItem {
  const all = [s, ...also];
  const outlets = [...new Set(all.flatMap((x) => [x.source, ...(x.cluster ?? []).map((c) => c.source)]))];
  const major = [...new Set(all.flatMap(majorOutlets))];
  const rumor = s.isRumor && s.status;
  const badge = rumor ? ({ confirmed: "Confirmed", strong: "Strong rumor", developing: "Rumor", whisper: "Rumor" } as const)[s.status!] : s.type === "official" ? "Official" : major.length >= 3 ? "Big story" : "News";
  const facts: [string, string][] = [["Published", fmtDate(s.publishedAt)]];
  if (s.type === "official") facts.push(["Source", s.source]);
  else if (major.length) facts.push(["Reported by", `${major.length} major ${major.length === 1 ? "outlet" : "outlets"}`]);

  return {
    id: `s-${s.id}`, kind: rumor ? "rumor" : "story", badge,
    headline: s.body ? s.title : cleanTitle(s.title, s.source),
    dek: s.body ? s.summary : undefined,
    body: s.body ?? paras(s.summary).filter((t) => !/^https?:|submitted by/.test(t) && !t.toLowerCase().startsWith(cleanTitle(s.title, s.source).toLowerCase().slice(0, 40))),
    date: s.publishedAt, company: s.companies[0], companies: s.companies, topics: s.topics, people: s.people,
    image: s.image ?? also.find((x) => x.image)?.image, outlets, facts, story: s, ours: !!s.body,
  };
}


/** Only publish pages into sitemaps/RSS and Google index once they have real body copy. */
export const isIndexablePage = (p: PageItem) => p.ours && p.body.length > 0;

let cache: PageItem[] | null = null;

export function pageItems(): PageItem[] {
  if (cache) return cache;
  const out: PageItem[] = [];
  const seen = new Set<string>();
  // One page per piece of news: copies of the same story were folded into the strongest one.
  for (const s of [...stories, ...rumors]) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    out.push(storyItem(s, foldedInto.get(s.id) ?? []));
  }

  // Releases: our own text from the release record.
  for (const r of allReleases()) {
    const line = releaseLines.find((l) => l.id === r.line)!;
    const co = companyBySlug(r.company);
    const i = line.releases.findIndex((x) => x.version === r.version && x.date === r.date);
    const prev = line.releases[i - 1];
    const next = line.releases[i + 1];
    const gap = prev ? daysBetween(prev.date, r.date) : null;
    const body = [
      `${co?.name ?? r.company} released ${r.name} on ${fmtDate(r.date)}.${r.source === "official" && r.evidence ? ` The company announced it itself (${r.evidence.source}).` : ""}`,
      prev ? `It follows ${prev.name}, ${gap} days earlier.${line.medianGapDays && line.releases.length >= 4 ? ` Releases in the ${line.name} line usually land about ${line.medianGapDays} days apart.` : ""}` : `It is the first release we track in the ${line.name} line.`,
      next ? `${next.name} replaced it on ${fmtDate(next.date)}.` : line.expectedNext ? `Based on that pace, the next ${line.name} release is expected around ${fmtDate(line.expectedNext)}. That is our estimate, not a leak.` : "",
    ].filter(Boolean);
    out.push({
      id: `r-${r.line}-${r.version}`, kind: "release", badge: "Released", headline: `${r.name} is out`,
      dek: `${co?.name ?? r.company} shipped ${r.name}.`, body, date: r.date, company: r.company, companies: [r.company], topics: ["models"], people: [],
      outlets: r.evidence ? [r.evidence.source] : [], ours: true,
      quote: r.evidence && r.source === "official" ? { text: r.evidence.title, by: r.evidence.source } : undefined,
      facts: [["Released", fmtDate(r.date)], ["Line", line.name], ...(prev ? [["Previous", `${prev.name} (${fmtDate(prev.date)})`] as [string, string]] : []), ["Confirmed by", r.source === "official" ? "The company's own announcement" : r.source === "seed" ? "Historical record" : "News reports"]],
    });
  }

  // Preserve the original URL without counting a plan FAQ as a past reset.
  out.push({
    id: "x-2115131295319662938", kind: "story", badge: "Correction",
    headline: "How Nous Portal usage windows refill", date: "2026-10-27T17:19:32.000Z",
    dek: "Nous Research described its regular account windows on October 27, 2026.",
    body: [
      "Correction, December 26, 2026. We previously counted this FAQ as an extra reset. We removed it from reset history and interval calculations.",
      "The FAQ explains that daily and weekly windows begin when you first use them. Monthly allowances follow your billing period. Check the Usage page for your own times.",
    ],
    company: "nous", companies: ["nous"], topics: [], people: [], outlets: ["Nous Research on X"],
    facts: [["Source", "Nous Research · October 27, 2026"], ["Record", "Account policy"]], ours: true,
  });
  for(const [id,date] of [["x-2105120226027450685","2026-09-30T02:19:07.000Z"],["x-2092311059197808936","2026-08-25T18:00:04.000Z"]]){
    out.push({id,date,kind:"story",badge:"Correction",headline:"Correction to the "+fmtResetDate(date)+" Codex report",
      dek:"The cited reply did not confirm a usage reset.",
      body:["On December 27, 2026 we removed this entry from the reset history. The original reply did not identify a grant or its recipients."],
      company:"openai", companies:["openai"], topics:["codex"], people:[], outlets:["Tibo on X"], facts:[["Record","Correction"]], ours:true});
  }
  const resets = resetHistory();
  for (const r of resets) {
    const prev = resets.find(x => x.company === r.company && x.status === "done" && x.banked === r.banked && x.date < r.date);
    const gap = prev ? daysBetween(resetDay(prev.date), resetDay(r.date)) : null;
    const by = r.byName ?? (r.by === "thsottiaux" ? "Tibo" : `@${r.by}`);
    const origin = r.tweets.length ? by+" on X" : by;
    const type = r.status === "coming" ? "Announcement" : r.banked ? "Banked credit" : r.partial ? "Partial refill" : "Reset";
    const body = [
      r.status === "coming" ? "The source announced a reset. This record has no completion confirmation."
        : r.banked ? "This was a redeemable reset. Availability depends on your plan and the offer deadline."
        : r.partial ? "The source announced a partial adjustment to monthly usage."
        : "Check your usage page to see whether your own balance changed. Rollout times can vary.",
      r.detail || "",
      r.company==="google" && r.product.includes("Antigravity") ? "This report covers Antigravity. Gemini Apps and Gemini CLI have separate limits." : "",
      r.id==="claude-holiday-2026" ? "The Claude Help Center’s Holiday 2026 usage promotion included one optional reset. It expired December 24 at 11:59 pm Pacific. The separate double-usage offer continued." : "",
      r.nextBy ? `The same post announced another reset by ${fmtResetDeadline(r.nextBy)}. Completion requires a separate report.` : "",
      prev ? `The previous ${r.banked ? "banked credit" : "reset"} report for this lab was on ${fmtResetDate(prev.date)}. Eligibility can differ between reports.` : "",
      r.correction ? `Correction, December 26, 2026. ${r.correction}` : "",
    ].filter(Boolean);
    out.push({
      id: r.id, kind: "reset", seoTitle: resetPageTitle(r), badge: type,
      headline: `${r.title} · ${fmtResetDate(r.date)}`,
      dek: `${origin}. ${r.audience ? "Named audience: " + r.audience + "." : "Check the source wording below for eligibility."}`,
      body, date: r.date, company: r.company, companies: [r.company], topics: r.company === "openai" ? ["codex"] : [], people: [], outlets: [origin], ours: true,
      quote: { text: r.quote, by: origin },
      facts: [["Report date", fmtResetDate(r.date)], ["Product", r.product], ["Type", type],
        ...(r.audience ? [["Audience", r.audience] as [string,string]] : []),
        ...(gap != null ? [["Since prior report", gap === 0 ? "Same day" : `${gap} ${gap === 1 ? "day" : "days"}`] as [string, string]] : [])],
    });
  }

  // Tool versions (Codex CLI, Claude Code, Gemini CLI).
  for (const u of allUpdates(30).filter((u) => u.kind === "update")) {
    out.push({
      id: u.id, kind: "update", badge: "Update", headline: u.headline, dek: u.summary, body: [`${u.headline.replace(/ is out$/, "")} was published on ${fmtDate(u.date)}. It is a stable release, not a preview.`],
      date: u.date, company: u.company, companies: u.companies, topics: u.topics, people: [], outlets: [], ours: true, facts: [["Published", fmtDate(u.date)]],
    });
  }

  // Videos play right on the page.
  for (const v of videos) {
    out.push({
      id: `v-${v.id}`, kind: "video", badge: v.channelType === "official" ? "Official video" : "Video", headline: v.title,
      body: [`${v.channel} posted this video on ${fmtDate(v.publishedAt)}${v.views ? `. It has ${v.views.toLocaleString("en-US")} views so far` : ""}.`],
      date: v.publishedAt, company: v.companies[0], companies: v.companies, topics: v.topics, people: v.people, outlets: [v.channel], image: v.thumb,
      youtubeId: v.youtubeId ?? v.id, ours: true, facts: [["Channel", v.channel], ["Posted", fmtDate(v.publishedAt)]],
    });
  }

  // Keep published URLs independent of the news window and release rankings.
  // A partial feed item cannot displace a previously complete article.
  const saved = new Map<string, PageItem>();
  for (const p of priorPages) if (!saved.has(pageId(p.id))) saved.set(pageId(p.id), p);
  for (let i = 0; i < out.length; i++) {
    const previous = saved.get(pageId(out[i].id));
    if (previous && !isIndexablePage(out[i])) out[i] = previous;
  }
  out.push(...saved.values());
  const ids = new Set<string>();
  cache = out.filter((p) => { const k = pageId(p.id); if (ids.has(k)) return false; ids.add(k); return true; });
  for (const p of cache) if (p.kind === "rumor") {
    p.badge = rumorBadge(p.id);
    p.facts = p.facts.filter(([k]) => k !== "Confidence");
  }
  return cache;
}

export const pageById = (id: string) => pageItems().find((p) => pageId(p.id) === id);

/** Other notable pages about the same company (releases, resets, rumors and stories the update feed carries), closest in time first. */
export function related(p: PageItem, n = 6) {
  const co = p.company;
  const notable = new Set(allUpdates(30).map((u) => u.id));
  return pageItems()
    .filter((x) => x.id !== p.id && (notable.has(x.id) || x.kind === "release" || x.kind === "reset") && co && x.companies.includes(co) && Math.abs(Date.parse(x.date) - Date.parse(p.date)) < 30 * 86400000)
    .sort((a, b) => Math.abs(Date.parse(a.date) - Date.parse(p.date)) - Math.abs(Date.parse(b.date) - Date.parse(p.date)))
    .slice(0, n);
}

export const isFresh = (p: PageItem) => NOW - Date.parse(p.date) < 2 * 86400000;
