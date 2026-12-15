import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Bell, Flame, Sparkles, TrendingUp } from "lucide-react";
import { useDB } from "../lib/data";
import { dayLabel, pct, signedPct } from "../lib/format";
import { Crest, Flag, Note } from "../components/ui";

export default function Alerts() {
  const db = useDB();

  const hotStreaks = useMemo(() => db.streaks.filter((s) => s.len >= 8).slice(0, 8), [db.streaks]);

  const valuePicks = useMemo(
    () => db.fixtures
      .filter((f) => f.probs && f.odds.edge && f.date >= db.meta.snapshot)
      .map((f) => {
        const e = f.odds.edge!;
        const k = (["h", "d", "a"] as const).reduce((a, b) => ((e[b] ?? -9) > (e[a] ?? -9) ? b : a));
        return { f, k, ev: e[k] ?? 0 };
      })
      .filter((x) => x.ev >= 0.1)
      .sort((a, b) => b.ev - a.ev)
      .slice(0, 8),
    [db],
  );

  const stale = useMemo(() => db.comps.filter((c) => (c.freshDays ?? 0) > 90).slice(0, 8), [db.comps]);

  const wide = useMemo(
    () => db.fixtures.filter((f) => f.odds.spread != null && f.odds.spread >= 0.45 && f.date >= db.meta.snapshot).slice(0, 6),
    [db],
  );

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Tools</div>
        <h1 className="h1 mt-1">Alerts</h1>
        <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
          Signals generated from the current snapshot the moment it is built: long runs, large model-vs-market gaps, unusual price
          dispersion and data that has gone stale. No push notifications — this is a checklist, not a feed.
        </p>
      </header>

      <section className="card">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <Flame size={15} className="text-gold" />
          <h2 className="text-[13.5px] font-semibold">Runs of 8 or more</h2>
          <span className="num ml-auto text-[11px] text-white/30">{hotStreaks.length}</span>
        </div>
        <div className="divide-y divide-white/[0.045]">
          {hotStreaks.map((s, i) => (
            <Link key={i} to={`/team/${s.team}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.03]">
              <Crest name={s.name} size={24} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px]">{s.name} <span className="muted">— {s.label}</span></div>
                <div className="muted text-[10.5px]">{s.country} · {pct(s.histPct, 0)} historical hit rate</div>
              </div>
              <span className="num text-[15px] font-semibold text-gold">{s.len}</span>
            </Link>
          ))}
          {!hotStreaks.length && <div className="px-4 py-6 text-center text-[12px] text-white/35">Nothing at eight or more right now.</div>}
        </div>
      </section>

      <section className="card">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <TrendingUp size={15} className="text-mint" />
          <h2 className="text-[13.5px] font-semibold">Model vs market gap ≥ 10%</h2>
          <span className="num ml-auto text-[11px] text-white/30">{valuePicks.length}</span>
        </div>
        <div className="divide-y divide-white/[0.045]">
          {valuePicks.map(({ f, k, ev }) => (
            <Link key={f.id} to={`/match/${f.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.03]">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px]">{f.home.name} <span className="muted">v</span> {f.away.name}</div>
                <div className="muted text-[10.5px]">{dayLabel(f.date)} · model {k === "h" ? "home" : k === "d" ? "draw" : "away"} {pct(f.probs![k], 1)}</div>
              </div>
              <span className="num text-[12.5px] font-medium text-leaf">{signedPct(ev)}</span>
            </Link>
          ))}
          {!valuePicks.length && <div className="px-4 py-6 text-center text-[12px] text-white/35">No 10%+ gap in this snapshot.</div>}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card">
          <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
            <Sparkles size={14} className="text-gold" /><h2 className="text-[13.5px] font-semibold">Wide price dispersion</h2>
          </div>
          <div className="divide-y divide-white/[0.045]">
            {wide.map((f) => (
              <Link key={f.id} to={`/match/${f.id}`} className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-white/[0.03]">
                <span className="min-w-0 truncate text-[12px]">{f.home.name} v {f.away.name}</span>
                <span className="num text-[11.5px] text-gold">{f.odds.spread?.toFixed(2)}</span>
              </Link>
            ))}
            {!wide.length && <div className="px-4 py-6 text-center text-[12px] text-white/35">Books are tight everywhere right now.</div>}
          </div>
        </section>

        <section className="card">
          <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
            <AlertTriangle size={14} className="text-rose" /><h2 className="text-[13.5px] font-semibold">Stale data warnings</h2>
          </div>
          <div className="divide-y divide-white/[0.045]">
            {stale.map((c) => (
              <Link key={c.id} to={`/league/${c.id}`} className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/[0.03]">
                <Flag cc={c.cc} country={c.country} />
                <span className="min-w-0 flex-1 truncate text-[12px]">{c.name}</span>
                <span className="num text-[11px] text-rose">{c.freshDays}d</span>
              </Link>
            ))}
            {!stale.length && <div className="px-4 py-6 text-center text-[12px] text-white/35">Every competition is reasonably fresh.</div>}
          </div>
        </section>
      </div>

      <Note>
        Alerts are computed from the snapshot, not from a live feed. A “stale” warning means the provider file for that competition
        has not delivered a result recently — the app does not hide it or synthesise replacements.
      </Note>

      <p className="flex items-center gap-1.5 px-1 text-[10.5px] text-white/25"><Bell size={11} /> Rebuilt with every data snapshot.</p>
    </div>
  );
}
