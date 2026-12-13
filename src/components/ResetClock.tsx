"use client";
import { useEffect, useState } from "react";

export function ResetClock({iso}:{iso:string}) {
  const [local,setLocal] = useState(false);
  useEffect(()=>setLocal(true),[]);
  const date = new Date(iso);
  const utc = date.toISOString().slice(0,19).replace("T"," ")+" UTC";
  return <time dateTime={iso} title={utc}>{local ? date.toLocaleString("en-US",{
    month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",second:"2-digit",timeZoneName:"short"
  }) : utc}</time>;
}

export function PersonalTimer({name}:{name:string}) {
  const key = "si-refill-"+name;
  const [at,setAt] = useState("");
  const [now,setNow] = useState(0);
  useEffect(()=>{
    try { setAt(localStorage.getItem(key) || ""); } catch {}
    setNow(Date.now());
  },[key]);
  useEffect(()=>{
    if (!at) return;
    const timer = setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[at]);
  const remaining = Math.ceil((Date.parse(at)-now)/1000);
  const countdown = [Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60].map(n=>String(n).padStart(2,"0")).join(":");
  function update(value:string) {
    setAt(value);
    setNow(Date.now());
    try { if(value) localStorage.setItem(key,value); else localStorage.removeItem(key); } catch {}
  }
  return <details className="mt-3 w-full min-w-0 border-t border-line pt-3 text-sm" open={at ? true : undefined}>
    <summary className="cursor-pointer font-bold">My {name} refill timer</summary>
    <p className="my-2 text-xs text-muted">Enter the refill time shown in your account in your local time zone. This countdown stays in this browser.</p>
    <div className="flex flex-wrap items-center gap-3">
      <input className="min-w-0 max-w-full rounded-lg border border-line bg-surface p-2" aria-label={name+" local refill"} type="datetime-local" value={at} onChange={e=>update(e.target.value)} />
      {at && <><span className="tabular text-lg font-bold text-accent">{remaining>0 ? countdown : "Timer finished"}</span>
        <button className="underline" onClick={()=>update("")}>Clear</button></>}
    </div>
  </details>;
}

type Report = {id:string;date:string;title:string;url:string;status:string};
export function ResetWatch({built,known}:{built:string;known:string[]}) {
  const [updates,setUpdates] = useState<Report[]>([]);
  const [checked,setChecked] = useState(built);
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    let closed=false;
    async function check(){
      if(document.hidden) return;
      try {
        const r=await fetch("/data/reset-times.json",{cache:"no-store",signal:AbortSignal.timeout(12000)});
        if(!r.ok) throw Error();
        const data:{at:string;latest:Report[]}=await r.json();
        if(closed) return;
        if(Date.parse(data.at)>=Date.parse(built)) {
          setUpdates(data.latest.filter(e=>!known.includes(e.id+"-"+e.status) && e.url.startsWith("/n/")));
          setChecked(data.at);
        }
        setFailed(false);
      } catch { if(!closed) setFailed(true); }
    }
    void check();
    const timer=setInterval(check,120000);
    document.addEventListener("visibilitychange",check);
    return ()=>{closed=true;clearInterval(timer);document.removeEventListener("visibilitychange",check);};
  },[built,known]);
  return <div aria-live="polite" className="mt-3 text-sm text-muted">
    {failed?"Refresh unavailable · Last feed":"Last feed update"} · <ResetClock iso={checked} />
    {updates.map(r=><a key={r.id} className="card mt-2 block p-3 font-bold text-accent" href={r.url}>{r.title} · <ResetClock iso={r.date}/> →</a>)}
    {updates.length>0 && <button className="mt-2 underline" onClick={()=>location.reload()}>Refresh dashboard</button>}
  </div>;
}
