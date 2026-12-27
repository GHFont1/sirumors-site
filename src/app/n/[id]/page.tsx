import { ResetClock } from "@/components/ResetClock";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NOW, companyBySlug, pageId, pagePath, resetHistory } from "@/lib/data";
import { isIndexablePage, pageById, pageItems, related } from "@/lib/pages";
import { fmtDate, fmtResetDate } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { pairs } from "@/lib/pairs";
import { ReaderPanel } from "@/components/community/ReaderPanel";
import { RumorEvidence } from "@/components/RumorEvidence";
import { TagChips } from "@/components/Story";
import { TimeAgo } from "@/components/TimeAgo";
import { Sidebar } from "@/components/Sidebar";
import { DigestSignup } from "@/components/site/DigestSignup";

// Our own page for each story, release, reset, tool update and video.
export const dynamicParams = false;
export function generateStaticParams() {
  return pageItems().map((p) => ({ id: pageId(p.id) }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = pageById((await params).id);
  if (!p) return {};
  const description = (p.dek ?? p.body[0] ?? p.headline).slice(0, 160);
  const images = p.image ? [{ url: p.image }] : [{ url: "/og.png", width: 1200, height: 630 }];
  const robots = isIndexablePage(p) ? undefined : { index: false, follow: true };
  return {
    title: p.seoTitle ? { absolute: p.seoTitle } : p.headline, description, alternates: { canonical: pagePath(p.id) }, ...(robots ? { robots } : {}),
    openGraph: { type: "article", title: p.seoTitle ?? p.headline, description, url: pagePath(p.id), siteName: "SI Rumors", publishedTime: isoDate(p.date), images },
    twitter: { card: "summary_large_image", title: p.headline, description, images: images.map((i) => i.url) },
  };
}

const isoDate = (d: string) => new Date(d.length === 10 ? d + "T12:00:00Z" : d).toISOString();

const SECTIONS = {
  release: ["Release tracker", "/releases/"], reset: ["Usage resets", "/resets/"],
  rumor: ["Rumors", "/rumors/"], story: ["AI news", "/news/"],
  update: ["Latest updates", "/"], video: ["Videos", "/videos/"],
} as const;

const TONE: Record<string, string> = { release: "var(--good)", reset: "var(--accent-2)", rumor: "var(--rumor)", story: "var(--accent)", update: "var(--accent)", video: "var(--accent)" };

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const p = pageById((await params).id);
  if (!p) notFound();
  const co = p.company ? companyBySlug(p.company) : undefined;
  const more = related(p);
  const pair = pairs.find(pair=>pair.names.every(n=>p.headline.toLowerCase().includes(n.toLowerCase()))) ??
    pairs.find(pair=>pair.names.some(n=>p.headline.toLowerCase().includes(n.toLowerCase())));
  const tone = TONE[p.kind];
  const resetHub = p.company === "openai" ? { href: "/codex/", name: "Codex reset tracker" }
    : p.company === "anthropic" ? { href: "/claude/", name: "Claude reset tracker" }
    : { href: "/resets/", name: "AI usage reset tracker" };
  const [sectionName, sectionPath] = SECTIONS[p.kind];
  const crumbs = [
    ...(sectionPath === "/" ? [] : [{ name: "SI Rumors", path: "/" }]),
    { name: sectionName, path: sectionPath }, { name: p.headline, path: pagePath(p.id) },
  ];
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map(({ name, path }, i) => ({
      "@type": "ListItem", position: i + 1, name, item: `https://sirumors.com${path}`,
    })),
  };
  const history = p.kind === "reset" ? resetHistory(p.company) : [];
  const index = history.findIndex((event) => event.id === p.id);
  const neighbors = index < 0 ? [] : [
    { label: "Previous event", event: history[index + 1] },
    { label: "Next event", event: history[index - 1] },
  ].filter(({ event }) => event);
  const discuss = `/forums/new/?c=${p.kind === "rumor" ? "rumors" : "general"}&title=${encodeURIComponent(p.headline.slice(0, 150))}&link=${encodeURIComponent(pagePath(p.id))}`;
  // NewsArticle markup so search engines read it as our own article.
  const ld = {
    "@context": "https://schema.org", "@type": p.kind === "video" ? "VideoObject" : "NewsArticle",
    ...(p.kind === "video" ? { name: p.headline, description: p.body[0], thumbnailUrl: p.image, uploadDate: isoDate(p.date), embedUrl: `https://www.youtube-nocookie.com/embed/${p.youtubeId}` } : {
      headline: p.headline.slice(0, 110), description: p.dek ?? p.body[0], articleBody: p.body.join("\n\n") || undefined,
      datePublished: isoDate(p.date), dateModified: isoDate(p.date), image: [p.image ?? "https://sirumors.com/og.png"],
      author: { "@type": "Organization", name: "SI Rumors", url: "https://sirumors.com/" },
      publisher: { "@id": "https://sirumors.com/#org" }, mainEntityOfPage: `https://sirumors.com${pagePath(p.id)}`,
      about: co ? { "@type": "Organization", name: co.name } : undefined, articleSection: p.badge,
    }),
  };
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_320px] [&>*]:min-w-0">
    <article className="max-w-3xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([ld, breadcrumb]).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap gap-2 text-sm text-muted">
        {crumbs.slice(0, -1).map(({ name, path }, i) => <span key={path}>
          {i > 0 && <span aria-hidden="true" className="mr-2">/</span>}
          <Link className="hover:text-accent hover:underline" href={path}>{name}</Link>
        </span>)}
      </nav>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full border px-2.5 py-0.5 font-bold uppercase tracking-wider" style={{ color: tone, borderColor: `color-mix(in srgb, ${tone} 55%, transparent)`, background: `color-mix(in srgb, ${tone} 10%, transparent)` }}>{p.badge}</span>
        <span className="text-faint">{p.kind === "reset" ? <>Posted <ResetClock iso={p.date} /></> : <>{fmtDate(p.date)} · <TimeAgo iso={p.date} built={NOW} /></>}</span>
      </div>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{p.headline}</h1>
      {p.dek && <p className="mt-3 text-lg text-muted">{p.dek}</p>}
      {co && (
        <Link href={`/c/${co.slug}/`} className="mt-4 inline-flex items-center gap-2 text-sm font-bold hover:text-accent">
          <Logo slug={co.slug} name={co.name} size={22} /> {co.name}
        </Link>
      )}

      {p.kind === "reset" && <p className="mt-2 text-xs text-muted">The local timestamp is the public report time. Report dates and day counts use Eastern time (ET). Individual accounts may update at different times.</p>}
      {p.kind === "reset" && <p className="mt-4 text-sm"><Link className="font-bold text-accent hover:underline" href={resetHub.href}>Check the latest status in the {resetHub.name} →</Link></p>}

      {neighbors.length > 0 && <nav aria-label="Reset history" className="mt-4 grid gap-2 sm:grid-cols-2">
        {neighbors.map(({ label, event }) => <Link href={event.url} key={event.id} className="card p-3 hover:border-accent">
          <span className="block text-xs text-muted">{label} · {fmtResetDate(event.date)}</span>
          <span className="mt-1 block text-sm font-semibold">{event.title}</span>
        </Link>)}
      </nav>}

      {p.youtubeId ? (
        <div className="mt-6 aspect-video overflow-hidden rounded-xl border border-line bg-black">
          <iframe src={`https://www.youtube-nocookie.com/embed/${p.youtubeId}?rel=0&modestbranding=1`} title={p.headline} className="h-full w-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
        </div>
      ) : p.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.image} alt="" referrerPolicy="no-referrer" className="mt-6 max-h-[380px] w-full rounded-xl border border-line object-cover" />
      ) : null}

      {p.kind === "rumor" && <RumorEvidence page={p} />}
      <div className="mt-6 space-y-4 text-[17px] leading-relaxed">
        {p.body.map((t, i) => <p key={i}>{t}</p>)}
      </div>

      {p.quote && (
        <blockquote className="mt-6 border-l-4 pl-4 text-[15px] italic text-muted" style={{ borderColor: tone }}>
          &ldquo;{p.quote.text}&rdquo;
          <footer className="mt-1 text-xs not-italic text-faint">{p.quote.by}</footer>
        </blockquote>
      )}

      <div className="card mt-8 grid grid-cols-2 gap-x-6 gap-y-3 p-4 sm:grid-cols-3">
        {p.facts.map(([k, v]) => (
          <div key={k}>
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{k}</div>
            <div className="mt-0.5 text-sm font-semibold">{v}</div>
          </div>
        ))}

      </div>


      <div className="mt-6 flex flex-wrap items-center gap-3">
        <TagChips s={p} max={6} />
        <Link href={discuss} className="text-sm font-bold text-accent hover:underline">Discuss in the forums →</Link>
      </div>

      {p.kind!=="rumor" && p.outlets.length>0 && <details className="mt-4 text-sm text-muted"><summary className="cursor-pointer font-bold">Sources and corrections</summary>
        <p className="mt-2">{p.outlets.join(" · ")}</p>
        <Link className="mt-2 inline-block underline" href="/contact/">Report an error</Link>
      </details>}
      {pair && <Link className="card mt-4 block p-4 text-sm font-bold hover:underline" href={pair.href}>Compare {pair.title} →</Link>}
      <ReaderPanel key={p.id} path={pagePath(p.id)} title={p.headline} category={p.kind==="rumor"?"rumors":p.kind==="release"?"release-watch":"general"}/>
      <div className="mt-8"><DigestSignup source="article" /></div>

      {more.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-extrabold tracking-tight">More on {co?.name ?? "this"}</h2>
          <ol className="card mt-3 divide-y divide-line">
            {more.map((x) => (
              <li key={x.id}>
                <Link href={pagePath(x.id)} className="flex items-baseline gap-3 p-3 hover:bg-chip">
                  <span className="w-14 shrink-0 text-[11px] font-bold uppercase tracking-wider text-faint">{x.kind === "reset" ? fmtResetDate(x.date, false) : fmtDate(x.date, false)}</span>
                  <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{x.headline}</span>
                  <span className="shrink-0 text-[11px] font-bold text-muted">{x.badge}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
    <Sidebar />
    </div>
  );
}
