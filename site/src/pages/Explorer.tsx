import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, Search } from "lucide-react";
import clsx from "clsx";
import { useDB, decodeDate } from "../lib/data";
import { dayLabel, pct, price, signedPct } from "../lib/format";
import { Empty, Flag, ProbBar } from "../components/ui";

export default function Explorer() {
  const db = useDB();
  const [tab, setTab] = useState<"fixtures" | "results">("fixtures");
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("all");
  const [comp, setComp] = useState("all");
  const [market, setMarket] = useState("any");

  const countries = useMemo(() => [...new Set(db.comps.map((c) => c.country))].sort(), [db.comps]);
  const comps = useMemo(() => db.comps.filter((c) => country === "all" || c.country === country), [db.comps, country]);

  const needle = q.trim().toLowerCase();

  const fixtures = useMemo(() => {
    return db.fixtures
      .filter((f) => f.date >= db.meta.snapshot)
      .filter((f) => (country === "all" ? true : db.index.comp.get(f.comp)?.country === country))
      .filter((f) => (comp === "all" ? true : f.comp === comp))
      .filter((f) => (needle ? `${f.home.name} ${f.away.name} ${db.index.comp.get(f.comp)?.name}`.toLowerCase().includes(needle) : true))
      .filter((f) => {
        if (market === "any" || !f.probs) return true;
        const p = f.probs;
        if (market === "o25") return p.o25 >= 0.55;
        if (market === "u25") return p.u25 >= 0.55;
        if (market === "btts") return p.btts >= 0.55;
        if (market === "home") return p.h >= 0.5;
        if (market === "away") return p.a >= 0.45;
        return true;
      })
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .slice(0, 120);
  }, [db, country, comp, needle, market]);

  const results = useMemo(() => {
    const rows = [];
    for (let i = db.results.length - 1; i >= 0 && rows.length < 120; i--) {
      const r = db.results[i];
      const c = db.comps[r[0]];
      const h = db.teams[r[2]];
      const a = db.teams[r[3]];
      if (country !== "all" && c.country !== country) continue;
      if (comp !== "all" && c.id !== comp) continue;
      if (needle && !`${h.name} ${a.name} ${c.name}`.toLowerCase().includes(needle)) continue;
      rows.push({ date: decodeDate(r[1]), c, h, a, hg: r[4], ag: r[5], odds: [r[6], r[7], r[8]] });
    }
    return rows;
  }, [db, country, comp, needle]);

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Analysis</div>
        <h1 className="h1 mt-1">Match Explorer</h1>
        <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
          Search every competition, club and fixture in the snapshot. The results tab is the same dataset the ratings are built
          from, so you can check any number the model produces.
        </p>
      </header>

      <div className="card pad !p-3 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
            {(["fixtures", "results"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={clsx("rounded-[9px] px-3 py-1.5 text-[11.5px] capitalize transition", tab === t ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80")}>
                {t}
              </button>
            ))}
          </div>
          <select className="input !w-auto !py-1.5" value={country} onChange={(e) => { setCountry(e.target.value); setComp("all"); }}>
            <option value="all">All countries</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input !w-auto !py-1.5 max-w-[220px]" value={comp} onChange={(e) => setComp(e.target.value)}>
            <option value="all">All competitions</option>
            {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {tab === "fixtures" && (
            <select className="input !w-auto !py-1.5" value={market} onChange={(e) => setMarket(e.target.value)}>
              <option value="any">Any market lean</option>
              <option value="home">Home ≥ 50%</option>
              <option value="away">Away ≥ 45%</option>
              <option value="o25">Over 2.5 ≥ 55%</option>
              <option value="u25">Under 2.5 ≥ 55%</option>
              <option value="btts">BTTS ≥ 55%</option>
            </select>
          )}
          <div className="relative ml-auto min-w-[200px] flex-1 sm:flex-none">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input className="input !py-1.5 pl-8" placeholder="Club, league, country…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {tab === "fixtures" && (
        <div className="card overflow-hidden">
          <div className="divide-y divide-white/[0.045]">
            {fixtures.map((f) => {
              const c = db.index.comp.get(f.comp)!;
              return (
                <Link key={f.id} to={`/match/${f.id}`} className="grid gap-2 px-4 py-3 transition hover:bg-white/[0.03] sm:grid-cols-[1fr_200px_120px] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-white/35">
                      <Flag cc={c.cc} country={c.country} /> {c.name}
                      <span className="text-white/20">·</span><span className="num">{dayLabel(f.date)} {f.time}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[13px]">{f.home.name} <span className="muted">v</span> {f.away.name}</div>
                    {f.probs && <div className="mt-1.5 max-w-[280px]"><ProbBar h={f.probs.h} d={f.probs.d} a={f.probs.a} height={4} /></div>}
                  </div>
                  <div className="num flex gap-2 text-[11px] text-white/50">
                    {f.probs ? <><span>1 {pct(f.probs.h, 0)}</span><span>X {pct(f.probs.d, 0)}</span><span>2 {pct(f.probs.a, 0)}</span></> : <span>no model</span>}
                  </div>
                  <div className="text-right text-[11px]">
                    {f.odds.best ? <span className="num text-gold">{f.odds.best.map((x) => price(x)).join(" · ")}</span> : <span className="muted">no price</span>}
                  </div>
                </Link>
              );
            })}
            {!fixtures.length && <div className="py-12"><Empty title="No fixture matches" icon={<Compass size={18} />} /></div>}
          </div>
        </div>
      )}

      {tab === "results" && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="tbl min-w-[620px]">
              <thead><tr><th>Date</th><th>Competition</th><th>Match</th><th>Score</th><th>Closing 1X2</th></tr></thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}>
                    <td className="num muted whitespace-nowrap">{r.date.slice(5)}</td>
                    <td className="max-w-[170px] truncate text-white/55"><Flag cc={r.c.cc} country={r.c.country} /> {r.c.name}</td>
                    <td className="max-w-[260px] truncate">
                      <Link to={`/team/${r.h.id}`} className="hover:text-gold">{r.h.name}</Link>
                      <span className="muted"> v </span>
                      <Link to={`/team/${r.a.id}`} className="hover:text-gold">{r.a.name}</Link>
                    </td>
                    <td className="num font-medium">{r.hg}-{r.ag}</td>
                    <td className="num muted text-[11px]">{r.odds[0] ? r.odds.map((o) => price(o)).join(" / ") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
