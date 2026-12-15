import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Filter, Search, SlidersHorizontal } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { dayLabel, shortDate, pct, price, signedPct } from "../lib/format";
import { ConfBadge, Empty, Flag, ProbBar } from "../components/ui";
import { useSettings } from "../lib/store";

const RANGES = [
  { k: "all", label: "All" },
  { k: "3", label: "48h" },
  { k: "7", label: "7 days" },
  { k: "30", label: "30 days" },
];

export default function Soonest() {
  const db = useDB();
  const { settings } = useSettings();
  const [range, setRange] = useState("7");
  const [limitRows, setLimitRows] = useState(60);
  const [country, setCountry] = useState("all");
  const [comp, setComp] = useState("all");
  const [conf, setConf] = useState("all");
  const [q, setQ] = useState("");

  const countries = useMemo(() => [...new Set(db.comps.map((c) => c.country))].sort(), [db.comps]);
  const comps = useMemo(
    () => db.comps.filter((c) => country === "all" || c.country === country).sort((a, b) => a.name.localeCompare(b.name)),
    [db.comps, country],
  );

  const rows = useMemo(() => {
    const snap = db.meta.snapshot;
    const limit = range === "all" ? 999 : Number(range);
    return db.fixtures
      .filter((f) => f.probs && f.date >= snap)
      .filter((f) => {
        if (country !== "all" && db.index.comp.get(f.comp)?.country !== country) return false;
        if (comp !== "all" && f.comp !== comp) return false;
        if (conf !== "all" && f.conf !== conf) return false;
        if (limit !== 999) {
          const days = (new Date(`${f.date}T00:00:00Z`).getTime() - new Date(`${snap}T00:00:00Z`).getTime()) / 86400000;
          if (days > limit) return false;
        }
        if (q.trim()) {
          const n = q.toLowerCase();
          if (!`${f.home.name} ${f.away.name}`.toLowerCase().includes(n)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }, [db, range, country, comp, conf, q]);

  const shown = rows.slice(0, limitRows);

  const grouped = useMemo(() => {
    const m = new Map<string, typeof rows>();
    shown.forEach((f) => {
      const list = m.get(f.date) ?? [];
      list.push(f);
      m.set(f.date, list);
    });
    return [...m.entries()];
  }, [shown]);

  const maxEdge = (f: (typeof rows)[number]) => {
    if (!f.odds.edge) return null;
    return Math.max(...Object.values(f.odds.edge).filter((v): v is number => v != null));
  };

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Core board</div>
          <h1 className="h1 mt-1">🔥 Soonest</h1>
          <p className="muted mt-1.5 max-w-[70ch] text-[12.5px]">
            Upcoming fixtures with a calibrated 1X2 split, goals and BTTS probabilities, and the prices available in the
            provider’s file. Fixtures without a price come from the open full-season schedule. {rows.length} fixtures match
            your filters.
          </p>
        </div>
        <div className="chip chip-gold"><CalendarClock size={12} /> Snapshot {db.meta.snapshot}</div>
      </header>

      {/* filters */}
      <div className="card pad !p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.k}
                onClick={() => setRange(r.k)}
                className={clsx("rounded-[9px] px-2.5 py-1.5 text-[11.5px] transition", range === r.k ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80")}
              >
                {r.label}
              </button>
            ))}
          </div>
          <select className="input !w-auto !py-1.5" value={country} onChange={(e) => { setCountry(e.target.value); setComp("all"); }}>
            <option value="all">All countries</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input !w-auto !py-1.5 max-w-[210px]" value={comp} onChange={(e) => setComp(e.target.value)}>
            <option value="all">All competitions</option>
            {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input !w-auto !py-1.5" value={conf} onChange={(e) => setConf(e.target.value)}>
            <option value="all">Any confidence</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <div className="relative ml-auto min-w-[190px] flex-1 sm:flex-none">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input className="input !py-1.5 pl-8" placeholder="Team name…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {!rows.length && (
        <Empty
          title="No fixtures match this filter"
          body="Try widening the date window or clearing the competition filter. Only fixtures inside the connected fixture file can appear here."
          icon={<Filter size={18} />}
        />
      )}

      {grouped.map(([date, list]) => (
        <section key={date} className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold">{dayLabel(date)}</span>
              <span className="muted text-[11px]">{shortDate(date)}</span>
            </div>
            <span className="num muted text-[11px]">{list.length} fixtures</span>
          </div>
          <div className="divide-y divide-white/[0.045]">
            {list.map((f) => {
              const c = db.index.comp.get(f.comp)!;
              const ev = maxEdge(f);
              const o25 = f.probs!.o25;
              const btts = f.probs!.btts;
              return (
                <Link key={f.id} to={`/match/${f.id}`} className="grid gap-3 px-4 py-3.5 transition hover:bg-white/[0.03] md:grid-cols-[130px_1fr_190px_120px] md:items-center">
                  <div>
                    <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-white/35">
                      <Flag cc={c.cc} country={c.country} />
                      <span className="truncate">{c.country}</span>
                    </div>
                    <div className="num mt-0.5 text-[12.5px] text-white/70">{f.time || "TBC"}</div>
                    <div className="muted truncate text-[10.5px]">{c.name}</div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-3 text-[13.5px] font-medium">
                      <span className="truncate">{f.home.name}</span>
                      <span className="muted text-[10.5px]">v</span>
                      <span className="truncate">{f.away.name}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <ProbBar h={f.probs!.h} d={f.probs!.d} a={f.probs!.a} height={5} />
                    </div>
                    <div className="num mt-1.5 flex gap-3 text-[10.5px] text-white/40">
                      <span><span className="text-gold/80">{pct(f.probs!.h, 0)}</span> H</span>
                      <span>{pct(f.probs!.d, 0)} D</span>
                      <span><span className="text-mint/80">{pct(f.probs!.a, 0)}</span> A</span>
                      <span className="text-white/25">|</span>
                      <span>O2.5 {pct(o25, 0)}</span>
                      <span>BTTS {pct(btts, 0)}</span>
                      <span>xG {f.probs!.xg}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 md:justify-center">
                    {(f.odds.best ?? []).map((o, i) => (
                      <div key={i} className="min-w-[46px] rounded-lg border border-white/[0.07] bg-white/[0.02] px-1.5 py-1 text-center">
                        <div className="eyebrow !text-[9px]">{["1", "X", "2"][i]}</div>
                        <div className="num text-[12px] text-white/85">{price(o)}</div>
                      </div>
                    ))}
                    {!f.odds.best && <span className="muted text-[11px]">No price</span>}
                  </div>

                  <div className="flex items-center justify-between gap-2 md:flex-col md:items-end">
                    <ConfBadge conf={f.conf} />
                    {ev != null && (
                      <span className={clsx("num text-[11.5px] font-medium", ev > 0 ? "text-leaf" : "text-rose")}>
                        {signedPct(ev)} best EV
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      {rows.length > shown.length && (
        <button className="btn w-full" onClick={() => setLimitRows((n) => n + 120)}>
          Show more fixtures · {rows.length - shown.length} remaining
        </button>
      )}

      <p className="px-1 text-[10.5px] leading-relaxed text-white/25">
        Confidence reflects how recent each club’s last recorded match is ({settings.oddsFormat === "decimal" ? "decimal" : "implied"} prices shown).
        Low means the rating may be months old — open the match page to see the exact date behind it.
      </p>
    </div>
  );
}
