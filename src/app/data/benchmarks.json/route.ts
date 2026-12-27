import { codingRuns } from "@/lib/codingRuns";
import { reports } from "@/lib/launchTests";
import { board, frontier, partialResults, rankingsAt, scales } from "@/lib/data";

import { choices, marketAt } from "@/lib/comparison";

export const dynamic = "force-static";

export function GET() {
  const datasets = { coding: "webdev", agent: "agent", overall: "text", hard: "text", math:"text", writing:"text", search:"search", document:"document", vision:"vision", image:"text_to_image", video:"text_to_video" };
  return Response.json({
    source: "Arena, lmarena-ai/leaderboard-dataset (CC BY 4.0)",
    retrievedAt: rankingsAt,
    boards: Object.fromEntries(Object.entries(datasets).map(([id, dataset]) => [id, {
      source: `https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/viewer/${dataset}/latest`,
      published: board(id)?.published, category: ({hard:"hard_prompts", math:"math", writing:"creative_writing"} as Record<string,string>)[id] ?? "overall",
      unit: id === "agent" ? "IPS score × 100" : "Arena rating",
      votes: id === "agent" ? "session_count" : "vote_count",
      weight: scales[id] ? 0.5 : 0, scale: scales[id],
    }])),
    textApi: {source:"https://openrouter.ai/api/v1/models", retrievedAt:marketAt, unit:"USD per million text tokens", speed:"Published provider throughput range, output tokens per second, excluding BYOK-only rows", routes:choices.filter(m=>m.api).map(m=>({slug:m.slug, ...m.api, source:"https://openrouter.ai/"+m.api?.id}))},
    method: "Best setting per model per board. Points = max(-50, 100 × (value - zero) / (top - zero)). Rank by mean points rounded to one decimal, breaking ties by lower sum of positions. Both scored boards required.",
    launchReports: reports,
    codingRuns: { ...codingRuns, benchmark:"FrontierCode 2.0 Main", units:"Scores and pass rates in percent. Average output tokens and USD per attempt at the stated effort." },
    ranked: frontier, unranked: partialResults,
  });
}
