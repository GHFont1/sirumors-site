"use client";
import { useState } from "react";
import type { PickModel } from "@/lib/comparison";
import { cost, fits, dollars, speedLabel, stamp } from "@/lib/modelTasks";

export function Costs({pair,at}:{pair: PickModel[]; at:string}) {
  const [input,setInput]=useState("10000");
  const [output,setOutput]=useState("1000");
  const valid=[input,output].every(v=>/^\d{1,9}$/.test(v)) && +input>0 && +output>0;
  const inputClass="mt-1 block w-full rounded-lg border border-line bg-surface p-2 text-sm font-bold text-text";
  if (!pair.some(m=>m.api)) return <p className="border-t border-line p-4 text-sm text-muted">No exact OpenRouter text listing for these selections. Image and video prices require separate units.</p>;
  return <section className="border-t border-line">
    <div className="bg-chip px-3 py-3 sm:px-6">
      <h2 className="text-sm font-bold">Estimate the cost of a text request</h2>
      <div className="mt-2 grid grid-cols-2 gap-4">
        <label className="text-xs font-semibold text-muted">Input tokens<input className={inputClass} inputMode="numeric" value={input} onChange={e=>setInput(e.target.value)} /></label>
        <label className="text-xs font-semibold text-muted">Output tokens<input className={inputClass} inputMode="numeric" value={output} onChange={e=>setOutput(e.target.value)} /></label>
      </div>
      {!valid && <p className="mt-2 text-xs text-muted">Enter a positive whole number in each field.</p>}
    </div>
    <div className="grid grid-cols-2 divide-x divide-line" aria-live="polite">{pair.map(m=>{
      const r=m.api;
      return <div className="min-w-0 break-words p-3 text-xs leading-relaxed sm:px-6 sm:text-sm" key={m.slug}>
        {r ? <>
          <p className="font-bold text-good">{!valid?"—":!fits(r,+input,+output)?"Exceeds published limits":dollars(cost(r,+input,+output))+" estimated"}</p>
          <p className="mt-1">{dollars(r.input)} in · {dollars(r.output)} out <span className="text-muted">per million</span></p>
          <p className="mt-2">{r.context.toLocaleString("en-US")} context</p>
          <p>{r.maxOutput?r.maxOutput.toLocaleString("en-US")+" max output":"Output limit unavailable"}</p>
          <p className="mt-2">{speedLabel(r.speed)}</p>
          {r.speed && <p className="text-xs text-muted">{r.speed.n} provider {r.speed.n===1?"route":"routes"} · {stamp(r.speed.at)}</p>}
          <p className="mt-2">Inputs · {r.inputs.join(", ")}</p>
          <p>{r.tools?"Tool calls listed":"Tool support unverified"}{r.effort?" · "+r.effort+" default effort":""}</p>
          <p className="mt-2 break-all text-xs text-muted">{r.id}</p>
        </>:<p className="text-muted">No exact text API listing in this snapshot.</p>}
      </div>;
    })}</div>
    <p className="px-3 pb-4 text-xs leading-relaxed text-muted sm:px-6">OpenRouter · {stamp(at)}. USD base rates for uncached text. Long prompts, tools, media, reasoning tokens and account terms can change the bill. Speed shows published output tokens per second across sampled provider routes. Endpoints and effort settings may differ from Arena.</p>
  </section>;
}
