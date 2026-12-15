import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, Flame } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { dayLabel, pct, price } from "../lib/format";
import { ConfBadge, Crest, Empty, Flag, FormDots, Note, ProbBar, SectionTitle, Stat } from "../components/ui";

export default function LeagueDetail() {
  const { id } = useParams();
  const db = useDB();
  const comp = id ? db.index.comp.get(id) : undefined;

  const teams = useMemo(() => (id ? db.index.teamsByComp.get(id) ?? [] : []), [db, id]);
  const fixtures = useMemo(
    () => (id ? (db.index.fixturesByComp.get(id) ?? []).filter((f) => f.date >= db.meta.snapshot).sort((a, b) => a.date.localeCompare(b.date)) : []),
    [db, id],
  );
  const streaks = useMemo(() => (id ? db.streaks.filter((s) => s.comp === id).slice(0, 8) : []), [db, id]);

  if (!comp) return <Empty title="Competition not found" cta={<Link className="btn" to="/leagues">All leagues</Link>} />;

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <Link to="/leagues" className="inline-flex items-center gap-1.5 text-[12px] text-white/45 hover:text-gold"><ArrowLeft size={13} /> Leagues</Link>

      <header className="card pad">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11.5px] text-white/45">
              <Flag cc={comp.cc} country={comp.country} /> {comp.country} · Tier {comp.tier} · {comp.cat}
            </div>
            <h1 className="h1 mt-1">{comp.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className={clsx("chip", comp.season === "2026/27" ? "chip-leaf" : "chip-gold")}>{comp.season} season</span>
              <span className="chip">{comp.teams} teams</span>
              <span className="chip">{comp.played} matches recorded</span>
              {comp.xg && <span className="chip chip-mint">xG available</span>}
              {comp.last && <span className="chip">last result {comp.last}</span>}
            </div>
          </div>
          <div className="grid min-w-[260px] flex-1 grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Goals / match" value={comp.stats.gpm ?? "—"} />
            <Stat label="Over 2.5" value={pct(comp.stats.o25, 0)} />
            <Stat label="BTTS" value={pct(comp.stats.btts, 0)} />
            <Stat label="Home wins" value={pct(comp.stats.hw, 0)} />
            <Stat label="Draws" value={pct(comp.stats.dr, 0)} />
            <Stat label="Away wins" value={pct(comp.stats.aw, 0)} />
          </div>
        </div>
        {comp.freshDays != null && comp.freshDays > 60 && (
          <div className="mt-3">
            <Note>
              The provider file for this competition has not delivered a result in {comp.freshDays} days, so ratings are built on
              the last completed season. Every fixture from it is flagged Low confidence rather than presented as current.
            </Note>
          </div>
        )}
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <section className="card overflow-hidden">
          <div className="border-b border-white/[0.06] px-4 py-3">
            <h2 className="text-[13.5px] font-semibold">Table — {comp.season}</h2>
            <p className="muted mt-0.5 text-[11px]">Points from the recorded matches in that season only.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="tbl min-w-[560px]">
              <thead>
                <tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th><th>Form</th></tr>
              </thead>
              <tbody>
                {teams.map((t) => (
                  <tr key={t.id}>
                    <td className="num text-white/40">{t.pos ?? "—"}</td>
                    <td>
                      <Link to={`/team/${t.id}`} className="flex items-center gap-2 hover:text-gold">
                        <Crest name={t.name} size={20} />
                        <span className="truncate">{t.name}</span>
                      </Link>
                    </td>
                    <td className="num">{t.mp}</td><td className="num">{t.w}</td><td className="num">{t.d}</td><td className="num">{t.l}</td>
                    <td className="num">{t.gf}</td><td className="num">{t.ga}</td>
                    <td className="num">{t.gf - t.ga > 0 ? `+${t.gf - t.ga}` : t.gf - t.ga}</td>
                    <td className="num font-semibold">{t.pts ?? "—"}</td>
                    <td><FormDots form={t.form} /></td>
                  </tr>
                ))}
                {!teams.length && <tr><td colSpan={11} className="py-8 text-center text-[12px] text-white/35">No table data held for this competition.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
              <div className="flex items-center gap-2"><CalendarClock size={14} className="text-gold" /><h2 className="text-[13.5px] font-semibold">Upcoming</h2></div>
              <span className="num muted text-[11px]">{fixtures.length}</span>
            </div>
            <div className="max-h-[420px] divide-y divide-white/[0.045] overflow-y-auto">
              {fixtures.map((f) => (
                <Link key={f.id} to={`/match/${f.id}`} className="block px-4 py-2.5 transition hover:bg-white/[0.03]">
                  <div className="flex items-center justify-between text-[10.5px] text-white/35">
                    <span className="num">{dayLabel(f.date)} · {f.time || "TBC"}</span>
                    <ConfBadge conf={f.conf} />
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="truncate">{f.home.name} <span className="muted">v</span> {f.away.name}</span>
                    {f.odds.best && <span className="num shrink-0 text-[11px] text-gold">{price(Math.max(...f.odds.best))}</span>}
                  </div>
                  {f.probs && <div className="mt-1.5"><ProbBar h={f.probs.h} d={f.probs.d} a={f.probs.a} height={3} /></div>}
                </Link>
              ))}
              {!fixtures.length && <div className="px-4 py-8 text-center text-[12px] text-white/35">No upcoming fixtures for this competition in the current file.</div>}
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
              <Flame size={14} className="text-gold" /><h2 className="text-[13.5px] font-semibold">Streaks in this league</h2>
            </div>
            <div className="divide-y divide-white/[0.045]">
              {streaks.map((s, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                  <Crest name={s.name} size={22} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px]">{s.name}</div>
                    <div className="muted truncate text-[10.5px]">{s.label} · {s.scope}</div>
                  </div>
                  <div className="num text-[14px] font-semibold text-gold">{s.len}</div>
                </div>
              ))}
              {!streaks.length && <div className="px-4 py-6 text-center text-[12px] text-white/35">No qualifying runs.</div>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
