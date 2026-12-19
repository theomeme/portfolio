// Build-time data. Each loader tries the live source and falls back to the
// snapshot in src/data when the source is unreachable or not configured.
import snapshot from "../data/snapshot.json";
import { snapshotRead, snapshotReading, type Book } from "../data/books";

const GITHUB_USER = "theomeme";
const GOODREADS_USER = "156023364";
const TIMEOUT_MS = 15_000;

export type Source = "live" | "snapshot";
export type StravaActivity = { type: string; km?: number };

const env = (name: string): string | undefined =>
  (import.meta.env[name] as string | undefined) ?? process.env[name];

async function get(url: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res;
}

function warn(what: string, err: unknown) {
  console.warn(`[data] ${what}: using the snapshot (${err instanceof Error ? err.message : err})`);
}

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// ---------- GitHub ----------
export async function loadGithub(): Promise<{ total: number; days: Record<string, number>; source: Source }> {
  try {
    const res = await get(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`);
    const json = (await res.json()) as { total: { lastYear: number }; contributions: { date: string; count: number }[] };
    const days: Record<string, number> = {};
    for (const c of json.contributions) if (c.count) days[c.date] = c.count;
    return { total: json.total.lastYear, days, source: "live" };
  } catch (err) {
    warn("GitHub contributions", err);
    return { ...snapshot.github, source: "snapshot" };
  }
}

// ---------- Strava ----------
const STRAVA_TYPES: Record<string, string> = { WeightTraining: "Gym" };

export async function loadStrava(
  from: Date,
): Promise<{ days: Record<string, StravaActivity[]>; source: Source }> {
  const id = env("STRAVA_CLIENT_ID");
  const secret = env("STRAVA_CLIENT_SECRET");
  const refresh = env("STRAVA_REFRESH_TOKEN");
  try {
    if (!id || !secret || !refresh) throw new Error("STRAVA_* variables are not set");
    const tokenRes = await get("https://www.strava.com/oauth/token", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: "refresh_token" }),
    });
    const { access_token } = (await tokenRes.json()) as { access_token: string };
    const after = Math.floor(from.getTime() / 1000);
    const days: Record<string, StravaActivity[]> = {};
    for (let page = 1; page <= 10; page++) {
      const res = await get(
        `https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=200&page=${page}`,
        { headers: { authorization: `Bearer ${access_token}` } },
      );
      const list = (await res.json()) as { sport_type: string; start_date_local: string; distance: number }[];
      if (!list.length) break;
      for (const a of list) {
        const day = a.start_date_local.slice(0, 10);
        const km = a.distance ? Math.round(a.distance / 100) / 10 : undefined;
        (days[day] ??= []).push({ type: a.sport_type, ...(km ? { km } : {}) });
      }
    }
    return { days, source: "live" };
  } catch (err) {
    warn("Strava activities", err);
    return { days: snapshot.strava.days as Record<string, StravaActivity[]>, source: "snapshot" };
  }
}

export const stravaLabel = (type: string) => STRAVA_TYPES[type] ?? type.replace(/([a-z])([A-Z])/g, "$1 $2");

// ---------- Goodreads ----------
// Goodreads has no API and its shelf RSS feeds return 404. The public "Year in Books"
// page lists the books finished in a year, oldest first, after a few summary widgets
// that repeat some of the same books. The profile page sits behind a bot check, so the
// "Reading now" list comes from src/data/books.ts.
async function yearInBooks(year: number): Promise<Book[]> {
  const res = await get(`https://www.goodreads.com/user/year_in_books/${year}/${GOODREADS_USER}`);
  if (res.status !== 200) throw new Error(`Goodreads answered ${res.status}, probably its bot check`);
  const html = await res.text();
  const last = new Map<string, Book & { at: number }>();
  for (const m of html.matchAll(/<a[^>]*href="\/book\/show\/(\d+)[^"]*"[^>]*>\s*<img([^>]*)>/g)) {
    const attr = (name: string) => m[2].match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "";
    const alt = decode(attr("alt"));
    const cut = alt.lastIndexOf(" by ");
    const [title, author] = cut > 0 ? [alt.slice(0, cut), alt.slice(cut + 4)] : [alt, ""];
    // Each book's last link is its place in the yearly grid, below the widgets.
    last.set(m[1], { title, author, link: `https://www.goodreads.com/book/show/${m[1]}`, cover: attr("src"), at: m.index });
  }
  return [...last.values()].sort((a, b) => b.at - a.at).map(({ at, ...book }) => book);
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export async function loadBooks(now: Date): Promise<{ read: Book[]; reading: Book[]; year: number; source: Source }> {
  try {
    let year = now.getFullYear();
    let read = await yearInBooks(year);
    if (!read.length) read = await yearInBooks(--year); // early January: last year's list
    if (!read.length) throw new Error("the Year in Books page listed no books");
    return { read, reading: snapshotReading, year, source: "live" };
  } catch (err) {
    warn("Goodreads Year in Books", err);
    return { read: snapshotRead, reading: snapshotReading, year: 2026, source: "snapshot" };
  }
}

// ---------- Calendar ----------
export type Cell = { date: string; week: number; weekday: number; when: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 53 weeks ending today, starting on a Sunday, like GitHub's calendar. */
export function calendar(today: Date) {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(end);
  start.setDate(start.getDate() - 364 - end.getDay());
  const cells: Cell[] = [];
  const months: { week: number; label: string }[] = [];
  let week = 0;
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 0 && d > start) week++;
    if (d.getDay() === 0 && d.getDate() <= 7) months.push({ week, label: MONTHS[d.getMonth()] });
    cells.push({
      date: isoDay(d),
      week,
      weekday: d.getDay(),
      when: `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`,
    });
  }
  return { start, end, cells, months, weeks: week + 1 };
}
