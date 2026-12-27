import { ApiBoards } from "./ApiBoards";
import { tasks } from "@/lib/modelTasks";
import { choices } from "@/lib/comparison";
import type { Metadata } from "next";
import { boards, frontier, labBest, markets } from "@/lib/data";

import { Section } from "@/components/Blocks";
import { RecentFrontierLaunches, FrontierList, LabList, MarketCard, RankBoard } from "@/components/Boards";

export const metadata: Metadata = {
  title: "Best AI Models Right Now: Rankings for Coding, Agents, Open Models, Image and Video",
  description: "Which AI model is best right now? Live rankings from Arena for overall, coding, agents, open-weights, math, writing, search, vision, image and video, plus the odds on who will be #1.",
  alternates: { canonical: "/rankings/" },
};

export default function RankingsPage() {
  const odds = markets.filter((m) => /best ai model|#1 ai model|chinese/i.test(m.title)).slice(0, 3);
  const names: Record<string,string> = Object.fromEntries(tasks);
  const ordered = [...boards].sort((a,b) => {
    const order:string[] = [...tasks.map(t=>t[0]), "open"];
    return order.indexOf(a.id)-order.indexOf(b.id);
  });
  return (
    <>
      <div className="kicker">SI Rankings</div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">AI rankings <span className="grad-text">by task</span></h1>
      <p className="mt-1 max-w-2xl text-muted">
        The combined ranking gives equal weight to Arena’s WebDev and agent results. Each task has its own leaderboard. Compare the leaders to see the exact settings and sample sizes.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {ordered.map(b=><a key={b.id} className="chip text-xs font-semibold hover:underline" href={`#${b.id}`}>{names[b.id]??b.label}</a>)}
        <a className="chip text-xs font-semibold hover:underline" href="#speed">Speed</a>
        <a className="chip text-xs font-semibold hover:underline" href="#value">Value</a>
      </div>
      <a href="/models/#finder" className="mt-4 inline-block text-sm font-bold hover:underline"><span className="text-accent">Choose a model by task and budget →</span></a>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {ordered.map(b=>{
          const leaders=choices.filter(m=>m.boards[b.id]?.pos<=2).sort((a,c)=>a.boards[b.id].pos-c.boards[b.id].pos);
          return <div key={b.id} id={b.id} className="min-w-0 scroll-mt-28">
            <RankBoard b={b} rows={5} />
            {leaders.length===2 && <a href={`/compare/#${leaders[0].slug},${leaders[1].slug},${b.id}`} className="mb-2 mt-2 inline-block text-sm font-bold hover:underline"><span className="text-accent">Compare the top two →</span></a>}
          </div>;
        })}
      </div>
      <ApiBoards />
      <div className="mt-5"><RecentFrontierLaunches /></div>
      {!boards.length && <p className="card mt-6 p-6 text-sm text-muted">Rankings are loading. Check back shortly.</p>}
      {frontier.length > 0 && (
        <Section title="Coding & agents" kicker="Select a model for its benchmarks" href="/models/" linkLabel="Full ranking">
          <div className="card p-3 sm:columns-2 sm:gap-6"><FrontierList items={frontier} limit={10} /></div>
        </Section>
      )}
      {labBest.length > 0 && (
        <Section title="Every lab, ranked" kicker="Each company's best model">
          <div className="card p-2 sm:p-3"><LabList items={labBest} /></div>
        </Section>
      )}
      {odds.length > 0 && (
        <Section title="Who will be #1 next?" kicker="The odds" href="/odds/" linkLabel="All odds">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{odds.map((m) => <MarketCard key={m.id} m={m} />)}</div>
        </Section>
      )}
      <p className="mt-8 text-xs text-faint">Source: Arena (arena.ai) public leaderboards. Variants of one model (high, max, thinking) are shown once at their best score. The agent board shows the aggregate IPS score multiplied by 100.</p>
    </>
  );
}
