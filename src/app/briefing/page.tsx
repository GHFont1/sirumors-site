import Link from "next/link";
import { generatedAt, NOW, upcoming } from "@/lib/data";
import { pageById, isIndexablePage } from "@/lib/pages";
import { allUpdates, leadUpdates } from "@/lib/updates";
import { fmtDate } from "@/lib/format";
import { DigestSignup } from "@/components/site/DigestSignup";
import { ResetClock } from "@/components/ResetClock";
import { reviewFor } from "@/lib/rumorHistory";

export const metadata = {title:"Daily AI briefing · News, launches and resets",description:"Catch up on the most important recent changes to AI products, usage limits and model availability.",alternates:{canonical:"/briefing/"}};
export default function Briefing(){
  const recent=allUpdates(3).filter(u=>{
    const p=pageById(u.url.split("/")[2]);
    return p&&isIndexablePage(p)&&Date.parse(u.date)<=NOW&&u.weight>=35;
  });
  const day=recent.filter(u=>NOW-Date.parse(u.date)<86400000);
  const picks=leadUpdates(day.length>=3?day:recent,5);
  const next=upcoming().slice(0,3);
  return <section className="mx-auto max-w-3xl">
    <div className="kicker">Daily briefing</div>
    <h1 className="my-2 text-3xl font-extrabold tracking-tight">AI news in two minutes</h1>
    <p className="mb-4 text-sm text-muted">Highlights from the last {day.length>=3?24:72} hours · Updated <ResetClock iso={generatedAt}/></p>
    <ol className="divide-y divide-line border-y border-line">
      {picks.map((u,i)=>{
        const p=pageById(u.url.split("/")[2])!;
        const review=reviewFor(p.id);
        return <li key={u.id} className="flex gap-4 py-5">
          <span className="tabular text-xl font-bold text-accent">{String(i+1).padStart(2,"0")}</span>
          <div>
            <div className="text-xs font-semibold text-muted">{p.badge} · <ResetClock iso={u.date}/></div>
            <h2 className="my-1 text-xl font-bold"><Link className="hover:underline" href={u.url}>{u.headline}</Link></h2>
            <p className="text-[15px] leading-relaxed text-muted">{review?.note || (p.kind==="reset"?u.summary:p.dek||p.body[0])}</p>
            <Link className="mt-2 inline-block text-sm font-semibold hover:underline" href={u.url}>{p.kind==="rumor"?"Check the evidence":p.kind==="reset"?"Check eligibility":"Read more"} →</Link>
          </div>
        </li>
      })}
    </ol>
    {!picks.length&&<p className="my-5">No major updates in this window. <Link href="/news/">Check the news archive →</Link></p>}
    {next.length>0&&<div className="my-6"><h2 className="text-xl font-bold">What to watch</h2>
      <p className="mt-1 text-sm text-muted">Estimates from past release intervals. The labs haven’t announced these dates.</p>
      {next.map(l=><Link key={l.id} href="/releases/#calendar" className="mt-2 block text-sm font-semibold hover:underline">{l.name} · Around {fmtDate(l.expectedNext!)} →</Link>)}
    </div>}
    <DigestSignup source="briefing"/>
  </section>;
}
