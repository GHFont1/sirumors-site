import { choices, comparisonDates, marketAt } from "@/lib/comparison";
import { Finder } from "./Finder";
import type { Metadata } from "next";
import Link from "next/link";
import { frontier, labBest } from "@/lib/data";
import { LabList, RecentFrontierLaunches } from "@/components/Boards";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "AI model finder and rankings by task, price and context",
  description: "Compare Arena WebDev and agent results, tested settings and confidence intervals for Claude, GPT, Gemini and other models.",
  alternates: { canonical: "/models/" },
};

export default function ModelsPage() {
  return (
    <>
      <div className="kicker">SI Rankings</div>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Find the right <span className="grad-text">AI model</span></h1>
      <Finder models={choices} dates={comparisonDates} at={marketAt} />
      <h2 className="mt-8 text-2xl font-bold tracking-tight">Coding &amp; agent rankings</h2>
      <p className="mt-2 max-w-2xl text-muted">We give web development and agent tasks equal weight. Select a model to see which settings Arena tested and how the results determined its rank.</p>
      <div className="mt-4"><RecentFrontierLaunches /></div>
      {!frontier.length && <p className="card mt-6 p-6 text-sm text-muted">Rankings are loading. Check back shortly.</p>}
      <div className="card mt-4 overflow-hidden">
        <div className="grid grid-cols-[1.6rem_1fr_3.5rem_3.5rem] items-center gap-1 bg-chip px-2 py-3 text-center text-xs font-bold text-muted sm:grid-cols-[3rem_1fr_7rem_7rem_9rem] sm:px-4">
          <span>#</span><span className="text-left">Model</span>
          <Link href="/rankings/#coding" className="hover:underline">Coding</Link>
          <Link href="/rankings/#agent" className="hover:underline">Agents</Link>
          <span className="hidden sm:block">Evidence</span>
        </div>
        <ol className="divide-y divide-line">
          {frontier.map(m => (
            <li key={m.slug}>
              <Link href={`/models/${m.slug}/#benchmarks`} className="tabular group grid grid-cols-[1.6rem_1fr_3.5rem_3.5rem] items-center gap-1 px-2 py-3 text-center text-sm hover:bg-chip sm:grid-cols-[3rem_1fr_7rem_7rem_9rem] sm:px-4">
                <span className="font-bold text-muted">{m.rank}</span>
                <span className="flex min-w-0 items-center gap-2 text-left">
                  <span className="hidden sm:flex"><Logo slug={m.company ?? undefined} name={m.orgName} size={28} /></span>
                  <span className="min-w-0">
                    <strong className="block break-words group-hover:underline">{m.model}</strong>
                    <span className="hidden text-xs text-muted sm:block">{m.orgName}{m.open ? " · open weights" : ""}</span>
                    <span className="text-xs text-accent sm:hidden">Benchmarks →</span>
                  </span>
                </span>
                {["coding", "agent"].map(id => <span key={id} className={m.boards[id].pos === 1 ? "font-bold text-good" : "font-semibold"}>#{m.boards[id].pos}</span>)}
                <span className="hidden text-xs font-bold text-accent sm:block">Benchmarks →</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <section id="method" className="card mt-6 scroll-mt-24 space-y-3 p-5 text-sm leading-relaxed text-muted">
        <h2 className="text-xl font-bold text-text">How the ranking works</h2>
        <p><strong className="text-text">Two tasks, equal weight.</strong> Arena’s WebDev board measures preferences between web projects. Its agent board combines signals from tool-using sessions. We use the published agent aggregate (IPS × 100). Chat, cost, speed and other tasks have no effect on the order.</p>
        <p><strong className="text-text">Which settings count?</strong> We keep the highest-rated setting of each model on each board, then number the remaining models by rating. A model can use different settings across boards. Only the {frontier.length} models with both results qualify. Each board place includes models that have just one result.</p>
        <p><strong className="text-text">How we combine different units.</strong> We assign 100 points to each board’s leader and zero to 20th place. Ratings in between earn points in proportion to their distance from those two ratings. Below 20th, points can fall to −50. We average the two point values, round to one decimal and break ties by the lower sum of the two places.</p>
        <p>The spacing depends on the field. A 20-point gap does not mean a model is 20% better. Check the tested settings and confidence intervals before drawing conclusions about close results.</p>
        <p>Source data from Arena’s lmarena-ai/leaderboard-dataset on Hugging Face, licensed under CC BY 4.0. SI Rumors groups settings and calculates the combined ranking.</p>
        <a className="inline-block font-bold hover:underline" href="/data/benchmarks.json" download><span className="text-accent">Download results and calculation inputs (JSON) ↓</span></a>
      </section>
      {labBest.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-extrabold tracking-tight">Highest-ranked model by lab</h2>
          <div className="card mt-3 p-2 sm:p-3"><LabList items={labBest} /></div>
        </>
      )}
    </>
  );
}
