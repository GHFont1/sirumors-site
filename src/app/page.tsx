import Link from "next/link";
import { highlights } from "@/lib/highlights";
import { allReleases, board, companyBySlug, frontier, xresets, xresetsAt } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { ResetWatch } from "@/components/ResetClock";
import { UpdateCard } from "@/components/Updates";
import { BriefFeed, TaskSwitcher } from "@/components/Today";
import { PairLinks } from "@/components/PairLinks";
import { Sidebar } from "@/components/Sidebar";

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
  // Keep all recent reset cards accessible even on busy launch days.
  const updates=highlights(14).filter((u,i)=>i<65 || u.kind==="reset");
  const picks=["openai","anthropic","google","nous","xai","meta","deepseek","mistral"].map(id=>({id:"company:"+id,name:companyBySlug(id)?.name??id}));
  for(const m of frontier) picks.push({id:"model:"+m.slug,name:m.model});
  const lineByPath = new Map(allReleases().map(r=>[r.page,r.line]));
  return (
    <>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] [&>*]:min-w-0">
        <section aria-labelledby="latest-updates">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h1 id="latest-updates" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Latest updates</h1>
            <Link href="/briefing/" className="shrink-0 text-sm font-semibold text-muted hover:underline">Daily briefing →</Link>
          </div>
          <ResetWatch quiet built={xresetsAt} known={xresets.slice(0,8).map(r=>r.id+"-"+r.status)} />
          <BriefFeed picks={picks} items={updates.map(u=>({date:u.date,kind:u.kind,follows:[
          ...u.companies.map(c=>"company:"+c),...(lineByPath.has(u.url)?["line:"+lineByPath.get(u.url)]:[]),...u.people.map(c=>"person:"+c),...u.topics.map(c=>"topic:"+c),
          ...frontier.filter(m=>{
            const text=[u.headline,u.summary].join(" ").toLowerCase();
            return text.includes(m.model.toLowerCase()) || u.companies.includes(m.company??"") && text.includes(m.model.replace(/^(Claude|Gemini) /,"").toLowerCase());
          }).map(m=>"model:"+m.slug)
        ]}))}>{updates.map(u=><UpdateCard grouped key={u.id} u={u} />)}</BriefFeed>
          <Link href="/news/" className="mt-4 inline-block font-bold hover:underline">All news →</Link>
        </section>

        <Sidebar home>
          <Tasks/>
        <div className="card p-4"><div className="kicker">Quick links</div>
          <h2 className="mt-1 text-xl font-bold tracking-tight">Your AI tools</h2>
          <div className="mt-2 divide-y divide-line text-sm font-semibold">
            {([["Latest Codex reports","/codex/"],["Claude limits","/claude/"],["Live service status","/outages/"],["Who reported it first?","/rumors/#sources"],["Rumor outcomes","/rumors/#history"]] as const).map(([label,href])=><Link className="flex justify-between py-2.5 hover:text-accent" href={href} key={href}>{label}<span aria-hidden>→</span></Link>)}
          </div>
        </div>
          <PairLinks/>
        </Sidebar>
      </div>
    </>
  );
}
