"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { sb } from "@/lib/supabase";

type Row = {id:string; author_id:string|null; title:string; body:string; reply_count:number; created_at:string};
type Entry = Row & {author?:string; reply?:string};
const ratings = ["Would use again", "Depends on the task", "Would switch"];
const prefix = (rating:string) => `[Review · ${rating}] `;

// One public forum post per review. Keep moderation, rate limits, deletion,
// replies and attribution on the existing board. Never seed a poll with votes.
export function ReaderPanel({path,title,model,category="general"}:{path:string;title:string;model?:string;category?:string}) {
  const {session,profile,openSignIn} = useAuth();
  const [rows,setRows] = useState<Entry[]>([]);
  const [busy,setBusy] = useState(false);
  const [loaded,setLoaded] = useState(false);
  const [problem,setProblem] = useState("");
  const [note,setNote] = useState("");
  const [text,setText] = useState("");
  const [pick,setPick] = useState("");
  const panel = useRef<HTMLElement>(null);
  const load = useCallback(async()=>{
    const c=sb();
    const {data,error}=await c.from("forum_threads").select("id,author_id,title,body,reply_count,created_at")
      .eq("link_url",path).eq("deleted",false).order("created_at",{ascending:false}).limit(100);
    if(error){setProblem("Discussion is unavailable. Try again shortly.");return}
    const list=(data ?? []) as Row[];
    const shown=list.slice(0,6).map(r=>r.id);
    if(shown.length){
      const [authors,replies]=await Promise.all([
        c.from("thread_list").select("id,author").in("id",shown),
        c.from("reply_list").select("thread_id,body,author").in("thread_id",shown).order("created_at",{ascending:false}).limit(30)
      ]);
      setRows(list.map(r=>{
        const reply=replies.data?.find(x=>x.thread_id===r.id);
        return {...r,author:authors.data?.find(x=>x.id===r.id)?.author,reply:reply && (reply.author ?? "Member")+" · "+reply.body};
      }));
    } else setRows([]);
    setLoaded(true); setProblem("");
  },[path]);
  useEffect(()=>{
    setRows([]);setLoaded(false);setText("");setNote("");setPick("");
    const el=panel.current;
    if(!el || !("IntersectionObserver" in window)){void load();return}
    const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();void load()}},{rootMargin:"400px"});
    observer.observe(el);return ()=>observer.disconnect();
  },[load]);
  const voters=new Set<string>();
  const counts=ratings.map(()=>0);
  if(model) for(const r of rows){
    const i=ratings.findIndex(t=>r.title.startsWith(prefix(t)));
    if(i>=0 && r.author_id && !voters.has(r.author_id)){
      counts[i]++;voters.add(r.author_id);
    }
  }
  async function post(e:React.FormEvent){
    e.preventDefault();
    if(!session){openSignIn("Sign in to join the discussion.");return}
    if(!profile?.username){setNote("Choose a username in your account before posting.");return}
    if(!text.trim() || (model && !pick) || busy)return;
    setBusy(true);setNote("");
    try{
      const {error}=await sb().from("forum_threads").insert({title:((model?prefix(pick):"Discussion · ")+title).slice(0,155),body:text.trim(),category,link_url:path,author_id:session.user.id});
      if(error){setNote("Could not publish. Check your username and forum posting limits.");return}
      setText("");setPick("");setNote("Published to the public forum.");await load();
    }catch{setNote("Unable to verify publication. Check the forum before retrying.")}
    finally{setBusy(false)}
  }
  return <section ref={panel} id="discussion" className="card mt-7 scroll-mt-28 p-4 sm:p-5">
    <h2 className="text-xl font-bold">{model ? "Would you use this model again?" : "Reader discussion"}</h2>
    {model && <p className="mt-1 text-xs text-muted">Public poll · Latest review per account among the last 100 posts. Reader opinions do not affect benchmark rankings.</p>}
    {problem && <p className="my-2 text-sm text-muted">{problem} <button onClick={load} className="underline">Retry</button></p>}
    <form className="mt-3" onSubmit={post}>
      {model && <fieldset className="mb-3 flex flex-wrap gap-2"><legend className="sr-only">Choose a response</legend>
        {ratings.map((v,i)=><button type="button" aria-pressed={v===pick} key={v} onClick={()=>setPick(v)} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${v===pick?"border-accent bg-chip":"border-line"}`}>{v} · {loaded?counts[i]:"…"}</button>)}
      </fieldset>}
      {session && <textarea required value={text} onChange={e=>setText(e.target.value)} maxLength={2500} aria-label={model?"Your model review":"Your comment"} placeholder={model?"Which task and settings did you try? What worked?":"Share an observation or a correction with its source."} className="w-full rounded-lg border border-line bg-bg p-3 text-base" />}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy||!!session&&(!text.trim()||!!model&&!pick)} className="rounded-lg bg-chip px-3 py-2 text-sm font-semibold disabled:opacity-60">{busy?"Publishing…":session?model?"Publish vote and review":"Post publicly":model?"Sign in to vote and review":"Sign in to comment"}</button>
        <a className="text-xs font-bold hover:underline" href="/forums/">All discussions →</a>
      </div>
      <p className="mt-2 text-xs text-muted">Comments and votes appear in the public forum under your username.</p>
      <span role="status" className="text-sm">{note}</span>
    </form>
    {rows.slice(0,6).map(r=><div key={r.id} className="mt-4 border-t border-line pt-3 text-sm">
      <div className="text-xs text-muted">{r.author ?? (r.author_id?"Member":"SI Rumors")} · {r.created_at.slice(0,10)}</div>
      {model && <strong>{ratings.find(t=>r.title.startsWith(prefix(t)))}</strong>}
      <p className="mt-1 line-clamp-4 break-words">{r.body}</p>
      {r.reply && <p className="mt-2 line-clamp-2 break-words border-l-2 border-line pl-3 text-muted">{r.reply}</p>}
      <a className="mt-2 inline-block font-semibold hover:underline" href={`/forums/thread/?id=${r.id}`}>{r.reply_count} replies · View thread →</a>
    </div>)}
  </section>;
}
