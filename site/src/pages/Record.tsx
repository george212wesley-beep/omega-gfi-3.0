import { useMemo } from "react";
import { BarChart3, Info } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { pct, price, signedPct } from "../lib/format";
import { Note, SectionTitle, Stat } from "../components/ui";

export default function Record() {
  const db = useDB();
  const bt = db.backtest;

  const months = useMemo(() => {
    let acc = 0;
    return bt.byMonth.map((m) => {
      acc += m.profit;
      return { ...m, cum: acc };
    });
  }, [bt]);

  const maxAbs = Math.max(1, ...months.map((m) => Math.abs(m.cum)));

  const leagues = useMemo(
    () => bt.byLeague.map((l) => ({ ...l, name: db.index.comp.get(l.key)?.name ?? l.key, country: db.index.comp.get(l.key)?.country ?? "" }))
      .sort((a, b) => b.n - a.n),
    [bt.byLeague, db],
  );

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Trust</div>
        <h1 className="h1 mt-1">Track Record</h1>
        <p className="muted mt-1.5 max-w-[78ch] text-[12.5px]">{bt.scope}</p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-6">
        <Stat label="Bets" value={bt.bets.toLocaleString()} hint={`${bt.n_eval.toLocaleString()} matches evaluated`} />
        <Stat label="ROI" value={signedPct(bt.roi)} tone={bt.roi >= 0 ? "leaf" : "rose"} hint={`${bt.profit > 0 ? "+" : ""}${bt.profit}u at 1u flat`} />
        <Stat label="Hit rate" value={pct(bt.hitRate)} hint={`${bt.wins}W · ${bt.losses}L`} />
        <Stat label="Average price" value={bt.avgOdds.toFixed(2)} hint="closing, best available" />
        <Stat label="Brier" value={bt.brier} hint={`market ${bt.brierMarket}`} />
        <Stat label="Log loss" value={bt.logLossModel ?? "—"} hint={`market ${bt.logLossMarket ?? "—"}`} />
      </div>

      <Note>
        The model is beaten by the closing line on both Brier score and log loss, and the ROI is negative. That is published here
        deliberately: a rating model with no team news, lineups or injury data does not beat a closing market, and pretending
        otherwise would make every other number on this site worthless.
      </Note>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <section className="card pad">
          <SectionTitle title="Cumulative profit by month" sub="1 unit flat stakes, 2025/26 season." />
          <div className="mt-2">
            <svg viewBox="0 0 520 190" className="w-full" role="img" aria-label="Cumulative profit">
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e9bd63" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#e9bd63" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="95" x2="520" y2="95" stroke="rgba(255,255,255,0.12)" strokeDasharray="3 4" />
              {months.map((m, i) => {
                const w = 520 / Math.max(months.length - 1, 1);
                const x = i * w;
                const y = 95 - (m.cum / maxAbs) * 80;
                return i === 0 ? null : (() => {
                  const prev = months[i - 1];
                  const py = 95 - (prev.cum / maxAbs) * 80;
                  return <line key={`l${i}`} x1={(i - 1) * w} y1={py} x2={x} y2={y} stroke="#e9bd63" strokeWidth="1.8" />;
                })();
              })}
              {months.map((m, i) => {
                const w = 520 / Math.max(months.length - 1, 1);
                return <circle key={i} cx={i * w} cy={95 - (m.cum / maxAbs) * 80} r="2.4" fill="#e9bd63" />;
              })}
              {months.length > 1 && (
                <polygon
                  points={`0,95 ${months.map((m, i) => `${(i * 520) / Math.max(months.length - 1, 1)},${95 - (m.cum / maxAbs) * 80}`).join(" ")} 520,95`}
                  fill="url(#g1)"
                />
              )}
              <text x="2" y="186" fill="rgba(255,255,255,0.35)" fontSize="9">{months[0]?.key ?? ""}</text>
              <text x="518" y="186" textAnchor="end" fill="rgba(255,255,255,0.35)" fontSize="9">{months[months.length - 1]?.key ?? ""}</text>
            </svg>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div><div className="eyebrow">Best month</div><div className="num text-leaf">{signedPct(Math.max(...months.map((m) => m.roi)))}</div></div>
            <div><div className="eyebrow">Worst month</div><div className="num text-rose">{signedPct(Math.min(...months.map((m) => m.roi)))}</div></div>
            <div><div className="eyebrow">Months tracked</div><div className="num">{months.length}</div></div>
          </div>
        </section>

        <section className="card pad">
          <SectionTitle title="Calibration" sub="Predicted probability against what actually happened, in ten buckets." />
          <div className="space-y-1.5">
            {[...bt.calibration].reverse().map((b) => (
              <div key={b.bucket} className="flex items-center gap-2">
                <span className="num w-14 shrink-0 text-[10.5px] text-white/40">{b.bucket}</span>
                <div className="relative h-4 flex-1 rounded-md bg-white/[0.05]">
                  <div className="absolute inset-y-0 rounded-md bg-white/15" style={{ width: `${(b.predicted ?? 0) * 100}%` }} />
                  <div className="absolute inset-y-0 rounded-md border border-gold/60 bg-gold/25" style={{ width: `${(b.actual ?? 0) * 100}%` }} />
                </div>
                <span className="num w-16 text-right text-[10.5px] text-white/55">{(b.actual ?? 0) * 100 > 0 ? pct(b.actual, 0) : "—"}</span>
              </div>
            ))}
          </div>
          <div className="muted mt-2 flex items-center gap-3 text-[10px]">
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-3 rounded bg-white/20" /> predicted</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-3 rounded border border-gold/60 bg-gold/25" /> actual</span>
            <span className="flex items-center gap-1"><Info size={10} /> sample ≥ 20</span>
          </div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-white/[0.06] px-4 py-3">
          <h2 className="text-[13.5px] font-semibold">By competition</h2>
          <p className="muted mt-0.5 text-[11px]">Every competition the rule fired in, including the ones where it lost.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[520px]">
            <thead><tr><th>Competition</th><th>Country</th><th>Bets</th><th>Wins</th><th>Hit rate</th><th>P/L</th><th>ROI</th></tr></thead>
            <tbody>
              {leagues.map((l) => (
                <tr key={l.key}>
                  <td className="max-w-[220px] truncate">{l.name}</td>
                  <td className="text-white/45">{l.country}</td>
                  <td className="num">{l.n}</td>
                  <td className="num">{l.wins}</td>
                  <td className="num">{pct(l.wins / l.n)}</td>
                  <td className={clsx("num", l.profit >= 0 ? "text-leaf" : "text-rose")}>{l.profit > 0 ? "+" : ""}{l.profit.toFixed(1)}u</td>
                  <td className={clsx("num font-medium", l.roi >= 0 ? "text-leaf" : "text-rose")}>{signedPct(l.roi)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-white/[0.06] px-4 py-3">
          <h2 className="text-[13.5px] font-semibold">Last 120 selections</h2>
          <p className="muted mt-0.5 text-[11px]">The raw log — every bet, win or lose, in date order.</p>
        </div>
        <div className="max-h-[420px] overflow-auto">
          <table className="tbl min-w-[560px]">
            <thead><tr><th>Date</th><th>Competition</th><th>Side</th><th>Model</th><th>Price</th><th>Result</th><th>P/L</th></tr></thead>
            <tbody>
              {[...bt.sample].reverse().map((s, i) => (
                <tr key={i}>
                  <td className="num muted">{s[0].slice(5)}</td>
                  <td className="max-w-[180px] truncate text-white/60">{s[1]}</td>
                  <td>{s[2]}</td>
                  <td className="num">{pct(s[3])}</td>
                  <td className="num">{price(s[4])}</td>
                  <td><span className={clsx("inline-flex h-5 w-5 items-center justify-center rounded-[5px] text-[10px] font-semibold", s[5] === "W" ? "bg-leaf/15 text-leaf" : "bg-rose/15 text-rose")}>{s[5]}</span></td>
                  <td className={clsx("num", s[6] >= 0 ? "text-leaf" : "text-rose")}>{s[6] > 0 ? "+" : ""}{s[6].toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="flex items-start gap-1.5 px-1 text-[10.5px] leading-relaxed text-white/25">
        <BarChart3 size={11} className="mt-0.5 shrink-0" /> {bt.rule} Results are recorded once and never rewritten after the fact.
      </p>
    </div>
  );
}
