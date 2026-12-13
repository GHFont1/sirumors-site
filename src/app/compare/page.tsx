import { choices, comparisonDates, launches } from "@/lib/comparison";
import { Compare } from "./Compare";

export const metadata = { title: "Compare AI models side by side", description: "Compare the newest releases with ranked models across coding, agent tasks, chat and hard prompts.", alternates: {canonical: "/compare/"} };
export default function ComparePage() {
  const left = launches[0] ?? choices[0];
  const right = choices.find(m => m.company !== left?.company && m.rank);
  return <>
    <div className="kicker">Model lab</div>
    <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Compare AI models</h1>
    <p className="mt-2 max-w-2xl text-muted">Pick two models. Lower ranks are better. The SI score combines coding and agent ratings with equal weight.</p>
    <p className="mt-2 text-sm text-muted">A new release can appear here before Arena tests it. Each row shows its own publication date.</p>
    {left && right ? <Compare models={choices} first={left.slug} second={right.slug} dates={comparisonDates} /> : <p>Comparison data is temporarily unavailable.</p>}
  </>;
}
