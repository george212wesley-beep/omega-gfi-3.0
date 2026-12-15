# Ω Global Football Intelligence 3.0

A research-grade football intelligence application: global competition coverage, verified streaks,
bookmaker price comparison, calibrated probability models and a published track record.

The public build is a **static-first PWA** — a frozen, auditable data snapshot plus a client-side
engine. There is no server that can leak an API key, no database to fall over, and every number on
screen traces back to a source file whose hash is printed in the Data Console.

---

## 1. What is actually inside

| Area | State |
|---|---|
| Competitions | 38 across 26 countries (Europe, South America, North America, Asia) |
| Recorded results | 10,743 matches from the last two seasons plus the current one |
| Upcoming fixtures | 1,876 — 184 with bookmaker prices, the rest from the open full-season schedule |
| Teams | 899 clubs with attack/defence ratings |
| Verified streaks | 600 active runs, each with its full match evidence |
| Backtest | 6,135 selections, walk-forward over the 2025/26 season |
| xG | 18 competitions (2026/27 provider files) |

### Core boards
* **🔥 Soonest** — upcoming fixtures with 1X2 / totals / BTTS probabilities, best prices, EV.
* **🏆 Longest Streaks** — overall, home-only and away-only runs, verified against stored matches.
* **💎 Best Odds** — best price per outcome across every quoted book, spread, de-margined market
  probability, model EV, and a real open→close drift table for finished matches.

### Analysis and tools
Match Explorer, Leagues (tables + trends), Teams (ratings, form, xG), Match Centre, Match page
(full market set, score distribution, price comparison, H2H, rest days), Smart Scanner,
Ticket Intelligence (per-leg pricing + correlation/risk checks), Correct Score matrix,
Watchlist (device-local), Alerts, Track Record, Method, Data Console.

---

## 2. Run it

```bash
cd site
npm install
npm run data      # rebuild the snapshot (uses the cached files in pipeline/raw)
npm run build     # typecheck + production build into site/dist
npx serve dist    # or any static server that rewrites unknown paths to /index.html
```

`npm run data` requires Python 3 (standard library only, no packages).

---

## 3. Data pipeline

```
pipeline/
  raw/                  cached provider files (committed so builds are reproducible)
    euro/               2627_<division>.csv, 2526_<division>.csv, fixtures.csv
    world/<country>.csv multi-season results for 16 national leagues
    schedule/o_*.json  full remaining-season schedules (open data)
  namemap.py           club-name resolution between the two fixture sources
  build.py             parse → validate → fit → emit JSON
```

Outputs land in `site/public/data/`:

| File | Contents |
|---|---|
| `meta.json` | build time, snapshot date, coverage counters, limitations, per-file SHA |
| `comps.json` | competition metadata, league trends, model intercepts |
| `teams.json` | ratings, form, season aggregates, xG |
| `results.json` | compact result rows `[comp, date, home, away, hg, ag, odds…]` |
| `fixtures.json` | upcoming fixtures with probabilities, books, EV, context |
| `streaks.json` | active runs with evidence arrays |
| `backtest.json` | aggregate record, calibration, by-league, by-month, sample |
| `drift.json` | real open→close price movement on finished matches |

### Sources
* **football-data.co.uk** — results, closing prices, current-season xG, weekly fixture board.
* **Open full-season schedules** — dates for the remaining fixtures of eight major leagues.

Both are public, free-to-use archives. No scraping of paywalled or live data.

### Refreshing
Drop new provider files into `pipeline/raw/` (same names) and re-run `npm run data`. The pipeline
never edits a result after the fact: a match row is either parsed as-is or rejected.

---

## 4. Model

Per competition, a Dixon-Coles adjusted Poisson model:

```
λ_home = exp(μ + attack_home + defence_away + home_advantage)
λ_away = exp(μ + attack_away + defence_home)
```

* Ratings by weighted fixed-point iteration, exponential time decay (half-life 160 days).
* Dixon-Coles ρ = −0.06 on the 0-0 / 1-0 / 0-1 / 1-1 cells.
* Every market (1X2, totals, BTTS, team goals, double chance, correct score) is summed from the
  same score matrix, so the numbers are internally consistent.
* Promoted clubs with no history in the division inherit their last-division rating and are
  downgraded to Low confidence.

**Honest result:** the model is beaten by the closing line — Brier 0.625 vs 0.592, log loss 1.039
vs 0.999, ROI −10.3% on a pre-declared +10% EV rule. That is published on the Track Record page
rather than hidden, because a rating-only model with no team news does not beat a closing market.

---

## 5. Deployment

The build output is fully static. Requirements:

1. Serve `site/dist` over HTTPS.
2. **Rewrite unknown paths to `/index.html`** (client-side routing).
3. Serve `data/*.json` with gzip/brotli enabled — the payload is ~2.5 MB raw, ~600 KB compressed.
4. Cache `assets/*` aggressively (hashed filenames), `data/*` with revalidation.

The service worker precaches the shell and applies stale-while-revalidate to the data, so the app
opens offline after the first visit and updates quietly on the next load.

### Android installation
Open the site in Chrome → menu → **Install app** (or the in-app install button). The manifest ships
192/512 + maskable icons, standalone display, theme colour and three shortcuts.

---

## 6. Known limitations

* No live in-play feed, no team news, no lineups, no injuries, no weather, no referee history.
* Prices come from a weekly file, not a live odds API.
* Africa and most of Asia are absent from the connected provider set — listed as unsupported, never
  filled with invented fixtures.
* Coverage per competition is visible in the Data Console, including the last result date.

---

## 7. Project layout

```
site/                     Vite + React + TypeScript + Tailwind
  src/lib/data.ts         snapshot loading, typing, indexes
  src/lib/model.ts        client-side score matrix (mirrors the pipeline)
  src/lib/store.ts        watchlist + settings (device only)
  src/components/         shell, palette, design primitives
  src/pages/              19 routes
  public/data/            generated snapshot
  public/sw.js            offline shell + data caching
pipeline/                 ingestion, ratings, streaks, backtest
```
