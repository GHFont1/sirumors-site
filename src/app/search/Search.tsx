"use client";
import { useEffect, useState } from "react";
type Result={path:string;title:string;text?:string;date?:string;type:string};
const norm=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function Search(){
  const [items,set]=useState<Result[]>([]);
  const [q,query]=useState("");
  const [error,fail]=useState(false);
  const [limit,more]=useState(30);
  useEffect(()=>{fetch("/data/search.json").then(r=>r.json()).then(set).catch(()=>fail(true))},[]);
  const words=norm(q).split(" ").filter(Boolean);
  const matches=items.filter(i=>words.every(w=>norm(i.title+" "+i.type+" "+(i.text??"")).includes(w)));
  return <>
    <input autoFocus aria-label="Search SI Rumors" type="search" maxLength={120} placeholder="Try Opus 5.6 or Codex reset" className="my-5 w-full rounded-xl border border-line bg-surface p-4 text-base" value={q} onChange={e=>{query(e.target.value);more(30)}}/>
    <p role="status" className="text-sm text-muted">{error?"Search unavailable. Reload to retry.":!items.length?"Loading the index…":!words.length?"Explore tools and models":matches.length+" results"}</p>
    <ul className="mt-2 divide-y divide-line">{matches.slice(0,limit).map(i=><li key={i.path}><a href={i.path} className="block py-3 hover:text-accent"><span className="block text-xs text-muted">{i.type} {i.date}</span><strong>{i.title}</strong></a></li>)}</ul>
    {limit<matches.length&&<button className="mt-4 rounded-lg bg-chip px-4 py-2 font-semibold" onClick={()=>more(limit+30)}>More results</button>}
  </>;
}
