import { xresetsAt } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { resetFacts, resetFaq, resetQA, resetToday } from "@/lib/resetSeo";
import { Section } from "./Blocks";
import { NotifyButton } from "./NotifyButton";

type Lab = "openai" | "anthropic";

/** The one-line answer at the top of a reset page: did it reset today, and when is the next one. */
export function ResetStatus({ lab = "openai", name }: { lab?: Lab; name: string }) {
  const { last, banked, coming, nextGuess } = resetFacts(lab);
  if (!last) return null;
  const yes = resetToday(lab);
  return (
    <div className="card mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 p-4" style={{ borderColor: yes ? "var(--good)" : undefined }}>
      <span className="text-lg font-extrabold tracking-tight">{name} full reset today (UTC)? <span style={{ color: yes ? "var(--good)" : "var(--muted)" }}>{yes ? "Yes" : "None recorded"}</span></span>
      <a className="text-sm font-bold text-accent hover:underline" href={last.url}>Last full reset · {fmtDate(last.date)}</a>
      {banked && <a className="text-sm text-accent hover:underline" href={banked.url}>Last banked credit · {fmtDate(banked.date)}</a>}
      {coming ? <span className="text-sm font-bold text-accent">Reset announcement posted {fmtDate(coming.announcedAt || coming.date)}</span>
        : nextGuess ? <span className="text-sm text-muted">Next likely around {fmtDate(nextGuess, false)} (estimate)</span> : null}
      <span className="w-full pt-1 sm:ml-auto sm:w-auto sm:pt-0"><NotifyButton topic={lab === "anthropic" ? "claude" : "codex"} name={name} /></span>
      {xresetsAt && <p className="w-full text-xs text-muted">Feed updated <time dateTime={xresetsAt}>{fmtDate(xresetsAt)} at {xresetsAt.slice(11, 16)} UTC</time> · <a className="underline" href={lab === "openai" ? "/codex/#history" : "/claude/#history"}>View {name} history</a></p>}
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
