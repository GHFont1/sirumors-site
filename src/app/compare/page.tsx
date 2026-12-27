import { PairLinks } from "@/components/PairLinks";
import { marketAt, choices, comparisonDates, launches } from "@/lib/comparison";
import { Compare } from "./Compare";

export const metadata = { title: "Compare AI models side by side", description: "Compare API prices, context windows, speed and published model results for coding, agents, research, creative work and more.", alternates: {canonical: "/compare/"} };
export default function ComparePage() {
  const left = launches[0] ?? choices[0];
  const right = choices.find(m => m.company !== left?.company && m.rank) ?? choices.find(m => m.slug !== left?.slug);
  return <>
    <div className="kicker">Model lab</div>
    <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Compare AI models</h1>
    <p className="mt-2 max-w-2xl text-muted">Pick two models to compare their Arena results. Coding and agent ratings each carry half the weight in the combined ranking. A model needs both to qualify.</p>
    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
      <a className="text-accent hover:underline" href="/models/#method">How we rank models →</a>
      <a className="text-accent hover:underline" href="/data/benchmarks.json" download>Download benchmark data (JSON) ↓</a>
    </div>
    {left && right ? <Compare models={choices} first={left.slug} second={right.slug} dates={comparisonDates} at={marketAt} /> : <p>Comparison data is temporarily unavailable.</p>}
    <PairLinks />
  </>;
}
