"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthProvider";

type StoryKeys={date:string; kind:string; follows:string[]};
const key="sir-favorites-v1";
const visit="sir-home-visit";
const tabs=[["all","Latest"],["following","Following"],["new","Since last visit"],["reset","Resets"],["release","Releases"],["rumor","Rumors"],["breaking","Breaking"]];
const labels=["WebDev","Agent tasks","Writing","Images"];

export function TaskSwitcher({children}:{children:ReactNode[]}){
  const [job,setJob]=useState(0);
  return <section className="card p-4">
    <div className="kicker">Arena results</div>
    <h2 className="mt-1 text-xl font-bold tracking-tight">Which model fits the job?</h2>
    <div className="my-3 grid grid-cols-2 gap-1 rounded-lg bg-bg p-1">{labels.map((label,i)=>
      <button key={label} onClick={()=>setJob(i)} aria-pressed={job===i} className="rounded-md px-1 py-2 text-sm font-semibold text-muted aria-pressed:bg-chip aria-pressed:text-text">{label}</button>)}</div>
    {children.map((board,i)=><div key={i} hidden={i!==job}>{board}</div>)}
    <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold"><a href="/models/#finder" className="hover:underline"><span className="text-accent">Find a model →</span></a><a href="/compare/" className="hover:underline">Compare →</a></div>
  </section>;
}

export function BriefFeed({items,picks,children}:{items:StoryKeys[];picks:{id:string;name:string}[];children:ReactNode[]}){
  const {follows}=useAuth();
  const [local,setLocal]=useState<string[]>([]);
  const [tab,setTab]=useState("all");
  const [previous,setPrevious]=useState(0);
  const [ready,setReady]=useState(false);
  const [saved,setSaved]=useState(true);
  useEffect(()=>{
    try{
      const old=JSON.parse(localStorage.getItem(key)||"[]");
      if(Array.isArray(old))setLocal(old.filter(k=>typeof k==="string"));
      const now=Date.now(),last=Number(localStorage.getItem(visit)||0);
      const prior=last&&now-last<30*60000 ? Number(sessionStorage.getItem("sir-home-before")||last) : last;
      setPrevious(prior);
      if(document.visibilityState==="visible"){
        sessionStorage.setItem("sir-home-before",String(prior));
        localStorage.setItem(visit,String(now));
      }
    }catch{setSaved(false)}
    setReady(true);
  },[]);
  const toggle=(k:string)=>{
    const next=local.includes(k)?local.filter(t=>t!==k):[...local,k];
    setLocal(next);
    try{localStorage.setItem(key,JSON.stringify(next))}catch{setSaved(false)}
  };
  const isNew=(u:StoryKeys)=>previous>0&&Date.parse(u.date)>previous;
  const followed=(u:StoryKeys)=>u.follows.some(k=>local.includes(k)||follows.has(k));
  const show=(u:StoryKeys,i:number)=>tab==="all"?i>0:tab==="following"?followed(u):tab==="new"?isNew(u):u.kind===tab;
  return <div>
    {tab==="all"&&children[0]}
    <div className="my-4 flex flex-wrap gap-1" aria-label="Filter updates">{tabs.map(([id,label])=>
      <button key={id} aria-pressed={id===tab} className="rounded-lg px-2.5 py-2 text-[13px] max-[365px]:px-1.5 max-[365px]:text-[12px] font-semibold text-muted hover:bg-chip aria-pressed:bg-chip aria-pressed:text-accent" onClick={()=>setTab(id)}>{label}{id==="new"&&previous>0?" · "+items.filter(isNew).length:""}</button>)}</div>
    {tab==="following"&&<section className="card mb-4 p-4">
      <h2 className="text-lg font-bold">Follow your tools</h2>
      <p className="mt-1 text-sm text-muted">These picks stay {saved?"on this browser":"until the page closes"}. Your <a href="/me/" className="underline">account follows</a> also appear here.</p>
      <div className="mt-3 flex flex-wrap gap-2">{picks.filter(p=>!p.id.startsWith("model:")||local.includes(p.id)).map(p=><button key={p.id} disabled={!ready} aria-pressed={local.includes(p.id)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold aria-pressed:border-accent aria-pressed:text-accent" onClick={()=>toggle(p.id)}>{local.includes(p.id)?"✓":"+ "} {p.name}</button>)}</div>
      <label className="mt-3 block text-sm font-semibold">Follow a model
        <select value="" className="mt-1 block w-full rounded-lg border border-line bg-bg p-2" onChange={e=>{if(e.target.value)toggle(e.target.value)}}>
          <option value="">Select a model…</option>{picks.filter(p=>p.id.startsWith("model:")&&!local.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
    </section>}
    {tab==="new"&&previous>0&&<p className="mb-3 text-sm text-muted">Published since {new Date(previous).toLocaleString()} · Up to 14 days of highlights</p>}
    {!items.some(show)&&<p className="card p-4 text-sm text-muted">{tab==="new"&&!previous?"Your next visit will show what changed since today.":tab==="following"&&!local.length&&!follows.size?"Choose a topic above to build your feed.":"No matching highlights in the past 14 days."} <a href="/news/" className="underline">Browse all news</a></p>}
    <div className="divide-y divide-line border-t border-line">{items.map((u,i)=>show(u,i)?<div key={i}>{children[i]}</div>:null)}</div>
  </div>;
}
