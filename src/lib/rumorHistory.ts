import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const labels = {
  open: "Unconfirmed",
  partial: "Partly confirmed",
  confirmed: "Confirmed claim",
  disputed: "Disputed",
  incorrect: "Incorrect",
} as const;

export type ReviewStatus = keyof typeof labels;
export type Review = {
  id: string; reviewed: string; status: ReviewStatus; note: string; claim: string;
  correction?: string; source?: string; attribution?: string;
  evidence: {id: string; label: string}[];
};
export type Publication = {name: string; date?: string; domain?: string};
type RecordHistory = {sources: Publication[]; revisions: Review[]; firstTracked: string};
const file = join(process.env.SIR_DATA || join(/*turbopackIgnore: true*/ process.cwd(), "data"), "rumor-ledger.json");
const records: Record<string, RecordHistory> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).records : {};

export const revisionsFor = (id: string) => records[id]?.revisions ?? [];
export const reviewFor = (id: string) => revisionsFor(id).at(-1);
export const rumorBadge = (id: string) => labels[reviewFor(id)?.status ?? "open"];
export const sourcesFor = (id: string, outlets: string[]): Publication[] =>
  records[id]?.sources.length ? records[id].sources : outlets.map(name => ({name}));

export function utc(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    timeZone: "UTC", hourCycle: "h23"
  }) + " UTC";
}
