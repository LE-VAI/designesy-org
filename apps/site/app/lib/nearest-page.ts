/**
 * The closest pages to an address that is not one.
 *
 * The palette's ranker scores titles and keywords as someone types. It never
 * reads an address, so it cannot tell that /contracts/motionx is one letter
 * from /contracts/motion. This compares the address itself: the whole path by
 * edit distance, then the pages above it, then its siblings.
 *
 * A plain module with no imports: it takes the page list as an argument, so
 * either side of the client boundary can call it.
 */

export type PageRef = { title: string; href: string };
export type NearPage = PageRef & { near: boolean };

/** Endpoints and files are not pages to send a lost reader to. */
const NOT_A_PAGE = /\.(?:json|txt|xml|md)$|^\/api\/|^\/\.well-known\//;

/** Near: at most two edits (the compare contract's threshold for a rename)
    and at most a third of the longer address, so a three-letter path is not
    "near" every five-letter one. */
const NEAR_EDITS = 2;
const NEAR_SHARE = 0.34;

/** Edit distance where swapping two neighbours is one edit (mpc -> mcp). */
function edits(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let before: number[] = [];
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, before[j - 2] + 1);
      }
      cur[j] = v;
    }
    before = prev;
    prev = cur;
  }
  return prev[n];
}

/** Lower case, no trailing slash, as the browser gave it (never decoded). */
function tidy(pathname: string): string {
  const p = pathname.toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '');
  return p.startsWith('/') ? p : `/${p}`;
}

const parts = (p: string) => p.split('/').filter(Boolean);

function sharedLead(a: string[], b: string[]): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i;
}

/**
 * Up to `limit` pages for a missing address, best first: near matches by
 * distance, then the pages above the address (deepest first), then pages in
 * the same section by distance. An address that shares nothing with any page
 * gets an empty list.
 */
export function nearestPages(pathname: string, pages: readonly PageRef[], limit = 3): NearPage[] {
  const path = tidy(pathname);
  const lead = parts(path);
  if (!lead.length) return [];

  const rows = pages
    .filter((p) => p.href.startsWith('/') && !NOT_A_PAGE.test(p.href))
    .map((p) => {
      const own = parts(p.href);
      const d = edits(path, p.href);
      const shared = sharedLead(lead, own);
      const near = d <= NEAR_EDITS && d / Math.max(path.length, p.href.length) <= NEAR_SHARE;
      const above = shared === own.length && own.length < lead.length;
      const tier = near ? 0 : above ? 1 : shared > 0 ? 2 : 3;
      return { page: p, d, shared, near, tier };
    })
    .filter((r) => r.tier < 3);

  rows.sort(
    (a, b) =>
      a.tier - b.tier ||
      (a.tier === 1 ? b.shared - a.shared : a.d - b.d) ||
      b.shared - a.shared ||
      a.page.href.length - b.page.href.length ||
      a.page.href.localeCompare(b.page.href),
  );

  return rows.slice(0, limit).map((r) => ({ title: r.page.title, href: r.page.href, near: r.near }));
}
