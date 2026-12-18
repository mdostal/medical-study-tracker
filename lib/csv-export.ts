import type { ScoredStudy } from "./types";

const HEADERS = [
  "rank", "id", "network", "city", "state", "gross_usd", "travel_usd", "backup_care_usd", "net_kept_usd",
  "velocity_usd_per_30_days", "downtime_usd_per_day", "nights", "days_to_payment", "feasibility", "score",
] as const;

/** Quote a cell, and defuse spreadsheet formulas (a leading = + - @ would be evaluated by Excel or Sheets). */
export function csvCell(value: string | number | null | undefined): string {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The ranked view as CSV, in the order shown. Figures are rounded to whole dollars. */
export function studiesToCsv(studies: ScoredStudy[]): string {
  const rows = studies.map((s, i) => [
    i + 1, s.id, s.network, s.city, s.state, Math.round(s.pay_usd), Math.round(s.travel_cost),
    Math.round(s.backup_care_cost), Math.round(s.net_cash), Math.round(s.cash_velocity),
    Math.round(s.downtime_rate), s.inpatient_nights, s.settle_days, s.feasibility, Math.round(s.score),
  ]);
  return [HEADERS.join(","), ...rows.map((row) => row.map(csvCell).join(","))].join("\r\n") + "\r\n";
}
