import { choices, marketAt } from "@/lib/comparison";
import { cost, dollars, fits, speedLabel, stamp } from "@/lib/modelTasks";

export function ApiBoards() {
  const available = choices.filter(m=>m.api && m.rank && m.rank<=20 && fits(m.api,10000,1000));
  const prices = [...available].sort((a,b)=>cost(a.api!)-cost(b.api!) || a.rank!-b.rank!);
  const speeds = available.filter(m=>m.api?.speed).sort((a,b)=>b.api!.speed!.max-a.api!.speed!.max);
  return <div className="mt-6 grid gap-3 md:grid-cols-2">{[true,false].map(speed=>{
    const rows=speed?speeds:prices;
    return <section key={String(speed)} id={speed?"speed":"value"} className="card min-w-0 scroll-mt-28 p-4">
      <div className="kicker">Top 20 in coding &amp; agents</div>
      <h2 className="mt-2 text-xl font-bold">{speed?"Output speed":"Lowest text cost"}</h2>
      <p className="mt-1 text-sm text-muted">{speed?"Fastest observed provider first. Ranges show output tokens per second across sampled routes.":"Based on 10,000 input and 1,000 output tokens at standard USD prices. Media, tools and additional reasoning tokens cost extra."}</p>
      {rows.length ? <ol className="mt-3 divide-y divide-line">{rows.slice(0,6).map(m=>{
        const api=m.api!;
        return <li key={m.slug}>
          <a href={`/models/${m.slug}/#benchmarks`} className="flex items-center justify-between gap-2 py-2 text-sm hover:underline">
            <span className="min-w-0 break-words">{m.model}
            <span className="mt-0.5 block text-xs font-normal text-muted">Combined #{m.rank}{speed && api.speed && " · "+api.speed.n+" routes"}</span></span>
            <strong className="tabular shrink-0 text-good">{speed?speedLabel(api.speed):dollars(cost(api))}</strong>
          </a>
        </li>;
      })}</ol>:<p className="mt-3 text-sm font-bold">No verified samples available.</p>}
      {rows.length>0 && <p className="mt-3 text-xs text-muted">OpenRouter · {rows.length} models with data · {speed?"Oldest sample "+stamp(rows.map(m=>m.api!.speed!.at).sort()[0]):stamp(marketAt)}</p>}
    </section>;
  })}</div>;
}
