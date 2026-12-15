import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownUp, Info, Search, TrendingUp } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { dayLabel, pct, price, signedPct } from "../lib/format";
import { Empty, Flag, Note } from "../components/ui";

type SortKey = "edge" | "date" | "spread" | "prob";

export default function Odds() {
  const db = useDB();
  const [sort, setSort] = useState<SortKey>("edge");
  const [country, setCountry] = useState("all");
  const [minEdge, setMinEdge] = useState(-1);
  const [q, setQ] = useState("");
  const [expand, setExpand] = useState<string | null>(null);

  const countries = useMemo(() => [...new Set(db.comps.map((c) => c.country))].sort(), [db.comps]);

  const rows = useMemo(() => {
    const list = db.fixtures
      .filter((f) => f.odds.best && f.probs && f.date >= db.meta.snapshot)
      .filter((f) => (country === "all" ? true : db.index.comp.get(f.comp)?.country === country))
      .filter((f) => (q.trim() ? `${f.home.name} ${f.away.name}`.toLowerCase().includes(q.trim().toLowerCase()) : true))
      .map((f) => {
        const e = f.odds.edge ?? { h: 0, d: 0, a: 0 };
        const entries = (["h", "d", "a"] as const).map((k, i) => ({
          k, i, ev: e[k] ?? -9, prob: f.probs![k], price: f.odds.best![i],
        }));
        const top = entries.reduce((a, b) => (b.ev > a.ev ? b : a));
        return { f, top, entries };
      })
      .filter((r) => (minEdge <= -1 ? true : r.top.ev >= minEdge));

    list.sort((a, b) => {
      if (sort === "edge") return b.top.ev - a.top.ev;
      if (sort === "spread") return (b.f.odds.spread ?? 0) - (a.f.odds.spread ?? 0);
      if (sort === "prob") return b.top.prob - a.top.prob;
      return a.f.date.localeCompare(b.f.date);
    });
    return list;
  }, [db, sort, country, minEdge, q]);

  const books = useMemo(() => {
    const s = new Set<string>();
    db.fixtures.forEach((f) => Object.keys(f.odds.books).forEach((b) => s.add(b)));
    return [...s];
  }, [db.fixtures]);

  const drift = db.drift.slice(0, 30);

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Core board</div>
          <h1 className="h1 mt-1">💎 Best Odds</h1>
          <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
            Every price below is a real bookmaker price carried in the provider’s fixture file — {books.length} books are quoted
            across the board. Best price per outcome, the spread between books, the de-margined market probability and the
            model’s expected value.
          </p>
        </div>
        <div className="chip chip-mint"><TrendingUp size={12} /> {rows.length} priced fixtures</div>
      </header>

      <Note>
        These are pre-match prices from a weekly file, not a live in-play feed, and nothing here is a tip. Positive EV means the
        model disagrees with the market — given the model loses to the closing line on calibration, treat a positive number as a
        question to investigate, not an instruction.
      </Note>

      <div className="card pad !p-3">
        <div className="flex flex-wrap items-center gap-2">
          <select className="input !w-auto !py-1.5" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="all">All countries</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input !w-auto !py-1.5" value={minEdge} onChange={(e) => setMinEdge(Number(e.target.value))}>
            <option value={-1}>Any EV</option>
            <option value={0}>EV ≥ 0%</option>
            <option value={0.05}>EV ≥ 5%</option>
            <option value={0.1}>EV ≥ 10%</option>
            <option value={0.2}>EV ≥ 20%</option>
          </select>
          <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
            {([["edge", "Best EV"], ["date", "Kickoff"], ["spread", "Spread"], ["prob", "Model prob"]] as [SortKey, string][]).map(([k, l]) => (
              <button key={k} onClick={() => setSort(k)} className={clsx("rounded-[9px] px-2.5 py-1.5 text-[11.5px] transition", sort === k ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80")}>
                {l}
              </button>
            ))}
          </div>
          <div className="relative ml-auto min-w-[180px] flex-1 sm:flex-none">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input className="input !py-1.5 pl-8" placeholder="Fixture…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {!rows.length && <Empty title="No priced fixtures match" body="Only fixtures that carry bookmaker prices can appear on this board." icon={<TrendingUp size={18} />} />}

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[1.7fr_90px_110px_100px_110px] gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5 lg:grid">
          {["Fixture", "Kickoff", "Best price", "Market", "Model EV"].map((h) => (
            <div key={h} className="eyebrow flex items-center gap-1">{h}{h === "Model EV" ? <ArrowDownUp size={10} /> : null}</div>
          ))}
        </div>
        <div className="divide-y divide-white/[0.045]">
          {rows.map(({ f, top, entries }) => {
            const c = db.index.comp.get(f.comp)!;
            const isOpen = expand === f.id;
            return (
              <div key={f.id}>
                <div className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 lg:grid-cols-[1.7fr_90px_110px_100px_110px]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-white/35">
                      <Flag cc={c.cc} country={c.country} /><span className="truncate">{c.name}</span>
                    </div>
                    <Link to={`/match/${f.id}`} className="mt-1 block truncate text-[13px] font-medium hover:text-gold">
                      {f.home.name} <span className="muted">v</span> {f.away.name}
                    </Link>
                    <div className="num muted mt-0.5 text-[10.5px]">{dayLabel(f.date)} · {f.time || "TBC"}</div>
                  </div>
                  <div className="hidden text-[11.5px] text-white/55 lg:block">
                    <div className="num">{dayLabel(f.date)}</div>
                    <div className="num muted text-[10.5px]">{f.time || "TBC"}</div>
                  </div>
                  <div>
                    <div className="num text-[14px] font-semibold text-gold">{price(top.price)}</div>
                    <div className="muted text-[10.5px]">{top.k === "h" ? "Home" : top.k === "d" ? "Draw" : "Away"}</div>
                  </div>
                  <div className="hidden lg:block">
                    <div className="num text-[12px]">{pct(1 / top.price, 1)}</div>
                    <div className="muted text-[10.5px]">spread {f.odds.spread?.toFixed(2) ?? "—"}</div>
                  </div>
                  <div className="flex items-center justify-between gap-2 lg:block">
                    <div className={clsx("num text-[13px] font-semibold", top.ev > 0 ? "text-leaf" : "text-rose")}>{signedPct(top.ev)}</div>
                    <button onClick={() => setExpand(isOpen ? null : f.id)} className="mt-1 text-[10.5px] text-white/35 underline-offset-2 hover:text-gold hover:underline">
                      {isOpen ? "hide books" : `${Object.keys(f.odds.books).length} books`}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-white/[0.05] bg-black/20 px-4 py-3">
                    <div className="overflow-x-auto">
                      <table className="tbl min-w-[520px]">
                        <thead>
                          <tr>
                            <th>Book</th><th>Home</th><th>Draw</th><th>Away</th><th>Overround</th><th>Best on</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(f.odds.books).map(([name, o]) => {
                            const ov = o.reduce((s, x) => s + 1 / x, 0) - 1;
                            return (
                              <tr key={name}>
                                <td className="text-white/75">{name}</td>
                                {o.map((x, i) => (
                                  <td key={i} className={clsx("num", x === f.odds.best?.[i] && "text-gold font-medium")}>{price(x)}</td>
                                ))}
                                <td className="num muted">{pct(ov, 1)}</td>
                                <td className="text-white/50">
                                  {o.map((x, i) => (x === f.odds.best?.[i] ? ["1", "X", "2"][i] : null)).filter(Boolean).join(" ") || "—"}
                                </td>
                              </tr>
                            );
                          })}
                          <tr className="bg-white/[0.03]">
                            <td className="font-medium text-white/80">Best available</td>
                            {(f.odds.best ?? []).map((x, i) => <td key={i} className="num font-semibold text-gold">{price(x)}</td>)}
                            <td colSpan={2} className="muted text-[11px]">max across books</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-3 text-[10.5px] text-white/45">
                      {entries.map((e) => (
                        <span key={e.k} className="chip">
                          {e.k.toUpperCase()}: model {pct(e.prob, 1)} · fair {price(1 / e.prob)} · EV {signedPct(e.ev)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-white/[0.06] px-4 py-3">
          <h2 className="text-[13.5px] font-semibold">Market drift — recorded open vs closing</h2>
          <p className="muted mt-1 text-[11.5px]">
            The one place a genuine movement can be measured: finished matches where both an opening and a closing price were
            captured. Shown for the biggest movers only.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[640px]">
            <thead><tr><th>Date</th><th>Fixture</th><th>Market</th><th>Open</th><th>Close</th><th>Move</th></tr></thead>
            <tbody>
              {drift.map((d, i) => (
                <tr key={i}>
                  <td className="num muted whitespace-nowrap">{d[0].slice(5)}</td>
                  <td className="max-w-[240px] truncate">{d[2]}<span className="muted ml-1.5 text-[10.5px]">{d[1]}</span></td>
                  <td className="capitalize text-white/60">{d[3]}</td>
                  <td className="num">{price(d[4])}</td>
                  <td className="num">{price(d[5])}</td>
                  <td className={clsx("num font-medium", d[6] < 0 ? "text-rose" : "text-leaf")}>{signedPct(d[6])}</td>
                </tr>
              ))}
              {!drift.length && <tr><td colSpan={6} className="py-8 text-center text-[12px] text-white/35">No two-sided price history in this snapshot.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <p className="flex items-start gap-1.5 px-1 text-[10.5px] leading-relaxed text-white/25">
        <Info size={11} className="mt-0.5 shrink-0" /> Overround is the book’s margin on that match; a lower number means a
        fairer book. “Best available” takes the highest price for each outcome, which no single book offers simultaneously.
      </p>
    </div>
  );
}
