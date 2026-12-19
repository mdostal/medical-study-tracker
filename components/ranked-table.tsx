"use client";

import { useEffect, useMemo, useState } from "react";
import type { Application, ScoredStudy } from "@/lib/types";
import Link from "next/link";
import { ChevronDown, List, Table2, SlidersHorizontal, Bookmark, Check, Download, Keyboard } from "lucide-react";
import { ToolDialog } from "@/components/tool-dialog";
import { studiesToCsv } from "@/lib/csv-export";
import { PAGE_SIZES, readView, withView, type PageSize } from "@/lib/url-state";
import { trackStudy } from "@/lib/application-store";
import { AnimatedNumber } from "@/components/animated-number";
import { isEligible } from "@/lib/scoring";
import { fmtGross, fmtPerDay, fmtPerMonth, fmtUSD } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusPill } from "@/components/status-pill";
import { ColumnConfigMenu } from "@/components/column-config";
import { CorrectionForm } from "@/components/correction-form";
import {
  formatCorrectionValue,
  getFieldConsensus,
  type CommunityCorrectionsFile,
  type CommunityFieldConsensus,
} from "@/lib/community-overlay";
import {
  ALL_COLUMNS,
  DEFAULT_COLUMN_CONFIG,
  loadColumnConfig,
  saveColumnConfig,
  type ColumnConfig,
  type ColumnId,
} from "@/lib/column-config-store";
import { STATUS_CHANGE_EVENT, loadStatusMap, type StudyStatus } from "@/lib/local-status-store";
// Generic per-column sort + combinable filters (this story) — the pure
// logic lives in lib/table-sort-filter.ts (framework-free, unit-tested via
// a plain relative import in lib/__tests__/) rather than inline here, so it
// stays testable without rendering React / needing a "@/..." alias resolved
// in the test runner.
import {
  DEFAULT_FILTERS,
  filterAndSort,
  isDefaultFilters,
  isSortableColumn,
  matchesFilters,
  type TableFilters,
  type TableSort,
} from "@/lib/table-sort-filter";
import { cn, isSafeHttpUrl } from "@/lib/utils";
import type { Feasibility, Profile, SortKey } from "@/lib/types";

// Canonical definition lives in lib/types.ts (shared with lib/profile-store.ts
// and lib/share-link.ts for local-persistence-share-links); re-exported here
// so existing "@/components/ranked-table" imports keep working unchanged.
export type { SortKey };
export type { TableFilters, TableSort };

// The four SCORING.md-listed quick sorts, still offered as shortcut buttons
// in the Profile panel (components/profile-panel.tsx) and still the thing
// that's persisted/shareable via lib/profile-store.ts + lib/share-link.ts —
// unchanged by this story. What's new is the table's own per-column
// click-to-sort below (lib/table-sort-filter.ts), which is local, in-table
// UI state layered on top, not a replacement of this.
export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "score", label: "Score" },
  { key: "net_cash", label: "Net kept" },
  { key: "cash_velocity", label: "Velocity" },
  { key: "downtime_rate", label: "Downtime" },
  { key: "pay_gross", label: "Gross pay" },
];

const SORTERS: Record<SortKey, (a: ScoredStudy, b: ScoredStudy) => number> = {
  score: (a, b) => b.score - a.score || b.cash_velocity - a.cash_velocity,
  net_cash: (a, b) => b.net_cash - a.net_cash,
  cash_velocity: (a, b) => b.cash_velocity - a.cash_velocity,
  downtime_rate: (a, b) => b.downtime_rate - a.downtime_rate,
  pay_gross: (a, b) => b.pay_usd - a.pay_usd,
};

export function sortEligible(list: ScoredStudy[], key: SortKey): ScoredStudy[] {
  return [...list].sort(SORTERS[key]);
}

const FEASIBILITY_CLASS: Record<string, string> = {
  EASY: "bg-emerald-500/15 text-primary",
  MODERATE: "bg-amber-500/15 text-[var(--warning)]",
  HARD: "bg-red-500/15 text-destructive",
  BLOCKED: "bg-muted text-muted-foreground",
};

function FeasibilityBadge({ feasibility }: { feasibility: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded px-1.5 py-0.5 font-mono text-[0.8125rem] font-bold uppercase tracking-wide",
        FEASIBILITY_CLASS[feasibility] ?? FEASIBILITY_CLASS.BLOCKED
      )}
    >
      {feasibility}
    </span>
  );
}

function FlagBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded border border-amber-600/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[0.8125rem] text-[var(--warning)]">
      {children}
    </span>
  );
}

