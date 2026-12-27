import Link from "next/link";
import { allUpdates, type Update } from "@/lib/updates";
import { allReleases, board, companyBySlug, frontier, generatedAt, NOW, xresets, upcoming } from "@/lib/data";
import { isIndexablePage, pageById } from "@/lib/pages";
import { fmtDate } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { ResetClock } from "@/components/ResetClock";
import { BriefFeed, TaskSwitcher } from "@/components/Today";
import { DigestSignup } from "@/components/site/DigestSignup";
import { PairLinks } from "@/components/PairLinks";
import { FrontierList } from "@/components/Boards";
import { Sidebar } from "@/components/Sidebar";

function Report({u,lead}:{u:Update;lead:boolean}){
  const page=pageById(u.url.split("/")[2]);
  const reset=u.kind==="reset"?xresets.find(x=>x.id===u.id):undefined;
  const co=companyBySlug(u.company??"");
  const summary=reset ? (reset.nextBy && Date.parse(reset.nextBy)>NOW ? null : page?.dek ?? u.summary) : page?.dek || u.summary;
  const name=reset?.audience || co?.name || u.source;
  return <article className={lead?"card p-5 sm:p-6":"py-5"} style={lead?{background:"linear-gradient(120deg,color-mix(in srgb,var(--accent-2) 10%,var(--surface)),var(--surface) 52%,color-mix(in srgb,var(--accent) 11%,var(--surface)))"}:undefined}>
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-muted">
      <Logo slug={co?.slug} name={name} size={lead?26:21}/>
      <span>{name}</span><span className="rounded bg-chip px-2 py-1 font-bold uppercase tracking-wide" style={{color:u.kind==="rumor"?"var(--warn)":u.kind==="breaking"?"var(--bad)":"var(--good)"}}>{reset?page?.badge:u.badge}</span>
      <span className="tabular sm:ml-auto">{reset?<ResetClock iso={u.date}/>:fmtDate(u.date,false)}</span>
    </div>
    <h2 className={lead?"mt-4 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl":"mt-2 text-xl font-bold leading-tight tracking-tight"}><Link className="link-hover" href={u.url}>{reset?reset.title:page?.headline||u.headline}</Link></h2>
    {summary?<p className="mt-2 text-[15px] leading-relaxed text-muted">{summary}</p>:reset?.nextBy?<p className="mt-2 text-muted">{reset.byName} reported the reset was complete. Another is planned by <strong className="text-text"><ResetClock iso={reset.nextBy}/></strong>. Check your account for your own balance.</p>:null}
    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
      <Link href={u.url} className="hover:underline"><span className="text-accent">{reset?"Report and timing":u.kind==="rumor"?"See the evidence":"Read the story"} →</span></Link>
      {reset?<Link href="/resets/" className="hover:underline">Set a refill timer →</Link>:u.kind==="release"?<Link href="/compare/">Compare models →</Link>:null}
    </div>
    {page&&<details className="mt-3 text-sm text-muted">
      <summary className="cursor-pointer font-semibold hover:text-text">{reset?"What the source confirms":u.kind==="rumor"?"Reporting behind this claim":"Sources and context"}</summary>
      <p className="mt-2">{reset?<>{reset.byName??reset.by} on X · “{reset.quote}” {reset.correction}</>:<>{page.outlets.join(" · ") || u.source}{u.kind==="rumor"?" · Coverage can repeat the same account. Check the evidence for the latest outcome.":""}</>}</p>
    </details>}
  </article>;
}

function Tasks(){
  return <TaskSwitcher>{["coding","agent","writing","image"].map(id=>{
    const b=board(id);
    if(!b)return <p key={id} className="text-sm">No current results.</p>;
    return <div key={id}>{b.top.slice(0,3).map((r,i)=>{
      const m=frontier.find(m=>m.model===r.model);
      return <Link className="flex items-center gap-3 border-b border-line py-3 hover:text-accent" key={r.raw} href={m&&["coding","agent"].includes(id)?`/models/${m.slug}/#benchmarks`:`/rankings/#${id}`}>
        <Logo slug={r.company??undefined} name={r.org} size={25}/>
        <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{r.model}</strong><span className="text-xs text-muted">{r.raw.replace(r.model,"").trim()} · {r.rating} {b.unit}</span></span>
        <b className="text-good">#{i+1}</b>
      </Link>})}
      <Link className="mt-3 block text-xs text-muted hover:underline" href={`/rankings/#${id}`}>Arena · {fmtDate(b.published)} · View board →</Link>
    </div>
  })}</TaskSwitcher>
}

