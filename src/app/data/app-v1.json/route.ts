import { companies, topics, generatedAt, xresetsAt, resetHistory, frontier, board, boardsPublished, releaseLines, pageId } from "@/lib/data";
import { isIndexablePage, pageItems } from "@/lib/pages";
export const dynamic = "force-static";

// Ship only published SI copy, never publisher payloads, snapshots of users or unwritten shells.
export function GET() {
  const pages = pageItems().filter(isIndexablePage).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  const stories = ["story","rumor","release","update"].flatMap(kind =>
    pages.filter(p=>p.kind===kind).slice(0,kind==="story"?100:40)
  ).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).map(p=>({
    id:pageId(p.id), kind:p.kind, badge:p.badge, title:p.headline, summary:p.dek || "", body:p.body,
    date:p.date, labs:p.companies, tags:p.topics, sources:p.outlets.slice(0,12)
  }));
  const resets = resetHistory().map(({id,company,product,date,status,banked,title,byName,by,audience,detail,alsoBanked,nextBy,correction,partial})=>
    ({id:pageId(id),company,product,date,status,banked:!!banked,title,audience,detail,alsoBanked,nextBy,correction,partial,by:byName || '@'+by}));
  const names = Object.fromEntries([...companies,...topics].map(x=>[x.slug,x.name]));
  const estimates = releaseLines.filter(l=>!l.retired && !l.stale && l.expectedNext && l.lastRelease)
    .map(l=>({name:l.name,last:l.lastRelease,next:l.expectedNext,gap:l.medianGapDays,windowStart:l.windowStart,windowEnd:l.windowEnd}));
  return Response.json({schema:1,resetRevision:2,generatedAt,xresetsAt,boardsPublished,stories,resets,names,boardDates:{coding:board("coding")?.published,agent:board("agent")?.published},models:frontier.slice(0,40),estimates});
}
