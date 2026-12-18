import { describe, expect, it } from "vitest";
import { csvCell, studiesToCsv } from "../csv-export";
import { readView, withView } from "../url-state";
import type { ScoredStudy } from "../types";

describe("csv export", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvCell('Acme, "Labs"')).toBe('"Acme, ""Labs"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
    expect(csvCell(null)).toBe("");
  });

  it("defuses spreadsheet formulas but keeps negative numbers", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("+1 555")).toBe("'+1 555");
    expect(csvCell(-12)).toBe("-12");
  });

  it("writes one row per study in the order given", () => {
    const study = {
      id: "DEMO-1", network: "Juniper, Research", city: "Madison", state: "WI", pay_usd: 9150.4, travel_cost: 700,
      backup_care_cost: 0, net_cash: 8450, cash_velocity: 12675.2, downtime_rate: 1199, inpatient_nights: 6,
      settle_days: 20, feasibility: "MODERATE", score: 71.6,
    } as unknown as ScoredStudy;
    const [header, row] = studiesToCsv([study]).trim().split("\r\n");
    expect(header.startsWith("rank,id,network")).toBe(true);
    expect(row).toBe('1,DEMO-1,"Juniper, Research",Madison,WI,9150,700,0,8450,12675,1199,6,20,MODERATE,72');
  });
});

describe("rankings view in the URL", () => {
  it("reads sort, rows per page and page, ignoring anything else", () => {
    expect(readView("?sort=net_cash&per=25&page=3")).toEqual({ sort: "net_cash", size: 25, page: 2 });
    expect(readView("?sort=drop-table&per=7&page=-1")).toEqual({ sort: undefined, size: undefined, page: undefined });
  });

  it("omits defaults and keeps the hash", () => {
    const base = new URL("https://example.org/study-tracker#s=abc");
    expect(withView(base, { sort: "score", size: 8, page: 0 }).toString()).toBe("https://example.org/study-tracker#s=abc");
    expect(withView(base, { sort: "net_cash", size: 25, page: 1 }).toString()).toBe("https://example.org/study-tracker?sort=net_cash&per=25&page=2#s=abc");
  });
});
