"use client";
import type { PickModel } from "@/lib/comparison";
import { cost, dollars, fits, speedLabel, stamp, type Terms } from "@/lib/modelTasks";

type Model = Pick<PickModel, "slug" | "model" | "api">;
const examples = [
  { name: "Quick fix", input: 2000, output: 300 },
  { name: "Code review", input: 10000, output: 1000 },
  { name: "Repo refactor", input: 100000, output: 8000 },
];

export function count(value: string) {
  if (!/^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})$/.test(value.trim())) return 0;
  return Number(value.replaceAll(",", ""));
}

function hasRates(api?: Terms): api is Terms {
  return !!api && [api.input, api.output].every(rate => Number.isFinite(rate) && rate >= 0);
}

function estimate(api: Terms | undefined, input: number, output: number) {
  if (!hasRates(api)) return { error: "No verified text API price for this model." };
  if (!input || !output) return {};
  if (!Number.isSafeInteger(api.context) || api.context <= 0) return { error: "Context limit unavailable." };
  if (!fits(api, input, output)) {
    const contextLimit = input + output > api.context;
    const outputLimit = api.maxOutput != null && output > api.maxOutput;
    if (contextLimit && outputLimit) return { error: "Exceeds both context and output limits." };
    return { error: contextLimit ? "Input and output exceed the context window." : "Exceeds the output limit." };
  }
  return { price: cost(api, input, output) };
}

// Keep sub-cent rates visible even for a single token. Multiply before rounding.
function usd(amount: number) {
  return amount > 0 && amount < 0.000001 ? "<$0.000001" : dollars(amount);
}

function Rates({ api }: { api: Terms }) {
  return <div className="min-w-0 text-xs leading-relaxed text-muted sm:text-sm">
    <p>Per 1M tokens</p>
    <p className="tabular font-semibold text-text">
      {usd(api.input)} input<span className="hidden sm:inline"> · </span>
      <span className="block sm:inline">{usd(api.output)} output</span>
    </p>
    <p className="mt-1">
      {api.context > 0 ? api.context.toLocaleString("en-US") + " context" : "Context unavailable"}<span className="hidden sm:inline"> · </span>
      <span className="block sm:inline">{api.maxOutput != null ? api.maxOutput.toLocaleString("en-US") + " max output" : "Output limit unknown"}</span>
    </p>
    <p>{speedLabel(api.speed)}</p>
    <details className="mt-1">
      <summary className="cursor-pointer font-semibold text-text">API details</summary>
      {api.speed && <p>Output tokens per second across {api.speed.n} provider {api.speed.n === 1 ? "route" : "routes"} · {stamp(api.speed.at)}</p>}
      <p>Inputs · {api.inputs.join(", ")}</p>
      <p>{api.tools ? "Tool calls listed" : "Tool support unverified"}{api.effort && " · " + api.effort + " default effort"}</p>
      <p className="break-all">{api.id}</p>
    </details>
  </div>;
}

export const defaultUsage = [String(examples[1].input), String(examples[1].output), "1000"];
export function Costs({ pair, at, usage, onChange }: {
  pair: readonly Model[]; at: string; usage:string[]; onChange:(usage:string[])=>void;
}) {
  const [input, output, calls] = usage.map(count);
  const fields = ["Input tokens", "Output tokens", "Calls / month"].map((label, i) => ({
    label, value: usage[i], valid: !!count(usage[i]),
    set: (value:string) => onChange(usage.map((old,j)=>i===j?value:old))
  }));
  const results = pair.map(m => estimate(m.api, input, output));
  const left = results[0]?.price, right = results[1]?.price;
  const difference = left != null && right != null ? left - right : undefined;
  if (!pair.some(m => hasRates(m.api))) return <p className="border-t border-line p-4 text-sm text-muted">No verified OpenRouter text price for {pair.length === 1 ? "this model" : "these models"}. Image and video generation use separate rates.</p>;

  return <section className="border-t border-line">
    <div className="bg-surface-2 px-3 py-4 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-bold">API cost calculator</h2>
        <span className="text-xs text-muted">Uncached text · USD</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="w-full text-xs text-muted sm:w-auto">Coding examples per request</span>
        {examples.map(example => <button key={example.name} type="button"
          aria-pressed={input === example.input && output === example.output}
          className="min-h-10 flex-1 rounded-lg border border-line bg-surface px-1 py-1 text-xs font-semibold hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent sm:flex-none sm:px-3"
          onClick={() => { onChange([String(example.input), String(example.output), usage[2]]); }}>
          {example.name}
        </button>)}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-4">
        {fields.map(field => <label key={field.label} className="flex min-w-0 flex-col justify-between gap-1 text-xs font-semibold text-muted max-[360px]:text-[11px] max-[360px]:tracking-tight">
          {field.label}
          <input className="tabular block min-w-0 w-full rounded-lg border border-line bg-surface px-2 py-2 text-base font-bold text-text aria-invalid:border-bad"
            inputMode="numeric" value={field.value} aria-invalid={!field.valid} onChange={e => field.set(e.target.value)} />
        </label>)}
      </div>
      {fields.some(field => !field.valid) && <p role="alert" className="mt-2 text-xs font-semibold text-bad">Enter a whole number from 1 to 999,999,999 in each field.</p>}
    </div>
    <div aria-live="polite">
      <div className={pair.length === 1 ? "" : "grid grid-cols-2 divide-x divide-line"}>
        {pair.map((m, i) => {
          const { price, error } = results[i];
          return <div key={m.slug} className={"min-w-0 space-y-2 p-3 [overflow-wrap:anywhere] sm:px-6 sm:py-4 " +
            (pair.length === 1 ? "sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0" : "")}>
            <div>
              <h3 className="text-sm font-bold">{m.model}</h3>
              {error ? <p className="mt-1 text-sm font-semibold text-muted">{error}</p> : <>
                <p className="tabular mt-1 text-xs text-muted"><strong className="text-lg tracking-tight text-text max-[360px]:text-base sm:text-2xl">{price != null && calls ? usd(price * calls) : "—"}</strong> / month</p>
                <p className="tabular text-xs text-muted sm:text-sm">{price != null ? usd(price) : "—"} per request</p>
              </>}
            </div>
            {hasRates(m.api) && <Rates api={m.api} />}
          </div>;
        })}
      </div>
      {difference != null && calls > 0 && <p className="tabular bg-accent/5 px-3 py-2 text-sm font-semibold [overflow-wrap:anywhere] sm:px-6">
        {Math.abs(difference) < 1e-12 ? "Both models have the same estimated cost." :
          <>{pair[difference < 0 ? 0 : 1].model} costs <strong>{usd(Math.abs(difference) * calls)} less per month</strong>.</>}
      </p>}
    </div>
    <p className="px-3 py-3 text-xs leading-relaxed text-muted sm:px-6">
      OpenRouter · {stamp(at)}. Replace the examples with your own counts. Include billed reasoning tokens in output.
      Caching, long prompts, tools and media can change the bill. API settings may differ from Arena tests.
    </p>
  </section>;
}
