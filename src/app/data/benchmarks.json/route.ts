import { board, frontier, partialResults, rankingsAt, scales } from "@/lib/data";

export const dynamic = "force-static";

export function GET() {
  const datasets = { coding: "webdev", agent: "agent", overall: "text", hard: "text" };
  return Response.json({
    source: "Arena, lmarena-ai/leaderboard-dataset (CC BY 4.0)",
    retrievedAt: rankingsAt,
    boards: Object.fromEntries(Object.entries(datasets).map(([id, dataset]) => [id, {
      source: `https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/viewer/${dataset}/latest`,
      published: board(id)?.published, category: id === "hard" ? "hard_prompts" : "overall",
      unit: id === "agent" ? "IPS score × 100" : "Arena rating",
      votes: id === "agent" ? "session_count" : "vote_count",
      weight: scales[id] ? 0.5 : 0, scale: scales[id],
    }])),
    method: "Best setting per model per board. Points = max(-50, 100 × (value - zero) / (top - zero)). Rank by mean points rounded to one decimal, breaking ties by lower sum of positions. Both scored boards required.",
    ranked: frontier, unranked: partialResults,
  });
}
