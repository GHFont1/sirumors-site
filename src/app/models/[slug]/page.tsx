import { ReaderPanel } from "@/components/community/ReaderPanel";
import { comparisonDates, marketAt } from "@/lib/comparison";
import { options, rivalFor, runProps } from "@/lib/codingRuns";
import { Compare } from "@/app/compare/Compare";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { historicalModels, allModels, board, scales, companyBySlug, frontier, frontierBySlug, releaseFor, stories, type FrontierModel } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Section } from "@/components/Blocks";
import { StoryList } from "@/components/Story";
import { Logo } from "@/components/Logo";

// A reference page for each model for coding and agents.
export const dynamicParams = false;
export function generateStaticParams() {
  return allModels.map((m) => ({ slug: m.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const m = frontierBySlug(slug);
  const past = historicalModels.find(x => x.slug === slug);
  if (past) return { title: `${past.model} ranking on ${fmtDate(past.asOf)}`, description: `Archived ${past.orgName} benchmark results for ${past.model} and the latest model leaderboard.`, alternates: { canonical: `/models/${past.slug}/` } };
  return m ? { title: `${m.model}: #${m.rank} for coding and agents | Benchmarks`, description: `How ${m.model} by ${m.orgName} ranks right now: #${m.rank} for coding and agents, its placing for coding, agents, overall chat and hard prompts, when it was released and the latest news.`, alternates: { canonical: `/models/${m.slug}/` } } : {};
}

function Calculation({m}: {m: FrontierModel}) {
  const { coding, agent } = m.boards;
  if (coding.points == null || agent.points == null || !scales.coding || !scales.agent) return null;
  return <details className="card mt-3 p-4 text-sm">
    <summary className="cursor-pointer font-bold">Why {m.model} ranks #{m.rank} for WebDev and agents</summary>
    <p className="mt-3 text-muted">Each board contributes half. The leader sets 100 points and 20th place sets zero. The minimum is −50. These points determine order only. A point gap is not a performance percentage.</p>
    {["coding", "agent"].map(id => {
      const {top, zero} = scales[id];
      const row = m.boards[id];
      return <div className="tabular mt-3" key={id}>
        <strong>{id === "coding" ? "Coding" : "Agents"} · {row.points!.toFixed(2)} points</strong>
        <p className="text-muted">100 × ({(row.value ?? row.rating).toFixed(2)} − {zero.toFixed(2)}) ÷ ({top.toFixed(2)} − {zero.toFixed(2)}){row.points === -50 && " (minimum applied)"}</p>
      </div>;
    })}
    <p className="tabular mt-3 font-bold">({coding.points.toFixed(2)} + {agent.points.toFixed(2)}) ÷ 2 ≈ {m.score.toFixed(1)} points · #{m.rank} of {frontier.length}</p>
    <p className="mt-1 text-xs text-muted">Figures shown here are rounded. We calculate with full precision before rounding the average to one decimal.</p>
  </details>;
}

export default async function ModelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = frontierBySlug(slug);
  if (!m) {
    const past = historicalModels.find(x => x.slug === slug);
    if (!past) notFound();
    return <article className="mx-auto max-w-2xl py-6">
      <div className="kicker">Ranking archive · {fmtDate(past.asOf)}</div>
      <h1 className="mt-2 text-3xl font-extrabold">{past.model}</h1>
      <p className="mt-3 text-muted">{past.orgName} ranked #{past.rank} with this model in our {fmtDate(past.asOf)} snapshot. The current list has changed since then.</p>
      <div className="card my-6 divide-y divide-line">
        {Object.entries(past.boards).map(([key, row]) => <div key={key} className="flex justify-between gap-3 p-4">
          <span className="capitalize">{board(key)?.label ?? key}</span><strong>#{row.pos} · {row.votes.toLocaleString("en-US")} {key === "agent" ? "sessions" : "votes"}</strong>
        </div>)}
      </div>
      <Link href="/models/" className="font-bold text-accent">Compare current AI models →</Link>
    </article>;
  }
  const co = m.company ? companyBySlug(m.company) : undefined;
  const rel = releaseFor(m.model);
  const words = m.model.toLowerCase();
  const family = rel?.name.toLowerCase();
  const news = stories.filter((s) => { const t = s.title.toLowerCase(); return t.includes(words) || (!!family && t.includes(family)); }).slice(0, 12);
  const above = frontier.find((x) => x.rank === m.rank - 1);
  const below = frontier.find((x) => x.rank === m.rank + 1);
  const rival = rivalFor(options.find(x=>x.slug===m.slug)!);
  return (
    <>
      <Link href="/models/" className="text-sm font-semibold hover:underline">← Coding &amp; agent rankings</Link>
      <section id="benchmarks" className="mt-4 scroll-mt-24">
        <div className="flex items-center gap-4">
          <Logo slug={co?.slug} name={m.orgName} size={52} />
          <div className="min-w-0">
            <div className="kicker">{m.orgName} · #{m.rank} for WebDev &amp; agents</div>
            <h1 className="break-words text-3xl font-extrabold tracking-tight sm:text-4xl">{m.model}</h1>
          </div>
        </div>
        {rival && <Compare mode="profile" models={options} first={m.slug} second={rival.slug} dates={comparisonDates} at={marketAt} {...runProps}/>}
        <Calculation m={m} />
      </section>
      {rel && (
        <Section title="Release" kicker="From the lab's own announcement">
          <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="font-bold">{rel.name}</div>
              <div className="text-sm text-muted">Released {fmtDate(rel.date)}</div>
            </div>
            {rel.page && <Link href={rel.page} className="chip text-sm font-semibold hover:text-accent">{rel.evidence ? `✓ ${rel.evidence.source}` : "Release details"} →</Link>}
          </div>
        </Section>
      )}

      <ReaderPanel path={`/models/${m.slug}/`} title={m.model} model={m.model} />
      {news.length > 0 && (
        <Section title={`Latest on ${m.model}`} kicker="News">
          <div className="card px-4"><StoryList items={news} /></div>
        </Section>
      )}

      <div className="mt-8 flex flex-wrap justify-between gap-3 text-sm">
        {above ? <Link href={`/models/${above.slug}/`} className="link-hover">↑ #{above.rank} {above.model}</Link> : <span />}
        {below && <Link href={`/models/${below.slug}/`} className="link-hover">#{below.rank} {below.model} ↓</Link>}
      </div>
    </>
  );
}
