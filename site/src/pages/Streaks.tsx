import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Flame, ShieldCheck, Search } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { pct, shortDate } from "../lib/format";
import { Crest, Empty, Flag } from "../components/ui";

const GROUPS: { k: string; label: string; types: string[] }[] = [
  { k: "goals", label: "Goals", types: ["o05", "o15", "o25", "u25", "u35", "u45"] },
  { k: "btts", label: "BTTS", types: ["btts", "bttsNo"] },
  { k: "match", label: "Match outcome", types: ["unbeaten", "winless"] },
  { k: "defence", label: "Defence / scoring", types: ["cs", "scored"] },
];

export default function Streaks() {
  const db = useDB();
  const [group, setGroup] = useState("all");
  const [scope, setScope] = useState("all");
  const [minLen, setMinLen] = useState(5);
  const [country, setCountry] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const countries = useMemo(() => [...new Set(db.streaks.map((s) => s.country))].sort(), [db.streaks]);

  const rows = useMemo(() => {
    const types = group === "all" ? null : GROUPS.find((g) => g.k === group)!.types;
    return db.streaks
      .filter((s) => (types ? types.includes(s.type) : true))
      .filter((s) => (scope === "all" ? true : s.scope === scope))
      .filter((s) => s.len >= minLen)
      .filter((s) => (country === "all" ? true : s.country === country))
      .filter((s) => (q.trim() ? s.name.toLowerCase().includes(q.trim().toLowerCase()) : true))
      .sort((a, b) => b.len - a.len || b.histPct - a.histPct);
  }, [db.streaks, group, scope, minLen, country, q]);

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Core board</div>
          <h1 className="h1 mt-1">🏆 Longest Streaks</h1>
          <p className="muted mt-1.5 max-w-[72ch] text-[12.5px]">
            Live runs inside each club’s most recent recorded season, verified match by match. Home-only and away-only runs are
            separated from the overall run, and the historical rate shows how often that club actually hit the condition.
          </p>
        </div>
        <div className="chip chip-mint"><ShieldCheck size={12} /> {rows.length} verified runs</div>
      </header>

      <div className="card pad !p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
            {[{ k: "all", label: "All" }, ...GROUPS].map((g) => (
              <button
                key={g.k}
                onClick={() => setGroup(g.k)}
                className={clsx("rounded-[9px] px-2.5 py-1.5 text-[11.5px] transition", group === g.k ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80")}
              >
                {g.label}
              </button>
            ))}
          </div>
          <select className="input !w-auto !py-1.5" value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="all">Overall + splits</option>
            <option value="all">Overall only</option>
            <option value="home">Home only</option>
            <option value="away">Away only</option>
          </select>
          <select className="input !w-auto !py-1.5" value={minLen} onChange={(e) => setMinLen(Number(e.target.value))}>
            {[5, 6, 7, 8, 10, 12].map((n) => <option key={n} value={n}>Run ≥ {n}</option>)}
          </select>
          <select className="input !w-auto !py-1.5" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="all">All countries</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="relative ml-auto min-w-[180px] flex-1 sm:flex-none">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input className="input !py-1.5 pl-8" placeholder="Club…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {!rows.length && (
        <Empty title="No runs match this filter" body="Lower the minimum run length or clear the country filter." icon={<Flame size={18} />} />
      )}

      {rows.length > 0 && (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.6fr_1.5fr_70px_80px_90px_110px] gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5 md:grid">
            {["Club", "Condition", "Run", "Scope", "Hist. rate", "As of"].map((h) => (
              <div key={h} className="eyebrow">{h}</div>
            ))}
          </div>
          <div className="divide-y divide-white/[0.045]">
            {rows.map((s) => {
              const key = `${s.team}-${s.type}-${s.scope}`;
              const isOpen = open === key;
              return (
                <div key={key}>
                  <button
                    onClick={() => setOpen(isOpen ? null : key)}
                    className="grid w-full grid-cols-[1fr_auto] items-center gap-2 px-4 py-3 text-left transition hover:bg-white/[0.03] md:grid-cols-[1.6fr_1.5fr_70px_80px_90px_110px]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Crest name={s.name} size={26} />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium">{s.name}</div>
                        <div className="muted flex items-center gap-1 truncate text-[10.5px]"><Flag cc={s.cc} country={s.country} /> {s.country}</div>
                      </div>
                    </div>
                    <div className="hidden min-w-0 md:block">
                      <div className="truncate text-[12.5px]">{s.label}</div>
                      <div className="muted truncate text-[10.5px]">{db.index.comp.get(s.comp)?.name}</div>
                    </div>
                    <div className="text-right md:text-left">
                      <span className="num text-[16px] font-semibold text-gold">{s.len}</span>
                      <span className="muted ml-1 text-[10.5px]">games</span>
                    </div>
                    <div className="hidden md:block">
                      <span className="chip !px-2 !py-0.5 capitalize">{s.scope === "all" ? "overall" : s.scope}</span>
                    </div>
                    <div className={clsx("num hidden text-[12px] md:block", s.histPct >= 0.7 ? "text-leaf" : s.histPct >= 0.6 ? "text-gold" : "text-white/60")}>
                      {pct(s.histPct, 0)}
                      <span className="muted ml-1 text-[10px]">/{s.sample}</span>
                    </div>
                    <div className="hidden items-center justify-between md:flex">
                      <span className="num muted text-[11px]">{shortDate(s.asOf)}</span>
                      <ChevronDown size={13} className={clsx("text-white/30 transition", isOpen && "rotate-180")} />
                    </div>
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.05] bg-black/20 px-4 py-3">
                      <div className="eyebrow mb-2">Evidence — every match in the run</div>
                      <div className="flex flex-wrap gap-1.5">
                        {s.evidence.map((e, i) => {
                          const [date, opp, ha, score] = e;
                          const hg = Number(score.split("-")[0]);
                          const ag = Number(score.split("-")[1]);
                          const hit = s.type === "o25" ? hg + ag >= 3
                            : s.type === "u25" ? hg + ag <= 2
                              : s.type === "btts" ? hg > 0 && ag > 0
                                : s.type === "bttsNo" ? hg === 0 || ag === 0
                                  : s.type === "cs" ? ag === 0
                                    : s.type === "unbeaten" ? hg >= ag
                                      : s.type === "winless" ? hg < ag
                                        : s.type === "scored" ? hg > 0
                                          : s.type === "u35" ? hg + ag <= 3
                                            : s.type === "u45" ? hg + ag <= 4
                                              : s.type === "o05" ? hg + ag >= 1
                                                : s.type === "o15" ? hg + ag >= 2 : true;
                          return (
                            <div key={i} className={clsx("rounded-lg border px-2 py-1 text-[11px]", hit ? "border-leaf/25 bg-leaf/[0.07]" : "border-rose/25 bg-rose/[0.07]")}>
                              <span className="num text-white/40">{date.slice(5)}</span>
                              <span className="mx-1.5 text-white/75">{ha === "H" ? "v" : "@"} {opp}</span>
                              <span className="num font-medium">{score}</span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[10.5px] text-white/40">
                        <span>Sample: {s.sample} matches this season</span>
                        <span>Historical hit rate: {pct(s.histPct, 1)}</span>
                        <span>Reliability: <span className="text-white/70 capitalize">{s.rel}</span></span>
                        <Link to={`/team/${s.team}`} className="link text-[10.5px]">Club profile →</Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="px-1 text-[10.5px] leading-relaxed text-white/25">
        A run only counts consecutive matches that are all present in the dataset — no run is stitched across a season boundary or
        across a gap in the record. “As of” is the date of the last match in the run, so you can see how current it is.
      </p>
    </div>
  );
}
