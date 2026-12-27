"use client";
import { useState } from "react";
import type { PickModel } from "@/lib/comparison";
import { tasks, cost, fits, dollars, stamp } from "@/lib/modelTasks";
import { fmtDate } from "@/lib/format";

export function Finder({models, dates, at}: {models:PickModel[];dates:Record<string,string>;at:string}) {
  const [job,setJob]=useState("coding");
  const [budget,setBudget]=useState(0);
  const [context,setContext]=useState(0);
  const media=["image","video"].includes(job);
  const task=tasks.find(t=>t[0]===job)!;
  const filtered=!media && (context>0 || budget>0);
  const matches=models.filter(m=>m.boards[job] && (!filtered || (m.api && m.api.context>=context &&
    (!budget || (fits(m.api,10000,1000) && cost(m.api)<=budget))))).sort((a,b)=>a.boards[job].pos-b.boards[job].pos);
  const style="mt-1 block w-full min-w-0 rounded-lg border border-line bg-surface p-2.5 text-sm font-semibold text-text";
  return <section id="finder" className="card mt-5 scroll-mt-28 p-4 sm:p-5">
    <h2 className="text-xl font-bold tracking-tight">Which AI should I use?</h2>
    <div className="mt-3 grid gap-3 sm:grid-cols-3">
      <label className="min-w-0 text-xs font-semibold text-muted">Task
        <select className={style} value={job} onChange={e=>setJob(e.target.value)}>
          {tasks.map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {!media && <><label className="min-w-0 text-xs font-semibold text-muted">Max cost per text request
        <select className={style} value={budget} onChange={e=>setBudget(Number(e.target.value))}>
          <option value={0}>Any price</option>
          {[0.01,0.03,0.05,0.1,0.25].map(n=><option key={n} value={n}>{dollars(n)}</option>)}
        </select>
      </label>
      <label className="min-w-0 text-xs font-semibold text-muted">Minimum context window
        <select className={style} value={context} onChange={e=>setContext(Number(e.target.value))}>
          <option value={0}>Any size</option>
          {[128000,256000,500000,1000000].map(n=><option key={n} value={n}>{n.toLocaleString("en-US")} tokens</option>)}
        </select>
      </label></>}
    </div>
    <div className="mt-4" aria-live="polite">
      <p className="text-sm text-muted">{task[2]} {dates[job] && <>Arena · {fmtDate(dates[job])}</>}</p>
      {!matches.length ? <p className="mt-3 text-sm font-semibold">No verified match. Try a different task or looser limits.</p> :
        <ol className="mt-2 grid gap-2 md:grid-cols-3">{matches.slice(0,3).map((m,i)=>{
          const row=m.boards[job];
          const other=matches[i===0?1:0];
          return <li key={m.slug} className={`min-w-0 rounded-xl border p-3 ${i===0?"border-accent bg-chip":"border-line"}`}>
            <div className="text-xs font-bold text-accent">{i===0?"Highest match":"Alternative"} · #{row.pos} on board</div>
            <div className="mt-1 break-words font-bold">{row.raw ?? m.model}</div>
            <p className="mt-1 text-xs text-muted">{row.rating} {job==="agent"?"IPS × 100":"rating"} · {row.votes.toLocaleString("en-US")} {job==="agent"?"sessions":"votes"}</p>
            {!media && <p className="mt-1 text-xs text-muted">{m.api && fits(m.api,10000,1000)?dollars(cost(m.api))+" · "+m.api.context.toLocaleString("en-US")+" context tokens":"Text estimate unavailable"}</p>}
            <a className="mt-2 inline-block text-sm font-bold hover:underline" href={other?`/compare/#${m.slug},${other.slug},${job}`:m.href}><span className="text-accent">{other?"Compare results":"View results"} →</span></a>
          </li>;
        })}</ol>}
    </div>
    <p className="mt-3 text-xs leading-relaxed text-muted">Highest Arena placements among the models in our comparison tool. {!media && <>Estimates use 10,000 input and 1,000 output tokens at OpenRouter base prices. Tools and media cost extra. Price and context filters require a verified API listing. {at && <>Checked {stamp(at)}.</>}</>}</p>
    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold"><a href={`/rankings/#${job}`}>Task rankings →</a><a href="/rankings/#speed">Speed and value →</a><a href="/compare/">Compare any two →</a></div>
  </section>;
}
