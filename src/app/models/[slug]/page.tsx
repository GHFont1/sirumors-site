import { ReaderPanel } from "@/components/community/ReaderPanel";
import { choices, marketAt } from "@/lib/comparison";
import { tasks, dollars, speedLabel, stamp } from "@/lib/modelTasks";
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

function Result({ model, id, title }: { model: FrontierModel; id: string; title: string }) {
  const b = board(id);
  const r = model.boards[id];
  const agent = id === "agent";
  const digits = agent ? 2 : 1;
  const scale = scales[id];
  return <div className="card min-w-0 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-bold">{title}</h3>
      <span className="rounded-full bg-chip px-2.5 py-1 text-xs font-semibold">{id === "coding" || agent ? "50% weight" : "Reference only"}</span>
    </div>
    {!r ? <p className="mt-3 text-sm text-muted">No result in this snapshot.</p> : <>
      <div className="tabular mt-3 flex flex-wrap items-baseline gap-3">
        <strong className="text-3xl tracking-tight">#{r.pos}</strong>
        <span className="font-semibold">{(r.value ?? r.rating).toFixed(digits)} {agent ? "IPS × 100" : "Arena rating"}</span>
      </div>
      <p className="mt-2 text-sm font-semibold">{r.raw ?? model.model}</p>
      <p className="mt-1 text-sm text-muted">{r.votes > 0 ? r.votes.toLocaleString("en-US") + (agent ? " sessions" : " votes") : "Sample size unavailable"}{b?.published && " · " + fmtDate(b.published)}</p>
      {r.lower != null && r.upper != null && <p className="tabular mt-1 text-sm text-muted">Confidence interval {r.lower.toFixed(digits)}–{r.upper.toFixed(digits)}</p>}
      {b?.top[0] && <div className="mt-4 border-t border-line pt-3 text-xs text-muted">
        {r.pos === 1 ? "Leads this board" : <>Leader · {b.top[0].raw} · {scale ? scale.top.toFixed(digits) : b.top[0].rating}</>}
      </div>}
      <Link href={`/rankings/#${id}`} className="mt-2 inline-block text-sm font-semibold hover:underline"><span className="text-accent">View board →</span></Link>
    </>}
  </div>;
}

function Calculation({m}: {m: FrontierModel}) {
  const { coding, agent } = m.boards;
  if (coding.points == null || agent.points == null || !scales.coding || !scales.agent) return null;
  return <details className="card mt-3 p-4 text-sm">
    <summary className="cursor-pointer font-bold">How the two ratings give {m.model} rank #{m.rank}</summary>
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
  const api = choices.find(x=>x.slug===m.slug)?.api;
  const rival = m.rank === 1 ? below : frontier[0];
  return (
    <>
      <Link href="/models/" className="text-sm font-semibold hover:underline">← Coding &amp; agent rankings</Link>
      <section id="benchmarks" className="mt-4 scroll-mt-24">
        <div className="flex items-center gap-4">
          <Logo slug={co?.slug} name={m.orgName} size={52} />
          <div className="min-w-0">
            <div className="kicker">{m.orgName} · #{m.rank} of {frontier.length} combined</div>
            <h1 className="break-words text-3xl font-extrabold tracking-tight sm:text-4xl">{m.model}</h1>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold">Benchmark results</h2>
          {rival && <a className="text-sm font-bold hover:underline" href={`/compare/#${m.slug},${rival.slug}`}><span className="text-accent">Compare with {rival.model} →</span></a>}
        </div>
        <p className="mt-1 text-sm text-muted">Arena’s highest-rated setting for this model on each board. Settings can differ between models and tasks.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Result model={m} id="coding" title="Coding · WebDev" />
          <Result model={m} id="agent" title="Agents" />
        </div>
        <Calculation m={m} />
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold">
          <Link href="/models/#method" className="hover:underline">Ranking method →</Link>
          <a href="/data/benchmarks.json" download className="hover:underline">Download Arena data (JSON) ↓</a>
          <a href={`/compare/#${m.slug}`} className="hover:underline">Compare another model →</a>
        </div>
      </section>
      {api && <section className="card mt-5 p-4 sm:p-5">
        <h2 className="text-lg font-bold">API pricing and limits</h2>
        <p className="mt-1 break-all text-xs text-muted">OpenRouter · {api.id} · {stamp(marketAt)}</p>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div><strong>{dollars(api.input)} / {dollars(api.output)}</strong><p className="text-xs text-muted">Per million input / output tokens</p></div>
          <div><strong>{api.context.toLocaleString("en-US")}</strong><p className="text-xs text-muted">Context tokens{api.maxOutput?" · "+api.maxOutput.toLocaleString("en-US")+" max output":""}</p></div>
          <div><strong>{speedLabel(api.speed)}</strong><p className="text-xs text-muted">{api.speed?`Output speed · ${api.speed.n} routes · ${stamp(api.speed.at)}`:"Provider throughput"}</p></div>
          <div><strong>{api.inputs.join(", ")}</strong><p className="text-xs text-muted">Input types{api.tools?" · Tool calling":""}</p></div>
        </div>
        <p className="mt-3 text-xs text-muted">Base rates for uncached text. Provider, prompt length, media and tool charges can affect price. API settings can differ from the tested setting.</p>
      </section>}
      <Section title="Chat benchmarks" kicker="Excluded from the combined ranking">
        <div className="grid gap-3 md:grid-cols-2">
          <Result model={m} id="overall" title="Overall chat" />
          <Result model={m} id="hard" title="Hard prompts" />
        </div>
      </Section>

      {tasks.slice(3,-1).some(([id])=>m.boards[id]) && <Section title="Other tasks" kicker="Additional Arena results">
        <div className="grid gap-3 md:grid-cols-2">
          {tasks.slice(3,-1).filter(([id])=>m.boards[id]).map(([id,label])=><Result key={id} model={m} id={id} title={label} />)}
        </div>
      </Section>}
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
