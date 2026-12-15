import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, CloudOff, Info, Timer, UserRound } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { fullDate, pct, price, signedPct } from "../lib/format";
import { scoreMatrix, topScores } from "../lib/model";
import { ConfBadge, Crest, Empty, Flag, FormDots, Note, ProbBar, SectionTitle, ThreeWay } from "../components/ui";

export default function Match() {
  const { id } = useParams();
  const db = useDB();
  const f = db.fixtures.find((x) => x.id === id);

  const detail = useMemo(() => {
    if (!f || !f.probs) return null;
    const m = scoreMatrix(f.probs.lh, f.probs.la);
    return { m, scores: topScores(m, 8) };
  }, [f]);

  if (!f) return <Empty title="Fixture not found" body="It may sit outside this snapshot." cta={<Link to="/soonest" className="btn">Back to Soonest</Link>} />;
  const c = db.index.comp.get(f.comp)!;
  const home = db.index.team.get(f.home.id ?? "");
  const away = db.index.team.get(f.away.id ?? "");
  const p = f.probs;

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <Link to="/soonest" className="inline-flex items-center gap-1.5 text-[12px] text-white/45 hover:text-gold"><ArrowLeft size={13} /> Soonest board</Link>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5 text-[11px] text-white/45">
          <Flag cc={c.cc} country={c.country} />
          <Link to={`/league/${c.id}`} className="hover:text-gold">{c.name}</Link>
          <span>·</span><span>{c.country}</span>
          {f.src === "schedule" && <span className="chip !px-2 !py-0.5 !text-[10px]">schedule · no price</span>}
          <span className={f.src === "schedule" ? "ml-auto flex items-center gap-1.5" : "ml-auto flex items-center gap-1.5"}><CalendarClock size={12} /> {fullDate(f.date)} · {f.time || "TBC"}</span>
        </div>

        <div className="pad">
          <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
            <div className="flex items-center gap-3">
              <Crest name={f.home.name} size={44} />
              <div className="min-w-0">
                <Link to={home ? `/team/${home.id}` : "#"} className="block truncate text-[16px] font-semibold hover:text-gold">{f.home.name}</Link>
                <div className="mt-1 flex items-center gap-2"><FormDots form={f.form.h} /><span className="muted text-[10.5px]">{home?.pos ? `${home.pos}${home.pos === 1 ? "st" : home.pos === 2 ? "nd" : home.pos === 3 ? "rd" : "th"} in league` : "no table data"}</span></div>
              </div>
            </div>

            <div className="text-center">
              <div className="eyebrow">Model forecast</div>
              <div className="num mt-1 text-[22px] font-semibold">
                {pct(p!.h, 0)} <span className="text-white/25">·</span> {pct(p!.d, 0)} <span className="text-white/25">·</span> {pct(p!.a, 0)}
              </div>
              <div className="mt-2 w-[190px]"><ProbBar h={p!.h} d={p!.d} a={p!.a} /></div>
              <div className="mt-2 flex items-center justify-center gap-2"><ConfBadge conf={f.conf} /><span className="muted text-[10.5px]">xG {p!.xg}</span></div>
            </div>

            <div className="flex items-center justify-end gap-3 text-right">
              <div className="min-w-0">
                <Link to={away ? `/team/${away.id}` : "#"} className="block truncate text-[16px] font-semibold hover:text-gold">{f.away.name}</Link>
                <div className="mt-1 flex items-center justify-end gap-2"><span className="muted text-[10.5px]">{away?.pos ? `${away.pos}${away.pos === 1 ? "st" : away.pos === 2 ? "nd" : away.pos === 3 ? "rd" : "th"} in league` : "no table data"}</span><FormDots form={f.form.a} /></div>
              </div>
              <Crest name={f.away.name} size={44} />
            </div>
          </div>
        </div>
      </section>

      {f.src === "schedule" && (
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-white/50">
          This fixture comes from the open full-season schedule, so the date is confirmed but no bookmaker price is carried for it.
          Probabilities still come from the same fitted ratings.
        </div>
      )}

      {!p && (
        <Note tone="rose">
          This fixture is real and carries bookmaker prices, but neither club has enough recorded history in the connected data for
          a model forecast. It is shown as “no coverage” rather than filled with a guess.
        </Note>
      )}

      {p && (
        <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-4">
            <section className="card pad">
              <SectionTitle title="Match odds" sub="Model probability next to the best available price and its fair price." />
              <ThreeWay p={p} market={f.odds.best} />
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {(["h", "d", "a"] as const).map((k, i) => {
                  const e = f.odds.edge?.[k];
                  return (
                    <div key={k} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2 py-2">
                      <div className="eyebrow">EV {["1", "X", "2"][i]}</div>
                      <div className={clsx("num mt-0.5 text-[13px] font-semibold", (e ?? 0) > 0 ? "text-leaf" : "text-rose")}>{e == null ? "—" : signedPct(e)}</div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card pad">
              <SectionTitle title="Goals & both teams to score" />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {([["o05", "Over 0.5", p.o05], ["o15", "Over 1.5", p.o15], ["o25", "Over 2.5", p.o25], ["o35", "Over 3.5", p.o35],
                   ["u25", "Under 2.5", p.u25], ["u35", "Under 3.5", p.u35], ["u45", "Under 4.5", p.u45], ["btts", "BTTS Yes", p.btts]] as const).map(([k, label, v]) => (
                  <div key={k} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
                    <div className="eyebrow !text-[9.5px]">{label}</div>
                    <div className="num mt-0.5 text-[14px] font-semibold">{pct(v, 1)}</div>
                    <div className="muted num text-[10px]">fair {price(1 / v)}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                  <div className="eyebrow">{f.home.name} to score</div>
                  <div className="num mt-0.5 text-[14px]">{pct(p.hg1p, 1)}</div>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                  <div className="eyebrow">{f.away.name} to score</div>
                  <div className="num mt-0.5 text-[14px]">{pct(p.ag1p, 1)}</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {([["dc1x", "1X", p.dc1x], ["dc12", "12", p.dc12], ["dcx2", "X2", p.dcx2]] as const).map(([k, l, v]) => (
                  <div key={k} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-center">
                    <div className="eyebrow !text-[9.5px]">Double chance {l}</div>
                    <div className="num mt-0.5 text-[13px]">{pct(v, 1)}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card pad">
              <SectionTitle title="Correct score distribution" sub="Top eight scorelines from the full Poisson matrix — a distribution, never a predicted result." />
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {detail!.scores.map(([h, a, pr]) => (
                  <div key={`${h}-${a}`} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2 py-2 text-center">
                    <div className="num text-[13px] font-semibold">{h}-{a}</div>
                    <div className="num muted text-[10px]">{pct(pr, 1)}</div>
                    <div className="mt-1 h-0.5 rounded-full bg-gold/40" style={{ width: `${Math.min(100, (pr / detail!.scores[0][2]) * 100)}%`, marginInline: "auto" }} />
                  </div>
                ))}
              </div>
              <Link to={`/scores/${f.id}`} className="btn mt-3 w-full">Open full score matrix</Link>
            </section>
          </div>

          <div className="space-y-4">
            <section className="card pad">
              <SectionTitle title="Prices across books" sub={f.odds.best ? `Best available ${f.odds.best.map((x) => price(x)).join(" / ")} · spread ${f.odds.spread?.toFixed(2)}` : "No prices carried for this fixture."} />
              {Object.keys(f.odds.books).length ? (
                <div className="overflow-x-auto">
                  <table className="tbl">
                    <thead><tr><th>Book</th><th>Home</th><th>Draw</th><th>Away</th><th>Margin</th></tr></thead>
                    <tbody>
                      {Object.entries(f.odds.books).map(([n, o]) => (
                        <tr key={n}>
                          <td>{n}</td>
                          {o.map((x, i) => <td key={i} className={clsx("num", x === f.odds.best?.[i] && "font-medium text-gold")}>{price(x)}</td>)}
                          <td className="num muted">{pct(o.reduce((s, x) => s + 1 / x, 0) - 1, 1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="muted text-[12px]">Only aggregate prices are available.</div>}
            </section>

            <section className="card pad">
              <SectionTitle title="Context" />
              <div className="space-y-2 text-[12px]">
                <Row icon={<CalendarClock size={13} />} label="Last match — home" value={home?.lastPlayed ? `${home.lastPlayed} (${f.rest.h}d ago)` : "—"} />
                <Row icon={<CalendarClock size={13} />} label="Last match — away" value={away?.lastPlayed ? `${away.lastPlayed} (${f.rest.a}d ago)` : "—"} />
                <Row icon={<Timer size={13} />} label="Head to head" value={f.h2h.n ? `${f.h2h.n} meetings · ${f.h2h.hw}-${f.h2h.d}-${f.h2h.aw}` : "none in dataset"} />
                <Row icon={<UserRound size={13} />} label="Referee" value={f.referee || "not published"} />
                <Row icon={<Info size={13} />} label="Model inputs" value={`attack/defence from ${home?.n ?? "—"}/${away?.n ?? "—"} weighted matches`} />
              </div>
              {f.carried && (
                <div className="mt-3 rounded-xl border border-gold/20 bg-gold/[0.06] px-3 py-2 text-[11px] leading-relaxed text-gold-soft">
                  One club has no current-division history, so its rating is carried over from its last division. Confidence is
                  downgraded for this fixture.
                </div>
              )}
            </section>

            <section className="card pad">
              <SectionTitle title="Recent form" />
              <div className="space-y-2.5">
                {[{ t: home, name: f.home.name, form: f.form.h }, { t: away, name: f.away.name, form: f.form.a }].map((x) => (
                  <div key={x.name}>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-white/70">{x.name}</span>
                      <FormDots form={x.form} size="md" />
                    </div>
                    <div className="mt-1 space-y-1">
                      {(x.t?.last5 ?? []).slice().reverse().map((m, i) => (
                        <div key={i} className="flex items-center gap-2 text-[11px] text-white/45">
                          <span className="num w-12">{m[0].slice(5)}</span>
                          <span className="w-4 text-white/30">{m[2]}</span>
                          <span className="flex-1 truncate">{m[1]}</span>
                          <span className="num text-white/70">{m[3]}</span>
                        </div>
                      ))}
                      {!x.t?.last5.length && <div className="muted text-[11px]">No completed matches in the dataset.</div>}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card pad">
              <SectionTitle title="Not available" sub="Honest gaps in the connected feed." />
              <div className="flex flex-wrap gap-1.5">
                {["Confirmed lineups", "Injuries / suspensions", "Weather", "Referee history", "Live in-play prices", "Travel / congestion"].map((x) => (
                  <span key={x} className="chip !text-white/40"><CloudOff size={10} /> {x}</span>
                ))}
              </div>
              <p className="muted mt-2.5 text-[11px] leading-relaxed">
                These need a licensed team-news provider. Nothing on this page estimates them, which is why the model confidence is
                capped below “High” whenever the underlying match data is old.
              </p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-white/[0.04] pb-1.5 last:border-0">
      <span className="text-white/30">{icon}</span>
      <span className="text-white/45">{label}</span>
      <span className="num ml-auto text-right text-white/75">{value}</span>
    </div>
  );
}
