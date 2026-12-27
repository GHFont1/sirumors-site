import type { Metadata } from "next";
import Link from "next/link";
import { ReviewNotes } from "@/components/RumorEvidence";
import { pagePath } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { pageItems, isIndexablePage } from "@/lib/pages";
import { labels, reviewFor, revisionsFor, sourcesFor, type Review } from "@/lib/rumorHistory";
import { History } from "./History";

export const metadata: Metadata = {
  title: "AI rumor tracker, sources, outcomes and corrections",
  description: "Trace AI rumors back to the earliest coverage we found. Check what happened, which details remain unverified and where we corrected a claim.",
  alternates: { canonical: "/rumors/" },
};

function Sources({reviews}: {reviews: Review[]}) {
  const names = [...new Set(reviews.flatMap(r => r.source ? [r.source] : []))];
  const entries = names.map(name => {
    const attributed = reviews.filter(r => r.source === name);
    const confirmed = attributed.filter(r => r.status === "confirmed").length;
    const incorrect = attributed.filter(r => r.status === "incorrect").length;
    const graded = confirmed + incorrect;
    return {name, attributed, graded, confirmed, incorrect, accuracy: graded >= 5 ? confirmed / graded : null};
  }).sort((a,b) => (b.accuracy ?? -1) - (a.accuracy ?? -1) || b.graded - a.graded || a.name.localeCompare(b.name));
  return <section id="sources" className="card scroll-mt-28 p-4 sm:p-5">
    <div className="kicker">Who called it?</div>
    <h2 className="mt-1 text-xl font-bold">Source track records</h2>
    <p className="mt-2 text-sm text-muted">We credit a source when the reporting identifies who made the claim. The first outlet in our feed may be repeating someone else.</p>
    <p className="mt-2 text-sm text-muted">We show a percentage after five full decisions for a source. It counts confirmed claims divided by confirmed and incorrect claims. Partial, disputed and open reports stay outside that calculation.</p>
    {!entries.some(e => e.accuracy != null) && <p className="mt-3 text-sm font-semibold">No source has five full decisions yet.</p>}
    {entries.map(e => <div key={e.name} className="mt-4 border-t border-line pt-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <strong>{e.name}</strong>
        {e.accuracy != null && <span className="tabular text-good">{Math.round(100 * e.accuracy)}% · {e.graded} decisions</span>}
      </div>
      <p className="mt-1 text-xs text-muted">{e.confirmed} confirmed · {e.incorrect} incorrect · {e.attributed.length - e.graded} unscored</p>
      {e.attributed.map(r => <Link key={r.id} href={pagePath(r.id) + "#evidence"} className="mt-3 block text-sm hover:underline">
        <span className="text-xs font-semibold text-accent">{labels[r.status]} →</span>
        <span className="mt-1 block">{r.claim}</span>
      </Link>)}
    </div>)}
  </section>;
}

export default function RumorsPage() {
  const pages = pageItems().filter(p => p.kind === "rumor" && isIndexablePage(p))
    .sort((a,b) => b.date.localeCompare(a.date));
  const rows = pages.filter(p => !reviewFor(p.id) || reviewFor(p.id)?.id === p.id).map(p => {
    const reports = sourcesFor(p.id,p.outlets);
    const review = reviewFor(p.id);
    const state = review?.status ?? "open";
    return {
      id: p.id, title: p.headline, date: p.date, href: pagePath(p.id) + "#evidence", state, label: labels[state],
      count: reports.length, outlets: [...reports.map(o => o.name), review?.source ?? ""].join(" "),
      first: reports.find(o => o.date)?.name, correction: revisionsFor(p.id).some(r => !!r.correction),
    };
  });
  const reviews = rows.flatMap(row => reviewFor(row.id) ?? []).sort((a,b) => b.reviewed.localeCompare(a.reviewed));
  const highlights = reviews.filter(r => r.status !== "open").slice(0,3);
  return <>
    <header className="pt-2">
      <div className="kicker">Reporting &amp; follow-ups</div>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">AI rumor tracker</h1>
      <p className="mt-2 max-w-2xl text-muted">Follow a claim from the earliest coverage we found to the evidence that confirmed, challenged or narrowed it.</p>
      <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-accent" aria-label="Rumor tracker">
        <a href="#history" className="hover:underline">Search history ↓</a>
        <a href="#sources" className="hover:underline">Source records ↓</a>
        <a href="#corrections" className="hover:underline">Corrections ↓</a>
      </nav>
    </header>
    <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_330px] [&>*]:min-w-0">
      <div>
        {highlights.length > 0 && <section className="mb-8">
          <h2 className="text-2xl font-extrabold tracking-tight">What happened next</h2>
          <div className="card mt-3 divide-y divide-line">
            {highlights.map((r,i) => <details key={r.id} open={i === 0} className="p-4">
              <summary className="cursor-pointer text-sm font-semibold">
                <span className="text-xs font-bold text-accent">{labels[r.status]} · Reviewed {fmtDate(r.reviewed)} UTC</span>
                <span className="mt-1 block text-base font-bold">{r.claim}</span>
              </summary>
              <ReviewNotes review={r} here={r.id}/>
              <Link className="mt-2 inline-block text-sm font-semibold hover:underline" href={pagePath(r.id) + "#evidence"}>Original report and sources →</Link>
            </details>)}
          </div>
        </section>}
        <History rows={rows}/>
      </div>
      <aside className="space-y-5">
        <Sources reviews={reviews}/>
        <section id="corrections" className="card scroll-mt-28 p-4 sm:p-5">
          <h2 className="text-xl font-bold">Corrections</h2>
          <p className="mt-2 text-sm text-muted">We keep the original report and explain any change to our assessment.</p>
          {rows.flatMap(row => revisionsFor(row.id).filter(r => r.correction)).sort((a,b) => b.reviewed.localeCompare(a.reviewed))
            .map(r => <Link key={r.id+r.reviewed} href={pagePath(r.id)+"#evidence"} className="mt-4 block border-t border-line pt-3 hover:underline">
              <span className="text-xs font-semibold text-muted">{fmtDate(r.reviewed)} UTC</span>
              <strong className="mt-1 block text-sm">{r.claim}</strong>
              <span className="mt-1 block text-sm text-muted">{r.correction}</span>
            </Link>)}
          <Link href="/contact/" className="mt-4 inline-block text-sm font-semibold hover:underline"><span className="text-accent">Report a mistake →</span></Link>
        </section>
        <section className="card p-4 text-sm text-muted sm:p-5">
          <h2 className="text-base font-bold text-text">How we review reports</h2>
          <p className="mt-2">We check the specific claim against later evidence. Confirmation applies only to the details named. A denial marks a dispute, and a missed estimate alone does not establish that a claim was false.</p>
          <p className="mt-2">History includes published reports with article text. Earlier records may lack precise publication times. Coverage counts include outlets that may have relied on one another.</p>
        </section>
      </aside>
    </div>
  </>;
}
