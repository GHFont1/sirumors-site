import { isIndexablePage, pageItems } from "./pages";

export function archiveYears() {
  const years = new Map<string, ReturnType<typeof pageItems>>();
  for (const page of pageItems().filter(isIndexablePage).sort((a, b) => b.date.localeCompare(a.date))) {
    const year = page.date.slice(0, 4);
    if (!years.has(year)) years.set(year, []);
    years.get(year)!.push(page);
  }
  return years;
}
