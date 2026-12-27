import Link from "next/link";
import { pairs } from "@/lib/pairs";

export function PairLinks(){
  return <section className="card mt-5 p-4">
    <h2 className="text-lg font-bold tracking-tight">Head-to-head comparisons</h2>
    <div className="mt-2 divide-y divide-line">{pairs.slice(0,4).map(p=><Link className="block py-2.5 text-sm font-semibold hover:underline" key={p.pair} href={p.href}>{p.title} →</Link>)}</div>
    <details><summary className="cursor-pointer text-sm font-bold text-accent">More comparisons</summary>
      {pairs.slice(4).map(p=><Link className="block py-2 text-sm hover:underline" key={p.pair} href={p.href}>{p.title} →</Link>)}
    </details>
  </section>
}
