import type { Metadata } from "next";
import Link from "next/link";
import { NOW, labAnnouncements, allReleases, companyBySlug, releaseLines, upcoming } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { NextUpCard, Section } from "@/components/Blocks";
import { Bars, ReleaseTimeline } from "@/components/Charts";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "AI release calendar, launches and estimated timing",
  description: "Every GPT, Claude, Gemini, Grok, Llama and DeepSeek release on one timeline, plus Optimus, Figure and robotaxis, with the next launch estimated from each lab's pace.",
  alternates: { canonical: "/releases/" },
};

export default function ReleasesPage() {
  const next = upcoming();
  const all = allReleases();
  const quarters: { label: string; value: number; tip: string }[] = [];
  const start = new Date(NOW); start.setUTCMonth(Math.floor(start.getUTCMonth() / 3) * 3 - 3 * 11, 1);
  for (let i = 0; i < 12; i++) {
    const q0 = new Date(start); q0.setUTCMonth(start.getUTCMonth() + i * 3);
    const q1 = new Date(q0); q1.setUTCMonth(q0.getUTCMonth() + 3);
    const a = q0.toISOString().slice(0, 10), b = q1.toISOString().slice(0, 10);
    const n = all.filter((r) => r.date >= a && r.date < b && releaseLines.find((l) => l.id === r.line)?.kind === "model").length;
    const qn = Math.floor(q0.getUTCMonth() / 3) + 1;
    quarters.push({ label: `Q${qn} ’${String(q0.getUTCFullYear()).slice(2)}`, value: n, tip: `Q${qn} ${q0.getUTCFullYear()}${i === 11 ? " (so far)" : ""}` });
  }
  const stale = releaseLines.filter(l => l.stale && !l.retired);
  const thin = releaseLines.filter(l => !l.retired && !l.expectedNext && !l.stale);
  const official = all.filter(r => r.source === "official" && Date.parse(r.date) <= NOW).slice(0,5);
  return (
    <>
      <div className="kicker">Release calendar</div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">AI launches and <span className="grad-text">what’s next</span></h1>
      <p className="mt-2 max-w-2xl text-muted">Check what shipped, then explore timing estimates based on the last three to five intervals between launches. We retire estimates as soon as their UTC date passes.</p>
      <nav className="mt-4 flex flex-wrap gap-4 text-sm font-bold text-accent">
        <a href="#calendar">Timing estimates ↓</a><a href="#watch">Awaiting dates ↓</a><a href="#log">All releases ↓</a>
      </nav>
      {official.length>0 && <Section title="Recently released" kicker="Lab announcements">
        <ol className="card divide-y divide-line px-4">
          {official.map(r=><li key={r.line+r.date+r.version} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
            <Logo slug={r.company} name={r.lineName} size={22}/>
            <Link className="font-bold hover:underline" href={r.page ?? "/releases/#log"}>{r.name} →</Link>
            <time className="text-xs text-muted sm:ml-auto" dateTime={r.date}>{fmtDate(r.date)}</time>
          </li>)}
        </ol>
      </Section>}
      <div className="scroll-mt-28" id="calendar" />
      <Section title="Upcoming estimates" kicker="Based on historical timing">
        <p className="mb-3 text-sm text-muted">The labs haven’t committed to these dates. Open each range to see how much past timing varied.</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {next.map(l => <NextUpCard key={l.id} l={l} />)}
        </div>
        {!next.length && <p>There are no current timing estimates.</p>}
      </Section>
      <div className="scroll-mt-28" id="watch" />
      <Section title="Awaiting dates" kicker="No current estimate">
        {stale.length > 0 && <div className="card divide-y divide-line px-4">
          {stale.map(l=><div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <Link href={`/c/${l.company}/`} className="font-semibold hover:underline">{l.name}</Link>
            <p className="text-sm text-muted">Previous estimate passed{l.expiredEstimate ? " · " + fmtDate(l.expiredEstimate) : ""}</p>
          </div>)}
        </div>}
        {thin.length > 0 && <p className="mt-3 text-sm text-muted">Fewer than three launch intervals on record for {thin.map(l=>l.name).join(", ")}. We’ll wait for more history.</p>}
      </Section>

      {labAnnouncements.length > 0 && <Section title="Official lab announcements">
        <ul className="card divide-y divide-line px-4">
          {labAnnouncements.map((item) => <li key={item.id} id={`lab-${item.id}`} className="py-3">
            <p className="text-xs text-muted">{item.lab} · <time dateTime={item.date}>{fmtDate(item.date)}</time></p>
            <p className="mt-1 font-semibold">{item.title}</p>
          </li>)}
        </ul>
      </Section>}

      <Section title="Timeline" kicker="All product lines, last 3 years">
        <div className="card p-4">
          <ReleaseTimeline
            lines={releaseLines.map((l) => ({ ...l, href: `/c/${l.company}/` }))}
            from={new Date(NOW - 3 * 365 * 86400000).toISOString().slice(0, 10)}
            to={new Date(NOW + 200 * 86400000).toISOString().slice(0, 10)}
            now={new Date(NOW).toISOString().slice(0, 10)}
          />
        </div>
      </Section>

      <Section title="Frontier model releases per quarter" kicker="Launch history">
        <div className="card p-4 pt-6"><Bars data={quarters} label="releases" height={180} /></div>
      </Section>

      <div className="scroll-mt-28" id="log" />
      <Section title="Release log">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted"><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5">Release</th><th className="px-4 py-2.5">Line</th><th className="px-4 py-2.5">Source</th></tr></thead>
            <tbody>
              {all.map((r) => {
                const c = companyBySlug(r.company);
                return (
                  <tr key={r.line + r.version + r.date} className="border-b border-line last:border-b-0">
                    <td className="tabular whitespace-nowrap px-4 py-2.5 text-muted">{fmtDate(r.date)}</td>
                    <td className="px-4 py-2.5 font-semibold">{r.name}</td>
                    <td className="px-4 py-2.5"><Link href={`/c/${r.company}/`} className="inline-flex items-center gap-1.5 hover:text-accent"><Logo slug={r.company} name={c?.name ?? r.lineName} size={16} /> {r.lineName}</Link></td>
                    <td className="px-4 py-2.5 text-xs text-muted">
                      {r.evidence ? <Link href={r.page ?? "/releases/"} className="hover:text-accent">{r.source === "official" ? <><span style={{ color: "var(--good)" }}>✓</span> {r.evidence.source}</> : `Reported by ${r.evidence.source}`}</Link> : "Historical record"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
