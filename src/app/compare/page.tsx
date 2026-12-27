import { PairLinks } from "@/components/PairLinks";
import { marketAt, choices, comparisonDates, launches } from "@/lib/comparison";
import { options, rivalFor, runProps } from "@/lib/codingRuns";
import { Compare } from "./Compare";

export const metadata = { title: "Compare AI models side by side", description: "Compare release benchmarks, coding scores, token use, API costs and Arena ratings for two AI models.", alternates: {canonical: "/compare/"} };
export default function ComparePage() {
  const left = launches[0] ?? choices[0];
  const right = left && rivalFor(left);
  return <>
    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Compare AI models</h1>
    {left && right ? <Compare models={options} first={left.slug} second={right.slug} dates={comparisonDates} at={marketAt} {...runProps}/> : <p>Comparison data is temporarily unavailable.</p>}
    <PairLinks />
  </>;
}
