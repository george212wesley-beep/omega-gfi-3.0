import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Users } from "lucide-react";
import { useDB } from "../lib/data";
import { pct } from "../lib/format";
import { Crest, Empty, Flag, FormDots } from "../components/ui";

export default function Teams() {
  const db = useDB();
  const [q, setQ] = useState("");
  const [comp, setComp] = useState("all");
  const [sort, setSort] = useState<"pos" | "attack" | "defence" | "name">("pos");

  const rows = useMemo(() => {
    let list = db.teams.filter((t) => (comp === "all" ? true : t.comp === comp));
    if (q.trim()) list = list.filter((t) => t.name.toLowerCase().includes(q.trim().toLowerCase()));
    const copy = [...list];
    if (sort === "attack") copy.sort((a, b) => (b.att ?? -9) - (a.att ?? -9));
    else if (sort === "defence") copy.sort((a, b) => (a.dfn ?? 9) - (b.dfn ?? 9));
    else if (sort === "name") copy.sort((a, b) => a.name.localeCompare(b.name));
    else copy.sort((a, b) => (a.pos ?? 99) - (b.pos ?? 99) || a.name.localeCompare(b.name));
    return copy.slice(0, 300);
  }, [db.teams, comp, q, sort]);

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Analysis</div>
        <h1 className="h1 mt-1">Teams</h1>
        <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
          {db.meta.teams} clubs with stored attack/defence ratings. Attack above zero means the side scores more than the league
          average; defence below zero means it concedes less.
        </p>
      </header>

      <div className="card pad !p-3">
        <div className="flex flex-wrap items-center gap-2">
          <select className="input !w-auto !py-1.5 max-w-[230px]" value={comp} onChange={(e) => setComp(e.target.value)}>
            <option value="all">All competitions</option>
            {db.comps.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.country}</option>)}
          </select>
          <select className="input !w-auto !py-1.5" value={sort} onChange={(e) => setSort(e.target.value as any)}>
            <option value="pos">League position</option>
            <option value="attack">Strongest attack</option>
            <option value="defence">Strongest defence</option>
            <option value="name">Name A-Z</option>
          </select>
          <div className="relative ml-auto min-w-[180px] flex-1 sm:flex-none">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input className="input !py-1.5 pl-8" placeholder="Club name…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {!rows.length && <Empty title="No clubs match" icon={<Users size={18} />} />}

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[2fr_1.2fr_50px_60px_1fr_70px_70px] gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5 md:grid">
          {["Club", "Competition", "Pos", "P", "Form", "Att", "Def"].map((h) => <div key={h} className="eyebrow">{h}</div>)}
        </div>
        <div className="divide-y divide-white/[0.045]">
          {rows.map((t) => {
            const c = db.index.comp.get(t.comp)!;
            return (
              <Link key={t.id} to={`/team/${t.id}`} className="grid grid-cols-[1fr_auto] items-center gap-2 px-4 py-2.5 transition hover:bg-white/[0.03] md:grid-cols-[2fr_1.2fr_50px_60px_1fr_70px_70px]">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Crest name={t.name} size={24} />
                  <div className="min-w-0">
                    <div className="truncate text-[13px]">{t.name}</div>
                    <div className="muted flex items-center gap-1 text-[10px] md:hidden"><Flag cc={t.cc} country={t.country} /> {c?.name}</div>
                  </div>
                </div>
                <div className="muted hidden truncate text-[11.5px] md:block"><Flag cc={c.cc} country={c.country} /> {c.name}</div>
                <div className="num hidden text-[12px] md:block">{t.pos ?? "—"}</div>
                <div className="num hidden text-[12px] text-white/60 md:block">{t.mp}</div>
                <div className="hidden md:block"><FormDots form={t.form} /></div>
                <div className="num hidden text-[12px] md:block" title="attack rating">{t.att != null ? (t.att > 0 ? `+${t.att.toFixed(2)}` : t.att.toFixed(2)) : "—"}</div>
                <div className="num hidden text-[12px] md:block" title="defence rating">{t.dfn != null ? t.dfn.toFixed(2) : "—"}</div>
                <div className="num text-[11px] text-gold md:hidden">{t.pts ?? ""}</div>
              </Link>
            );
          })}
        </div>
      </div>
      <p className="px-1 text-[10.5px] text-white/25">Showing the first 300 clubs for this filter. Use search to narrow it down.</p>
    </div>
  );
}
