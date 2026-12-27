// Shared by xresets.mjs (every 30 minutes, full history) and reset-push.mjs (every minute,
// push alerts): the X accounts, the fxtwitter reader and what counts as a reset.
export const ACCOUNTS = [
  { handle: "thsottiaux", name: "Tibo", company: "openai", trust: 2, pages: 8 },
  { handle: "codexresets_", name: "Codex Updates", company: "openai", trust: 1, pages: 8 },
  { handle: "alexalbert__", name: "Alex Albert", company: "anthropic", trust: 1 },
  { handle: "trq212", name: "Thariq", company: "anthropic", trust: 1 },
  { handle: "bcherny", name: "Boris Cherny", company: "anthropic", trust: 1 },
  { handle: "_catwu", name: "Cat Wu", company: "anthropic", trust: 1 },
  { handle: "officiallogank", name: "Logan Kilpatrick", company: "google", trust: 1 },
  { handle: "geminicli", name: "Gemini CLI", company: "google", trust: 1 },
  { handle: "antigravity", name: "Antigravity", company: "google", trust: 1 },
];
export const PRODUCT = { nous: "Nous Portal", moonshot: "Kimi", zai: "GLM Coding Plan", openai: "ChatGPT & Codex", anthropic: "Claude", google: "Gemini", xai: "Grok", meta: "Meta AI", deepseek: "DeepSeek", mistral: "Mistral" };

export async function timeline(handle, pages) {
  const out = [];
  let cursor = "";
  for (let page = 0; page < pages; page++) {
    let r = null;
    // The API sometimes answers an empty 404 for a moment; retry.
    for (let i = 0; i < 6 && !r?.results?.length; i++) {
      if (i) await new Promise((s) => setTimeout(s, 2500 * i));
      try {
        const res = await fetch(`https://api.fxtwitter.com/2/profile/${handle}/statuses${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`, { headers: { "user-agent": "sirumors.com resets" }, signal: AbortSignal.timeout(30000) });
        r = await res.json();
      } catch { r = null; }
    }
    if (!r?.results?.length) break;
    out.push(...r.results);
    cursor = r.cursor?.bottom;
    if (!cursor) break;
  }
  return out.filter((t) => t.author?.screen_name?.toLowerCase() === handle && !t.reposted_by)
    .map((t) => ({ id: t.id, handle, at: new Date(t.created_timestamp * 1000).toISOString(), text: t.text, url: t.url, reply: !!t.replying_to }));
}

// What a tweet says about a reset. Tibo's Codex posts have their own wording;
// everyone else says "we've reset usage limits" or "a rate limit reset".
const NOT = /can.?t really give|didn.?t get the reset|from there onwards|or a reset\b|ship a full reset|possible codex reset|where is the reset|will get free codex resets|getting worse|after the latest reset|before the reset|until the codex usage reset|resets? every ?day/i;
const DONE = /propagated|reset has (finally )?landed|reset just dropped|just (reset|rested)|^day \d+\s*\/\s*reset|loading a banked reset|demands a reset|a reset and a quick update/i;
const SOON = /(global )?reset (landing|coming|by eod)|we.?ll reset usage limits|promised a reset|announced a new (codex )?reset|reset is coming/i;
const GEN = /\b(we(.ve| have)? (also |just )?reset|reset (all |your |usage |rate |the )*limits|limits (are|have been|were) (now )?reset|rate.?limit reset|usage reset|reset tokens?)\b/i;
const BANKED = /banked|save and use|whenever you (choose|want)|reset token/i;
export const RETRACTED = new Set(["2115131295319662938"]); // Nous account FAQ, retained as a correction page.
export function classify(t) {
  if (RETRACTED.has(t.id) || /when does my usage reset\?|daily usage resets after 24 hours/i.test(t.text)) return null;
  if (t.handle === "thsottiaux" && /\bPlus reset\b.{0,80}\bdone now\b/i.test(t.text)) return "done";
  // A listing in a third-party calendar does not confirm delivery.
  if (t.curated && /^(?:landing|lands) tomorrow\b/i.test(t.text.trim())) return "soon";
  if (t.curated) return "done";
  if (!/reset/i.test(t.text) || NOT.test(t.text)) return null;
  if (t.company !== "openai" || !["thsottiaux", "codexresets_"].includes(t.handle)) return GEN.test(t.text) && !/\?\s*$/.test(t.text.trim()) ? "done" : null;
  // Tibo closed the October 20 campaign update with this explicit completion.
  if (t.handle === "thsottiaux" && /^day \d+\s*\/.*\band reset\. enjoy\.?(?:\s|$)/i.test(t.text)) return "done";
  if (DONE.test(t.text)) return "done";
  if (SOON.test(t.text)) return "soon";
  return null;
}

