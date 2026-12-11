import { archiveYears } from "@/lib/archive";
import { historicalModels } from "@/lib/data";
import { fmtDate } from "@/lib/format";

export const metadata = {
  title: "AI news, releases and usage reset archive",
  description: "Browse SI Rumors coverage by year, including usage resets, release notes, videos and previous model rankings.",
  alternates: { canonical: "/archive/" },
};

export default function Archive() {
  return <div className="mx-auto max-w-3xl py-6">
    <div className="kicker">SI Rumors</div>
    <h1 className="mt-2 text-3xl font-extrabold">Coverage archive</h1>
    <p className="mt-2 text-muted">Browse AI news, rumors, releases, videos and usage resets by publication year.</p>
    <div className="card my-6 divide-y divide-line">
      {[...archiveYears()].map(([year, pages]) => <a className="flex justify-between p-4 hover:bg-chip" key={year} href={`/archive/${year}/`}>
        <strong className="text-accent">{year}</strong><span>{pages.length} {pages.length === 1 ? "entry" : "entries"} →</span>
      </a>)}
    </div>
    {historicalModels.length > 0 && <>
      <h2 className="text-xl font-bold">Past model rankings</h2>
      <p className="my-2 text-muted">For the latest results, see the <a className="text-accent underline" href="/models/">current model rankings</a>.</p>
      {historicalModels.map(m => <a className="flex flex-wrap justify-between gap-2 border-b border-line py-3 hover:text-accent" key={m.slug} href={`/models/${m.slug}/`}>{m.model}<span className="text-muted">{fmtDate(m.asOf)}</span></a>)}
    </>}
  </div>;
}