// Only rendered once the visitor has actually set Profile.weight_swing_lb >
// 0 (see COLUMN_RENDER's flags entry below) -- at the default 0, every
// eligible row trivially fits the current profile, so showing this on every
// row all the time would just be noise. Green = fits your actual
// height/weight/BMI today; amber = only fits because of your stated
// willingness to gain/lose weight (ScoredStudy.via_swing).
function FitBadge({ viaSwing }: { viaSwing: boolean }) {
  return (
    <span
      className={cn(
        "inline-block rounded border px-1.5 py-0.5 font-mono text-[0.8125rem] font-semibold uppercase tracking-wide",
        viaSwing
          ? "border-amber-600/40 bg-amber-500/10 text-[var(--warning)]"
          : "border-emerald-600/40 bg-emerald-500/10 text-primary",
      )}
    >
      {viaSwing ? "within your ± swing" : "within your current BMI"}
    </span>
  );
}

// story: fix-study-deep-links -- a real user clicked a study link and landed on a network's
// generic homepage instead of the specific study, because a network with no real per-study page
// had its homepage/search URL stored as source_url and rendered exactly like every genuine
// per-study link. `studyLinkHref` below is the ONE place that decides "does this row get a real
// hyperlink on its id", so every render path (top ranked table, "apply" column, bottom
// not-eligible table) makes that call the same way — never disguising a network-level URL as a
// study-specific one again. A phone-only/register-gated row instead gets its phone number shown
// prominently (as an actual tel: link, so it's still one tap to call) plus, only if the network
// itself has one, a small, honestly-labeled "network info" pointer that is never presented as if
// it opens this specific study.
function studyLinkHref(s: ScoredStudy): string | undefined {
  return isSafeHttpUrl(s.source_url) ? s.source_url : isSafeHttpUrl(s.apply_url) ? s.apply_url : undefined;
}

function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