export const tidy = (s) => s.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();
// Explicit plan names affect display only. Never infer that a reset reached everyone.
export function scope(t) {
  const text = t.text;
  if (t.company === "openai") {
    if (/\bPlus reset\b|\breset for (?:ChatGPT )?Plus\b/i.test(text)) return "ChatGPT Plus";
    if (/\bChatGPT Business teams\b/i.test(text)) return "ChatGPT Business";
    if (/\bPro 500\b/i.test(text)) return "Pro 500";
    if (/\ball paid ChatGPT (?:accounts|users|plans)\b/i.test(text)) return "Paid ChatGPT plans";
  }
  if (t.company === "nous" && /all Nous Portal subscribers/i.test(text)) return "Nous Portal subscribers";
  if (t.company === "zai" && /all GLM Coding Plan users/i.test(text)) return "GLM Coding Plan users";
  if (t.company === "moonshot" && /every subscriber on every plan/i.test(text)) return "Kimi subscribers";
  if (t.company === "anthropic" && /subscription users a rate limit reset/i.test(text)) return "Claude subscribers";
  return undefined;
}

// Use an explicit PST/PDT deadline only when the author names another reset.
// "Tomorrow" belongs to the author's stated Pacific date, even after UTC midnight.
export function nextDeadline(t) {
  if (t.handle !== "thsottiaux") return undefined;
  const match = tidy(t.text).match(/(?:second reset landing tomorrow|tomorrow there is another one.{0,70}?lands) by (1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\s*(PST|PDT)\b/i);
  if (!match || !Number.isFinite(Date.parse(t.at))) return undefined;
  const offset = match[4].toUpperCase() === "PDT" ? 7 : 8;
  const date = new Date(Date.parse(t.at) - offset * 3600000);
  const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0);
  date.setUTCHours(24 + hour + offset, Number(match[2] || 0), 0, 0);
  return date.toISOString();
}

export function pushTitle(t, product) {
  const name = scope(t) ?? product;
  return t.kind === "soon" ? `${name} reset announced` : t.banked ? `${name} banked credit reported` : `${name} reset reported`;
}

