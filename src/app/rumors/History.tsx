"use client";
import { useState } from "react";
import { fmtDate } from "@/lib/format";

export type HistoryRow = {
  id: string; title: string; date: string; href: string; state: string; label: string;
  count: number; outlets: string; first?: string; correction: boolean;
};

export function History({rows}: {rows: HistoryRow[]}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const choices = [
    ["all", "All"], ["open", "Unconfirmed"], ["partial", "Partly confirmed"],
    ["confirmed", "Confirmed"], ["disputed", "Disputed"], ["incorrect", "Incorrect"],
    ["corrections", "Corrections"]
  ];
  const q = query.toLowerCase().trim();
  const shown = rows.filter(r => (filter === "all" || r.state === filter || (filter === "corrections" && r.correction))
    && (!q || (r.title + " " + r.outlets).toLowerCase().includes(q)));
  return <section id="history" className="scroll-mt-28">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-extrabold tracking-tight">Report history</h2>
      <label className="w-full sm:w-auto"><span className="sr-only">Search reports and sources</span>
        <input type="search" value={query} onChange={e => {setQuery(e.target.value); setLimit(12);}}
          placeholder="Search reports or outlets" className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm sm:w-64" />
      </label>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      {choices.filter(([key]) => key !== "incorrect" || rows.some(r => r.state === key)).map(([key,name]) =>
        <button key={key} type="button" onClick={() => {setFilter(key); setLimit(12);}} aria-pressed={key === filter}
          className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold ${filter === key ? "border-accent bg-chip text-accent" : "border-line text-muted hover:text-text"}`}>
          {name}
        </button>)}
    </div>
    <p aria-live="polite" className="mt-3 text-xs text-muted">{shown.length} {shown.length === 1 ? "report" : "reports"} · Latest first</p>
    <ol className="mt-1 divide-y divide-line">
      {shown.slice(0,limit).map(r => <li key={r.id}>
        <a href={r.href} className="group block py-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
            <span className={r.state === "confirmed" ? "text-good" : r.state === "disputed" ? "text-warn" : "text-accent"}>{r.label}</span>
            <time dateTime={r.date}>{fmtDate(r.date)}</time>
            {r.correction && <span className="text-warn">Correction</span>}
          </div>
          <h3 className="mt-1 text-base font-bold group-hover:underline">{r.title}</h3>
          <p className="mt-1 text-xs text-muted">{r.first && <>Earliest dated coverage · {r.first} · </>}
            {r.count === 1 ? "1 outlet" : r.count ? r.count + " outlets" : "No source list preserved"} · <strong>Evidence →</strong>
          </p>
        </a>
      </li>)}
    </ol>
    {shown.length > limit && <button type="button" onClick={() => setLimit(n => n + 24)}
      className="mt-2 w-full cursor-pointer rounded-xl border border-line p-3 text-sm font-semibold hover:bg-chip">Show more reports ↓</button>}
    {!shown.length && <button type="button" className="mt-2 cursor-pointer font-semibold text-accent"
      onClick={() => {setFilter("all"); setQuery(""); setLimit(12);}}>Clear filters</button>}
  </section>;
}
