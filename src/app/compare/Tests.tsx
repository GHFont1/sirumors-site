"use client";
import type { PickModel } from "@/lib/comparison";
import { fmtDate } from "@/lib/format";
import { shared, type Report, type Run } from "@/lib/launchTests";

export const accents=["var(--accent)","var(--accent-2)"];
const money=(n:number)=>n.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:3});
const count=(n:number)=>n.toLocaleString("en-US");
const effortName=(id:string)=>id==="na"?"Fixed":id==="xhigh"?"XHigh":id[0].toUpperCase()+id.slice(1);
const select="min-w-0 max-w-full cursor-pointer rounded-lg border border-line bg-surface px-2 py-2 text-sm font-semibold text-text hover:border-accent";
type Value={text:string;percent?:number;detail?:string};
function Row({title,caption,values}:{title:string;caption?:string;values:(Value|undefined)[]}){
  return <div className="grid grid-cols-2 items-center gap-y-1 border-t border-line px-3 py-3 sm:grid-cols-3 sm:px-5">
    <div className="col-span-2 flex flex-wrap items-baseline gap-x-2 text-sm font-semibold sm:col-span-1 sm:block sm:pr-3">
      {title}{caption && <span className="block text-xs font-normal text-muted">{caption}</span>}
    </div>
    {values.map((v,i)=><div key={i} className="min-w-0 self-start px-1 text-sm sm:px-3">
      {v ? <><strong className="tabular text-base sm:text-lg">{v.text}</strong>
        {v.percent!=null && <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-chip">
          <div className="h-full rounded-full" style={{width:v.percent+"%",background:accents[i]}}/>
        </div>}
        {v.detail && <div className="mt-1 text-xs text-muted">{v.detail}</div>}
      </> : <span className="text-xs text-muted">No result</span>}
    </div>)}
  </div>
}

export const reportKey=(r:Report)=>r.lab.toLowerCase().replace(/[^a-z]+/g,"-")+"-"+r.date;
export function LaunchTests({pair,list,report,onReport}:{pair:PickModel[];list:Report[];report?:Report;onReport:(id:string)=>void}){
  const ids=pair.map(m=>m.slug);
  if(!report)return <p className="p-5 text-sm text-muted">No verified launch table for this pair. Check the Arena and coding results.</p>;
  return <section>
    <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-2 px-3 py-3 sm:px-5">
      <h2 className="text-sm font-bold"><span className="hidden sm:inline">Launch report</span><span className="sm:hidden">Report</span></h2>
      <select className={select} aria-label="Launch report" value={reportKey(report)} onChange={e=>onReport(e.target.value)}>
        {list.map(r=><option key={r.url} value={reportKey(r)}>{r.lab} · {fmtDate(r.date)}{shared(r,ids)?"":" (one model)"}</option>)}
      </select>
    </div>
    {!shared(report,ids) && <p className="px-4 py-2 text-sm text-muted">This report covers only one selection. Choose a different report to check other tests.</p>}
    {report.tests.filter(t=>ids.some(id=>t.results[id])).map(t=>
      <Row key={t.name} title={t.name} caption={t.topic} values={ids.map(id=>{
        const r=t.results[id];
        return r && {text:r.score.toFixed(1)+"%",percent:r.score,detail:[
          r.effort && effortName(r.effort.toLowerCase()),r.cost!=null && money(r.cost)+"/task",
          r.outputTokens!=null && count(r.outputTokens)+" output tokens"
        ].filter(Boolean).join(" · ")};
      })}/>
    )}
    <p className="border-t border-line px-3 py-3 text-xs leading-relaxed text-muted sm:px-5">
      <strong>{report.lab} · {report.title}</strong> · {fmtDate(report.date)}. {report.note || "Per-task costs are estimates. Effort and tools can differ between models."} Scores apply to this report only.
    </p>
  </section>;
}

export function RunSummary({pair,runs,open}:{pair:PickModel[];runs:Run[];open:()=>void}){
  const best=pair.map(m=>runs.find(r=>r.model===m.model));
  if(!best.every(Boolean)) return null;
  return <div className="bg-surface-2">
    <Row title="Cost per coding attempt" caption="Cognition · FrontierCode · Best scores" values={best.map(r=>r&&({
      text:money(r.cost),detail:count(r.outputTokens)+" output tokens · "+effortName(r.effort)
    }))}/>
    <button className="px-3 pb-3 text-sm font-semibold text-accent hover:underline sm:px-5" onClick={open}>Compare effort and token use →</button>
  </div>;
}

export function CodingRuns({pair,runs,checked,level,setLevel}:{pair:PickModel[];runs:Run[];checked:string;level:string;setLevel:(s:string)=>void}){
  const groups=pair.map(m=>runs.filter(r=>r.model===m.model));
  const order=["none","minimal","low","medium","high","xhigh","max","na"];
  const levels=[...new Set(groups.flat().map(r=>r.effort))].sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  const shown=groups.map(g=>level==="best"?g[0]:g.find(r=>r.effort===level));
  const [a,b]=shown;
  return <section>
    <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-2 px-3 py-3 sm:px-5">
      <h2 className="text-sm font-bold">FrontierCode 2.0 Main</h2>
      {!!levels.length && <label className="text-xs font-semibold text-muted">Effort{" "}
        <select className={select} value={level} onChange={e=>setLevel(e.target.value)}>
          <option value="best">Best score</option>
          {levels.map(l=><option key={l} value={l}>{effortName(l)}</option>)}
        </select>
      </label>}
    </div>
    {!levels.length ? <p className="p-4 text-sm text-muted">Neither model has a verified coding run in this snapshot.</p> : <>
      <Row title="Coding score" caption="Weighted rubric" values={shown.map(r=>r&&({text:r.score.toFixed(2)+"%",percent:r.score,detail:r.harness+" · "+effortName(r.effort)}))}/>
      <Row title="Functional pass rate" values={shown.map(r=>r&&({text:r.passRate.toFixed(2)+"%",percent:r.passRate}))}/>
      <Row title="Output tokens" caption="Average per attempt" values={shown.map(r=>r&&({text:count(r.outputTokens)}))}/>
      <Row title="Cost per attempt" caption="Average in USD" values={shown.map(r=>r&&({text:money(r.cost)}))}/>
      {a && b && a.cost!==b.cost && <p className="bg-accent/5 px-3 py-3 text-sm sm:px-5">{pair[a.cost<b.cost?0:1].model} cost <b>{money(Math.abs(a.cost-b.cost))} less per attempt</b> at these settings.</p>}
      {shown.map(r=>r?.note && <p key={r.model} className="px-4 py-2 text-xs text-muted">{r.model} · {r.note}</p>)}
      <p className="border-t border-line px-3 py-3 text-xs leading-relaxed text-muted sm:px-5">Cognition · 132 tasks · Checked {fmtDate(checked)}. Cost uses list prices with public discounts. Token counts cover output only. Effort names and tools differ by provider.</p>
    </>}
  </section>;
}
