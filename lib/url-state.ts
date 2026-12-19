import { DEFAULT_SORT_KEY, type SortKey } from "./types";

export const PAGE_SIZES = [8, 25, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
const SORT_KEYS: readonly SortKey[] = ["score", "net_cash", "cash_velocity", "downtime_rate", "pay_gross"];

export interface ViewState { sort?: SortKey; size?: PageSize; page?: number }

/** Read the rankings view (sort, rows per page, page) from a query string. Unknown values are ignored. */
export function readView(search: string): ViewState {
  const params = new URLSearchParams(search);
  const sort = params.get("sort");
  const size = Number(params.get("per"));
  const page = Number(params.get("page"));
  return {
    sort: SORT_KEYS.includes(sort as SortKey) ? (sort as SortKey) : undefined,
    size: PAGE_SIZES.includes(size as PageSize) ? (size as PageSize) : undefined,
    page: Number.isInteger(page) && page >= 2 ? page - 1 : undefined,
  };
}

/** Write the view into a URL, leaving the defaults out and the hash (share links) alone. */
export function withView(url: URL, view: { sort: SortKey; size: PageSize; page: number }): URL {
  const next = new URL(url.toString());
  const set = (key: string, value: string | null) => (value === null ? next.searchParams.delete(key) : next.searchParams.set(key, value));
  set("sort", view.sort === DEFAULT_SORT_KEY ? null : view.sort);
  set("per", view.size === PAGE_SIZES[0] ? null : String(view.size));
  set("page", view.page > 0 ? String(view.page + 1) : null);
  return next;
}
