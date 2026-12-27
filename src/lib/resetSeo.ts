import { NOW, resetHistory } from "./data";
import { daysBetween, fmtResetDate, fmtResetDeadline, resetDay } from "./format";

// Search snippets and quick answers for the reset pages, rebuilt every 30 minutes with the latest
// reset date, so Google shows the answer people search for ("codex reset today", "claude limit reset").

type Lab = "openai" | "anthropic";
const LAB: Record<Lab, { name: string; product: string }> = {
  openai: { name: "Codex", product: "Codex and ChatGPT" },
  anthropic: { name: "Claude", product: "Claude" },
};

/** The latest finished reset for a lab, the median gap between recent ones and the next expected date. */
export function resetFacts(lab: Lab = "openai") {
  const all = resetHistory(lab);
  const done = all.filter((r) => r.status === "done" && !r.banked);
  const banked = all.find((r) => r.status === "done" && r.banked);
  const coming = all.find((r) => r.status === "coming" && !r.banked && Date.parse(r.date) > NOW - 86400000 && (!done[0] || r.date > done[0].date));
  const last = done[0];
  const nextBy = !coming && last?.nextBy && Date.parse(last.nextBy) > Date.now() ? last.nextBy : null;
  const gaps = done.slice(0, 8).map((r, i, a) => (i ? daysBetween(resetDay(r.date), resetDay(a[i - 1].date)) : null)).filter((x): x is number => x != null && x > 0).sort((a, b) => a - b);
  // Only guess a next date when resets come often enough for a pattern (Codex, not Claude).
  const median = (gaps[Math.floor((gaps.length - 1) / 2)] + gaps[Math.floor(gaps.length / 2)]) / 2;
  const typicalGap = gaps.length >= 3 && median <= 14 ? median : null;
  const projectedDay = last && typicalGap && gaps.every((gap) => gap <= typicalGap * 3) ? new Date(Date.parse(resetDay(last.date)) + typicalGap * 86400000).toISOString().slice(0, 10) : null;
  const nextGuess = !nextBy && projectedDay && projectedDay >= today() ? projectedDay : null;
  const in30 = done.filter((r) => NOW - Date.parse(r.date) < 30 * 86400000).length;
  const in365 = done.filter((r) => NOW - Date.parse(r.date) < 365 * 86400000).length;
  return { last, banked, coming, typicalGap, nextBy, nextGuess, in30, in365 };
}

const today = () => resetDay(NOW);
const when = (iso: string) => (resetDay(iso) === today() ? `today, ${fmtResetDate(iso, false)}` : fmtResetDate(iso));
export function resetToday(lab: Lab = "openai") {
  const { last } = resetFacts(lab);
  return !!last && resetDay(last.date) === today();
}

export function resetSnippet(page: "codex" | "resets" | "claude") {
  if (page === "resets") return {
    title: "AI Usage Reset Tracker for Codex, Claude, Grok and Gemini",
    description: "Check public usage limit reset reports for ChatGPT, Codex, Claude, Grok and Gemini. Browse dated announcements, banked resets and each lab’s reset history.",
  };
  const lab: Lab = page === "claude" ? "anthropic" : "openai";
  const { product } = LAB[lab];
  const { last, coming, typicalGap, nextBy, nextGuess, in30 } = resetFacts(lab);
  const head = page === "codex" ? "Codex Reset Tracker" : "Claude Reset Tracker for Full Resets and Banked Credits";
  if (!last) return { title: `${head}: Every Usage Limit Reset`, description: `Every ${product} usage limit reset, straight from the lab on X, checked every 30 minutes.` };
  const title = page === "claude" ? head
    : resetToday(lab) ? `${head}: ${last.audience ?? "Report"} ${fmtResetDate(last.date, false)}`
    : coming ? `${head}: Reset Announced ${fmtResetDate(coming.announcedAt || coming.date, false)}, Last ${fmtResetDate(last.date, false)}`
    : `${head}: Last Report ${fmtResetDate(last.date)}`;
  const parts = [
    `The latest ${last.audience ?? (lab === "openai" ? "OpenAI" : "Claude")} reset report was ${when(last.date)}. Check eligibility and banked credits separately.`,
    nextBy ? `Another reset was announced for completion by ${fmtResetDeadline(nextBy)}.` : coming ? `A further reset was announced on ${fmtResetDate(coming.announcedAt || coming.date)}.` : nextGuess && typicalGap ? `Resets have come about every ${typicalGap} days, so the next is likely around ${fmtResetDate(nextGuess, false)}.` : "",
    page === "claude" ? "Plus every Claude Code release and Claude news." : `${in30} resets in the last 30 days.`,
  ];
  return { title, description: parts.filter(Boolean).join(" ") };
}

