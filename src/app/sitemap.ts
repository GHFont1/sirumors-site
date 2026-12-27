import { pairs } from "@/lib/pairs";
import { archiveYears } from "@/lib/archive";
import type { MetadataRoute } from "next";
import { companies, allModels, people, topics, generatedAt, pagePath } from "@/lib/data";
import { isIndexablePage, pageItems } from "@/lib/pages";
import forums from "../../config/forums.json";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://sirumors.com";
  // Only the live feed has a reliable update timestamp. Static pages and
  // trackers must not claim a revision every time an unrelated feed runs.
  const feedDate = new Date(generatedAt);
  const paths = ["/briefing/", ...pairs.map(p => p.href), "/", "/compare/", "/outages/", "/archive/", ...[...archiveYears().keys()].map(year => `/archive/${year}/`), "/news/", "/rankings/", "/odds/", "/rumors/", "/releases/", "/codex/", "/claude/", "/resets/", "/models/", "/videos/", "/trends/", "/people/", "/about/", "/faq/", "/contact/", "/terms/", "/privacy/",
    ...companies.map((c) => `/c/${c.slug}/`), ...topics.map((t) => `/t/${t.slug}/`), ...people.map((p) => `/people/${p.slug}/`), ...allModels.map((m) => `/models/${m.slug}/`), "/forums/", "/leaderboard/", ...forums.categories.map((c) => `/forums/c/${c.slug}/`)];
  // Every article page too: stories, rumors, releases, resets, tool versions and videos.
  const articles = pageItems().filter(isIndexablePage).map((p) => ({ url: base + pagePath(p.id), lastModified: new Date(p.date.length === 10 ? p.date + "T12:00:00Z" : p.date), changeFrequency: "daily" as const, priority: p.kind === "story" || p.kind === "rumor" || p.kind === "release" ? 0.8 : 0.5 }));
  return [...paths.map((p) => ({ url: base + p, ...(["/", "/news/", "/briefing/"].includes(p) ? { lastModified: feedDate } : {}) })), ...articles];
}
