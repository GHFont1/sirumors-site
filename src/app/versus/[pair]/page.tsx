import { notFound } from "next/navigation";
import Link from "next/link";
import { choices, comparisonDates, marketAt } from "@/lib/comparison";
import { runProps } from "@/lib/codingRuns";
import { Compare } from "@/app/compare/Compare";
import { pairs } from "@/lib/pairs";
import { PairLinks } from "@/components/PairLinks";
import { ReaderPanel } from "@/components/community/ReaderPanel";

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
    {a && b ? <Compare mode="fixed" models={[a,b]} first={a.slug} second={b.slug} dates={comparisonDates} at={marketAt} {...runProps}/> :
      <p className="mt-4 text-sm text-muted">This pairing is unavailable in the current results.</p>}
    <div className="mt-4 space-y-2 text-sm text-muted"><p><strong className="text-text">Arena WebDev.</strong> {coding}</p><p><strong className="text-text">Agent tasks.</strong> {agent}</p></div>
    <ReaderPanel path={p.href} title={p.title}/>
    <PairLinks/>
  </div>;
}
