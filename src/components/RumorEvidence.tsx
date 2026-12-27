import Link from "next/link";
import { pagePath } from "@/lib/data";
import type { PageItem } from "@/lib/pages";
import { fmtDate } from "@/lib/format";
import { labels, reviewFor, revisionsFor, sourcesFor, utc, type Review } from "@/lib/rumorHistory";

export function ReviewNotes({review, here}: {review: Review; here?: string}) {
  return <div className="mt-2 text-sm leading-relaxed">
    <p>{review.note}</p>
    {review.correction && <p className="mt-2 border-l-2 border-accent pl-3 text-muted"><strong>Correction · {fmtDate(review.reviewed)} UTC. </strong>{review.correction}</p>}
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      {review.evidence.filter(e => e.id !== here).map(e =>
        <Link className="font-semibold hover:underline" key={e.id} href={pagePath(e.id)}><span className="text-accent">{e.label} →</span></Link>)}
    </div>
  </div>;
}

export function RumorEvidence({page}: {page: PageItem}) {
  const history = revisionsFor(page.id);
  const review = reviewFor(page.id);
  const sources = sourcesFor(page.id, page.outlets);
  const first = sources.find(s => s.date);
  return <section id="evidence" className="card mt-5 scroll-mt-28 p-4 sm:p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-lg font-bold">What the evidence shows</h2>
      <span className="chip">{labels[review?.status ?? "open"]}</span>
    </div>
    {review ? <>
      <p className="mt-3 font-semibold">{review.claim}</p>
      <ReviewNotes review={review} here={page.id}/>
      {!review.correction && <p className="mt-2 text-xs text-muted">Reviewed {fmtDate(review.reviewed)} UTC</p>}
    </> : <p className="mt-2 text-sm text-muted">We have no verified outcome for this report. Additional coverage can repeat the same underlying source.</p>}
    {history.length > 1 && <details className="mt-3 text-sm">
      <summary className="cursor-pointer font-semibold">Earlier assessments</summary>
      {history.slice(0,-1).map(r => <div key={r.reviewed} className="my-3">
        <b>{fmtDate(r.reviewed)} UTC · {labels[r.status]}</b><ReviewNotes review={r} here={page.id}/>
      </div>)}
    </details>}
    {sources.length > 0 && <div className="mt-4 border-t border-line pt-3 text-sm">
      {first?.date && <p><strong>Earliest dated coverage we tracked</strong> · {first.name} · {utc(first.date)}</p>}
      <details className="mt-2">
        <summary className="cursor-pointer font-semibold">Coverage history · {sources.length} {sources.length === 1 ? "outlet" : "outlets"}</summary>
        <p className="mt-2 text-xs text-muted">These are publication times from our feeds. Earlier reports may exist elsewhere. Outlets can cite one another.</p>
        <ol className="mt-2 divide-y divide-line">
          {sources.map(s => <li key={s.name} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
            <span className="font-semibold">{s.name}{s.domain && s.domain !== s.name && <span className="ml-2 text-xs font-normal text-muted">{s.domain}</span>}</span>
            <span className="tabular text-xs text-muted">{s.date ? utc(s.date) : "Time unavailable"}</span>
          </li>)}
        </ol>
      </details>
    </div>}
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
      <Link className="font-semibold hover:underline" href="/rumors/#history">Track other reports →</Link>
      <Link className="font-semibold hover:underline" href="/rumors/#sources">Source records →</Link>
      <Link className="font-semibold hover:underline" href="/contact/">Report an error →</Link>
    </div>
  </section>;
}
