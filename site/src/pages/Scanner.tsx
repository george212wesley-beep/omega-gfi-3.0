import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Filter, Sparkles, Target } from "lucide-react";
import clsx from "clsx";
import { useDB, type Fixture } from "../lib/data";
import { dayLabel, pct, price, signedPct } from "../lib/format";
import { kelly, MARKET_LABEL, type MarketKey } from "../lib/model";
import { Empty, Note, ProbBar } from "../components/ui";

type Market = "best1x2" | "o25" | "u25" | "btts" | "bttsNo" | "dc1x" | "dcx2";

const MARKETS: { k: Market; label: string; priced: boolean }[] = [
  { k: "best1x2", label: "Best 1X2 side", priced: true },
  { k: "o25", label: "Over 2.5", priced: true },
  { k: "u25", label: "Under 2.5", priced: true },
  { k: "btts", label: "BTTS Yes", priced: false },
  { k: "bttsNo", label: "BTTS No", priced: false },
  { k: "dc1x", label: "Double chance 1X", priced: false },
  { k: "dcx2", label: "Double chance X2", priced: false },
];

function evaluate(f: Fixture, market: Market) {
  if (!f.probs) return null;
  const p = f.probs;
  if (market === "best1x2") {
    const opts = [
      { key: "h" as MarketKey, prob: p.h, price: f.odds.best?.[0] },
      { key: "d" as MarketKey, prob: p.d, price: f.odds.best?.[1] },
      { key: "a" as MarketKey, prob: p.a, price: f.odds.best?.[2] },
    ];
    const chosen = opts.reduce((a, b) => (b.prob > a.prob ? b : a));
    return { prob: chosen.prob, price: chosen.price ?? null, label: MARKET_LABEL[chosen.key] };
  }
  const prob = (p as any)[market] as number;
  const pr = market === "o25" ? f.odds.ou.o25 : market === "u25" ? f.odds.ou.u25 : null;
  return { prob, price: pr ?? null, label: MARKET_LABEL[market as MarketKey] ?? market };
}