export default function Home(){
  const updates=allUpdates(14).filter(u=>{
    const p=pageById(u.url.split("/")[2]);
    return p&&isIndexablePage(p)&&u.weight>=35&&Date.parse(u.date)<=NOW+3600000;
  }).slice(0,65);
  if(!updates.length)return <><h1>Recent updates</h1><Sidebar/></>;
  const today=Date.parse(updates[0].date)>NOW-86400000;
  const picks=["openai","anthropic","google","nous","xai","meta","deepseek","mistral"].map(id=>({id:"company:"+id,name:companyBySlug(id)?.name??id}));
  for(const m of frontier) picks.push({id:"model:"+m.slug,name:m.model});
  const lineByPath = new Map(allReleases().map(r=>[r.page,r.line]));
  const upcomingLine=upcoming().find(l=>Date.parse(l.expectedNext!)>NOW);
  return <>
    <div className="kicker">{new Date(generatedAt).toLocaleDateString("en-US",{timeZone:"America/New_York",weekday:"long",month:"long",day:"numeric",year:"numeric"})}</div>
    <div className="mb-5 mt-1 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-[40px]">{today?"What changed today":"Latest AI updates"}</h1>
      <div className="flex items-center gap-4"><Link href="/briefing/" className="text-sm font-semibold hover:underline">Daily briefing →</Link>
      <Link href="/resets/" className="rounded-lg px-3 py-2 text-sm font-bold" style={{background:"linear-gradient(110deg,#b6a5ff,#60e7d2)",color:"#10121c"}}>Set a reset alert →</Link></div>
    </div>
    <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_335px] lg:gap-10 [&>*]:min-w-0">
      <section>
        <BriefFeed picks={picks} items={updates.map(u=>({date:u.date,kind:u.kind,follows:[
          ...u.companies.map(c=>"company:"+c),...(lineByPath.has(u.url)?["line:"+lineByPath.get(u.url)]:[]),...u.people.map(c=>"person:"+c),...u.topics.map(c=>"topic:"+c),
          ...frontier.filter(m=>{
            const text=[u.headline,u.summary].join(" ").toLowerCase();
            return text.includes(m.model.toLowerCase()) || u.companies.includes(m.company??"") && text.includes(m.model.replace(/^(Claude|Gemini) /,"").toLowerCase());
          }).map(m=>"model:"+m.slug)
        ]}))}>{updates.map((u,i)=><Report key={u.id} u={u} lead={i===0}/>)}</BriefFeed>
        <Link className="font-bold hover:underline" href="/news/">All news →</Link>
      </section>
      <aside className="space-y-5">
        <div><Tasks/><details className="card mt-2 p-3"><summary className="cursor-pointer text-sm font-semibold">Combined coding &amp; agent rankings</summary>
          <FrontierList items={frontier}/><Link href="/models/" className="text-sm font-bold hover:underline">All models and methodology →</Link>
        </details></div>
        <div className="card p-4"><div className="kicker">Quick links</div>
          <h2 className="mt-1 text-xl font-bold tracking-tight">Your AI tools</h2>
          <div className="mt-2 divide-y divide-line text-sm font-semibold">
            {([["Latest Codex reports","/codex/"],["Claude limits","/claude/"],["Live service status","/outages/"],["Who reported it first?","/rumors/#sources"],["Rumor outcomes","/rumors/#history"]] as const).map(([label,href])=><Link className="flex justify-between py-2.5 hover:text-accent" href={href} key={href}>{label}<span aria-hidden>→</span></Link>)}
          </div>
        </div>
        <div className="card p-4"><div className="kicker">Release watch</div>
          <h2 className="mt-1 text-xl font-bold">{upcomingLine?.name??"New releases"}</h2>
          <p className="my-2 text-sm text-muted">{upcomingLine?`Estimated around ${fmtDate(upcomingLine.expectedNext!)} based on previous launches. The date is unconfirmed.`:"No upcoming estimate is available."}</p>
          <Link href="/releases/" className="text-sm font-bold hover:underline">Release calendar →</Link>
        </div>
        <PairLinks/>
        <DigestSignup source="home"/>
      </aside>
    </div>
  </>;
}
