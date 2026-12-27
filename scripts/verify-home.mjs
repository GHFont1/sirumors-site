// Inspect the actual server-rendered feed. Navigation, sidebar and RSC payload
// links cannot stand in for the cards a visitor sees under Latest updates.
export function verifyHome(html, events, generatedAt, fetchedAt) {
  const body = html.split("</main>")[0];
  const cards = [...body.matchAll(/<article [^>]*data-update="([^"]+)" data-published="([^"]+)"[^>]*>[\s\S]*?<\/article>/g)];
  if (!body.includes("Latest updates") || !body.includes('aria-label="Filter updates"') ||
      body.includes("What changed today") || !cards.length) throw Error("Missing dated card feed");
  // The feed leads. Recent launches belong on Releases, never ahead of rank 1.
  const lead = body.split("<main")[1]?.split("<article")[0] ?? "";
  const ranking = body.split("<aside")[1]?.split("<ol")[0] ?? "";
  if (!lead.includes('id="latest-updates"') || /Latest model|Independent AI intelligence|Compare AI models/i.test(lead) ||
      !ranking.includes("Coding &amp; agent rankings") || ranking.includes('href="/compare/#'))
    throw Error("Keep the home feed and rankings ahead of launch promotions");
  const seen = new Set();
  let previous = Infinity;
  for (const [card,id,iso] of cards) {
    const at = Date.parse(iso);
    if (!card.includes('class="card ') || !card.includes('href="/n/') || !Number.isFinite(at)
      || at > previous || seen.has(id)) throw Error("Invalid or out-of-order update card: "+id);
    previous = at;
    seen.add(id);
  }
  const now = Date.parse(generatedAt);
  const cutoff = Math.max(now, Date.parse(fetchedAt) || 0);
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", weekday:"long", month:"long",day:"numeric",year:"numeric"
  });
  for (const e of events) {
    const at = Date.parse(e.date);
    if (at <= now - 14*86400000 || at > cutoff) continue;
    const match = cards.find(([,id])=>id===e.id);
    if (!match || !match[0].includes('data-kind="reset"') || !match[0].includes('href="/n/'+e.id+'/"') ||
        !match[0].includes('dateTime="'+e.date+'"') || !body.slice(0,match.index).split("<h3 ").at(-1).includes(day.format(at)))
      throw Error("Missing or misdated reset card: "+e.id);
  }
  return cards.length;
}