export default function Scanner() {
  const db = useDB();
  const [market, setMarket] = useState<Market>("best1x2");
  const [minProb, setMinProb] = useState(0.5);
  const [minEv, setMinEv] = useState(-1);
  const [days, setDays] = useState(14);
  const [onlyHigh, setOnlyHigh] = useState(false);

  const rows = useMemo(() => {
    const snap = new Date(`${db.meta.snapshot}T00:00:00Z`).getTime();
    return db.fixtures
      .filter((f) => f.probs && f.date >= db.meta.snapshot)
      .filter((f) => (new Date(`${f.date}T00:00:00Z`).getTime() - snap) / 86400000 <= days)
      .filter((f) => (onlyHigh ? f.conf === "High" : true))
      .map((f) => {
        const ev = evaluate(f, market);
        if (!ev || ev.prob < minProb) return null;
        const edge = ev.price ? ev.prob * ev.price - 1 : null;
        return { f, ...ev, edge };
      })
      .filter((x): x is NonNullable<typeof x> => !!x)
      .filter((x) => (minEv <= -1 ? true : x.edge != null && x.edge >= minEv))
      .sort((a, b) => (b.edge ?? -9) - (a.edge ?? -9) || b.prob - a.prob)
      .slice(0, 60);
  }, [db, market, minProb, minEv, days, onlyHigh]);

  const priced = MARKETS.find((m) => m.k === market)?.priced ?? false;

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Intelligence</div>
        <h1 className="h1 mt-1">Smart Match Scanner</h1>
        <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
          Set a statistical filter and scan every upcoming fixture at once. When a market has a published price the scan also
          reports expected value; where no price exists it ranks by probability only and says so.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <aside className="card pad h-fit space-y-4">
          <div>
            <div className="eyebrow mb-1.5">Market</div>
            <div className="grid grid-cols-2 gap-1.5">
              {MARKETS.map((m) => (
                <button key={m.k} onClick={() => setMarket(m.k)} className={clsx("rounded-lg border px-2 py-2 text-left text-[11.5px] transition", market === m.k ? "border-gold/40 bg-gold/10 text-gold-soft" : "border-white/[0.08] bg-white/[0.02] text-white/60 hover:border-white/20")}>
                  {m.label}
                  {!m.priced && <span className="mt-0.5 block text-[9px] text-white/30">prob only</span>}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="eyebrow mb-1.5 flex justify-between"><span>Min probability</span><span className="num text-white/70">{pct(minProb, 0)}</span></div>
            <input type="range" min={0.3} max={0.9} step={0.02} value={minProb} onChange={(e) => setMinProb(Number(e.target.value))} className="w-full accent-[#e9bd63]" />
          </div>

          <div>
            <div className="eyebrow mb-1.5 flex justify-between"><span>Min EV</span><span className="num text-white/70">{minEv <= -1 ? "any" : `${(minEv * 100).toFixed(0)}%`}</span></div>
            <input type="range" min={-1} max={0.4} step={0.02} value={minEv} onChange={(e) => setMinEv(Number(e.target.value))} className="w-full accent-[#e9bd63]" disabled={!priced} />
            {!priced && <div className="muted mt-1 text-[10px]">No price carried for this market.</div>}
          </div>

          <div>
            <div className="eyebrow mb-1.5 flex justify-between"><span>Window</span><span className="num text-white/70">{days} days</span></div>
            <input type="range" min={2} max={45} step={1} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full accent-[#e9bd63]" />
          </div>

          <label className="flex items-center gap-2 text-[12px] text-white/60">
            <input type="checkbox" checked={onlyHigh} onChange={(e) => setOnlyHigh(e.target.checked)} className="accent-[#e9bd63]" />
            High confidence only
          </label>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 text-[11px] leading-relaxed text-white/45">
            <Target size={12} className="mb-1 text-gold/70" />
            Suggested stake is quarter-Kelly on a 100-unit bank, capped at 5 units. It is a sizing illustration, not advice.
          </div>
        </aside>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[12px] text-white/50"><Filter size={13} /> {rows.length} qualifying selections</div>
            <span className="chip chip-gold"><Sparkles size={11} /> {MARKETS.find((m) => m.k === market)?.label}</span>
          </div>

          {!rows.length && <Empty title="Nothing passes this filter" body="Loosen the probability floor or widen the window — an empty result is a real answer, not a bug." icon={<Sparkles size={18} />} />}

          <div className="grid gap-2.5 sm:grid-cols-2">
            {rows.map((r) => {
              const c = db.index.comp.get(r.f.comp)!;
              const stake = r.price ? kelly(r.prob, r.price) * 100 : 0;
              return (
                <Link key={r.f.id + r.label} to={`/match/${r.f.id}`} className="card card-hover pad">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.13em] text-white/35">
                    <span className="truncate">{c.name}</span>
                    <span className="num">{dayLabel(r.f.date)}</span>
                  </div>
                  <div className="mt-1 truncate text-[13px] font-medium">{r.f.home.name} <span className="muted">v</span> {r.f.away.name}</div>
                  <div className="mt-2 flex items-end justify-between">
                    <div>
                      <div className="eyebrow">{r.label}</div>
                      <div className="num text-[15px] font-semibold">{pct(r.prob, 1)}</div>
                    </div>
                    <div className="text-right">
                      <div className="eyebrow">Best price</div>
                      <div className="num text-[15px] font-semibold text-gold">{r.price ? price(r.price) : "—"}</div>
                    </div>
                    <div className="text-right">
                      <div className="eyebrow">EV</div>
                      <div className={clsx("num text-[13px] font-semibold", (r.edge ?? 0) > 0 ? "text-leaf" : "text-rose")}>{r.edge == null ? "—" : signedPct(r.edge)}</div>
                    </div>
                  </div>
                  <div className="mt-2.5"><ProbBar h={r.f.probs!.h} d={r.f.probs!.d} a={r.f.probs!.a} height={4} /></div>
                  <div className="muted mt-1.5 flex items-center justify-between text-[10.5px]">
                    <span>{r.f.conf} confidence · xG {r.f.probs!.xg}</span>
                    {stake > 0 && <span className="num">stake {stake.toFixed(1)}u</span>}
                  </div>
                </Link>
              );
            })}
          </div>

          {rows.length > 0 && (
            <Note>
              A scan result is a filter hit, not a recommendation. The model underperforms the closing line on calibration (see
              Track Record), so expect many of these to be the model being wrong rather than the market being wrong.
            </Note>
          )}
        </div>
      </div>
    </div>
  );
}
