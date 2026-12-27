import { AnnouncedReset, PersonalTimer, ResetClock } from "./ResetClock";
import { xresetsAt } from "@/lib/data";
import { fmtResetDate } from "@/lib/format";
import { resetFacts, resetFaq, resetQA } from "@/lib/resetSeo";
import { Section } from "./Blocks";
import { NotifyButton } from "./NotifyButton";

type Lab = "openai" | "anthropic";

/** The one-line answer at the top of a reset page: did it reset today, and when is the next one. */
export function ResetStatus({ lab = "openai", name }: { lab?: Lab; name: string }) {
  const { last, banked, coming, nextGuess, nextBy } = resetFacts(lab);
  if (!last) return null;

  return (
    <div className="card mt-5 flex min-w-0 flex-col items-start gap-2 p-4 sm:p-5">
      <h2 className="text-xl font-extrabold tracking-tight">{name} resets</h2>
      <a className="text-sm font-bold text-accent hover:underline" href={last.url}>Latest reset report · <ResetClock iso={last.date} /></a>
      <p className="text-sm font-semibold">{last.audience ?? "Plan unspecified"} · @{last.by}</p>
      <details className="text-sm">
        <summary className="cursor-pointer text-accent">{last.correction ? "Source and correction" : "Source wording"}</summary>
        <blockquote className="mt-2 text-muted">{last.quote}</blockquote>
        {last.correction && <p className="mt-2">{last.correction}</p>}
      </details>
      {banked && <a className="text-sm text-accent hover:underline" href={banked.url}>Last banked credit · <ResetClock iso={banked.date} /></a>}
      {nextBy ? <AnnouncedReset iso={nextBy} /> : coming ? <span className="text-sm font-bold text-accent">Reset announcement posted <ResetClock iso={coming.announcedAt || coming.date} /></span>
        : nextGuess ? <span className="text-sm text-muted">Next likely around {fmtResetDate(nextGuess, false)} (estimate)</span> : <span className="text-sm text-muted">No confirmed next reset time</span>}
      <span className="w-full pt-1 sm:w-auto"><NotifyButton topic={lab === "anthropic" ? "claude" : "codex"} name={name} /></span>
      {xresetsAt && <p className="w-full text-xs text-muted">Feed updated <ResetClock iso={xresetsAt}/> · <a className="underline" href={lab === "openai" ? "/codex/#history" : "/claude/#history"}>View {name} history</a></p>}
      <p className="text-xs text-muted">Push alerts cover all tracked {lab === "openai" ? "OpenAI" : "Claude"} plans. For your own account, set a calendar reminder below.</p>
      <PersonalTimer name={name} />
    </div>
  );
}

/** Quick answers with FAQ markup; the visible text and the markup are the same words. */
export function ResetQuestions({ lab = "openai", name }: { lab?: Lab; name: string }) {
  const qa = resetQA(lab);
  const ld = resetFaq(lab);
  if (!qa.length) return null;
  return (
    <Section title={`${name} reset questions`} kicker="Quick answers">
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />}
      <div className="card divide-y divide-line">
        {qa.map(([q, a]) => (
          <div key={q} className="p-4"><h3 className="text-base font-bold text-text">{q}</h3><p className="mt-1 text-muted">{a}</p></div>
        ))}
      </div>
    </Section>
  );
}
