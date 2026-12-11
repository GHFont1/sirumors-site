import { notFound } from "next/navigation";
import { archiveYears } from "@/lib/archive";
import { pagePath } from "@/lib/data";
import { fmtDate } from "@/lib/format";

type Props = { params: Promise<{ year: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [...archiveYears().keys()].map(year => ({ year }));
}
export async function generateMetadata({ params }: Props) {
  const { year } = await params;
  return { title: `${year} AI news and release archive`, alternates: { canonical: `/archive/${year}/` } };
}
export default async function Year({ params }: Props) {
  const { year } = await params;
  const pages = archiveYears().get(year);
  if (!pages) notFound();
  const months = [...new Set(pages.map(p => p.date.slice(0, 7)))];
  const label = (month: string) => new Date(month + "-01T00:00:00Z").toLocaleString("en-US", {month: "long", timeZone: "UTC"});
  return <div className="mx-auto max-w-3xl py-6">
    <a className="text-sm text-accent" href="/archive/">← All years</a>
    <h1 className="my-3 text-3xl font-extrabold">{year} archive</h1>
    <nav aria-label="Jump to month" className="flex flex-wrap gap-3 text-sm text-accent">
      {months.map(m => <a key={m} href={`#m-${m}`}>{label(m)}</a>)}
    </nav>
    {months.map(m => <section key={m} id={`m-${m}`} className="mt-7 scroll-mt-28">
      <h2 className="mb-2 text-xl font-bold">{label(m)}</h2>
      <div className="card divide-y divide-line">{pages.filter(p => p.date.startsWith(m)).map(p =>
        <a key={p.id} className="block p-3 hover:bg-chip" href={pagePath(p.id)}>
          <span className="block text-xs text-muted">{fmtDate(p.date)} · {p.badge}</span>
          <span className="font-semibold">{p.headline}</span>
        </a>)}</div>
    </section>)}
  </div>;
}