/** The questions people actually type, answered with live dates (shown on the page and as FAQ markup). */
export function resetQA(lab: Lab = "openai"): [string, string][] {
  const { last, coming, typicalGap, nextBy, nextGuess, in30, in365 } = resetFacts(lab);
  if (!last) return [];
  const provider = lab === "openai" ? "OpenAI" : "Claude";
  const qa: [string, string][] = [
    [`When was the latest ${provider} reset report?`, `On ${fmtResetDate(last.date)}, @${last.by} reported a reset on X. ${last.audience ? "The report names " + last.audience + "." : "Check the source for eligibility."}`],
    [`When is the next ${provider} reset?`, nextBy ? `The latest post gives a deadline of ${fmtResetDeadline(nextBy)}. Check for a separate completion update.` : coming ? `${lab === "openai" ? "OpenAI" : "Anthropic"} posted a reset announcement on ${fmtResetDate(coming.announcedAt || coming.date)}. Completion is still unconfirmed.` : nextGuess && typicalGap ? `None is announced yet. Recent resets have come about every ${typicalGap} days, which points to around ${fmtResetDate(nextGuess)}. SI Rumors checks every 30 minutes.` : `None is announced yet. SI Rumors checks every 30 minutes and posts it here the moment one is.`],
    [`Was there a ${provider} reset report today (ET)?`, resetToday(lab) ? `Yes. ${last.title} on ${fmtResetDate(last.date)}. This does not establish that every plan received a reset.` : `No reset report recorded today. The latest report was ${fmtResetDate(last.date)}.`],
    [`How often are ${provider} resets reported?`, lab === "openai" ? `We recorded ${in30} OpenAI reset reports in the last 30 days${typicalGap ? `, typically ${typicalGap} days apart` : ""}.` : `Rarely. There ${in365 === 1 ? "was 1 full reset" : `were ${in365} full resets`} in the last 12 months.`],
  ];
  qa.push(["What is a banked reset?", "A banked reset gives eligible subscribers a credit to use later. We count it separately because your available usage may stay the same until you redeem it."]);
  if (lab === "openai") qa.push(["When will my own Codex limit refill?", "Check the reset time shown in your account. We track public announcements and cannot see your balance, plan or personal usage window."]);
  if (lab === "anthropic") qa.push(["Is this the same as my 5-hour or weekly limit resetting?", "No. Your own Claude limits refill on their own schedule, shown on the usage page in Claude's settings. This page tracks the extra resets Anthropic announces publicly."]);
  return qa;
}

export function resetFaq(lab: Lab = "openai") {
  const qa = resetQA(lab);
  if (!qa.length) return null;
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
}

/** A search title for a reset's own page: "Codex Reset Oct 15, 2026: ChatGPT and Codex Usage Limits Reset". */
export function resetPageTitle(r: { company: string; product: string; date: string; status: string; banked: boolean }) {
  const product = r.product;
  const event = r.status === "coming" ? "reset announcement" : r.banked ? "banked usage reset" : "usage limit reset";
  return `${product} ${event} · ${fmtResetDate(r.date)}`;
}
