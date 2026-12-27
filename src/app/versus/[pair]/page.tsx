import { notFound } from "next/navigation";
import Link from "next/link";
import { choices, comparisonDates, marketAt } from "@/lib/comparison";
import { cost, dollars, speedLabel, stamp, tasks } from "@/lib/modelTasks";
import { pairs } from "@/lib/pairs";
import { PairLinks } from "@/components/PairLinks";
import { Logo } from "@/components/Logo";
import { ReaderPanel } from "@/components/community/ReaderPanel";
import { fmtDate } from "@/lib/format";

type Props = {params:Promise<{pair:string}>};
export const dynamicParams=false;
export const generateStaticParams=()=>pairs.map(({pair})=>({pair}));
async function find({params}:Props){
  const {pair}=await params;
  return pairs.find(p=>p.pair===pair)??notFound();
}
export async function generateMetadata(props:Props){
  const p=await find(props);
  return {title:p.title+" · Benchmarks and API costs",description:`Compare ${p.title} for web development, agents and reasoning, including tested settings, missing results, cost and context.`,alternates:{canonical:p.href}};
}
export default async function Versus(props:Props){
  const p=await find(props);
  const models=p.ids.map(id=>choices.find(m=>m.slug===id));
  const [a,b]=models;
  const [coding,agent]=["coding","agent"].map(k=>{
    const x=a?.boards[k],y=b?.boards[k];
    if(!x||!y)return "A head-to-head ranking needs results for both models.";
    const overlap=x.lower!=null&&y.lower!=null&&x.upper!=null&&y.upper!=null&&x.lower<=y.upper&&y.lower<=x.upper;
    return `${p.names[0]} ranks #${x.pos} and ${p.names[1]} ranks #${y.pos}.${overlap?" Their confidence intervals overlap.":""}`;
  });
  return <div className="mx-auto max-w-4xl">
    <Link href="/compare/" className="text-sm font-semibold hover:underline">← Compare models</Link>
    <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{p.title}</h1>
    <div className="mt-4 space-y-2 text-sm text-muted"><p><strong className="text-text">Web development.</strong> {coding}</p><p><strong className="text-text">Agent tasks.</strong> {agent}</p></div>
    <div className="card mt-6 overflow-hidden">
      <div className="grid grid-cols-2 divide-x divide-line bg-chip">
        {models.map((m,i)=><div className="min-w-0 p-3 sm:p-5" key={i}>
          <Logo slug={m?.company??undefined} name={m?.orgName??p.names[i]} size={30}/>
          <h2 className="mt-2 font-bold sm:text-xl">{p.names[i]}</h2>
          {m?<Link href={m.href} className="text-sm font-semibold hover:underline">{m.rank?"Benchmark details":"Release details"} →</Link>:<span>No current listing</span>}
        </div>)}
      </div>
      {tasks.filter(([id])=>["coding","agent","hard","overall","writing","search","math"].includes(id)&&(a?.boards[id]||b?.boards[id])).map(([id,name])=>
        <section key={id}>
          <h3 className="flex flex-wrap justify-between gap-1 bg-surface-2 p-3 text-sm font-semibold"><Link href={"/rankings/#"+id}>{name} →</Link><span className="text-xs text-muted">{comparisonDates[id]&&fmtDate(comparisonDates[id])}</span></h3>
          <div className="grid grid-cols-2 divide-x divide-line">
            {models.map((m,i)=>{
              const r=m?.boards[id];
              return <div key={i} className="tabular min-w-0 break-words p-3 text-sm">
                {r?<><b>#{r.pos} · {r.rating} {id==="agent"?"IPS × 100":"rating"}</b><p>{r.raw}</p><p className="text-xs text-muted">{r.votes.toLocaleString("en-US")} {id==="agent"?"sessions":"votes"}</p></>:"No published result here"}
              </div>;
            })}
          </div>
        </section>)}
      <h3 className="bg-surface-2 p-3 text-sm font-semibold">API estimate · 10,000 input and 1,000 output tokens</h3>
      <div className="grid grid-cols-2 divide-x divide-line">
        {models.map((m,i)=><div className="min-w-0 p-3 text-sm" key={i}>{m?.api?<><strong className="text-xl">{dollars(cost(m.api))}</strong><p>{m.api.context.toLocaleString("en-US")} token context</p><p>{speedLabel(m.api.speed)}</p><p className="break-all text-xs text-muted">{m.api.id}</p></>:"No verified price"}</div>)}
      </div>
    </div>
    <p className="mt-3 text-sm text-muted">Arena’s best tested setting per board may differ between models. API estimates use OpenRouter token rates ({stamp(marketAt)}). Routing, reasoning and other fees can change the bill.</p>
    {a&&b&&<a className="mt-4 inline-block font-semibold hover:underline" href={"/compare/#"+p.ids.join(",")}>Customize this comparison →</a>}
    <ReaderPanel path={p.href} title={p.title}/>
    <PairLinks/>
  </div>;
}
