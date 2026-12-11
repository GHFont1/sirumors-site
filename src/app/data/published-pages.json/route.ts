import { frontier, generatedAt, historicalModels } from "@/lib/data";
import { isIndexablePage, pageItems } from "@/lib/pages";

export const dynamic = "force-static";

// Consumed by the build and removed before upload. Keep the published text,
// excluding raw feeds, transient ranking positions and source payloads.
export function GET() {
  const pages = pageItems().filter(isIndexablePage).map(({ story, ...page }) => page);
  const models = [...historicalModels, ...frontier.map(m => ({ ...m, asOf: generatedAt }))];
  return Response.json({ pages, models });
}
