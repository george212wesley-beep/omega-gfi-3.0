/**
 * Client-side model mirror of the build-time engine.
 * Dixon-Coles adjusted bivariate Poisson with a league-level intercept.
 * Used by Ticket Intelligence and any ad-hoc matchup the payload does not
 * already contain. Probabilities are always derived from stored ratings -
 * nothing is looked up or invented.
 */
const RHO = -0.06;

export type Matrix = number[][];

const fact = (n: number) => {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};
const pmf = (k: number, lam: number) => (Math.exp(-lam) * Math.pow(lam, k)) / fact(k);

export function scoreMatrix(lh: number, la: number, max = 9): Matrix {
  const ph = Array.from({ length: max + 1 }, (_, i) => pmf(i, lh));
  const pa = Array.from({ length: max + 1 }, (_, i) => pmf(i, la));
  const m = ph.map((x) => pa.map((y) => x * y));
  m[0][0] *= Math.max(0, 1 - lh * la * RHO);
  m[0][1] *= Math.max(0, 1 + lh * RHO);
  m[1][0] *= Math.max(0, 1 + la * RHO);
  m[1][1] *= Math.max(0, 1 - RHO);
  let tot = 0;
  for (const row of m) for (const v of row) tot += v;
  return m.map((row) => row.map((v) => v / tot));
}

export type MarketKey =
  | "h" | "d" | "a" | "o05" | "o15" | "o25" | "o35" | "o45"
  | "u25" | "u35" | "u45" | "btts" | "bttsNo" | "dc1x" | "dc12" | "dcx2";

export const MARKET_LABEL: Record<MarketKey, string> = {
  h: "Home win", d: "Draw", a: "Away win",
  o05: "Over 0.5", o15: "Over 1.5", o25: "Over 2.5", o35: "Over 3.5", o45: "Over 4.5",
  u25: "Under 2.5", u35: "Under 3.5", u45: "Under 4.5",
  btts: "BTTS - Yes", bttsNo: "BTTS - No",
  dc1x: "Double chance 1X", dc12: "Double chance 12", dcx2: "Double chance X2",
};

export function marketProbs(lh: number, la: number) {
  const m = scoreMatrix(lh, la);
  const n = m.length;
  let h = 0, d = 0, a = 0;
  const goals: number[] = [];
  let btts = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const p = m[i][j];
      if (i > j) h += p; else if (i === j) d += p; else a += p;
      if (i > 0 && j > 0) btts += p;
      goals[i + j] = (goals[i + j] ?? 0) + p;
    }
  }
  const over = (k: number) => goals.reduce((s, v, g) => (g >= k ? s + v : s), 0);
  const o05 = 1 - (goals[0] ?? 0);
  return {
    h, d, a, o05,
    o15: over(2), o25: over(3), o35: over(4), o45: over(5),
    u25: 1 - over(3), u35: 1 - over(4), u45: 1 - over(5),
    btts, bttsNo: 1 - btts,
    dc1x: h + d, dc12: h + a, dcx2: d + a,
  };
}

export function lambdas(comp: { ha: number; mu: number }, home: { att: number | null; dfn: number | null }, away: { att: number | null; dfn: number | null }) {
  if (home.att == null || home.dfn == null || away.att == null || away.dfn == null) return null;
  const lh = Math.exp(comp.mu + home.att + away.dfn + comp.ha);
  const la = Math.exp(comp.mu + away.att + home.dfn);
  return [Math.min(5, Math.max(0.15, lh)), Math.min(5, Math.max(0.15, la))] as const;
}

/** fair odds = 1/p; edge vs a quoted price */
export const edge = (p: number, price: number) => p * price - 1;
export const fair = (p: number) => (p > 0 ? 1 / p : Infinity);

/** implied probability with margin removed (multiplicative) */
export function deVig(odds: number[]) {
  const inv = odds.map((o) => (o > 1 ? 1 / o : 0));
  const s = inv.reduce((a, b) => a + b, 0);
  return s ? inv.map((v) => v / s) : inv;
}

export function topScores(m: Matrix, k = 8) {
  const rows: [number, number, number][] = [];
  for (let i = 0; i < m.length; i++) for (let j = 0; j < m.length; j++) rows.push([i, j, m[i][j]]);
  return rows.sort((x, y) => y[2] - x[2]).slice(0, k);
}

export function confidenceLabel(p: number) {
  if (p >= 0.7) return "Strong";
  if (p >= 0.6) return "Moderate";
  if (p >= 0.5) return "Slight";
  return "Thin";
}

/** Kelly stake fraction (capped, quarter-Kelly) */
export function kelly(p: number, price: number, cap = 0.05) {
  const b = price - 1;
  if (b <= 0) return 0;
  const f = (p * b - (1 - p)) / b;
  return Math.max(0, Math.min(cap, f / 4));
}
