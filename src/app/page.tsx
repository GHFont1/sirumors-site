import Link from "next/link";
import { launches } from "@/lib/comparison";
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
      <section className="flex flex-col gap-3 sm:gap-4 sm:pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="kicker hidden sm:block">Independent AI intelligence</div>
          <h1 className="sm:mt-1 text-[clamp(20px,6.3vw,30px)] font-extrabold leading-tight tracking-tight sm:text-4xl">AI releases, rumors and resets</h1>
          <p className="hidden sm:block mt-2 max-w-xl text-muted">Track model launches, check whether your AI usage limits reset, and see who reported each rumor.</p>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:[&>a]:px-2 max-sm:[&>a]:text-xs">
          <Link href="/compare/" className="rounded-lg px-4 py-2 text-sm font-bold" style={{ color: "#fff", background: "linear-gradient(90deg, #6644dc, #087c80)" }}>Compare<span className="hidden sm:inline"> AI</span> models</Link>
          <Link href="/resets/" className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-bold hover:border-accent">Reset alerts</Link>
          <Link href="/outages/" className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-bold hover:border-accent"><span className="hidden sm:inline">Service </span>Status</Link>
        </div>
      </section>

      {launches[0] && <div className="mt-3 sm:mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-surface px-3 py-2 sm:px-4 sm:py-3 text-sm">
        <span className="kicker"><span className="hidden sm:inline">Latest model · </span>{fmtDate(launches[0].launched!,false)}</span>
        <a href={launches[0].href} className="text-sm sm:text-lg font-extrabold hover:text-accent">{launches[0].model}</a>
        <span className="hidden sm:inline text-muted">{launches[0].rank ? `Coding & agents #${launches[0].rank}` : "Awaiting a ranking"}</span>
        <a className="font-bold text-accent ml-auto max-sm:text-xs" href={`/compare/#${launches[0].slug}`}>Compare<span className="hidden sm:inline"> models</span> →</a>
      </div>}
      <div className="mt-5 sm:mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] [&>*]:min-w-0">
        <section>
          <div className="mb-3 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">Latest updates</h2>
              <p className="hidden sm:block text-sm text-muted">Newest first · Times shown in your time zone</p>
            </div>
            <Link href="/briefing/" className="shrink-0 text-sm font-semibold text-accent hover:underline">Daily briefing →</Link>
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

        <Sidebar>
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
