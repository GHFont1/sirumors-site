// One policy for both newly ingested and cached data, including the mobile feed.
const DAY = 86400000;
/** @param {{date:string}[]} releases @param {number} now @param {boolean} retired */
export function releaseWindow(releases, now, retired = false) {
  const days = [...new Set(releases.map(r => r.date).filter(d => Number.isFinite(Date.parse(d))))].sort();
  const lastRelease = days.at(-1) ?? null;
  const gaps = days.slice(1).map((d,i) => (Date.parse(d) - Date.parse(days[i])) / DAY).slice(-5).sort((a,b)=>a-b);
  const n = gaps.length;
  const medianGapDays = n ? Math.round((gaps[Math.floor((n-1)/2)] + gaps[Math.floor(n/2)]) / 2) : null;
  const shift = d => new Date(Date.parse(lastRelease) + d * DAY).toISOString().slice(0,10);
  const estimate = !retired && n >= 3 && medianGapDays && lastRelease ? shift(medianGapDays) : null;
  const today = new Date(now).toISOString().slice(0,10);
  const stale = !!estimate && estimate < today;
  const expectedNext = stale ? null : estimate;
  return {
    lastRelease, medianGapDays, stale, overdue: stale, expectedNext,
    expiredEstimate: stale ? estimate : null, gapCount: n,
    windowStart: expectedNext ? shift(gaps[0]) : null,
    windowEnd: expectedNext ? shift(gaps[n-1]) : null,
  };
}
