"use client";
import { useEffect, useState } from "react";
import type { choices } from "@/lib/comparison";
import { fmtDate } from "@/lib/format";
const fields = [["coding","Coding"],["agent","Agents"],["overall","Chat"],["hard","Hard prompts"]];
export function Compare({models,first,second,dates}:{models:typeof choices;first:string;second:string;dates:Record<string,string>}) {
  const [ids, setIds] = useState([first,second]);
  const [copied,setCopied] = useState("");
  const pair = ids.map(id => models.find(m => m.slug === id)!);
  useEffect(() => {
    const read = () => {
      const [a,b] = location.hash.slice(1).split(",");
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
          const next = [...ids]; next[i] = e.target.value; setIds(next); setCopied(""); history.replaceState(null,"","#"+next.join(","));
        }}>{models.map(x => <option value={x.slug} key={x.slug} disabled={ids[1-i]===x.slug}>{x.model}</option>)}</select>
        <a href={m.href} className="mt-4 block break-words text-base font-extrabold tracking-tight hover:text-accent sm:text-2xl">{m.model}</a>
        <p className="text-xs text-muted">{m.orgName}{m.launched && " · "+fmtDate(m.launched)}</p>
        <p className="mt-3 text-sm font-bold text-accent">{m.rank ? `#${m.rank} · SI score ${m.score}` : "Awaiting a ranking"}</p>
      </div>)}
    </div>
    {fields.map(([id,label]) => {
      const results = pair.map(m => m.boards[id]);
      return <div key={id} className="border-t border-line">
        <h2 className="flex justify-between gap-2 bg-chip px-3 py-2 text-sm font-bold sm:px-6">{label}<span className="text-xs font-normal text-muted">Arena · {dates[id] ? fmtDate(dates[id]) : "No data"}</span></h2>
        <div className="grid grid-cols-2 divide-x divide-line">{results.map((r,i) => <div key={i} className="p-3 sm:px-6">
          {r ? <><strong className="tabular text-xl" style={{color:results[1-i] && r.pos < results[1-i].pos ? "var(--good)" : undefined}}>#{r.pos}</strong><span className="ml-2 text-sm text-muted">{r.rating} {id==="agent"?"points":"Elo"}</span></> : <span className="text-sm text-muted">No result yet</span>}
        </div>)}</div>
      </div>;
    })}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
      <a className="text-sm font-semibold text-accent" href="/models/">Full rankings →</a>
      <button className="rounded-lg bg-chip px-4 py-2 text-sm font-semibold" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+"/compare/#"+ids.join(","));setCopied("Link copied");}catch{location.hash=ids.join(",");setCopied("Copy the address bar link");}}}>{copied || "Copy comparison link"}</button>
    </div>
  </section>;
}
