import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Award, CalendarClock, Database, Flame, Globe2, Info, Sparkles, Target, TrendingUp,
} from "lucide-react";
import { useDB } from "../lib/data";
import { dayLabel, pct, price, signedPct } from "../lib/format";
import { ConfBadge, Crest, Flag, FormDots, More, ProbBar, SectionTitle, Stat } from "../components/ui";
import clsx from "clsx";

export default function Dashboard() {
  const db = useDB();

  const board = useMemo(
    () => db.fixtures.filter((f) => f.probs && f.date >= db.meta.snapshot).slice(0, 40),
    [db.fixtures, db.meta.snapshot],
  );

  const soonest = useMemo(
    () => [...board].sort((a, b) => {
      const ca = Math.max(a.probs!.h, a.probs!.d, a.probs!.a);
      const cb = Math.max(b.probs!.h, b.probs!.d, b.probs!.a);
      return cb - ca;
    }).slice(0, 5),
    [board],
  );

  const streaks = useMemo(() => db.streaks.slice(0, 5), [db.streaks]);

  const value = useMemo(
    () => board
      .map((f) => {
        const e = f.odds.edge;
        if (!e) return null;
        const keys = ["h", "d", "a"] as const;
        let best: { k: "h" | "d" | "a"; v: number } | null = null;
        for (const k of keys) {
          const v = e[k];
          if (v != null && (!best || v > best.v)) best = { k, v };
        }
        return best ? { f, k: best.k, ev: best.v } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b!.ev - a!.ev)
      .slice(0, 5),
    [board],
  );

  const bt = db.backtest;
  const cov = db.meta.coverage;

  const counts = useMemo(() => {
    const cats = new Map<string, number>();
    db.comps.forEach((c) => cats.set(c.cat, (cats.get(c.cat) ?? 0) + 1));
    return [...cats.entries()].sort((a, b) => b[1] - a[1]);
  }, [db.comps]);

  return (
    <div className="fade-up space-y-6 px-3 sm:px-0">
      {/* hero */}
      <section className="card overflow-hidden">
        <div className="relative pad">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="eyebrow">Ω Global Football Intelligence</div>
              <h1 className="h1 mt-1.5 max-w-[18ch] leading-tight">
                Every league you actually have data for — and nothing invented to fill the gaps.
              </h1>
              <p className="muted mt-2.5 max-w-[62ch] text-[13px] leading-relaxed">
                {db.meta.competitions} competitions across {db.meta.countries} countries, {db.meta.results.toLocaleString()} recorded
                results and {db.meta.fixtures} upcoming fixtures priced by real bookmakers. Model probabilities are calibrated on
                walk-forward history, and the track record below is the unfiltered number.
              </p>
            </div>
            <div className="hidden shrink-0 sm:block">
              <div className="rounded-2xl border border-gold/20 bg-gold/[0.05] px-4 py-3 text-center">
                <div className="font-display text-3xl text-gold">Ω</div>
                <div className="eyebrow mt-1">Snapshot</div>
                <div className="num text-[12px]">{db.meta.snapshot}</div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/soonest" className="btn btn-gold"><CalendarClock size={14} /> Soonest board</Link>
            <Link to="/streaks" className="btn"><Flame size={14} /> Longest streaks</Link>
            <Link to="/odds" className="btn"><TrendingUp size={14} /> Best odds</Link>
            <Link to="/scanner" className="btn"><Sparkles size={14} /> Smart scanner</Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-white/[0.06] bg-white/[0.04] sm:grid-cols-4">
          {[
            { k: "Competitions", v: db.meta.competitions, s: `${cov.withUpcoming} with a live fixture board` },
            { k: "Recorded results", v: db.meta.results.toLocaleString(), s: "Two seasons, per-league" },
            { k: "Upcoming fixtures", v: db.meta.fixtures, s: `${db.fixtures.filter((f) => f.odds.best).length} with bookmaker prices` },
            { k: "Verified streaks", v: db.meta.streaks, s: "Each one traced to its matches" },
          ].map((x) => (
            <div key={x.k} className="bg-ink-850 px-4 py-3.5">
              <div className="eyebrow">{x.k}</div>
              <div className="num mt-1 text-[20px] font-semibold">{x.v}</div>
              <div className="muted mt-0.5 text-[10.5px] leading-snug">{x.s}</div>
            </div>
          ))}
        </div>
      </section>

      {/* three pillars */}
      <div className="grid gap-5 xl:grid-cols-3">
        <section className="card">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
            <div className="flex items-center gap-2"><Flame size={15} className="text-gold" /><h2 className="text-[13.5px] font-semibold">🔥 Soonest</h2></div>
            <More to="/soonest" />
          </div>
          <div className="divide-y divide-white/[0.04]">
            {soonest.map((f) => {
              const comp = db.index.comp.get(f.comp)!;
              const best = Math.max(f.probs!.h, f.probs!.d, f.probs!.a);
              const side = best === f.probs!.h ? `${f.home.name}` : best === f.probs!.a ? `${f.away.name}` : "Draw";
              return (
                <Link key={f.id} to={`/match/${f.id}`} className="block px-4 py-3 transition hover:bg-white/[0.03]">
                  <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.13em] text-white/35">
                    <Flag cc={comp.cc} country={comp.country} />
                    <span className="truncate">{comp.name}</span>
                    <span className="ml-auto num">{dayLabel(f.date)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium">{f.home.name} <span className="muted">v</span> {f.away.name}</span>
                    <span className="num shrink-0 text-[12px] text-gold">{pct(best, 0)}</span>
                  </div>
                  <div className="mt-1.5"><ProbBar h={f.probs!.h} d={f.probs!.d} a={f.probs!.a} height={4} /></div>
                  <div className="muted mt-1.5 truncate text-[10.5px]">Model lean: <span className="text-white/70">{side}</span> · {f.conf} confidence</div>
                </Link>
              );
            })}
            {!soonest.length && <div className="px-4 py-8 text-center text-[12px] text-white/35">No upcoming fixtures in this snapshot.</div>}
          </div>
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
            <div className="flex items-center gap-2"><Award size={15} className="text-gold" /><h2 className="text-[13.5px] font-semibold">🏆 Longest streaks</h2></div>
            <More to="/streaks" />
          </div>
          <div className="divide-y divide-white/[0.04]">
            {streaks.map((s, i) => (
              <Link key={`${s.team}-${s.type}-${s.scope}-${i}`} to={`/team/${s.team}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-white/[0.03]">
                <Crest name={s.name} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{s.name}</div>
                  <div className="muted truncate text-[10.5px]">{s.label}{s.scope !== "all" ? ` · ${s.scope}` : ""} · {s.country}</div>
                </div>
                <div className="text-right">
                  <div className="num text-[15px] font-semibold text-gold">{s.len}</div>
                  <div className="num muted text-[10px]">{pct(s.histPct, 0)} hist.</div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
            <div className="flex items-center gap-2"><TrendingUp size={15} className="text-mint" /><h2 className="text-[13.5px] font-semibold">💎 Best odds value</h2></div>
            <More to="/odds" />
          </div>
          <div className="divide-y divide-white/[0.04]">
            {value.map((v) => {
              const f = v!.f;
              const comp = db.index.comp.get(f.comp)!;
              const idx = v!.k === "h" ? 0 : v!.k === "d" ? 1 : 2;
              return (
                <Link key={f.id + v!.k} to={`/match/${f.id}`} className="block px-4 py-3 transition hover:bg-white/[0.03]">
                  <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.13em] text-white/35">
                    <Flag cc={comp.cc} country={comp.country} />
                    <span className="truncate">{comp.name}</span>
                    <span className="ml-auto num">{dayLabel(f.date)}</span>
                  </div>
                  <div className="mt-1 truncate text-[13px] font-medium">{f.home.name} <span className="muted">v</span> {f.away.name}</div>
                  <div className="mt-1.5 flex items-center justify-between text-[11.5px]">
                    <span className="text-white/60">{v!.k === "h" ? "Home" : v!.k === "d" ? "Draw" : "Away"} @ <span className="num text-gold">{price(f.odds.best![idx])}</span></span>
                    <span className={clsx("num font-medium", v!.ev > 0 ? "text-leaf" : "text-rose")}>{signedPct(v!.ev)} EV</span>
                  </div>
                </Link>
              );
            })}
            {!value.length && <div className="px-4 py-8 text-center text-[12px] text-white/35">No priced fixtures with model coverage.</div>}
          </div>
        </section>
      </div>

      {/* track record + coverage */}
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="card pad">
          <SectionTitle
            title="Track record, unedited"
            sub={bt.scope}
            action={<More to="/record" label="Full record" />}
            icon={<Target size={15} className="text-gold" />}
          />
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <Stat label="Bets" value={bt.bets.toLocaleString()} hint={bt.rule.split(".")[0]} />
            <Stat label="ROI" value={signedPct(bt.roi)} tone={bt.roi >= 0 ? "leaf" : "rose"} hint={`${bt.wins} won · ${bt.losses} lost`} />
            <Stat label="Brier" value={bt.brier} hint={`Market ${bt.brierMarket} (lower is better)`} />
            <Stat label="Log loss" value={bt.logLossModel ?? "—"} hint={`Market ${bt.logLossMarket ?? "—"}`} />
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-white/55">
            <Info size={13} className="mt-0.5 shrink-0 text-gold/70" />
            The model loses to the closing line on both Brier and log loss. That is the honest state of a pure Poisson-type
            rating model with no team news or lineup data — and it is why nothing here is presented as a guaranteed edge.
          </div>
        </section>

        <section className="card pad">
          <SectionTitle title="Coverage" sub="What is in the connected data set right now." icon={<Globe2 size={15} className="text-mint" />} />
          <div className="space-y-2">
            {counts.map(([cat, n]) => (
              <div key={cat} className="flex items-center gap-3">
                <span className="w-[110px] shrink-0 text-[11.5px] text-white/60">{cat}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-gradient-to-r from-gold/70 to-gold/30" style={{ width: `${(n / db.comps.length) * 100}%` }} />
                </div>
                <span className="num w-6 text-right text-[11px] text-white/45">{n}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1.5 text-[11.5px] text-white/50">
            <div className="flex justify-between"><span>Current season results</span><span className="num">{cov.withCurrentSeason} comps</span></div>
            <div className="flex justify-between"><span>Bookmaker prices</span><span className="num">{cov.withOdds} comps</span></div>
            <div className="flex justify-between"><span>xG coverage</span><span className="num">{cov.withXg} comp</span></div>
          </div>
          <Link to="/data" className="btn mt-4 w-full !justify-between"><span className="flex items-center gap-2"><Database size={14} /> Data console</span><ArrowRight size={14} /></Link>
        </section>
      </div>

      {/* next fixture strip */}
      <section className="card">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
          <div className="flex items-center gap-2"><CalendarClock size={15} className="text-gold" /><h2 className="text-[13.5px] font-semibold">Next up across the board</h2></div>
          <More to="/explorer" label="Explorer" />
        </div>
        <div className="grid gap-px bg-white/[0.04] sm:grid-cols-2 xl:grid-cols-3">
          {board.slice(0, 9).map((f) => {
            const comp = db.index.comp.get(f.comp)!;
            const home = db.index.team.get(f.home.id ?? "");
            const away = db.index.team.get(f.away.id ?? "");
            return (
              <Link key={f.id} to={`/match/${f.id}`} className="bg-ink-850 px-4 py-3 transition hover:bg-ink-800">
                <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.13em] text-white/35">
                  <Flag cc={comp.cc} country={comp.country} />
                  <span className="truncate">{comp.name}</span>
                  <span className="ml-auto">{dayLabel(f.date)}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <Crest name={f.home.name} size={20} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px]">{f.home.name}</span>
                  <span className="num text-[11px] text-white/40">{pct(f.probs!.h, 0)}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <Crest name={f.away.name} size={20} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px]">{f.away.name}</span>
                  <span className="num text-[11px] text-white/40">{pct(f.probs!.a, 0)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <FormDots form={home?.form ?? ""} />
                  <ConfBadge conf={f.conf} />
                  <FormDots form={away?.form ?? ""} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
