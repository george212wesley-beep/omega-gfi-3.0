import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Target } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { dayLabel, pct } from "../lib/format";
import { scoreMatrix, topScores } from "../lib/model";
import { Empty, ProbBar, SectionTitle } from "../components/ui";

export default function Scores() {
  const { id } = useParams();
  const db = useDB();
  const f = id ? db.fixtures.find((x) => x.id === id) : undefined;

  const list = useMemo(
    () => db.fixtures.filter((x) => x.probs && x.date >= db.meta.snapshot).slice(0, 24),
    [db],
  );

  const matrix = useMemo(() => (f?.probs ? scoreMatrix(f.probs.lh, f.probs.la, 7) : null), [f]);

  if (!f) {
    return (
      <div className="fade-up space-y-4 px-3 sm:px-0">
        <header>
          <div className="eyebrow">Tools</div>
          <h1 className="h1 mt-1">Correct Score Intelligence</h1>
          <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
            A full scoreline distribution per fixture — not a predicted score. Pick a fixture to open its matrix.
          </p>
        </header>
        <div className="card overflow-hidden">
          <div className="divide-y divide-white/[0.045]">
            {list.map((x) => (
              <Link key={x.id} to={`/scores/${x.id}`} className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-white/[0.03]">
                <div className="min-w-0">
                  <div className="muted text-[10.5px] uppercase tracking-[0.12em]">{db.index.comp.get(x.comp)?.name} · {dayLabel(x.date)}</div>
                  <div className="truncate text-[13px]">{x.home.name} <span className="muted">v</span> {x.away.name}</div>
                </div>
                <div className="w-[120px] shrink-0"><ProbBar h={x.probs!.h} d={x.probs!.d} a={x.probs!.a} height={4} /></div>
              </Link>
            ))}
            {!list.length && <div className="py-12"><Empty title="No fixtures available" icon={<Target size={18} />} /></div>}
          </div>
        </div>
      </div>
    );
  }

  const c = db.index.comp.get(f.comp)!;
  const top = topScores(matrix!, 10);
  const grid = matrix!;

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <Link to="/scores" className="text-[12px] text-white/45 hover:text-gold">← All fixtures</Link>
      <header className="card pad">
        <div className="eyebrow">{c.name} · {dayLabel(f.date)}</div>
        <h1 className="h1 mt-1">{f.home.name} <span className="muted text-[16px]">v</span> {f.away.name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-white/50">
          <span>Expected goals: <span className="num text-white/80">{f.probs!.lh} — {f.probs!.la}</span></span>
          <span>Total xG <span className="num text-white/80">{f.probs!.xg}</span></span>
          <span className="chip">{f.conf} confidence</span>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="card pad">
          <SectionTitle title="Scoreline probability matrix" sub="Rows are home goals, columns away goals. Values are percentages." />
          <div className="overflow-x-auto">
            <table className="min-w-[420px] border-collapse text-center">
              <thead>
                <tr>
                  <th className="w-12" />
                  {grid[0].map((_, j) => <th key={j} className="num px-1 py-1 text-[11px] text-white/40">{j}</th>)}
                </tr>
              </thead>
              <tbody>
                {grid.map((row, i) => (
                  <tr key={i}>
                    <td className="num px-1 py-1 text-[11px] text-white/40">{i}</td>
                    {row.map((p, j) => {
                      const max = Math.max(...grid.flat());
                      const alpha = Math.pow(p / max, 0.6);
                      return (
                        <td key={j} className="p-0.5">
                          <div
                            className={clsx("flex h-9 min-w-[42px] items-center justify-center rounded-md border text-[10.5px]", i === j ? "border-white/20" : "border-white/[0.06]")}
                            style={{ background: `rgba(233,189,99,${0.06 + alpha * 0.5})`, color: alpha > 0.55 ? "#120f08" : "rgba(255,255,255,0.75)" }}
                            title={`${i}-${j}: ${pct(p, 2)}`}
                          >
                            {p >= 0.005 ? (p * 100).toFixed(1) : "·"}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted mt-3 text-[10.5px] leading-relaxed">
            Dixon-Coles low-score correction applied. Cells beyond seven goals are truncated but included in all market totals.
          </p>
        </section>

        <section className="card pad">
          <SectionTitle title="Most likely scorelines" sub="Individual probabilities — the top score is typically well under 15%." />
          <div className="space-y-1.5">
            {top.map(([h, a, p]) => (
              <div key={`${h}-${a}`} className="flex items-center gap-3">
                <span className="num w-10 text-[13px] font-medium">{h}-{a}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-gold/70" style={{ width: `${(p / top[0][2]) * 100}%` }} />
                </div>
                <span className="num w-12 text-right text-[11.5px] text-white/60">{pct(p, 1)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[["Home win", f.probs!.h], ["Draw", f.probs!.d], ["Away win", f.probs!.a], ["Over 2.5", f.probs!.o25]].map(([l, v]) => (
              <div key={String(l)} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <div className="eyebrow">{l}</div>
                <div className="num mt-0.5 text-[14px]">{pct(Number(v), 1)}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
