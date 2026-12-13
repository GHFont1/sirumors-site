import type { Metadata } from "next";
import Link from "next/link";
import { boardsPublished, companyBySlug, frontier, labBest } from "@/lib/data";
import { LabList, RecentFrontierLaunches } from "@/components/Boards";
import { fmtDate } from "@/lib/format";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "Best Frontier AI Models Right Now, Ranked",
  description: "See new releases and compare Claude, GPT, Gemini and Grok on Arena coding and agent results. Chat results are shown separately.",
  alternates: { canonical: "/models/" },
};

const COLS: [string, string][] = [["coding", "Coding"], ["agent", "Agents"], ["overall", "Chat"], ["hard", "Hard chat"]];

export default function ModelsPage() {
  return (
    <>
      <div className="kicker">SI Rankings</div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Best frontier models <span className="grad-text">right now</span></h1>
      <p className="mt-1 max-w-2xl text-muted">One list, in order. Each model is scored on the work it finishes: Arena&apos;s coding and agent boards (100 = the leader on both). Chat-vote placings are shown beside it but don&apos;t change the score. Tap a model for its reference page.</p>
      <Link className="mt-3 inline-block font-bold text-accent" href="/compare/">Compare any two models →</Link>
      <div className="mt-4"><RecentFrontierLaunches /></div>
      {!frontier.length && <p className="card mt-6 p-6 text-sm text-muted">Rankings are loading. Check back shortly.</p>}
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
              <th className="p-3 w-10">#</th><th className="p-3">Model</th><th className="p-3 text-right">Score</th>
              {COLS.map(([id, label]) => <th key={id} className="hidden p-3 text-right sm:table-cell">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {frontier.map((m) => {
              const co = m.company ? companyBySlug(m.company) : undefined;
              return (
                <tr key={m.slug} className="border-b border-line last:border-0 hover:bg-chip">
                  <td className="tabular p-3 font-extrabold" style={m.rank === 1 ? { color: "var(--accent-2)" } : undefined}>{m.rank}</td>
                  <td className="p-3">
                    <Link href={`/models/${m.slug}/`} className="flex items-center gap-2.5">
                      <Logo slug={co?.slug} name={m.orgName} size={24} />
                      <span className="min-w-0">
                        <span className="block font-bold link-hover">{m.rank === 1 ? "👑 " : ""}{m.model}</span>
                        <span className="block text-[11px] text-muted">{co?.name ?? m.orgName}{m.open ? " · open weights" : ""}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="tabular p-3 text-right font-extrabold">{Math.round(m.score)}</td>
                  {COLS.map(([id]) => <td key={id} className="tabular hidden p-3 text-right text-muted sm:table-cell">{m.boards[id] ? `#${m.boards[id].pos}` : "—"}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {labBest.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-extrabold tracking-tight">Every lab, ranked</h2>
          <p className="mt-1 text-sm text-muted">Each company&apos;s best model and where it places among all models, including Grok, DeepSeek, Qwen and Kimi.</p>
          <div className="card mt-3 p-2 sm:p-3"><LabList items={labBest} /></div>
        </>
      )}
      <p className="mt-3 text-xs text-faint">Source: Arena (arena.ai) public leaderboards{boardsPublished ? `, published ${fmtDate(boardsPublished)}` : ""}. A model must be on both the coding and agent boards. Score is by rating, not place: 100 matches the board leader, 0 matches the 20th model. Overall and hard-problem columns are chat votes, shown for reference only; &ldquo;—&rdquo; means the model isn&apos;t on that board.</p>
    </>
  );
}
