// Standard on-demand text routes only. Ambiguous names, dated aliases, experimental
// variants and cross-lab collisions must not acquire another model's terms.
const vendor = {qwen:"alibaba", moonshotai:"moonshot", "z-ai":"zai", "x-ai":"xai", mistralai:"mistral", "meta-llama":"meta"};
const key = name => name.toLowerCase().replace(/[ _-]/g,"");
const clean = raw => raw.replace(/\s*\((?:max|low|medium|high|xhigh|thinking)\)$/i,"");
function price(v) {
  if ((typeof v !== "string" && typeof v !== "number") || String(v).trim() === "") return null;
  return Number.isFinite(+v) && +v >= 0 ? Number((+v * 1e6).toFixed(6)) : null;
}
export function matchRoute(model, routes) {
  const names = new Set(Object.values(model.boards).flatMap(b=>b.raw ? [key(clean(b.raw))] : []));
  const match = routes.filter(r=>{
    if (!/^[a-z0-9-]+\/[a-zA-Z0-9._-]+$/.test(r.id)) return false;
    const [org,name] = r.id.split("/");
    if ((vendor[org] ?? org)!==model.org || !names.has(key(name))) return false;
    if (r.expiration_date && Date.parse(r.expiration_date)<=Date.now()) return false;
    return r.architecture?.input_modalities?.includes("text") && r.architecture?.output_modalities?.includes("text");
  });
  if(match.length!==1) return;
  const r=match[0], input=price(r.pricing?.prompt), output=price(r.pricing?.completion);
  if(input==null || output==null || !Number.isInteger(r.context_length) || r.context_length<=0) return;
  return {id:r.id,input,output,context:r.context_length,maxOutput:r.top_provider?.max_completion_tokens ?? undefined,
    inputs:r.architecture.input_modalities,tools:r.supported_parameters?.includes("tools"),effort:r.reasoning?.default_effort ?? undefined};
}

// OpenRouter's published throughput column. Ignore BYOK-only routes and rows
// without a measurement. Never interpret an absent sample as zero.
export function speedRange(html, at) {
  const speeds=[];
  for (const table of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
    if(!/Throughput/i.test(table[1]) || !/Provider/i.test(table[1]))continue;
    for(const row of table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
      if(/BYOK only/i.test(row[1])) continue;
      const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
      for(const [,cell] of cells) {
        const m=cell.replace(/<[^>]*>/g,"").trim().match(/^([\d,]+(?:\.\d+)?)\s*tok\/s$/i);
        if(m && Number(m[1].replaceAll(",",""))>0)speeds.push(Number(m[1].replaceAll(",","")));
      }
    }
    if(speeds.length)break;
  }
  if(speeds.length)return {min:Math.min(...speeds),max:Math.max(...speeds),n:speeds.length,at};
}

async function publicData(url, json) {
  const res = await fetch(url,{signal:AbortSignal.timeout(8000),headers:{"user-agent":"SI Rumors model directory (sirumors.com)"}});
  if(!res.ok || res.url!==url)throw new Error("catalog unavailable");
  return json ? res.json() : res.text();
}

export async function marketSnapshot(ranked, partial, previous) {
  const at=new Date().toISOString();
  if (previous?.at && Date.now()-Date.parse(previous.at)<60*60*1000) return previous;
  const {data}=await publicData("https://openrouter.ai/api/v1/models",true);
  const models={};
  const todo=[];
  for(const m of [...ranked,...partial.filter(m=>Object.values(m.boards).some(b=>b.pos<=10))]){
    const r=matchRoute(m,data);
    if(!r || models[m.slug])continue;
    models[m.slug]=r;
    const old=previous?.models?.[m.slug];
    if(old?.id===r.id && old.speed && Date.now()-Date.parse(old.speed.at)<6*3600*1000)r.speed=old.speed;
    if(todo.length<18 && (m.rank<=15 || !m.rank))todo.push(r);
  }
  if (Object.keys(models).length<5)throw new Error("insufficient exact route matches");
  const deadline=Date.now()+20000;
  for(let i=0;i<todo.length && Date.now()<deadline;i+=3) {
    await Promise.all(todo.slice(i,i+3).map(async r=>{
      if(r.speed)return;
      try {
        const html=await publicData("https://openrouter.ai/"+r.id,false);
        r.speed=speedRange(html,at);
      } catch { /* Show unavailable when a provider table is missing. */ }
    }));
  }
  return {at,models};
}
