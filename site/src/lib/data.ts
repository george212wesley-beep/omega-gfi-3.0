import { createContext, useContext } from "react";

/* ------------------------------------------------------------------ types */
export type Comp = {
  id: string; name: string; country: string; cc: string; cat: string; tier: number;
  xg: boolean; season: string; teams: number; played: number; last: string | null;
  freshDays: number | null; upcoming: number; odds: number;
  stats: { gpm: number | null; hw: number; dr: number; aw: number; o25: number; btts: number; cs: number };
};

export type Team = {
  id: string; name: string; comp: string; country: string; cc: string;
  pos: number | null; pts: number | null; mp: number; w: number; d: number; l: number;
  gf: number; ga: number; form: string;
  last5: [string, string, string, string][];
  att: number | null; dfn: number | null; n: number | null;
  xgFor: number | null; xgAg: number | null; cs: number; fts: number; lastPlayed: string | null;
};

export type Probs = {
  h: number; d: number; a: number; o05: number; o15: number; o25: number; o35: number; o45: number;
  u25: number; u35: number; u45: number; btts: number; bttsNo: number;
  hg1p: number; ag1p: number; dc1x: number; dc12: number; dcx2: number;
  lh: number; la: number; xg: number;
};

export type Fixture = {
  id: string; comp: string; date: string; time: string;
  home: { id: string | null; name: string };
  away: { id: string | null; name: string };
  odds: {
    best: number[] | null; books: Record<string, number[]>;
    ou: Record<string, number>; implied: number[] | null; edge: Record<string, number> | null;
    spread: number | null;
  };
  probs: Probs | null; conf: string; staleDays: number | null; carried: boolean;
  src?: string; round?: string;
  form: { h: string; a: string }; h2h: { n: number; hw: number; d: number; aw: number };
  rest: { h: number | null; a: number | null }; referee: string;
};

export type Streak = {
  team: string; name: string; comp: string; country: string; cc: string;
  type: string; label: string; scope: string; len: number; histPct: number; sample: number;
  asOf: string; evidence: [string, string, string, string][]; rel: string;
};

export type Backtest = {
  scope: string; rule: string; n_eval: number; bets: number; wins: number; losses: number;
  hitRate: number; profit: number; roi: number; avgOdds: number;
  brier: number; brierMarket: number; logLossModel: number | null; logLossMarket: number | null;
  byLeague: { key: string; n: number; wins: number; profit: number; roi: number }[];
  byMonth: { key: string; n: number; wins: number; profit: number; roi: number }[];
  calibration: { bucket: string; n: number; predicted: number | null; actual: number | null }[];
  sample: [string, string, string, number, number, string, number][];
};

export type Meta = {
  builtAt: string; snapshot: string; engine: string;
  competitions: number; countries: number; teams: number; results: number;
  fixtures: number; streaks: number;
  sources: { name: string; url: string; what: string; license: string }[];
  coverage: { withUpcoming: number; withCurrentSeason: number; withOdds: number; withXg: number; categories: string[] };
  limitations: string[];
  audit: { file: string; comp: string; rows: number; sha: string }[];
};

export type ResultRow = [number, number, number, number, number, number,
  number | null, number | null, number | null];

export type DB = {
  meta: Meta; comps: Comp[]; teams: Team[]; fixtures: Fixture[];
  streaks: Streak[]; backtest: Backtest; results: ResultRow[];
  drift: [string, string, string, string, number, number, number][];
  index: {
    comp: Map<string, Comp>;
    team: Map<string, Team>;
    teamsByComp: Map<string, Team[]>;
    fixturesByComp: Map<string, Fixture[]>;
    compIdx: Map<number, Comp>;
    teamIdx: Map<number, Team>;
  };
};

/* ------------------------------------------------------------------ loader */
const cache = new Map<string, unknown>();

