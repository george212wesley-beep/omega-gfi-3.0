# Ω GFI 3.0 — Test Report

Snapshot built 2026-12-14. Evidence collected in this session, on the production build
(`site/dist`), served over HTTP and driven with headless Chromium (desktop 1440×1200, mobile 390×844).

## Summary

| Area | Result |
|---|---|
| TypeScript strict typecheck (`tsc --noEmit`) | **PASS** — 0 errors |
| Production build (`vite build`) | **PASS** — 19 route chunks + vendor, ~2 s |
| Route render sweep (19 routes) | **PASS** — every route rendered app content, none stuck on the loader |
| Browser console on load | **PASS** — no JS errors (one deprecated meta warning, fixed) |
| Mobile layout at 390 px | **PASS** — no horizontal overflow, no overlapping text |
| Data integrity (counts, ratings, streaks) | **PASS** — see §3 |
| Backtest reproducibility | **PASS** — deterministic output, same numbers on re-run |
| PWA manifest + service worker | **PARTIAL** — manifest valid and SW registers in the prod build; install prompt not verifiable in headless Chromium |
| Public HTTPS deployment | **BLOCKED** — deploy channel unavailable during this session (see §5) |
| Live odds / team news / lineups | **NOT IMPLEMENTED** — no licensed feed; surfaced as “not available” in the UI |

## 1. Build

```
tsc --noEmit        -> no diagnostics
vite build          -> built in ~2.0 s
dist size           -> 3.3 MB (includes 1.36 MB fixtures.json, 411 KB teams.json)
largest JS chunk    -> vendor 165 KB raw / 54 KB gzip
```

## 2. Routes exercised

`/`, `/soonest`, `/streaks`, `/odds`, `/scanner`, `/explorer`, `/leagues`, `/league/:id`,
`/teams`, `/team/:id`, `/match-centre`, `/match/:id`, `/ticket`, `/scores`, `/scores/:id`,
`/watchlist`, `/alerts`, `/record`, `/method`, `/data`

Each was loaded directly (cold navigation, not client-side link) and the DOM was checked for rendered
content rather than the loading state. All 19 produced content.

Spot checks after fixes:
* Track Record — calibration chart previously collapsed into a single bucket (pipeline binning bug,
  `int(min(p*10,0.999)*10)`); now shows 8 populated buckets (e.g. 20-30%: predicted 0.258 / actual 0.248).
* Track Record — right-hand x-axis label was clipped at the SVG edge; now right-anchored.
* Soonest — the board defaulted to “All” (1,701 rows). Now defaults to a 7-day window with a
  60-row render cap and an explicit “show more”.

## 3. Data integrity

```
competitions        38
countries           26
teams               899
recorded results    10,743
upcoming fixtures   1,876   (184 priced + 1,692 scheduled)
active streaks      600
source files hashed 61
```

* Every fixture in `fixtures.json` has model probabilities (1,876 / 1,876).
* Confidence split: 1,848 High, 28 Medium, 0 Low — the current-season files for 22 European
  divisions arrived before the final build.
* Streak runs are computed only over consecutive matches present in the dataset; the builder stops a
  run at any gap. Earlier iteration had an off-by-one that bridged seasons — fixed and re-verified.
* Calibration sanity: at 20-30% model probability the realised rate is 24.8%; at 30-40% it is 33.3%.

## 4. Model performance (published, not cherry-picked)

| Metric | Model | Closing market |
|---|---|---|
| Brier (3-way) | 0.6252 | 0.5916 |
| Log loss | 1.039 | 0.9992 |
| Bets / ROI (rule: ≥20% prob, ≥+10% EV) | 6,135 / −10.31% | — |
| Hit rate | 21.35% | — |

The model loses to the market. This is reported on the Track Record page rather than tuned away.

## 5. Blocked

**Deployment.** The environment's deployment client (`/run/deepbot-task/deploy-client.py`, symlinked
as `deepbot-deploy`) was absent for this session, and the SSH path was refused by the session guard
(`reason: deploy_down`). Retried several times across the session, including after a cooldown.
Result: no public HTTPS URL was issued and **no deployment is claimed**.

What is delivered instead: the full production build (`omega-gfi-3.0-build.zip`) and the complete
source (`omega-gfi-3.0-source.zip`). Uploading `build.zip` to any static host — with unknown paths
rewritten to `/index.html` — reproduces the site exactly.

## 6. Untested

* Real-device Android install (headless Chromium cannot trigger the install prompt).
* Offline behaviour on a real network switch (service-worker logic is present; only simulated).
* iOS Safari rendering.
* Long-run memory behaviour on very large screens (the row cap limits the largest tables).

## 7. Fixes applied during testing

1. Goal parser dropped every match containing a 0 (`num()` returned `None` for 0) — 3,500+ matches
   were silently missing. Replaced with a zero-safe parser; results went 4,222 → 10,743.
2. Streak runs could bridge a season boundary — rebuilt on chronological, gap-checked sequences.
3. Calibration binning bug (above).
4. Right-anchored the track-record axis label.
5. Soonest default window + row cap.
6. Added `mobile-web-app-capable` meta (deprecation warning).
7. Reduced `fixtures.json` by ~155 KB by removing fields the client computes itself.
