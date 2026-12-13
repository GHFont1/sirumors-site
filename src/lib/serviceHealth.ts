export const providers = [
  {name:"OpenAI",scope:"ChatGPT, Codex and API",host:"status.openai.com",logo:"openai"},
  {name:"Claude",scope:"Claude, Claude Code and API",host:"status.claude.com",logo:"anthropic"},
  {name:"Google Cloud",scope:"Vertex AI and Gemini API on Google Cloud",host:"status.cloud.google.com",logo:"google"},
];
export type Incident = {title:string;start:string;end:string|null;stage:string};
export type Snapshot = {checked:number; incidents:Incident[]; state:string};
type Entry = {name:string;created_at:string;resolved_at?:string;status:string};
type GoogleEntry = {external_desc:string;begin:string;end?:string;affected_products?:{title:string}[]};
export async function readStatus(host:string):Promise<Snapshot> {
  const get = async(path:string) => {
    const r = await fetch("https://"+host+path,{signal:AbortSignal.timeout(12000),credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});
    if(!r.ok) throw Error("Status feed unavailable");
    return r.json();
  };
  let incidents:Incident[];
  let state="No active incident reported";
  if(host==="status.cloud.google.com"){
    const rows:GoogleEntry[] = await get("/incidents.json");
    if(!Array.isArray(rows) || !rows.some(r=>r.affected_products?.length)) throw Error("Unknown Google format");
    incidents=rows.filter(r=>r.affected_products?.some(p=>/vertex ai|gemini/i.test(p.title)) || /vertex ai|gemini api/i.test(r.external_desc))
      .map(r=>({title:r.external_desc,start:r.begin,end:r.end||null,stage:r.end?"resolved":"active"}));
  } else {
    const [feed,summary] = await Promise.all([get("/api/v2/incidents.json"),get("/api/v2/summary.json")]);
    if(!summary.status?.indicator || !Array.isArray(feed.incidents)) throw Error("Unknown incident format");
    if(summary.status.indicator!=="none") state=summary.status.description || "Service issue reported";
    const seen = new Map<string,Entry>();
    for (const e of [...feed.incidents,...(summary.incidents??[])]) seen.set(e.id,e);
    incidents=[...seen.values()].map(e=>({title:e.name,start:e.created_at,end:e.resolved_at||null,stage:e.status}));
  }
  if(incidents.some(i=>!i.title || !i.stage || !Number.isFinite(Date.parse(i.start)) || (i.end && !Number.isFinite(Date.parse(i.end))))) throw Error("Incomplete incident");
  incidents.sort((a,b)=>Date.parse(b.start)-Date.parse(a.start));
  const active=incidents.filter(i=>!i.end && !["resolved","completed","postmortem"].includes(i.stage));
  if(active.length) state=active.length===1?"1 active incident":active.length+" active incidents";
  return {checked:Date.now(),state,incidents:[...active,...incidents.filter(i=>!active.includes(i)).slice(0,5)]};
}
