import { resetHistory, xresetsAt } from "@/lib/data";
export const dynamic = "force-static";
export function GET() {
  const latest = resetHistory().slice(0,8).map(({id,date,title,url,status}) => ({id,date,title,url,status}));
  return Response.json({ at:xresetsAt,latest });
}
