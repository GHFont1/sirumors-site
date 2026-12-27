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
  const main = boards.filter((b) => ["overall", "coding", "agent", "open"].includes(b.id));
  const more = boards.filter((b) => !main.includes(b));
  return (
    <>
      <div className="kicker">SI Rankings</div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">AI rankings <span className="grad-text">by task</span></h1>
      <p className="mt-1 max-w-2xl text-muted">
        The combined ranking gives equal weight to Arena’s WebDev and agent results. The individual boards below show which models lead on each task.
      </p>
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
      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        {main.map((b) => <div key={b.id} id={b.id} className="scroll-mt-32"><RankBoard b={b} /></div>)}
      </div>
      {odds.length > 0 && (
        <Section title="Who will be #1 next?" kicker="The odds" href="/odds/" linkLabel="All odds">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{odds.map((m) => <MarketCard key={m.id} m={m} />)}</div>
        </Section>
      )}
      <Section title="Best at everything else" kicker="Specialist leaderboards">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {more.map((b) => <div key={b.id} id={b.id} className="scroll-mt-32"><RankBoard b={b} rows={4} /></div>)}
        </div>
      </Section>
      <p className="mt-8 text-xs text-faint">Source: Arena (arena.ai) public leaderboards. Variants of one model (high, max, thinking) are shown once at their best score. The agent board shows the aggregate IPS score multiplied by 100.</p>
    </>
  );
}