async function get<T>(file: string): Promise<T> {
  if (cache.has(file)) return cache.get(file) as T;
  const res = await fetch(`${import.meta.env.BASE_URL}data/${file}`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  const json = (await res.json()) as T;
  cache.set(file, json);
  return json;
}

let pending: Promise<DB> | null = null;

export function loadDB(): Promise<DB> {
  if (pending) return pending;
  pending = (async () => {
    const [meta, comps, teams, fixtures, streaks, backtest, results, drift] = await Promise.all([
      get<Meta>("meta.json"), get<Comp[]>("comps.json"), get<Team[]>("teams.json"),
      get<Fixture[]>("fixtures.json"), get<Streak[]>("streaks.json"),
      get<Backtest>("backtest.json"), get<ResultRow[]>("results.json"),
      get<DB["drift"][number][]>("drift.json"),
    ]);
    const index: DB["index"] = {
      comp: new Map(comps.map((c) => [c.id, c])),
      team: new Map(teams.map((t) => [t.id, t])),
      teamsByComp: new Map(),
      fixturesByComp: new Map(),
      compIdx: new Map(),
      teamIdx: new Map(),
    };
    teams.forEach((t) => {
      const list = index.teamsByComp.get(t.comp) ?? [];
      list.push(t);
      index.teamsByComp.set(t.comp, list);
    });
    index.teamsByComp.forEach((list) =>
      list.sort((a, b) => (a.pos ?? 99) - (b.pos ?? 99) || b.pts! - a.pts!),
    );
    fixtures.forEach((f) => {
      const list = index.fixturesByComp.get(f.comp) ?? [];
      list.push(f);
      index.fixturesByComp.set(f.comp, list);
    });
    results.forEach((r, i) => index.compIdx.set(i, comps[r[0]]));
    teams.forEach((t, i) => index.teamIdx.set(i, t));
    return { meta, comps, teams, fixtures, streaks, backtest, results, drift, index };
  })();
  return pending;
}

export const DataContext = createContext<DB | null>(null);
export const useDB = (): DB => {
  const db = useContext(DataContext);
  if (!db) throw new Error("data not ready");
  return db;
};

/* ------------------------------------------------------------------ helpers */
export const compOf = (db: DB, id: string) => db.index.comp.get(id);
export const teamOf = (db: DB, id: string | null | undefined) => (id ? db.index.team.get(id) : undefined);

export const flag = (cc: string) => {
  const map: Record<string, string> = { GB: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", US: "🇺🇸" };
  if (map[cc]) return map[cc];
  if (!cc || cc.length !== 2) return "🌍";
  return String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
};

export const countryFlag = (country: string, cc: string) =>
  country === "Scotland" ? "🏴󠁧󠁢󠁳󠁣󠁴󠁿" : flag(cc);

/** results for one team, newest first */
export function teamResults(db: DB, teamId: string, limit = 40) {
  const idx = db.teams.findIndex((t) => t.id === teamId);
  if (idx < 0) return [];
  const out: { date: string; comp: Comp | undefined; home: Team | undefined; away: Team | undefined; hg: number; ag: number; odds: (number | null)[] }[] = [];
  for (let i = db.results.length - 1; i >= 0 && out.length < limit; i--) {
    const r = db.results[i];
    if (r[2] !== idx && r[3] !== idx) continue;
    out.push({
      date: decodeDate(r[1]),
      comp: db.comps[r[0]],
      home: db.teams[r[2]],
      away: db.teams[r[3]],
      hg: r[4], ag: r[5],
      odds: [r[6], r[7], r[8]],
    });
  }
  return out;
}

export function decodeDate(n: number): string {
  const s = String(n).padStart(6, "0");
  return `20${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4, 6)}`;
}

export function headToHead(db: DB, a: string | null, b: string | null) {
  if (!a || !b) return [];
  const ia = db.teams.findIndex((t) => t.id === a);
  const ib = db.teams.findIndex((t) => t.id === b);
  if (ia < 0 || ib < 0) return [];
  const out = [];
  for (let i = db.results.length - 1; i >= 0; i--) {
    const r = db.results[i];
    const pair = (r[2] === ia && r[3] === ib) || (r[2] === ib && r[3] === ia);
    if (pair) out.push({ date: decodeDate(r[1]), home: db.teams[r[2]], away: db.teams[r[3]], hg: r[4], ag: r[5] });
  }
  return out;
}
