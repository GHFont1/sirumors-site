"use client";
import { useEffect, useState } from "react";
import type { PickModel } from "@/lib/comparison";
import { fmtDate } from "@/lib/format";
import { Costs, count, defaultUsage } from "./Costs";
import { tasks } from "@/lib/modelTasks";
import { reportsFor, shared, type Run } from "@/lib/launchTests";
import { accents, reportKey, CodingRuns, LaunchTests, RunSummary } from "./Tests";

const views=[["launch","Launch tests"],["runs","Coding runs"],["cost","API cost"],["arena","Arena"]] as const;
type Props = {
  at:string; models:PickModel[]; first:string; second:string; dates:Record<string,string>;
  runs:Run[]; checked:string; mode?:"profile"|"fixed"|"picker";
};
export function Compare({models,first,second,dates,at,runs,checked,mode="picker"}:Props) {
  const [ids,setIds]=useState([first,second]);
  const [selection,setSelection]=useState("");
  const [copied,setCopied]=useState("");
  const [source,setSource]=useState("");
  const [effort,setEffort]=useState("best");
  const [usage,setUsage]=useState(defaultUsage);
  const pair=ids.map(id=>models.find(m=>m.slug===id)!);
  const reports=reportsFor(ids);
  const report=reports.find(r=>reportKey(r)===source)??reports[0];
  const level=runs.some(r=>r.effort===effort && pair.some(m=>m.model===r.model))?effort:"best";
  const focus=tasks.some(([id])=>id===selection)?selection:"";
  const hasRuns=pair.every(m=>runs.some(r=>r.model===m.model));
  function suggestedView(){
    if(reports.some(r=>shared(r,ids))) return "launch";
    if(hasRuns) return "runs";
    // Some models only have runs, or only a price. Keep their evidence visible.
    const lacksBoard=(m:PickModel)=>!Object.keys(m.boards).length;
    if(pair.some(m=>lacksBoard(m) && runs.some(r=>r.model===m.model))) return "runs";
    if(pair.some(m=>!lacksBoard(m))) return "arena";
    return pair.some(m=>m.api)?"cost":"launch";
  }
  const view=focus?"arena":selection||suggestedView();
  const key=ids.join(",");
  const editable=mode==="picker";
  useEffect(()=>{
    if(!editable) return;
    function read(){
      const [a,b,task,...args]=location.hash.slice(1).split(",");
      setSource(task==="launch"?args[0]||"":"");
      setEffort(task==="runs"?args[0]||"best":"best");
      setUsage(task==="cost" && args.length===3 && args.every(v=>/^[0-9]{1,9}$/.test(v) && count(v))?args:defaultUsage);
      setSelection([...views,...tasks].some(([id])=>id===task)?task:"");
      const left=models.some(m=>m.slug===a)?a:first;
      const right=models.some(m=>m.slug===b && b!==left)?b:left===second?first:second;
      setIds([left,right]);
      setCopied("");
    }
    read();
    window.addEventListener("hashchange",read);
    return ()=>window.removeEventListener("hashchange",read);
  },[models,first,second,editable]);
  function update(next:string[],tab:string){
    setSelection(tab);
    setIds(next);
    setCopied("");
    if(editable)history.replaceState(null,"","#"+next.join(",")+(tab?","+tab:""));
  }
  const detail=view==="launch" && report ? [reportKey(report)] : view==="runs" ? [level] :
    view==="cost" && usage.every(count) ? usage.map(count) : [];
  const url="/compare/#"+[key,focus||view,...detail].join(",");
  async function copy(){
    try{await navigator.clipboard.writeText(location.origin+url);setCopied("Link copied");}
    catch{setCopied(location.origin+url);}
  }
  return <section className="card mt-5 overflow-hidden" aria-label="Model comparison">
    <div className="grid grid-cols-2 items-start gap-y-2 px-3 py-4 sm:grid-cols-3 sm:px-5">
      <div className="hidden sm:block sm:self-center">
        <h2 className="text-lg font-bold">{editable?"Select models":"Compare models"}</h2>
        {editable?<a className="text-sm text-muted hover:text-accent" href="/models/">View rankings →</a>:
          <a className="text-sm font-semibold text-accent hover:underline" href={url}>Choose any two →</a>}
      </div>
      {pair.map((m,i)=>{
        const locked=mode==="fixed" || (mode==="profile" && !i);
        return <div key={i} className="min-w-0 px-1 sm:px-3">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-muted">
            <span className="inline-block size-2.5 rounded-full" style={{background:accents[i]}}/>
            {i?"Compare with":editable?"First model":"Model"}
          </div>
          {locked?<div className="flex min-h-11 items-center break-words text-sm font-bold sm:text-base">{m.model}</div>:
            <div className="relative flex min-h-11 items-center justify-between gap-1 rounded-lg border border-line bg-bg px-2 py-1 text-sm font-bold hover:border-accent focus-within:outline-2 focus-within:outline-accent sm:px-3 sm:text-base">
              <span aria-hidden className="min-w-0 [overflow-wrap:anywhere]">{m.model}</span>
              <svg aria-hidden width="14" height="10" className="shrink-0 text-muted" viewBox="0 0 14 10"><path stroke="currentColor" strokeWidth="2" fill="none" d="m2 2 5 5 5-5"/></svg>
              <select id={"pick"+i} aria-label={i?"Compare with":"First model"} className="absolute inset-0 h-full w-full cursor-pointer bg-bg text-base text-text opacity-0"
              value={m.slug} onChange={e=>{
                const next=[...ids];next[i]=e.target.value;
                setSource(""); setEffort("best");
                update(next,selection);
              }}>
              {models.map(x=><option value={x.slug} key={x.slug} disabled={ids[1-i]===x.slug}>{x.model}</option>)}
            </select></div>}
          <div className="mt-1 break-words text-xs text-muted">
            {m.rank?<a href={mode==="profile" && !i?"#discussion":m.href+"#discussion"} className="hover:text-accent hover:underline">Reader reviews →</a>:
              m.href?<a href={m.href} className="hover:underline">{m.launched?"Release details":"View board"} →</a>:"Coding runs only"}
          </div>
        </div>;
      })}
    </div>
    <div role="group" aria-label="Comparison view" className="grid grid-cols-[1.2fr_1.2fr_1fr_.8fr] border-y border-line bg-bg px-1 pt-1 sm:grid-cols-4 sm:px-4">
      {views.map(([id,label])=><button key={id} type="button" aria-pressed={view===id}
        onClick={()=>update(ids,id)}
        className="min-h-11 border-b-2 border-transparent text-xs font-bold text-muted hover:text-text aria-pressed:border-accent aria-pressed:text-accent max-[365px]:text-[11px] sm:text-sm">{label}</button>)}
    </div>
    <div hidden={view!=="launch"}>
      <LaunchTests pair={pair} list={reports} report={report} onReport={s=>{setSource(s);setCopied("");}}/>
      {hasRuns && <RunSummary pair={pair} runs={runs} open={()=>update(ids,"runs")}/>}
    </div>
    <div hidden={view!=="runs"}><CodingRuns pair={pair} runs={runs} checked={checked} level={level} setLevel={l=>{setEffort(l);setCopied("");}}/></div>
    <div hidden={view!=="cost"}><Costs pair={pair} at={at} usage={usage} onChange={v=>{setUsage(v);setCopied("");}}/></div>
    <div hidden={view!=="arena"}>
      <div className="grid grid-cols-2 divide-x divide-line">
        {pair.map(m=><div key={m.slug} className="min-w-0 break-words p-3 text-sm sm:px-6">
          <strong>{m.model}</strong>
          <p className="mt-1 text-xs text-muted">{m.rank?"#"+m.rank+" · WebDev & agents":"No combined rank"}</p>
        </div>)}
      </div>
    {[...tasks].sort(([a],[b])=>Number(b===focus)-Number(a===focus)).map(([id, label]) => {
      const weight = id==="agent" || id==="coding" ? "50% of rank" : "Reference only";
      const results = pair.map(m => m.boards[id]);
      if (!results.some(Boolean) && (pair.every(m=>!m.rank) || !["coding","agent"].includes(id))) return null;
      const agent = id === "agent";
      return <div key={id} className="border-t border-line">
        <h2 className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-chip px-3 py-2 text-sm font-bold sm:px-6">
          <span><a className="hover:underline" href={"/rankings/#"+id}>{label} →</a> <span className="ml-1 text-xs font-semibold text-muted">· {weight}</span></span>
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
      <p className="border-t border-line px-3 py-3 text-xs leading-relaxed text-muted sm:px-6">
        WebDev and agent tasks each count for half the rank. Arena shows each model’s highest-rated setting per board. Confidence intervals show uncertainty in the ratings.
      </p>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3 py-3 text-xs font-semibold sm:px-5 sm:text-sm">
      <div className="flex flex-wrap gap-3 sm:gap-5">
        {!editable && <a className="text-accent sm:hidden" href={url}>Choose any two →</a>}
        <a className="hover:underline" href="/models/#method">Ranking method</a>
        <a className="hover:underline" href="/data/benchmarks.json" download>Data &amp; sources ↓</a>
      </div>
      {copied.startsWith("http")?<input aria-label="Comparison link" readOnly value={copied} onFocus={e=>e.target.select()} className="max-w-full rounded border border-line bg-bg p-2"/>:
        <button className="rounded-lg bg-chip px-3 py-2 hover:text-accent" onClick={copy}>{copied || "Copy comparison link"}</button>}
    </div>
  </section>;
}