export function headline(list) {
  const co = list[0].company;
  if (co !== "openai") {
    const p = PRODUCT[co] ?? co;
    if (co === "nous" && list.some(t => scope(t) && /reset weekly limits/i.test(t.text))) return "Nous Portal resets weekly limits for subscribers";
    if (co === "moonshot" && list.some(t => scope(t) && /restoring 25%/i.test(t.text))) return "Kimi restores up to 25% of monthly quota for subscribers";
    // The launch it came with, when the post names one ("during the Grok 4.6 launch").
    const why = list.map((t) => t.text.match(/\b(Grok \d+(?:\.\d+)?|Grok Build|Gemini \d+(?:\.\d+)?(?: \w+)?|Claude (?:Opus|Sonnet|Haiku|Fable) \d+(?:\.\d+)?|(?:Opus|Sonnet|Fable) \d+(?:\.\d+)?|Fable)\b/)?.[1]).find(Boolean);
    const base = list.some((t) => BANKED.test(t.text)) ? `${p} banked credit reported` : `${p} usage reset reported`;
    return why ? `${base} (${why})` : base;
  }
  const banked = list.some(isBanked);
  const day = list.map((t) => t.text.match(/^day (\d+)\s*\//i)?.[1]).find(Boolean);
  const plan = list.map(scope).find(Boolean);
  if (plan) return banked ? `${plan} banked credit reported` : `${plan} usage reset reported`;
  if (banked) return "Codex banked reset for eligible accounts";
  if (list.some((t) => /vote|demands a reset/i.test(t.text))) return "Community vote: full usage reset for paid plans";
  if (day) return `Day ${day} of "28 Days": full usage reset for paid plans`;
  if (list.some((t) => /all paid|paid users|paid chatgpt/i.test(t.text))) return "OpenAI usage reset reported for paid accounts";
  return "Codex usage reset reported";
}

const isBanked = (t) => t.curated === "banked" || (/banked/i.test(t.text) && !/^.{0,6}Codex limits just reset\./iu.test(t.text));
export function events(tweets) {
  const hits = tweets.map((t) => ({ ...t, kind: classify(t) })).filter((t) => t.kind).sort((a, b) => a.at.localeCompare(b.at));
  const groups = [];
  for (const t of hits) {
    // Each lab's resets cluster on their own.
    const g = [...groups].reverse().find((x) => x[0].company === t.company);
    // An announcement and its "propagated" follow-up belong to one reset.
    // Keep independently catalogued announcements at their published URLs.
    const standalone = (post) => post.curated && post.kind === "soon";
    if (g && !standalone(t) && !g.some(standalone) && Date.parse(t.at) - Date.parse(g[g.length - 1].at) < 20 * 3600000 && !(g.some((x) => x.kind === "done") && isBanked(t) !== g.some(isBanked))) g.push(t);
    else groups.push([t]);
  }
  return groups.map((g) => {
    const trust = (t) => ACCOUNTS.find((a) => a.handle === t.handle)?.trust ?? (t.lab ? 3 : 0);
    const done = g.find((t) => t.kind === "done");
    const evidence = done ? g.filter(t => t.kind === "done") : g;
    const src = [...evidence].sort((a, b) => trust(b) - trust(a) || Number(!!scope(b)) - Number(!!scope(a)) || b.text.length - a.text.length)[0];
    const audience = scope(src);
    // Preserve the original event ID for the archive and all send locks.
    const plusFollowup = src.id === "2136995950824673692" && audience === "ChatGPT Plus";
    const details = plusFollowup ? {
      correction: "The follow-up specifies Plus. The earlier reply did not establish a reset across all Codex plans.",
    } : src.id === "2136577944524915026" ? {
      correction: "The original headline said all users. Nous Research specified weekly limits for Portal subscribers.",
    } : {};
    const partial = src.company === "moonshot" && /restoring 25%/i.test(src.text);
    const product = audience === "ChatGPT Plus" || audience === "ChatGPT Business" ? audience : PRODUCT[g[0].company] ?? g[0].company;
    return {
      id: `x-${g[0].id}`, company: g[0].company, product, audience, nextBy: nextDeadline(src), ...details, ...(partial ? { partial } : {}),
      date: (plusFollowup ? src : done ?? g[0]).at, announcedAt: g[0].at, status: done ? "done" : "coming",
      banked: g.some((t) => t.company === "openai" ? isBanked(t) : BANKED.test(t.text)),
      title: done ? headline(evidence) : (PRODUCT[g[0].company] ?? g[0].company) + " reset announcement", quote: tidy(src.text).slice(0, 220), url: src.url, by: src.handle, byName: src.name ?? src.handle,
      tweets: g.map((t) => ({ handle: t.handle, url: t.url, at: t.at })),
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

