"use client";
import { useEffect, useState } from "react";
import { fmtDate, resetDay } from "@/lib/format";

// Use a deterministic first render across WebKit, Chromium and Node (different
// locale punctuation). Switch to the reader's clock once the browser is ready.
const eastern = new Intl.DateTimeFormat("en-US", {
  timeZone:"America/New_York",hourCycle:"h23",hour:"2-digit",minute:"2-digit",second:"2-digit"
});
function initialTime(date:Date, timeOnly:boolean) {
  const [hours,minutes,seconds]=eastern.format(date).split(":");
  const day=timeOnly?"":fmtDate(resetDay(date.getTime()))+", ";
  return day+(Number(hours)%12||12)+":"+minutes+(timeOnly?"":":"+seconds)+(Number(hours)<12?" AM ET":" PM ET");
}

export function ResetClock({iso,timeOnly=false}:{iso:string;timeOnly?:boolean}) {
  const [local,setLocal] = useState(false);
  useEffect(()=>setLocal(true),[]);
  const date = new Date(iso);
  const utc = date.toISOString().slice(0,19).replace("T"," ")+" UTC";
  return <time dateTime={iso} title={utc}>{local ? date.toLocaleString("en-US",{
    ...(!timeOnly && {month:"short",day:"numeric",year:"numeric",second:"2-digit"} as const),
    hour:"numeric",minute:"2-digit",timeZoneName:"short"
  }) : initialTime(date,timeOnly)}</time>;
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
    const timer = setInterval(()=>{
      setNow(Date.now());
      if (Date.parse(at) <= Date.now()) clearInterval(timer);
    },1000);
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
      {remaining > 0 && <CalendarReminder iso={at} title={"Check my "+name+" refill"} />}
      {at && <><span className="tabular text-lg font-bold text-accent">{remaining>0 ? countdown : "Timer finished"}</span>
        <button className="underline" onClick={()=>update("")}>Clear</button></>}
    </div>
  </details>;
}

type Report = {id:string;date:string;title:string;url:string;status:string};
export function ResetWatch({built,known,quiet=false}:{built:string;known:string[];quiet?:boolean}) {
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
  if (quiet && !updates.length) return null;
  return <div aria-live="polite" className="mt-3 text-sm text-muted">
    {quiet ? "New reset report" : <>{failed?"Refresh unavailable · Last feed":"Last feed update"} · <ResetClock iso={checked} /></>}
    {updates.map(r=><a key={r.id} className="card mt-2 block p-3 font-bold text-accent" href={r.url}>{r.title} · <ResetClock iso={r.date}/> →</a>)}
    {updates.length>0 && <button className="mt-2 underline" onClick={()=>location.reload()}>{quiet ? "Refresh updates" : "Refresh dashboard"}</button>}
  </div>;
}

// Calendar files stay in this browser until explicitly downloaded. Calendar clients
// handle reminders even when this page is closed, without a second push subscription.
export function CalendarReminder({iso, title}: {iso: string; title: string}) {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return null;
  const stamp = (ms:number)=>new Date(ms).toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z");
  const text = title.replace(/[\r\n,;\\]/g," ");
  function download() {
    const body = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//SI Rumors//Reminders//EN","BEGIN:VEVENT",
      "UID:"+stamp(at)+"-"+text.replace(/[^a-z0-9]/gi,"")+"@sirumors.com","DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(at),
      "DTEND:"+stamp(at+5*60000),"SUMMARY:"+text,"BEGIN:VALARM","TRIGGER:-PT5M","ACTION:DISPLAY",
      "DESCRIPTION:"+text,"END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");
    const href = URL.createObjectURL(new Blob([body],{type:"text/calendar;charset=utf-8"}));
    const a = document.createElement("a");
    a.href=href; a.download="SI-Rumors-reminder.ics"; a.click();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
  }
  return <button className="text-left text-xs font-semibold text-accent hover:underline" onClick={download}>Calendar reminder · 5 min before ↓</button>;
}

export function AnnouncedReset({iso}: {iso:string}) {
  const [passed,setPassed] = useState<boolean|null>(null);
  useEffect(()=>{
    const update=()=>setPassed(Date.now()>=Date.parse(iso));
    update(); const timer=setInterval(update,30000);
    return ()=>clearInterval(timer);
  },[iso]);
  return <div className="rounded-lg bg-chip px-3 py-2 text-sm">
    <p className="font-semibold">Announced deadline · <ResetClock iso={iso} /></p>
    <p className="mt-1 text-xs text-muted">{passed ? "The deadline passed. Check for a new completion report." : "Timing and eligibility can change. Check your account."}</p>
    {passed === false && <CalendarReminder iso={iso} title="Check the announced OpenAI reset" />}
  </div>;
}
