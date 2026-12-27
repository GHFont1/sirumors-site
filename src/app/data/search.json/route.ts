import { frontier, companies, pagePath } from "@/lib/data";
import { pageItems, isIndexablePage } from "@/lib/pages";
import { pairs } from "@/lib/pairs";
export const dynamic="force-static";
export function GET(){
  return Response.json([
    ...[["Daily AI briefing","briefing"],["AI usage resets and refill timers","resets"],["Codex reset history","codex"],["Claude reset history","claude"],["AI service status and incidents","outages"],["Model finder and API pricing","models"],["Release calendar","releases"],["Rumor history and sources","rumors"],["Rankings by task","rankings"],["Compare models","compare"]].map(([title,path])=>({title,path:"/"+path+"/",type:"Tool"})),
    ...frontier.map(m=>({title:m.model,path:"/models/"+m.slug+"/",type:"Model"})),
    ...pairs.map(p=>({title:p.title,path:p.href,type:"Comparison"})),
    ...companies.map(c=>({title:c.name,path:"/c/"+c.slug+"/",type:"Company"})),
    ...pageItems().filter(isIndexablePage).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).map(p=>({title:p.headline,path:pagePath(p.id),type:p.badge,date:p.date.slice(0,10),text:p.dek?.slice(0,200)}))
  ]);
}
