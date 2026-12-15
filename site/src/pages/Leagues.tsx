import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Globe2, Layers, Search } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { ago, dayLabel, pct } from "../lib/format";
import { Empty, Flag } from "../components/ui";

export default function Leagues() {
  const db = useDB();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");

  const cats = useMemo(() => ["all", ...new Set(db.comps.map((c) => c.cat))], [db.comps]);
  const grouped = useMemo(() => {
    const rows = db.comps
      .filter((c) => (cat === "all" ? true : c.cat === cat))
      .filter((c) => (q.trim() ? `${c.name} ${c.country}`.toLowerCase().includes(q.trim().toLowerCase()) : true));
    const m = new Map<string, typeof rows>();
    rows.forEach((c) => {
      const list = m.get(c.cat) ?? [];
      list.push(c);
      m.set(c.cat, list);
    });
    return [...m.entries()];
  }, [db.comps, cat, q]);

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Analysis</div>
        <h1 className="h1 mt-1">Leagues</h1>
        <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
          {db.meta.competitions} competitions across {db.meta.countries} countries. Each card shows the season currently held, its
          real sample size and when the last result arrived — a competition with a stale date is labelled, not topped up.
        </p>
      </header>

      <div className="card pad !p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
            {cats.map((c) => (
              <button key={c} onClick={() => setCat(c)} className={clsx("rounded-[9px] px-2.5 py-1.5 text-[11.5px] capitalize transition", cat === c ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80")}>
                {c === "all" ? "All regions" : c}
              </button>
            ))}
          </div>
          <div className="relative ml-auto min-w-[200px] flex-1 sm:flex-none">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input className="input !py-1.5 pl-8" placeholder="League or country…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {!grouped.length && <Empty title="Nothing matches" icon={<Layers size={18} />} />}

      {grouped.map(([category, list]) => (
        <section key={category}>
          <div className="mb-2 flex items-center gap-2">
            <Globe2 size={14} className="text-gold/70" />
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/60">{category}</h2>
            <span className="num text-[11px] text-white/25">{list.length}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((c) => (
              <Link key={c.id} to={`/league/${c.id}`} className="card card-hover pad">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-white/40">
                      <Flag cc={c.cc} country={c.country} /> {c.country}
                      <span className="text-white/20">·</span>
                      <span>Tier {c.tier}</span>
                    </div>
                    <div className="mt-1 truncate text-[14px] font-semibold">{c.name}</div>
                  </div>
                  <span className={clsx("chip shrink-0", c.season === "2026/27" ? "chip-leaf" : c.freshDays! > 120 ? "chip-rose" : "chip-gold")}>
                    {c.season}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  {[["Teams", c.teams], ["Played", c.played], ["Fixtures", c.upcoming], ["G/match", c.stats.gpm?.toFixed(2) ?? "—"]].map(([k, v]) => (
                    <div key={String(k)}>
                      <div className="num text-[13px] font-medium">{v}</div>
                      <div className="eyebrow !text-[9px]">{k}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-2 text-[10.5px] text-white/35">
                  <span>O2.5 {pct(c.stats.o25, 0)} · BTTS {pct(c.stats.btts, 0)}</span>
                  <span>{ago(c.freshDays)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
