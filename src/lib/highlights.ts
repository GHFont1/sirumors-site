import { NOW, xresetsAt } from "./data";
import { pageById, isIndexablePage } from "./pages";
import { allUpdates } from "./updates";

// A finished article can be worth reading without being breaking news.
// The reset collector runs after news ingestion, so its clock can be newer.
export function highlights(days: number) {
  const resetAt = Math.max(NOW, Date.parse(xresetsAt) || 0);
  return allUpdates(days).filter(u => {
    const page = pageById(u.url.split("/")[2]);
    return page && isIndexablePage(page) && Date.parse(u.date) <= (u.kind === "reset" ? resetAt : NOW);
  });
}
