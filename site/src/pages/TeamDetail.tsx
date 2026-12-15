import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Star } from "lucide-react";
import clsx from "clsx";
import { useDB, teamResults } from "../lib/data";
import { dayLabel, pct, price } from "../lib/format";
import { ConfBadge, Crest, Empty, Flag, FormDots, ProbBar, SectionTitle, Stat } from "../components/ui";
import { useWatchlist } from "../lib/store";

export default function TeamDetail() {
  const { id } = useParams();
  const db = useDB();
  const team = id ? db.index.team.get(id) : undefined;
  const { has, toggle } = useWatchlist();

  const results = useMemo(() => (id ? teamResults(db, id, 24) : []), [db, id]);
  const streaks = useMemo(() => (id ? db.streaks.filter((s) => s.team === id) : []), [db, id]);
  const fixtures = useMemo(
    () => (team ? db.fixtures.filter((f) => (f.home.id === team.id || f.away.id === team.id) && f.date >= db.meta.snapshot).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6) : []),
    [db, team],
  );
  const comp = team ? db.index.comp.get(team.comp) : undefined;

  if (!team || !comp) return <Empty title="Club not found" cta={<Link to="/teams" className="btn">All teams</Link>} />;

  const perMatch = (n: number) => (team.mp ? (n / team.mp).toFixed(2) : "—");
  const watched = has("teams", team.id);

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <Link to="/teams" className="inline-flex items-center gap-1.5 text-[12px] text-white/45 hover:text-gold"><ArrowLeft size={13} /> Teams</Link>

      <header className="card pad">
        <div className="flex flex-wrap items-center gap-4">
          <Crest name={team.name} size={56} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11.5px] text-white/45">
              <Flag cc={team.cc} country={team.country} />
              <Link to={`/league/${comp.id}`} className="hover:text-gold">{comp.name}</Link>
              <span>·</span><span>{comp.season}</span>
              {team.pos ? <><span>·</span><span>{team.pos}{team.pos === 1 ? "st" : team.pos === 2 ? "nd" : team.pos === 3 ? "rd" : "th"}</span></> : null}
            </div>
            <h1 className="h1 mt-1">{team.name}</h1>
            <div className="mt-2 flex items-center gap-3">
              <FormDots form={team.form} size="md" />
              <span className="muted text-[11.5px]">{team.w}W {team.d}D {team.l}L · {team.gf} scored, {team.ga} conceded</span>
            </div>
          </div>
          <button onClick={() => toggle("teams", team.id)} className={clsx("btn", watched && "!border-gold/40 !text-gold")}>
            <Star size={14} className={watched ? "fill-gold" : ""} /> {watched ? "Watching" : "Watch"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          <Stat label="Points" value={team.pts ?? "—"} hint={`${team.mp} played`} />
          <Stat label="Goals / match" value={perMatch(team.gf)} />
          <Stat label="Conceded / match" value={perMatch(team.ga)} />
          <Stat label="Attack" value={team.att != null ? (team.att > 0 ? `+${team.att.toFixed(2)}` : team.att.toFixed(2)) : "—"} hint="vs league average" />
          <Stat label="Defence" value={team.dfn != null ? team.dfn.toFixed(2) : "—"} hint="lower is tighter" />
          <Stat label="xG for / against" value={team.xgFor != null ? `${team.xgFor} / ${team.xgAg}` : "—"} hint={team.xgFor == null ? "no xG in feed" : "from recorded xG"} />
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="card overflow-hidden">
          <div className="border-b border-white/[0.06] px-4 py-3">
            <h2 className="text-[13.5px] font-semibold">Recent results</h2>
            <p className="muted mt-0.5 text-[11px]">Newest first, across the seasons held for this club.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="tbl min-w-[520px]">
              <thead><tr><th>Date</th><th>Opponent</th><th>Venue</th><th>Score</th><th>Result</th><th>1X2 prices</th></tr></thead>
              <tbody>
                {results.map((r, i) => {
                  const home = r.home?.id === team.id;
                  const opp = home ? r.away : r.home;
                  const gf = home ? r.hg : r.ag;
                  const ga = home ? r.ag : r.hg;
                  const res = gf > ga ? "W" : gf === ga ? "D" : "L";
                  return (
                    <tr key={i}>
                      <td className="num muted whitespace-nowrap">{r.date.slice(5)}</td>
                      <td className="max-w-[180px] truncate">{opp ? <Link to={`/team/${opp.id}`} className="hover:text-gold">{opp.name}</Link> : "—"}</td>
                      <td className="text-white/45">{home ? "H" : "A"}</td>
                      <td className="num">{gf}-{ga}</td>
                      <td><span className={clsx("inline-flex h-5 w-5 items-center justify-center rounded-[5px] border text-[10px] font-semibold", res === "W" ? "border-leaf/30 bg-leaf/15 text-leaf" : res === "D" ? "border-white/15 bg-white/10 text-white/60" : "border-rose/30 bg-rose/15 text-rose")}>{res}</span></td>
                      <td className="num muted text-[11px]">{r.odds[0] ? `${price(r.odds[0])}/${price(r.odds[1])}/${price(r.odds[2])}` : "—"}</td>
                    </tr>
                  );
                })}
                {!results.length && <tr><td colSpan={6} className="py-8 text-center text-[12px] text-white/35">No completed matches stored.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card overflow-hidden">
            <div className="border-b border-white/[0.06] px-4 py-3"><h2 className="text-[13.5px] font-semibold">Active streaks</h2></div>
            <div className="divide-y divide-white/[0.045]">
              {streaks.map((s, i) => (
                <div key={i} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px]">{s.label}</div>
                    <div className="muted text-[10.5px] capitalize">{s.scope === "all" ? "overall" : s.scope} · hits {pct(s.histPct, 0)} of {s.sample}</div>
                  </div>
                  <div className="num text-[15px] font-semibold text-gold">{s.len}</div>
                </div>
              ))}
              {!streaks.length && <div className="px-4 py-6 text-center text-[12px] text-white/35">No run of five or more right now.</div>}
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="border-b border-white/[0.06] px-4 py-3"><h2 className="text-[13.5px] font-semibold">Next fixtures</h2></div>
            <div className="divide-y divide-white/[0.045]">
              {fixtures.map((f) => (
                <Link key={f.id} to={`/match/${f.id}`} className="block px-4 py-2.5 transition hover:bg-white/[0.03]">
                  <div className="flex items-center justify-between text-[10.5px] text-white/35">
                    <span>{dayLabel(f.date)} · {f.time || "TBC"}</span>
                    <ConfBadge conf={f.conf} />
                  </div>
                  <div className="mt-1 truncate text-[12.5px]">{f.home.name} <span className="muted">v</span> {f.away.name}</div>
                  {f.probs && <div className="mt-1.5"><ProbBar h={f.probs.h} d={f.probs.d} a={f.probs.a} height={3} /></div>}
                </Link>
              ))}
              {!fixtures.length && <div className="px-4 py-6 text-center text-[12px] text-white/35">No upcoming fixture in the current file.</div>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
