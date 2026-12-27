"use client";
import { useEffect, useState } from "react";
import type { choices } from "@/lib/comparison";
import { fmtDate } from "@/lib/format";
import { Costs } from "./Costs";
import { tasks } from "@/lib/modelTasks";

function rankingStatus({boards}: (typeof choices)[number]) {
  if (!boards.coding && !boards.agent) return boards.video || boards.image ? "Specialist board only" : "Awaiting both results";
  if (!boards.coding) return "Awaiting coding result";
  if (!boards.agent) return "Awaiting agent result";
  return "Awaiting a ranking";
}
export function Compare({models,first,second,dates,at}:{at:string;models:typeof choices;first:string;second:string;dates:Record<string,string>}) {
  const [ids, setIds] = useState([first,second]);
  const [focus,setFocus] = useState("");
  const [copied,setCopied] = useState("");
  const pair = ids.map(id => models.find(m => m.slug === id)!);
  const mediaOnly = pair.every(m=>(m.boards.image||m.boards.video) && !m.boards.overall && !m.rank);
  useEffect(() => {
    const read = () => {
      const [a,b,task] = location.hash.slice(1).split(",");
      setFocus(tasks.some(([id])=>id===task)?task:"");
      const left = models.some(m => m.slug===a) ? a : first;
      const right = models.some(m => m.slug===b && b!==left) ? b : left===second ? first : second;
      setIds([left,right]);
      setCopied("");
    };
    read();
    window.addEventListener("hashchange",read);
    return () => window.removeEventListener("hashchange",read);
  },[models,first,second]);
  return <section className="card mt-6 overflow-hidden">
    <div className="grid grid-cols-2 divide-x divide-line bg-surface-2">
      {pair.map((m,i) => <div className="min-w-0 p-3 sm:p-6" key={i}>
        <label className="kicker" htmlFor={"pick"+i}>{i ? "Second model" : "First model"}</label>
        <select id={"pick"+i} className="mt-2 block w-full rounded-lg border border-line bg-surface p-2 text-sm font-semibold" value={m.slug} onChange={e => {
          const next = [...ids]; next[i] = e.target.value; setIds(next); setFocus(""); setCopied(""); history.replaceState(null,"","#"+next.join(","));
        }}>{models.map(x => <option value={x.slug} key={x.slug} disabled={ids[1-i]===x.slug}>{x.model}</option>)}</select>
        <a href={m.href} className="mt-4 block break-words text-base font-extrabold tracking-tight hover:text-accent sm:text-2xl">{m.model}</a>
        <p className="text-xs text-muted">{m.orgName}{m.launched && " · "+fmtDate(m.launched)}</p>
        {m.rank ? (
          <a className="mt-3 inline-block text-sm font-bold hover:underline" href={`/models/${m.slug}/#benchmarks`}>
            <span className="block">#{m.rank} combined</span>
            <span className="text-accent">View benchmarks →</span>
          </a>
        ) : <p className="mt-3 text-sm font-semibold text-muted">{rankingStatus(m)}</p>}
      </div>)}
    </div>
    {!mediaOnly && !focus && <Costs pair={pair} at={at} />}
    {[...tasks].sort(([a],[b])=>Number(b===focus)-Number(a===focus)).map(([id, label]) => {
      const weight = id==="agent" || id==="coding" ? "50%" : "Reference only";
      const results = pair.map(m => m.boards[id]);
      if (!results.some(Boolean) && (pair.every(m=>!m.rank) || !["coding","agent"].includes(id))) return null;
      const agent = id === "agent";
      return <div key={id} className="border-t border-line">
        <h2 className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-chip px-3 py-2 text-sm font-bold sm:px-6">
          <span>{label} <span className="ml-1 text-xs font-semibold text-muted">· {weight}</span></span>
          <span className="text-xs font-normal text-muted">Arena · {dates[id] ? fmtDate(dates[id]) : "Date unavailable"}</span>
        </h2>
        <div className="grid grid-cols-2 divide-x divide-line">
          {results.map((r, i) => <div key={i} className="min-w-0 p-3 sm:px-6 sm:py-4">
            {r ? <>
              <div className="tabular flex flex-wrap items-baseline gap-x-2">
                <strong className="text-xl">#{r.pos}</strong>
                <span className="text-sm font-semibold">{(r.value ?? r.rating).toFixed(agent ? 2 : 1)} {agent ? "IPS ×100" : "Arena rating"}</span>
              </div>
              {r.raw && <p className="mt-1 break-words text-sm">{r.raw}</p>}
              <div className="tabular mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                <span>{r.votes > 0 ? r.votes.toLocaleString("en-US") + (agent ? " sessions" : " votes") : "Sample size unavailable"}</span>
                {r.lower != null && r.upper != null && <span>Confidence interval {r.lower.toFixed(agent ? 2 : 1)}–{r.upper.toFixed(agent ? 2 : 1)}</span>}
              </div>
            </> : <span className="text-sm text-muted">No result in this snapshot</span>}
          </div>)}
        </div>
      </div>;
    })}
    {!mediaOnly && focus && <Costs pair={pair} at={at} />}
    {mediaOnly && <p className="border-t border-line px-3 py-3 text-xs text-muted sm:px-6">Image and video generation costs vary by resolution and duration. We have no comparable media pricing for these settings.</p>}
    <p className="border-t border-line px-3 py-3 text-xs leading-relaxed text-muted sm:px-6">
      Each board shows the highest-rated setting for each model. Check the settings before comparing results.
      Confidence intervals show the uncertainty in each estimate. A higher rank alone does not prove a meaningful difference.
    </p>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
      <a className="text-sm font-semibold text-accent" href="/models/">Full rankings →</a>
      <button className="rounded-lg bg-chip px-4 py-2 text-sm font-semibold" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+"/compare/#"+[...ids,...(focus?[focus]:[])].join(","));setCopied("Link copied");}catch{location.hash=[...ids,...(focus?[focus]:[])].join(",");setCopied("Copy the address bar link");}}}>{copied || "Copy comparison link"}</button>
    </div>
  </section>;
}
