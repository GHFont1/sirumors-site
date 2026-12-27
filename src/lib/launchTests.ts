import labs from "../../config/lab-launch-tests.json";
import openai from "../../config/openai-launch-tests.json";

export type TestScore = { score:number; effort?:string; cost?:number; outputTokens?:number };
export type Report = {
  lab:string; date:string; url:string; title:string; note?:string;
  tests:{name:string;topic:string;results:Record<string,TestScore>}[];
};
export type Run = {
  model:string; effort:string; harness:string; score:number;
  passRate:number; cost:number; outputTokens:number; note?:string;
};

// Never join similarly named tasks across reports. Labs can use different
// test versions, harnesses, settings and scoring rules.
export const reports:Report[] = ([...labs,...openai] as Report[]).sort((a,b)=>b.date.localeCompare(a.date));
export const shared = (report:Report, ids:string[]) =>
  report.tests.some(t=>ids.every(id=>t.results[id]));
export const reportsFor = (ids:string[]) => reports
  .filter(r=>r.tests.some(t=>ids.some(id=>t.results[id])))
  .sort((a,b)=>Number(shared(b,ids))-Number(shared(a,ids)));
