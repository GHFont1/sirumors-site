import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import seed from "../../config/coding-runs.json";
import { pairs } from "./pairs";
import { choices, type PickModel } from "./comparison";
import { reportsFor, shared, type Run } from "./launchTests";

const path=join(process.env.SIR_DATA || join(/*turbopackIgnore: true*/ process.cwd(),"data"),"coding-runs.json");
export const codingRuns:{source:string;retrievedAt:string;rows:Run[]} =
  existsSync(path) ? JSON.parse(readFileSync(path,"utf8")) : seed;
const slugOf=(name:string)=>name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-$/,"");
const models=new Map(choices.map(m=>[m.slug,m]));
for(const {model,harness} of codingRuns.rows){
  const slug=slugOf(model);
  if(!models.has(slug)) models.set(slug,{slug,model,href:"",orgName:harness,company:null,boards:{}});
}
export const options:PickModel[]=[...models.values()];
export const runProps={runs:codingRuns.rows, checked:codingRuns.retrievedAt};

// Choose a rival with evidence in the same report, preferring a different lab.
export function rivalFor(m:PickModel){
  const candidates=choices.filter(x=>x.slug!==m.slug);
  const common=candidates.filter(x=>reportsFor([m.slug,x.slug]).some(r=>shared(r,[m.slug,x.slug])));
  const measured=candidates.filter(x=>codingRuns.rows.some(r=>r.model===x.model));
  const pool=common.length ? common : codingRuns.rows.some(r=>r.model===m.model) && measured.length ? measured : candidates;
  const preferred=pairs.find(({ids})=>ids.includes(m.slug) && pool.some(x=>ids.includes(x.slug) && x.company!==m.company));
  return pool.find(x=>preferred?.ids.includes(x.slug)) ?? pool.find(x=>x.company!==m.company) ?? pool[0];
}
