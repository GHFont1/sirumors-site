import { ResetWatch } from "@/components/ResetClock";
import type { Metadata } from "next";
import { resetFacts, resetSnippet } from "@/lib/resetSeo";
import { ResetStatus } from "@/components/ResetAnswers";
import { NOW, resetHistory, xresetsAt } from "@/lib/data";
import { ResetExplorer } from "@/components/ResetExplorer";
import { LabResets } from "@/components/Boards";
import { Section, Stat } from "@/components/Blocks";

const snippet = resetSnippet("resets");
export const metadata: Metadata = {
  title: { absolute: snippet.title },
  description: snippet.description,
  alternates: { canonical: "/resets/" },
};

export default function ResetsPage() {
  const all = resetHistory();
  const done = all.filter((r) => r.status === "done");
  const in30 = done.filter((r) => NOW - Date.parse(r.date) < 30 * 86400000);
  const { typicalGap } = resetFacts();
  return (
    <>
      <div className="kicker">Resets</div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">AI usage resets <span className="grad-text">by plan</span></h1>
      <p className="mt-1 max-w-2xl text-muted">Check which accounts each report names. Banked credits can be saved for later. We track public reports separately from your personal account timer.</p>
      <p className="mt-2 text-sm text-muted">Times show when the public report was posted, converted to your time zone. Rollout times may vary.</p>
      <ResetWatch built={xresetsAt} known={all.slice(0,8).map(r=>r.id+"-"+r.status)} />
      <div className="grid gap-x-4 md:grid-cols-2"><ResetStatus name="Codex" />
      <ResetStatus lab="anthropic" name="Claude" /></div>

      <div className="mt-6"><LabResets items={all} /></div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Reset reports" value={in30.filter((r) => !r.banked && !r.partial).length} sub="All labs · last 30 days" tone="accent" />
        <Stat label="Banked credits" value={in30.filter((r) => r.banked).length} sub="Reports · last 30 days" />
        <Stat label="Typical OpenAI gap" value={typicalGap ? `~${typicalGap}d` : "—"} sub="Between recent public reports" />
      </div>

      <Section title="Reset history" kicker="Filter by product, plan and event">
        <ResetExplorer items={all.map(({id,product,title,status,banked,alsoBanked,partial,audience,url,date,quote,by,correction})=>({id,product,title,status,banked,alsoBanked,partial,audience,url,date,quote,by,correction}))} />
        <p className="mt-3 text-xs text-muted">We track official support notices and public posts from labs, their staff and Codex Updates. A plan appears only when the wording identifies it. Other reports stay visible under “Plan unspecified”.</p>
      </Section>
      <Section title="How we count usage resets" kicker="Method">
        <p className="text-muted">We group related posts from the same lab into one record. An announcement stays separate from completed resets until we record a completion. The typical gap is the median number of days between recent reset reports from the same lab, excluding same-day gaps. It is not a schedule. Report dates and day counts use Eastern time (ET).</p>
      </Section>
      <p className="mt-3 text-sm text-muted">Claude resets, Claude Code releases and Claude models: <a className="link-hover text-accent" href="/claude/">Claude tracker</a>. Codex releases and reset pace: <a className="link-hover text-accent" href="/codex/">Codex tracker</a>.</p>
    </>
  );
}
