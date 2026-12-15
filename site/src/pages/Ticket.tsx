import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ListChecks, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { dayLabel, pct, price, signedPct } from "../lib/format";
import { kelly, MARKET_LABEL, type MarketKey } from "../lib/model";
import { Empty, Note, SectionTitle, Stat } from "../components/ui";

type Leg = { id: string; fixtureId: string; market: MarketKey; price: number };

const MARKETS: MarketKey[] = ["h", "d", "a", "o25", "u25", "btts", "bttsNo", "dc1x", "dcx2", "dc12"];

const priceFor = (f: any, m: MarketKey): number | null => {
  if (m === "h") return f.odds.best?.[0] ?? null;
  if (m === "d") return f.odds.best?.[1] ?? null;
  if (m === "a") return f.odds.best?.[2] ?? null;
  if (m === "o25") return f.odds.ou?.o25 ?? null;
  if (m === "u25") return f.odds.ou?.u25 ?? null;
  return null;
};

export default function Ticket() {
  const db = useDB();
  const [legs, setLegs] = useState<Leg[]>([]);
  const [stake, setStake] = useState(10);
  const [pick, setPick] = useState("");
  const [market, setMarket] = useState<MarketKey>("h");

  const upcoming = useMemo(
    () => db.fixtures.filter((f) => f.probs && f.date >= db.meta.snapshot).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [db],
  );

  const add = () => {
    const f = db.fixtures.find((x) => x.id === pick);
    if (!f) return;
    const pr = priceFor(f, market);
    setLegs((l) => [...l, { id: `${f.id}-${market}-${Date.now()}`, fixtureId: f.id, market, price: pr ?? 0 }]);
  };

  const detail = useMemo(() => {
    return legs.map((l) => {
      const f = db.fixtures.find((x) => x.id === l.fixtureId)!;
      const prob = f?.probs ? (f.probs as any)[l.market] as number : null;
      return { leg: l, f, prob };
    });
  }, [legs, db]);

  const combined = detail.reduce((acc, d) => (d.prob ? acc * d.prob : 0), detail.length ? 1 : 0);
  const combinedPrice = detail.reduce((acc, d) => acc * (d.leg.price || 0), 1);
  const ev = combined && combinedPrice ? combined * combinedPrice - 1 : null;
  const sameMatch = new Set(detail.map((d) => d.f?.id)).size !== detail.length;
  const missingPrice = detail.some((d) => !d.leg.price);
  const noProb = detail.some((d) => !d.prob);
  const lowConf = detail.filter((d) => d.f?.conf !== "High").length;
  const risk = (sameMatch ? 2 : 0) + (missingPrice ? 2 : 0) + (noProb ? 3 : 0) + (lowConf > 1 ? 1 : 0) + (detail.length > 4 ? 1 : 0);

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Tools</div>
        <h1 className="h1 mt-1">Ticket Intelligence</h1>
        <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
          Build an accumulator from real fixtures and let the engine price every leg. Each leg is checked for model probability,
          available price, data freshness and correlation — the things that usually get skipped when a slip looks good.
        </p>
      </header>

      <div className="card pad">
        <SectionTitle title="Add a leg" sub="Only fixtures with a model forecast can be priced." />
        <div className="grid gap-2 sm:grid-cols-[1fr_180px_120px_auto]">
          <select className="input" value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Select a fixture…</option>
            {upcoming.map((f) => (
              <option key={f.id} value={f.id}>{dayLabel(f.date)} · {f.home.name} v {f.away.name}</option>
            ))}
          </select>
          <select className="input" value={market} onChange={(e) => setMarket(e.target.value as MarketKey)}>
            {MARKETS.map((m) => <option key={m} value={m}>{MARKET_LABEL[m]}</option>)}
          </select>
          <div className="input flex items-center justify-between !py-2 text-white/50">
            <span className="text-[10.5px] uppercase tracking-wider">Price</span>
            <span className="num text-white/80">{pick ? price(priceFor(db.fixtures.find((x) => x.id === pick), market) ?? NaN) : "—"}</span>
          </div>
          <button className="btn btn-gold" onClick={add} disabled={!pick}><Plus size={14} /> Add</button>
        </div>
      </div>

      {!legs.length && <Empty title="No legs yet" body="Pick a fixture and a market above. Everything is priced from the stored probabilities — nothing is estimated on the fly." icon={<ListChecks size={18} />} />}

      {legs.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="card overflow-hidden">
            <div className="border-b border-white/[0.06] px-4 py-3"><h2 className="text-[13.5px] font-semibold">Legs</h2></div>
            <div className="divide-y divide-white/[0.045]">
              {detail.map(({ leg, f, prob }) => (
                <div key={leg.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px]">{f ? `${f.home.name} v ${f.away.name}` : "unknown fixture"}</div>
                    <div className="muted mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px]">
                      <span>{MARKET_LABEL[leg.market]}</span>
                      <span>·</span><span>{f ? dayLabel(f.date) : ""}</span>
                      <span>·</span><span className={clsx(f?.conf === "High" ? "text-leaf" : f?.conf === "Medium" ? "text-gold" : "text-rose")}>{f?.conf ?? "no data"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="num text-[12.5px]">{prob ? pct(prob, 1) : "—"}</div>
                      <div className="num muted text-[10.5px]">{leg.price ? price(leg.price) : "no price"}</div>
                    </div>
                    <button onClick={() => setLegs((l) => l.filter((x) => x.id !== leg.id))} className="rounded-lg border border-white/10 p-1.5 text-white/35 hover:text-rose">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <section className="card pad">
              <SectionTitle title="Ticket pricing" />
              <div className="grid grid-cols-2 gap-2">
                <Stat label="Legs" value={detail.length} />
                <Stat label="Combined probability" value={pct(combined, 2)} />
                <Stat label="Combined price" value={price(combinedPrice || NaN)} tone="gold" />
                <Stat label="Expected value" value={ev == null ? "—" : signedPct(ev)} tone={(ev ?? 0) > 0 ? "leaf" : "rose"} />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1">
                  <div className="eyebrow mb-1">Stake (units)</div>
                  <input type="number" className="input" value={stake} min={0} onChange={(e) => setStake(Number(e.target.value))} />
                </div>
                <div className="flex-1">
                  <div className="eyebrow mb-1">Returns</div>
                  <div className="num rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[14px] text-gold">{(stake * (combinedPrice || 0)).toFixed(2)}</div>
                </div>
              </div>
              <div className="muted mt-2 text-[10.5px]">Quarter-Kelly suggests {(kelly(combined || 0.01, combinedPrice || 1) * 100).toFixed(1)}% of bank per leg-adjusted model — tiny numbers are normal and correct.</div>
            </section>

            <section className="card pad">
              <SectionTitle title="Risk check" />
              <div className="space-y-1.5 text-[11.5px]">
                <Flag ok={!sameMatch} text={sameMatch ? "Two legs come from the same match — outcomes there are correlated, so multiplying the probabilities overstates the real chance." : "Legs are from different matches."} />
                <Flag ok={!missingPrice} text={missingPrice ? "At least one leg has no published price, so the combined price is incomplete." : "Every leg has a published price."} />
                <Flag ok={!noProb} text={noProb ? "A leg has no model probability — it cannot be priced honestly." : "Every leg has a model probability."} />
                <Flag ok={lowConf === 0} text={lowConf ? `${lowConf} leg(s) are below High confidence, which usually means older data.` : "All legs are High confidence."} />
                <Flag ok={detail.length <= 4} text={detail.length > 4 ? `${detail.length} legs compound small errors — a 4-leg cap is the sane default.` : "Leg count is within a sane range."} />
              </div>
              <div className={clsx("mt-3 rounded-xl border px-3 py-2 text-[11.5px] font-medium", risk === 0 ? "border-leaf/25 bg-leaf/[0.07] text-leaf" : risk <= 2 ? "border-gold/25 bg-gold/[0.07] text-gold-soft" : "border-rose/25 bg-rose/[0.07] text-rose")}>
                Risk score {risk} / 7 — {risk === 0 ? "clean on every check" : risk <= 2 ? "minor issues" : "several structural problems"}
              </div>
            </section>

            {ev != null && ev < 0 && (
              <Note>
                This ticket is negative EV even before the bookmaker margin is compounded. That is the normal outcome for accumulators,
                not a fault in the scan.
              </Note>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Flag({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div className="flex gap-2">
      {ok ? <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-leaf/80" /> : <AlertTriangle size={13} className="mt-0.5 shrink-0 text-gold/80" />}
      <span className={ok ? "text-white/45" : "text-white/70"}>{text}</span>
    </div>
  );
}
