"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {providers,readStatus,type Snapshot} from "@/lib/serviceHealth";
import {ResetClock} from "@/components/ResetClock";

export function ServicePanel({initial}:{initial:(Snapshot|null)[]}){
  const [rows,setRows]=useState(initial);
  const [failed,setFailed]=useState<boolean[]>([]);
  const [busy,setBusy]=useState(false);
  const [filter,setFilter]=useState("");
  const lock=useRef(false);
  const refresh=useCallback(async()=>{
    if(lock.current) return;
    lock.current=true;
    setBusy(true);
    try {
      const next=await Promise.all(providers.map(p=>readStatus(p.host).catch(()=>null)));
      setRows(old=>next.map((v,i)=>v??old[i]));
      setFailed(next.map(v=>!v));
    } finally {lock.current=false;setBusy(false);}
  },[]);
  useEffect(()=>{
    const check=()=>{if(!document.hidden) void refresh();};
    check();
    const timer=setInterval(check,120000);
    document.addEventListener("visibilitychange",check);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",check);};
  },[refresh]);
  const items=rows.flatMap((r,i)=>(r?.incidents??[]).map(item=>({...item,...providers[i]}))).filter(i=>!filter||i.host===filter).sort((a,b)=>Number(!!a.end)-Number(!!b.end)||Date.parse(b.start)-Date.parse(a.start));
  return <>
    <div className="my-5 flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-muted">Checks every 2 minutes while visible</p>
      <button className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-bold hover:border-accent" onClick={refresh} disabled={busy}>{busy?"Checking…":"↻ Check now"}</button>
    </div>
    <div className="grid gap-3 md:grid-cols-3" aria-live="polite">
      {providers.map((p,i)=>{
        const row=rows[i];
        const old=failed[i] || !row || !failed.length;
        const color=old?"var(--muted)":row.state.startsWith("No active")?"var(--good)":"var(--warn)";
        return <article className="card flex flex-col gap-2 p-5" key={p.host}>
          <h2 className="flex items-center gap-2 text-xl font-bold"><img alt="" className="rounded-lg bg-white" width="30" height="30" src={"/logos/"+p.logo+".png"}/>{p.name}</h2>
          <p className="grow text-sm text-muted">{p.scope}</p>
          <strong style={{color}}>{old ? (row?"Last report · "+row.state:"Status unavailable") : row.state}</strong>
          {failed[i] && <p className="text-sm text-muted">Latest check failed. Current status unknown.</p>}
          <p className="text-xs text-muted">{p.host}</p>
          {row && <p className="text-xs text-muted">Checked <ResetClock iso={new Date(row.checked).toISOString()}/></p>}
        </article>;
      })}
    </div>
    <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-bold">Recent incidents</h2>
      <select aria-label="Filter incidents" className="rounded-lg border border-line bg-surface p-2 text-sm" value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="">All services</option>{providers.map(p=><option key={p.host} value={p.host}>{p.name}</option>)}
      </select>
    </div>
    <div className="card divide-y divide-line">
      {!items.length && <p className="p-5 text-muted">No incident records available.</p>}
      {items.map((i,n)=><article className="p-4 sm:p-5" key={i.host+i.start+n}>
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{i.name} · {i.stage.replaceAll("_"," ")}</p>
        <h3 className="my-1 font-semibold">{i.title}</h3>
        <p className="text-xs text-muted">Reported <ResetClock iso={i.start}/>{i.end && <> · Resolved <ResetClock iso={i.end}/></>}</p>
      </article>)}
    </div>
  </>;
}
