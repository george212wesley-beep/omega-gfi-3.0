import { Link } from "react-router-dom";
import { Bookmark, Star, Trash2 } from "lucide-react";
import { useDB } from "../lib/data";
import { dayLabel, pct } from "../lib/format";
import { ConfBadge, Crest, Empty, Flag, FormDots, ProbBar, SectionTitle } from "../components/ui";
import { useWatchlist } from "../lib/store";

export default function Watchlist() {
  const db = useDB();
  const { watch, toggle, setWatch } = useWatchlist();

  const teams = watch.teams.flatMap((id) => { const t = db.index.team.get(id); return t ? [t] : []; });
  const comps = watch.comps.flatMap((id) => { const c = db.index.comp.get(id); return c ? [c] : []; });
  const fixtures = watch.fixtures.flatMap((id) => { const f = db.fixtures.find((x) => x.id === id); return f ? [f] : []; });

  const empty = !teams.length && !comps.length && !fixtures.length;

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Tools</div>
          <h1 className="h1 mt-1">Watchlist</h1>
          <p className="muted mt-1.5 max-w-[70ch] text-[12.5px]">
            Saved on this device only. Nothing is uploaded, so the list survives a refresh but not a different browser.
          </p>
        </div>
        {!empty && (
          <button className="btn" onClick={() => setWatch({ teams: [], comps: [], fixtures: [] })}><Trash2 size={13} /> Clear all</button>
        )}
      </header>

      {empty && (
        <Empty
          title="Nothing saved yet"
          body="Use the Watch button on any club page, or the star on a fixture, to keep it here."
          icon={<Bookmark size={18} />}
          cta={<Link to="/teams" className="btn btn-gold">Browse teams</Link>}
        />
      )}

      {fixtures.length > 0 && (
        <section className="card overflow-hidden">
          <div className="border-b border-white/[0.06] px-4 py-3"><h2 className="text-[13.5px] font-semibold">Fixtures</h2></div>
          <div className="divide-y divide-white/[0.045]">
            {fixtures.map((f) => (
              <div key={f.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-white/35">
                    <Flag cc={db.index.comp.get(f.comp)!.cc} country={db.index.comp.get(f.comp)!.country} />
                    {db.index.comp.get(f.comp)!.name}
                  </div>
                  <Link to={`/match/${f.id}`} className="mt-0.5 block truncate text-[13px] hover:text-gold">{f.home.name} <span className="muted">v</span> {f.away.name}</Link>
                  <div className="num muted mt-0.5 text-[10.5px]">{dayLabel(f.date)} · {f.time || "TBC"}</div>
                </div>
                {f.probs && <div className="w-[110px]"><ProbBar h={f.probs.h} d={f.probs.d} a={f.probs.a} height={4} /></div>}
                <button onClick={() => toggle("fixtures", f.id)} className="text-white/30 hover:text-rose"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </section>
      )}

      {teams.length > 0 && (
        <section className="card">
          <div className="border-b border-white/[0.06] px-4 py-3"><h2 className="text-[13.5px] font-semibold">Clubs</h2></div>
          <div className="grid gap-px bg-white/[0.04] sm:grid-cols-2">
            {teams.map((t) => (
              <div key={t.id} className="flex items-center gap-3 bg-ink-850 px-4 py-3">
                <Crest name={t.name} size={28} />
                <div className="min-w-0 flex-1">
                  <Link to={`/team/${t.id}`} className="block truncate text-[13px] hover:text-gold">{t.name}</Link>
                  <div className="muted truncate text-[10.5px]">{db.index.comp.get(t.comp)?.name} · {t.pts ?? "—"} pts</div>
                </div>
                <FormDots form={t.form} />
                <button onClick={() => toggle("teams", t.id)} className="text-white/30 hover:text-rose"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </section>
      )}

      {comps.length > 0 && (
        <section className="card">
          <div className="border-b border-white/[0.06] px-4 py-3"><h2 className="text-[13.5px] font-semibold">Competitions</h2></div>
          <div className="divide-y divide-white/[0.045]">
            {comps.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                <Flag cc={c.cc} country={c.country} />
                <Link to={`/league/${c.id}`} className="flex-1 truncate text-[13px] hover:text-gold">{c.name}</Link>
                <span className="muted num text-[11px]">{c.season}</span>
                <button onClick={() => toggle("comps", c.id)} className="text-white/30 hover:text-rose"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </section>
      )}

      {!empty && (
        <p className="flex items-center gap-1.5 px-1 text-[10.5px] text-white/25"><Star size={11} /> Saved locally · {watch.teams.length + watch.comps.length + watch.fixtures.length} items</p>
      )}
    </div>
  );
}