function CallToApplyBadge({ phone, networkUrl }: { phone?: string; networkUrl?: string }) {
  if (!phone && !networkUrl) return null;
  return (
    <div className="mt-1 flex flex-col items-start gap-0.5">
      <span className="inline-block rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-mono text-[0.8125rem] font-semibold uppercase tracking-wide text-primary">
        call to apply
      </span>
      {phone && (
        <a
          href={telHref(phone)}
          className="font-mono text-[0.8125rem] font-semibold text-foreground underline decoration-primary/40 underline-offset-2 hover:decoration-foreground"
        >
          {phone}
        </a>
      )}
      {isSafeHttpUrl(networkUrl) && (
        <a
          href={networkUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="The network's general/homepage or search page -- not a page for this specific study."
          className="text-sm text-muted-foreground underline decoration-dotted hover:text-foreground"
        >
          network info (not a study page) &rarr;
        </a>
      )}
    </div>
  );
}

// Story add-study-by-url AC4: a user-added study must be "visually distinct
// from the seed data so it's not confused with verified network listings" —
// this badge is the only thing that distinguishes an s.user_added row;
// everything else renders identically to a seed-data row.
function UserAddedBadge() {
  return (
    <span className="inline-block rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-mono text-[0.8125rem] font-semibold uppercase tracking-wide text-primary">
      unverified · you added this
    </span>
  );
}

// Story community-corrections-consensus AC5/AC6: a community-confirmed value
// renders visually distinct from CRO-sourced data (never conflated -- this
// badge never replaces the base dataset's own value, it sits alongside it),
// and a disputed field always shows EVERY reported value + count, never
// silently resolved to one. `consensus` comes from data/community-
// corrections.json via lib/community-overlay.ts's getFieldConsensus --
// purely a read of an already-computed result, no logic lives here.
function CommunityBadge({ consensus }: { consensus: CommunityFieldConsensus | undefined }) {
  if (!consensus) return null;

  if (consensus.status === "community-confirmed") {
    const v = consensus.values[0];
    return (
      <span
        title={`${consensus.confidence} independent community reports agree on this value.`}
        className="inline-flex items-center gap-1 rounded border border-emerald-600/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[0.8125rem] font-semibold text-primary"
      >
        ✓ community {formatCorrectionValue(consensus.field, v.value)} · {consensus.confidence} reports
      </span>
    );
  }

  if (consensus.status === "disputed") {
    const detail = consensus.values
      .map((v) => `${formatCorrectionValue(consensus.field, v.value)} ×${v.count}`)
      .join(", ");
    return (
      <span
        title={`Disputed -- conflicting community reports: ${detail}. Never silently resolved to one value.`}
        className="inline-flex items-center gap-1 rounded border border-red-600/40 bg-red-500/10 px-1.5 py-0.5 font-mono text-[0.8125rem] font-semibold text-destructive"
      >
        ⚠ disputed: {detail}
      </span>
    );
  }

  // unverified -- a single report so far, shown at low confidence per this
  // story's explicit spec ("1 report, unverified"), never hidden.
  const v = consensus.values[0];
  return (
    <span
      title="Only one community report so far -- not yet confirmed (needs a 2nd independent agreeing report)."
      className="inline-flex items-center gap-1 rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-mono text-[0.8125rem] text-primary"
    >
      1 report (unverified): {formatCorrectionValue(consensus.field, v.value)}
    </span>
  );
}

// Per-row "report a correction" trigger + inline form (story: community-
// corrections-consensus AC1). Owns its own open/closed state locally rather
// than being lifted into RankedTable's state -- each row's correction UI is
// fully independent, so there's no need to thread an "which row is open" id
// through the table component itself.
function CorrectionTrigger({ studyId, network }: { studyId: string; network: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${open ? "Cancel" : "Report"} a correction for ${studyId}`}
        onClick={() => setOpen((o) => !o)}
        className="text-sm text-muted-foreground underline decoration-dotted hover:text-foreground"
      >
        {open ? "cancel" : "report a correction"}
      </button>
      {open && (
        <div className="mt-2 w-full min-w-0 whitespace-normal">
          <CorrectionForm studyId={studyId} studyLabel={network} onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

function TripBadge({ drivable }: { drivable: boolean }) {
  return (
    <span
      className={cn(
        "text-sm",
        drivable ? "text-primary" : "text-muted-foreground"
      )}
    >
      {drivable ? "drive" : "fly"}
    </span>
  );
}

function reasonFor(s: ScoredStudy, profile: Profile, maxAwayNights: number): string {
  const elig = isEligible(s, profile);
  if (!elig.ok) return elig.reason ?? "not eligible";
  if (s.feasibility === "BLOCKED") {
    return `longest single stay exceeds ${maxAwayNights} nights you can be away`;
  }
  return "excluded";
}

// --- Column render registry --------------------------------------------
//
// One entry per ColumnId (lib/column-config-store.ts) describing how to
// render its header alignment and its cell content — drives the dynamic
// header/row rendering below so column order/visibility (ColumnConfig) is a
// single source of truth instead of two hand-kept lists of JSX.

type ColumnRenderer = {
  align?: "right";
  render: (s: ScoredStudy, i: number) => React.ReactNode;
};

// Factory rather than a module-level constant: the "study", "payout",
// "nights", and "flags" renderers below need the community-corrections
// overlay (a RankedTable prop, not a module-level value) to decide whether
// to show a community badge and/or supersede a base-dataset "confirm on
// call"-style flag (story: community-corrections-consensus AC5) — everything
// else is unchanged from before that story. `showFitBadge` (Profile.weight_swing_lb
// > 0) similarly gates the "flags" renderer's FitBadge -- both are per-render
// props, not module-level constants, hence the factory. Called once per
// render via useMemo in RankedTable below.
function buildColumnRender(
  overlay: CommunityCorrectionsFile | null,
  showFitBadge: boolean,
): Record<ColumnId, ColumnRenderer> {
  return {
  rank: {
    align: "right",
    render: (_s, i) => i + 1,
  },
  study: {
    render: (s) => {
      const bmi = getFieldConsensus(overlay, s.id, "bmi_range");
      const link = studyLinkHref(s);
      return (
        <>
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-accent-foreground underline decoration-muted-foreground/40 underline-offset-2 hover:decoration-foreground"
            >
              {s.id}
            </a>
          ) : (
            <span className="font-medium">{s.id}</span>
          )}
          <div className="text-sm text-muted-foreground">
            {s.network} · {s.city}, {s.state}
            {s.hub ? ` · ${s.hub}` : ""}
          </div>
          {!link && <CallToApplyBadge phone={s.phone} networkUrl={s.network_url} />}
          {s.user_added && (
            <div className="mt-1">
              <UserAddedBadge />
            </div>
          )}
          {bmi && (
            <div className="mt-1">
              <CommunityBadge consensus={bmi} />
            </div>
          )}
          <div className="mt-1">
            <CorrectionTrigger studyId={s.id} network={s.network} />
          </div>
        </>
      );
    },
  },
  gross: {
    align: "right",
    render: (s) => fmtGross(s.pay_gross, s.currency),
  },
  payout: {
    render: (s) => {
      const consensus = getFieldConsensus(overlay, s.id, "payout.settle_days");
      // A locked-in community-confirmed value supersedes the base dataset's
      // own "confirm on call" flag (AC5) — disputed/unverified results are
      // shown *alongside* it instead, since neither of those resolve the
      // base flag's own uncertainty.
      const supersedesFlag = consensus?.status === "community-confirmed";
      return (
        <>
          <div>
            {s.payout.type.replaceAll("_", " ")} · {s.settle_days}d
          </div>
          {s.payout_unconfirmed && !supersedesFlag && <FlagBadge>confirm on call</FlagBadge>}
          {consensus && (
            <div className="mt-1">
              <CommunityBadge consensus={consensus} />
            </div>
          )}
        </>
      );
    },
  },
  nights: {
    align: "right",
    render: (s) => {
      const consensus = getFieldConsensus(overlay, s.id, "stays");
      return (
        <div className="flex flex-col items-end gap-1">
          <span>
            {s.nights_estimated ? "~" : ""}
            {s.inpatient_nights ?? "Unknown"}
          </span>
          {consensus && <CommunityBadge consensus={consensus} />}
        </div>
      );
    },
  },
  trips: {
    align: "right",
    render: (s) => (
      <>
        <span className="font-mono tabular-nums">{s.trips}</span> <TripBadge drivable={s.drivable} />
      </>
    ),
  },
  travel: {
    align: "right",
    render: (s) => fmtUSD(s.travel_cost),
  },
  childcare: {
    align: "right",
    render: (s) =>
      s.backup_care_by === "paid-backup-care" ? (
        <>
          {fmtUSD(s.backup_care_cost)} <span className="text-muted-foreground">· backup care</span>
        </>
      ) : s.backup_care_by === "free-coverage" ? (
        // story: configurable-backup-care-coverage — ONLY rendered when this
        // hub is in the visitor's own persisted backup_care_hubs (never a
        // default). Never confused with short-stay-no-cost below.
        <span className="text-muted-foreground">free coverage</span>
      ) : s.backup_care_by === "short-stay-no-cost" ? (
        <span className="text-muted-foreground">no cost · short stay</span>
      ) : (
        <span className="text-muted-foreground">no dependents</span>
      ),
  },
  net_cash: {
    align: "right",
    render: (s) => (
      <span className="font-bold text-primary">{fmtUSD(s.net_cash)}</span>
    ),
  },
  velocity: {
    align: "right",
    render: (s) => fmtPerMonth(s.cash_velocity),
  },
  downtime: {
    align: "right",
    render: (s) => fmtPerDay(s.downtime_rate),
  },
  feasibility: {
    render: (s) => <FeasibilityBadge feasibility={s.feasibility} />,
  },
  flags: {
    render: (s) => {
      // Same supersede rule as the payout cell above (AC5): a locked-in
      // community-confirmed nights/BMI value replaces the corresponding
      // "confirm on call"-style base-dataset flag rather than showing both.
      const nightsConfirmed = getFieldConsensus(overlay, s.id, "stays")?.status === "community-confirmed";
      const bmiConfirmed = getFieldConsensus(overlay, s.id, "bmi_range")?.status === "community-confirmed";
      return (
        <div className="flex max-w-[220px] flex-wrap gap-1">
          {showFitBadge && <FitBadge viaSwing={s.via_swing} />}
          {s.flags
            .filter((f) => !f.includes("payout timing"))
            .filter((f) => !(nightsConfirmed && f.includes("nights unknown")))
            .filter((f) => !(bmiConfirmed && f.includes("confirm BMI")))
            // FitBadge above already communicates this -- avoid saying it twice.
            .filter((f) => !f.includes("within your ± swing"))
            .map((f) => (
              <FlagBadge key={f}>{f}</FlagBadge>
            ))}
        </div>
      );
    },
  },
  apply: {
    render: (s) => {
      const link = isSafeHttpUrl(s.apply_url) ? s.apply_url : studyLinkHref(s);
      if (link) {
        return (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded border border-emerald-600/40 px-1.5 py-0.5 font-mono text-[0.8125rem] text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
          >
            {s.apply_url ? "apply" : "source"}&nbsp;&rarr;
          </a>
        );
      }
      // No real per-study page (see studyLinkHref's comment above) — a phone number is an honest,
      // still-actionable call to apply; never falls back to a network homepage link here either.
      if (s.phone) {
        return (
          <a
            href={telHref(s.phone)}
            className="rounded border border-primary/40 px-1.5 py-0.5 font-mono text-[0.8125rem] text-primary hover:bg-primary/10"
          >
            call&nbsp;&rarr;
          </a>
        );
      }
      return <span className="text-muted-foreground">—</span>;
    },
  },
  phone: {
    render: (s) => s.phone ?? "—",
  },
  status: {
    render: (s) => <StatusPill studyId={s.id} />,
  },
  };
}

const LABEL_BY_ID: Record<ColumnId, string> = Object.fromEntries(
  ALL_COLUMNS.map((c) => [c.id, c.label]),
) as Record<ColumnId, string>;

function uniqueSorted(values: (string | undefined)[]): string[] {
  return Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort();
}

const FEASIBILITY_FILTER_OPTIONS: Feasibility[] = ["EASY", "MODERATE", "HARD", "BLOCKED"];
const STATUS_FILTER_OPTIONS: StudyStatus[] = [
  "not-started",
  "called",
  "screening",
  "enrolled",
  "done",
  "not-eligible",
];

function FilterSelect<T extends string>({
  label,
  value,
  options,
  labelFor,
  onChange,
}: {
  label: string;
  value: T | "all";
  options: readonly T[];
  labelFor?: (v: T) => string;
  onChange: (v: T | "all") => void;
}) {
  return (
    <label className="flex flex-col gap-0.5">
      <span className="text-sm font-medium text-muted-foreground">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T | "all")}
        className="rounded-md border bg-background px-1.5 py-1 font-mono text-[0.8125rem] text-foreground"
      >
        <option value="all">all</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {labelFor ? labelFor(opt) : opt}
          </option>
        ))}
      </select>
    </label>
  );
}

export function RankedTable({
  eligible,
  blocked,
  profile,
  maxAwayNights,
  communityOverlay = null,
  example, sortKey, onSort, applications,
}: {
  example: boolean;
  sortKey: SortKey;
  onSort: (sort: SortKey) => void;
  applications: Record<string, Application>;
  eligible: ScoredStudy[];
  blocked: ScoredStudy[];
  profile: Profile;
  maxAwayNights: number;
  // Story community-corrections-consensus — data/community-corrections.json,
  // already sanitized by lib/community-overlay.ts's
  // sanitizeCommunityCorrectionsFile (app/page.tsx does this once at import
  // time). Optional/defaults to null so every existing caller/test of this
  // component keeps working unchanged with zero community badges rendered.
  communityOverlay?: CommunityCorrectionsFile | null;
}) {
  // Column render registry, rebuilt only when the overlay identity changes
  // (see buildColumnRender's own comment) — everything else about this
  // table's columns is unaffected by that story.
  const COLUMN_RENDER = useMemo(
    () => buildColumnRender(communityOverlay, profile.weight_swing_lb > 0),
    [communityOverlay, profile.weight_swing_lb],
  );

  // Column order/visibility — the one piece of this story's state that
  // persists across reload, via lib/column-config-store.ts (the same
  // adapter pattern as lib/profile-store.ts). SSR/first paint renders the
  // built-in default so markup matches between server and client (no
  // hydration mismatch); the real saved config (if any) is restored client-
  // side on mount, same restore-then-persist pattern as app/page.tsx.
  const [columnConfig, setColumnConfig] = useState<ColumnConfig>(DEFAULT_COLUMN_CONFIG);
  const [hydrated, setHydrated] = useState(false);

  // Filters + generic column sort are local, in-memory UI state — not
  // persisted, so the table always starts at the existing default
  // experience (all rows, composite-score order) on a fresh load per this
  // story's acceptance criteria.
  const [filters, updateFilters] = useState<TableFilters>(DEFAULT_FILTERS);
  const [table, setTable] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [excludedPage, setExcludedPage] = useState(0);
  const [pageSize, setPageSize] = useState<PageSize>(PAGE_SIZES[0]);
  const [message, setMessage] = useState("");
  function setFilters(next: React.SetStateAction<TableFilters>) {
    updateFilters(next);
    setPage(0);
    setExcludedPage(0);
  }
  const [fresh, setFresh] = useState("");
  function track(study: ScoredStudy) {
    const saved = trackStudy(study);
    if (saved) setFresh(study.id);
    setMessage(saved
      ? `${study.id} saved to Applications on this device.`
      : "Unable to save. Enable browser storage and try again.");
  }
  const [tableSort, setTableSort] = useState<TableSort | null>(null);

  // Per-study status (components/status-pill.tsx), needed here only to
  // support the Status filter/sort — the pill itself still owns its own
  // read/write via lib/local-status-store.ts. Snapshotted on mount and
  // refreshed whenever a pill fires STATUS_CHANGE_EVENT.
  const [statusMap, setStatusMap] = useState<Record<string, StudyStatus>>({});

  useEffect(() => {
    setColumnConfig(loadColumnConfig());
    setStatusMap(loadStatusMap());
    const view = readView(window.location.search);
    if (view.size) setPageSize(view.size);
    if (view.page) setPage(view.page);
    setHydrated(true);
  }, []);

  // Sort, rows per page and page live in the address, so a view can be bookmarked or sent as a link.
  useEffect(() => {
    if (!hydrated) return;
    const next = withView(new URL(window.location.href), { sort: sortKey, size: pageSize, page });
    if (next.toString() !== window.location.href) window.history.replaceState(null, "", next);
  }, [hydrated, sortKey, pageSize, page]);

  useEffect(() => {
    if (!hydrated) return;
    saveColumnConfig(columnConfig);
  }, [hydrated, columnConfig]);

  useEffect(() => {
    function refresh() {
      setStatusMap(loadStatusMap());
    }
    window.addEventListener(STATUS_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(STATUS_CHANGE_EVENT, refresh);
  }, []);

  const hubOptions = useMemo(
    () => uniqueSorted([...eligible, ...blocked].map((s) => s.hub)),
    [eligible, blocked],
  );
  const networkOptions = useMemo(
    () => uniqueSorted([...eligible, ...blocked].map((s) => s.network)),
    [eligible, blocked],
  );

  // "Eligibility" filters which whole section(s) are populated — the
  // eligible/blocked split (docs/REQUIREMENTS.md must-have #5, "never bury
  // the gate") stays intact either way; this only lets a visitor narrow to
  // one side of the gate instead of always seeing both.
  const showEligibleSection = filters.eligibility !== "not-eligible";
  const showBlockedSection = filters.eligibility !== "eligible";

  const filteredEligible = useMemo(
    () => (showEligibleSection ? filterAndSort(eligible, filters, statusMap, tableSort) : []),
    [eligible, filters, statusMap, tableSort, showEligibleSection],
  );
  const filteredBlocked = useMemo(
    () => (showBlockedSection ? blocked.filter((s) => matchesFilters(s, filters, statusMap)) : []),
    [blocked, filters, statusMap, showBlockedSection],
  );

  const visibleColumns = useMemo(() => columnConfig.filter((c) => c.visible), [columnConfig]);

  function handleHeaderClick(id: ColumnId) {
    if (!isSortableColumn(id)) return;
    setPage(0);
    setTableSort((current) => {
      if (!current || current.column !== id) return { column: id, dir: "asc" };
      if (current.dir === "asc") return { column: id, dir: "desc" };
      return null; // third click on the same column clears back to the default order
    });
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (target?.closest("input, textarea, select, [contenteditable], dialog")) return;
      if (document.querySelector("dialog[open]")) return;
      const rows = [...document.querySelectorAll<HTMLElement>("details.study > summary")];
      const at = rows.findIndex((row) => row === document.activeElement || row.contains(document.activeElement));
      if (event.key === "j" || event.key === "k") {
        const next = rows[Math.max(0, Math.min(rows.length - 1, at + (event.key === "j" ? 1 : -1)))];
        if (next) { event.preventDefault(); next.focus(); next.scrollIntoView({ block: "nearest" }); }
      } else if (event.key === "/") {
        event.preventDefault();
        document.querySelector<HTMLElement>(".sort select")?.focus();
      } else if (event.key === "f") {
        setFilterOpen((open) => !open);
      } else if (event.key === "t") {
        setTable((on) => !on);
        setTableSort(null);
      } else if (event.key === "?") {
        document.getElementById("shortcuts-trigger")?.click();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const filtersActive = !isDefaultFilters(filters);
  const matches = pageSlice(filteredEligible, page, pageSize);
  const excluded = pageSlice(filteredBlocked, excludedPage, pageSize);
  const lead = filteredEligible[0];
  const sortLabel = SORT_OPTIONS.find((o) => o.key === sortKey)?.label ?? "Score";
  const leadReason = tableSort
    ? `First when sorted by ${LABEL_BY_ID[tableSort.column]}`
    : sortKey === "score"
      ? "Best overall score: net kept, velocity and downtime, weighted by your priorities"
      : `Highest ${sortLabel.toLowerCase()} in this view`;

  return (
    <div className="rankings">
      <div className="ranking-context">
        <span>{example ? "Example profile" : "Personal profile"}</span>
        <span>Saved in this browser · No account</span>
        <Link href="/about">How rankings work</Link>
      </div>
      {lead && <LeadStudy study={lead} reason={leadReason} />}
      <header className="results-header">
        <h2 aria-live="polite">
          {showEligibleSection ? `${filteredEligible.length} potential ${filteredEligible.length === 1 ? "match" : "matches"}` : "Excluded studies"}
          <span className="sr-only">Sorted by {tableSort ? LABEL_BY_ID[tableSort.column] + " " + tableSort.dir : SORT_OPTIONS.find(o=>o.key === sortKey)?.label}</span>
        </h2>
        <div className="toolbar">
          <label className="sort">Rank by
            <select value={tableSort ? "column" : sortKey} onChange={(e) => {
              onSort(e.target.value as SortKey);
              setTableSort(null);
              setPage(0);
            }}>
              {tableSort && <option value="column" disabled>{LABEL_BY_ID[tableSort.column]} {tableSort.dir === "asc" ? "↑" : "↓"}</option>}
              {SORT_OPTIONS.map(({key,label}) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <button className="action" aria-expanded={filterOpen} onClick={() => setFilterOpen(!filterOpen)}>
            <SlidersHorizontal/> Filters{filtersActive ? " on" : ""}
          </button>
          <button className="action" onClick={() => {setTable(!table);setTableSort(null);}}>
            {table ? <><List/> List</> : <><Table2/> Table</>}
          </button>
          <button className="action" disabled={!filteredEligible.length} onClick={() => downloadCsv(filteredEligible)}>
            <Download/> Export CSV
          </button>
          <ToolDialog title="Keyboard shortcuts" triggerId="shortcuts-trigger" trigger={<><Keyboard/> Shortcuts</>}>
            <dl className="shortcuts">
              {SHORTCUTS.map(([keys, what]) => <div key={keys}><dt><kbd>{keys}</kbd></dt><dd>{what}</dd></div>)}
            </dl>
          </ToolDialog>
          {table && (        <ColumnConfigMenu
          config={columnConfig}
          onChange={(config) => {setColumnConfig(config); if (tableSort && !config.some(c => c.id === tableSort.column && c.visible)) setTableSort(null);}}
          onReset={() => setColumnConfig(DEFAULT_COLUMN_CONFIG)}
        />
)}
        </div>
      </header>
      {showEligibleSection && !table && <p className="legend">
        <span><b>Net kept</b> pay after travel and care</span>
        <span><b>Velocity</b> net pay per 30 days until you are paid</span>
        <span><b>Downtime</b> net pay per day committed</span>
        <span className="note">Score weighs all three, so the highest net kept is not always first.</span>
      </p>}
      {filterOpen && (
        <div className="filter-bar flex flex-wrap items-end gap-3">
          <FilterSelect
            label="Hub"
            value={filters.hub}
            options={hubOptions}
            onChange={(v) => setFilters((f) => ({ ...f, hub: v }))}
          />
          <FilterSelect
            label="Network"
            value={filters.network}
            options={networkOptions}
            onChange={(v) => setFilters((f) => ({ ...f, network: v }))}
          />
          <FilterSelect
            label="Feasibility"
            value={filters.feasibility}
            options={FEASIBILITY_FILTER_OPTIONS}
            onChange={(v) => setFilters((f) => ({ ...f, feasibility: v }))}
          />
          <FilterSelect
            label="Status"
            value={filters.status}
            options={STATUS_FILTER_OPTIONS}
            onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
          />
          <FilterSelect
            label="Eligibility"
            value={filters.eligibility}
            options={["eligible", "not-eligible"] as const}
            labelFor={(v) => (v === "eligible" ? "eligible only" : "not eligible only")}
            onChange={(v) => setFilters((f) => ({ ...f, eligibility: v }))}
          />
          {filtersActive && (
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="self-end pb-1.5 text-sm text-muted-foreground underline decoration-dotted hover:text-foreground"
            >
              clear filters
            </button>
          )}
        </div>
      )}
      <p role="status">{message}</p>
      {showEligibleSection && <section aria-label="Study results">
        {!matches.items.length ? <div className="empty">
          <h3>{filtersActive ? "No studies match these filters" : "No potential matches"}</h3>
          {filtersActive ? <button className="action" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear filters</button> :
            <p>Check your profile and nights away, or review the exclusions below.</p>}
        </div> : table ? (
        <div className="rounded-xl border bg-card">
          <p className="p-3 text-sm text-muted-foreground">Scroll across for all fields. Select a column heading to sort, reverse or clear.</p>
          <Table className="text-sm">
            <caption className="sr-only">Ranked studies and estimated returns</caption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {visibleColumns.map((col) => {
                  const sortable = isSortableColumn(col.id);
                  const align = COLUMN_RENDER[col.id].align;
                  const active = tableSort?.column === col.id;
                  return (
                    <TableHead
                      key={col.id}
                      scope="col"
                      aria-sort={active ? tableSort?.dir === "asc" ? "ascending" : "descending" : undefined}
                      className={cn(
                        "text-sm font-medium text-muted-foreground",
                        align === "right" && "text-right",
                        col.id === "flags" && "whitespace-normal",
                      )}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          onClick={() => handleHeaderClick(col.id)}
                          className={cn(
                            "inline-flex items-center gap-0.5 hover:text-foreground",
                            active && "text-foreground",
                          )}
                        >
                          {LABEL_BY_ID[col.id]}
                          {active && <span aria-hidden>{tableSort!.dir === "asc" ? "▲" : "▼"}</span>}
                        </button>
                      ) : (
                        LABEL_BY_ID[col.id]
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {matches.items.map((s, i) => (
                <TableRow
                  key={s.id}
                  className={cn(
                    s.via_swing
                      ? "bg-amber-500/[0.06] hover:bg-amber-500/10"
                      : !tableSort && i < 3 && "bg-emerald-500/[0.06] hover:bg-emerald-500/10",
                  )}
                >
                  {visibleColumns.map((col) => {
                    const align = COLUMN_RENDER[col.id].align;
                    return (
                      <TableCell
                        key={col.id}
                        className={cn(
                          align === "right" && "text-right font-mono tabular-nums",
                          col.id === "flags" && "whitespace-normal",
                        )}
                      >
                        {COLUMN_RENDER[col.id].render(s, matches.start + i)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>) : (
          <ol className="study-list" start={matches.start + 1}>
            {matches.items.map((study, index) => {
              const position = matches.start + index;
              const tracked = !!applications[study.id];
              return <li key={study.id}>
                <details className="study">
                  <summary>
                    <span className="rank">{String(position + 1).padStart(2, "0")}</span>
                    <span className="identity">
                      <strong>{study.network}</strong>
                      <span>{study.city}, {study.state} · {study.id} · paid in {study.settle_days}d</span>
                      {study.user_added && <UserAddedBadge/>}
                      {study.via_swing && <FitBadge viaSwing />}
                    </span>
                    <span className="amount"><small>Net kept</small><strong>{fmtUSD(study.net_cash)}</strong></span>
                    <span><small>Velocity</small>{fmtPerMonth(study.cash_velocity)}</span>
                    <span><small>Downtime</small>{fmtPerDay(study.downtime_rate)}</span>
                    <span><small>Stay</small>{study.nights_estimated ? "~" : ""}{study.inpatient_nights == null ? "Unknown" : study.inpatient_nights + " nights"}</span>
                    <span className="expand">{tracked && <Check aria-label="Tracked" className={cn("tick", fresh === study.id && "draw")}/>} Details <ChevronDown/></span>
                  </summary>
                  <div className="breakdown">
                    <dl>
                      {(["gross", "travel", "childcare", "trips", "nights", "payout", "feasibility", "status"] as const).map(id =>
                        <div key={id}><dt>{id === "childcare" ? "Backup care" : id === "status" ? "Quick status" : LABEL_BY_ID[id]}</dt>
                          <dd>{COLUMN_RENDER[id].render(study, position)}</dd></div>)}
                    </dl>
                    {COLUMN_RENDER.flags.render(study, position)}
                    <CommunityBadge consensus={getFieldConsensus(communityOverlay,study.id,"bmi_range")}/>
                    <div className="toolbar">
                      {tracked ? <Link className="action primary" href="/chase">View applications</Link> :
                        <button className="action primary" onClick={() => track(study)}><Bookmark/> Track application</button>}
                      {COLUMN_RENDER.apply.render(study, position)}
                      {study.phone && <a className="action" href={telHref(study.phone)}>{study.phone}</a>}
                      {!studyLinkHref(study) && isSafeHttpUrl(study.network_url) && <a className="action" href={study.network_url} rel="noreferrer" target="_blank">Network info</a>}
                    </div>
                    <CorrectionTrigger studyId={study.id} network={study.network} />
                  </div>
                </details>
              </li>;
            })}
          </ol>
        )}
        <Pager slice={matches} total={filteredEligible.length} size={pageSize} onSize={(n) => {setPageSize(n); setPage(0); setExcludedPage(0);}} onChange={setPage} name="matches" />
      </section>}
      {showBlockedSection && <details className="exclusions" open={!showEligibleSection || !filteredEligible.length}>
        <summary>Excluded studies ({filteredBlocked.length}) · See reasons</summary>
        {excluded.items.map(study => <div key={study.id}>
          <div><strong>{study.network} · {study.id}</strong><p>{study.city}, {study.state} · {fmtGross(study.pay_gross, study.currency)}</p>
            {study.user_added && <UserAddedBadge/>}
          </div>
          <p>{reasonFor(study, profile, maxAwayNights)}</p>
          {studyLinkHref(study) ? <a href={studyLinkHref(study)} target="_blank" rel="noreferrer">Source ↗</a> : <CallToApplyBadge phone={study.phone} networkUrl={study.network_url}/>}
        </div>)}
        {!filteredBlocked.length && <p>No exclusions in this view.</p>}
        <Pager slice={excluded} total={filteredBlocked.length} size={pageSize} onChange={setExcludedPage} name="exclusions" />
      </details>}
    </div>
  );
}

const SHORTCUTS: [string, string][] = [
  ["j / k", "Move to the next or previous study"],
  ["Enter", "Open or close the study you are on"],
  ["/", "Jump to Rank by"],
  ["f", "Show or hide filters"],
  ["t", "Switch between list and table"],
  ["?", "Open this list"],
];

function downloadCsv(rows: ScoredStudy[]) {
  const url = URL.createObjectURL(new Blob([studiesToCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "study-rankings.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function pageSlice(rows: ScoredStudy[], requested: number, size: number) {
  const pages = Math.ceil(rows.length / size);
  const page = Math.max(0, Math.min(pages - 1, requested));
  const start = page * size;
  return {items: rows.slice(start, start + size), page, pages, start};
}

function Pager({slice, total, size, onSize, onChange, name}: {slice: ReturnType<typeof pageSlice>; total: number; size: number; onSize?: (size: PageSize) => void; onChange: (page: number) => void; name: string}) {
  if (total <= PAGE_SIZES[0]) return null;
  return <nav aria-label={name} className="pager">
    {onSize && <label className="sort">Rows per page
      <select value={size} onChange={(e) => onSize(Number(e.target.value) as PageSize)}>
        {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </label>}
    {slice.pages > 1 && <>
      <button className="action" disabled={!slice.page} onClick={() => onChange(slice.page - 1)}>Previous</button>
      <span aria-live="polite">{slice.page + 1} of {slice.pages}</span>
      <button className="action" disabled={slice.page + 1 === slice.pages} onClick={() => onChange(slice.page + 1)}>Next</button>
    </>}
  </nav>;
}

function LeadStudy({study, reason}: {study: ScoredStudy; reason: string}) {
  return <section className="lead-study" aria-label="First ranked study">
    <div>
      <p className="eyebrow">Top result · {study.id}</p>
      <h2>{study.network}</h2>
      <p className="why">{reason}</p>
      <p>{study.city}, {study.state} · {study.settle_days} days to payment{study.payout_unconfirmed && " (estimated)"}</p>
    </div>
    <div className="net">
      <p>Estimated net kept</p><strong><AnimatedNumber value={study.net_cash} format={fmtUSD} /></strong>
      <p>{fmtUSD(study.pay_usd)} gross − {fmtUSD(study.travel_cost)} travel − {fmtUSD(study.backup_care_cost)} care</p>
    </div>
  </section>;
}
