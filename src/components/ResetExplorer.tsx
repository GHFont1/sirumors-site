"use client";

import { useState } from "react";
import { ResetClock } from "./ResetClock";
import type { XReset } from "@/lib/data";

type Item = Pick<XReset, "id" | "product" | "title" | "status" | "banked" | "partial" | "audience" | "url" | "date" | "quote" | "by" | "correction">;
const kind = (r: Item) => r.status === "coming" ? "Announcements" : r.banked ? "Banked credits" : r.partial ? "Partial refills" : "Resets";

export function ResetExplorer({items}: {items: Item[]}) {
  const [product, setProduct] = useState("");
  const [type, setType] = useState("");
  const [plan, setPlan] = useState("");
  const [limit, setLimit] = useState(12);
  const filtered = items.filter(r => (!product || product === r.product) && (!type || type === kind(r)) && (!plan || (plan === "unspecified" ? !r.audience : plan === r.audience)));
  const times = filtered.filter(r=>r.status==="done" && !r.banked && !r.partial).map(r=>Date.parse(r.date));
  const days = times.slice(1).map((at,i)=>Math.round((times[i]-at)/86400000)).sort((a,b)=>a-b);
  function select(label:string,value:string,set:(v:string)=>void,options:string[]){
    return <label className="min-w-0 text-xs font-semibold text-muted">{label}
      <select value={value} onChange={e=>{set(e.target.value);setLimit(12)}} className="mt-1 block w-full rounded-lg border border-line bg-surface p-2 text-sm text-text">
        <option value="">All</option>
        {[...new Set(options)].sort().map(v=><option key={v} value={v}>{v==="unspecified"?"Plan unspecified":v}</option>)}
      </select>
    </label>;
  }
  return <div className="card p-4">
    <div className="grid gap-3 sm:grid-cols-3">
      {select("Product",product,setProduct,items.map(r=>r.product))}
      {select("Audience named in report",plan,setPlan,items.map(r=>r.audience || "unspecified"))}
      {select("Event",type,setType,items.map(kind))}
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span role="status">{filtered.length} {filtered.length===1?"report":"reports"}</span>
      {(product || type || plan) && <button className="text-accent underline" onClick={()=>{setProduct("");setPlan("");setType("");setLimit(12)}}>Clear filters</button>}
    </div>
    {(product || plan && plan!=="unspecified") && days.length>=3 && <p className="mt-2 text-sm text-muted">
      Across {times.length} matching resets the time between reports ranged from {days[0]} to {days.at(-1)} days, rounded to the nearest day. Banked credits and partial refills are excluded.
    </p>}
    <ol className="divide-y divide-line">
      {filtered.slice(0,limit).map(r=><li key={r.id} className="py-4">
        <div className="text-xs text-muted"><ResetClock iso={r.date}/> · @{r.by}</div>
        <a href={r.url} className="mt-1 block font-bold hover:underline">{r.title} →</a>
        <p className="mt-1 text-xs font-semibold text-muted">{r.audience ?? "Plan unspecified"} · {kind(r)}</p>
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-accent">{r.correction ? "Source and correction" : "Source wording"}</summary>
          <blockquote className="mt-2 border-l-2 border-line pl-3 text-muted">{r.quote}</blockquote>
          {r.correction && <p className="mt-2">{r.correction}</p>}
        </details>
      </li>)}
    </ol>
    {filtered.length>limit && <button className="mt-2 text-sm font-bold text-accent" onClick={()=>setLimit(n=>n+12)}>Show more reports ↓</button>}
    {!filtered.length && <p className="mt-3 text-sm text-muted">No matching reports. Try including reports that didn’t name a plan.</p>}
  </div>;
}
