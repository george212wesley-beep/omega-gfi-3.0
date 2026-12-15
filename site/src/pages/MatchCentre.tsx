import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, Radio } from "lucide-react";
import clsx from "clsx";
import { useDB, decodeDate } from "../lib/data";
import { dayLabel, pct, price } from "../lib/format";
import { ConfBadge, Crest, Flag, Note, ProbBar, SectionTitle } from "../components/ui";

export default function MatchCentre() {
  const db = useDB();
  const [tab, setTab] = useState<"next" | "latest">("next");

  const next = useMemo(
    () => db.fixtures.filter((f) => f.date >= db.meta.snapshot).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 30),
    [db],
  );

  const latest = useMemo(() => {
    const out = [];
    for (let i = db.results.length - 1; i >= 0 && out.length < 30; i--) {
      const r = db.results[i];
      out.push({ date: decodeDate(r[1]), comp: db.comps[r[0]], home: db.teams[r[2]], away: db.teams[r[3]], hg: r[4], ag: r[5], odds: [r[6], r[7], r[8]] });
    }
    return out;
  }, [db]);

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Analysis</div>
          <h1 className="h1 mt-1">Match Centre</h1>
          <p className="muted mt-1.5 max-w-[74ch] text-[12.5px]">
            A single desk for what is next and what just happened, with the model and price context attached to each match.
          </p>
        </div>
        <span className="chip"><Radio size={11} /> Live scores need a licensed feed</span>
      </header>

      <Note>
        There is no live score or in-play price feed connected. “Latest” below means the most recent completed matches in the stored
        dataset — the timestamp column tells you how recent that really is.
      </Note>

      <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5 w-fit">
        {([["next", "Upcoming"], ["latest", "Latest results"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={clsx("rounded-[9px] px-3 py-1.5 text-[11.5px] transition", tab === k ? "bg-white/10 text-white" : "text-white/50")}>{l}</button>
        ))}
      </div>

      {tab === "next" && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {next.map((f) => {
            const c = db.index.comp.get(f.comp)!;
            return (
              <Link key={f.id} to={`/match/${f.id}`} className="card card-hover pad">
                <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.13em] text-white/35">
                  <span className="flex items-center gap-1.5 truncate"><Flag cc={c.cc} country={c.country} /> {c.name}</span>
                  <span className="num shrink-0">{dayLabel(f.date)}</span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <Crest name={f.home.name} size={24} />
                  <span className="min-w-0 flex-1 truncate text-[13px]">{f.home.name}</span>
                  <span className="num text-[11px] text-white/45">{f.probs ? pct(f.probs.h, 0) : "—"}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <Crest name={f.away.name} size={24} />
                  <span className="min-w-0 flex-1 truncate text-[13px]">{f.away.name}</span>
                  <span className="num text-[11px] text-white/45">{f.probs ? pct(f.probs.a, 0) : "—"}</span>
                </div>
                {f.probs && <div className="mt-2.5"><ProbBar h={f.probs.h} d={f.probs.d} a={f.probs.a} height={4} /></div>}
                <div className="mt-2 flex items-center justify-between">
                  <ConfBadge conf={f.conf} />
                  {f.odds.best && <span className="num text-[11px] text-gold">{f.odds.best.map((x) => price(x)).join(" · ")}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {tab === "latest" && (
        <section className="card overflow-hidden">
          <div className="border-b border-white/[0.06] px-4 py-3">
            <SectionTitle title="Most recent completed matches" icon={<Activity size={14} className="text-mint" />} />
          </div>
          <div className="divide-y divide-white/[0.045]">
            {latest.map((r, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-white/30">
                    <Flag cc={r.comp.cc} country={r.comp.country} /> {r.comp.name} <span className="num">· {r.date}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[12.5px]">
                    <Link to={`/team/${r.home.id}`} className="hover:text-gold">{r.home.name}</Link>
                    <span className="muted"> v </span>
                    <Link to={`/team/${r.away.id}`} className="hover:text-gold">{r.away.name}</Link>
                  </div>
                </div>
                <div className="text-right">
                  <div className="num text-[14px] font-semibold">{r.hg}-{r.ag}</div>
                  <div className="num muted text-[10px]">{r.odds[0] ? r.odds.map((o) => price(o)).join("/") : ""}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
