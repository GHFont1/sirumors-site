import { launches } from "@/lib/comparison";
import Link from "next/link";
import { allUpdates } from "@/lib/updates";
import { UpdatesStream } from "@/components/Updates";
import { Sidebar } from "@/components/Sidebar";

// Credit Compound layout: a short header, one list of updates, and a sidebar
// with the few things people come back for.

export default function Home() {
  // Home keeps the signal: releases, resets, lab posts, real rumors and big stories. Whispers and two-outlet stories stay in News.
  const updates = allUpdates(7).filter((u) => u.weight >= 40).slice(0, 60);

  return (
    <>
      <section className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="kicker">Independent AI intelligence</div>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">AI releases, rumors and resets</h1>
          <p className="mt-2 max-w-xl text-muted">Track model launches, check whether your AI usage limits reset, and see who reported each rumor.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/compare/" className="rounded-lg px-4 py-2 text-sm font-bold text-white" style={{ background: "linear-gradient(90deg, var(--accent), var(--accent-2))" }}>Compare AI models</Link>
          <Link href="/resets/" className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-bold hover:border-accent">Usage resets</Link>
          <Link href="/outages/" className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-bold hover:border-accent">Service status</Link>
        </div>
      </section>

      {launches[0] && <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
        <span className="kicker">New release</span>
        <a href={launches[0].href} className="text-lg font-extrabold hover:text-accent">{launches[0].model}</a>
        <span className="text-muted">{launches[0].rank ? `Coding & agents #${launches[0].rank}` : "Awaiting a ranking"}</span>
        <a className="font-bold text-accent sm:ml-auto" href={`/compare/#${launches[0].slug}`}>Compare models →</a>
      </div>}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] [&>*]:min-w-0">
        <section>
          <div className="mb-3 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">Latest updates</h2>
              <p className="text-sm text-muted">Newest first, last 7 days.</p>
            </div>
            <Link href="/news/" className="shrink-0 text-sm font-semibold text-accent hover:underline">All news →</Link>
          </div>
          <UpdatesStream items={updates} />
        </section>

        <Sidebar />
      </div>
    </>
  );
}
