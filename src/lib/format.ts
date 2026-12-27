const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(iso: string, withYear = true) {
  const d = new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${withYear ? `, ${d.getUTCFullYear()}` : ""}`;
}

// Reset reports use New York calendar days, including across daylight saving changes.
// Keep date-only estimates as calendar dates and preserve the source ISO timestamps.
const resetCalendar = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
});
const resetTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", hour: "numeric", minute: "2-digit", hour12: true,
});

export function resetDay(iso: string | number) {
  return typeof iso === "string" && iso.length === 10 ? iso : resetCalendar.format(new Date(iso));
}

export function fmtResetDate(iso: string, withYear = true) {
  return `${fmtDate(resetDay(iso), withYear)} ET`;
}

export function fmtResetDeadline(iso: string) {
  return `${fmtDate(resetDay(iso))} at ${resetTime.format(new Date(iso))} ET`;
}

export function ago(iso: string, now: number) {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)}d ago`;
  return fmtDate(iso);
}

export function compact(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

export const daysBetween = (a: string | number, b: string | number) =>
  Math.round(((typeof b === "number" ? b : Date.parse(b)) - (typeof a === "number" ? a : Date.parse(a))) / 86400000);

export function duration(sec?: number) {
  if (!sec) return "";
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export const pct = (x: number) => `${x > 0 ? "+" : ""}${Math.round(x * 100)}%`;
