// Indexes supply candidate IDs only. Re-read author, text and timestamp from
// the individual post when the public profile endpoint misses a report.
import { ACCOUNTS, classify } from "./resets-core.mjs";
import { reviewedSource } from "./reset-history.mjs";
const indexes = [
  ["google","https://gemini-resets.com/api/v1/resets"],
  ["anthropic","https://reset-tracker.com/claude/"]
];
async function get(url) {
  const res=await fetch(url,{signal:AbortSignal.timeout(9000),headers:{"user-agent":"sirumors.com resets"}});
  if(!res.ok) throw Error("HTTP "+res.status);
  return res.text();
}
export async function discover(store, read=get, log=console.log) {
  const discovered=[];
  await Promise.all(indexes.map(async ([company,url])=>{
    try {
      const body=await read(url);
      const links=company==="google" ? JSON.parse(body).data.map(row=>row.source?.url).join(" ") : body;
      const pending=new Map();
      for(const [,raw,id] of links.matchAll(/https:\/\/x\.com\/(\w+)\/status\/(\d{18,20})\b/gi)){
        const handle=raw.toLowerCase();
        const account=ACCOUNTS.find(a=>a.company===company && a.handle===handle);
        if(!account || store[id] || reviewedSource({id})) continue;
        pending.set(id,account);
      }
      await Promise.all([...pending].slice(0,6).map(async ([id,{handle,name}])=>{
        try {
          const {tweet}=JSON.parse(await read("https://api.fxtwitter.com/"+handle+"/status/"+id));
          if(tweet?.id!==id || tweet.author?.screen_name?.toLowerCase()!==handle ||
             tweet.reposted_by || !tweet.text || !Number.isFinite(tweet.created_timestamp) ||
             tweet.created_timestamp*1000>Date.now()) return;
          const t={id,company,handle,name,text:tweet.text,at:new Date(tweet.created_timestamp*1000).toISOString(),url:"https://x.com/"+handle+"/status/"+id};
          if(classify(t)) discovered.push(t);
        } catch(e){log("Unavailable reset post",id,e.message)}
      }));
    } catch(e){log(company,"reset index unavailable",e.message)}
  }));
  return discovered;
}
