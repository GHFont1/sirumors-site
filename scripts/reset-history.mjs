// Each record is independently checked against the named post or help article.
// Preserve the earlier SI permalink if an official source clarified the same grant.
// Related IDs include reminders and follow-ups, never additional grants.
import records from "../config/reset-history.json" with {type:"json"};
const sources=new Set(records.flatMap(r=>[r.id.slice(2),r.url.split("/").pop(),...r.related??[]]));
export const reviewedSource = t => sources.has(t.id);
export function withHistory(incoming){
  const reviewed=records.map(({related,...r})=>({
    ...r, announcedAt:r.date, status:"done",
    title:r.product+(r.banked?" banked reset":" usage reset")+" · "+r.detail,
    tweets:r.url.startsWith("https://x.com/")?[{handle:r.by,url:r.url,at:r.date}]:[]
  }));
  return [...incoming,...reviewed].sort((a,b)=>b.date.localeCompare(a.date));
}
