import { useMemo, useState } from "react";
import { Database, FileCheck2, ShieldAlert } from "lucide-react";
import clsx from "clsx";
import { useDB } from "../lib/data";
import { ago, pct } from "../lib/format";
import { Ext, Flag, Note, SectionTitle, Stat } from "../components/ui";

export default function DataConsole() {
  const db = useDB();
  const [sort, setSort] = useState<"fresh" | "name" | "played">("fresh");

  const comps = useMemo(() => {
    const list = [...db.comps];
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "played") list.sort((a, b) => b.played - a.played);
    else list.sort((a, b) => (a.freshDays ?? 9e9) - (b.freshDays ?? 9e9));
    return list;
  }, [db.comps, sort]);

  const audit = db.meta.audit;

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Trust</div>
        <h1 className="h1 mt-1">Data Console</h1>
        <p className="muted mt-1.5 max-w-[78ch] text-[12.5px]">
          The provenance of every number on this site: which files were ingested, how many rows each contributed, their hashes, and
          the exact date each competition last received a result.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <Stat label="Snapshot" value={db.meta.snapshot} hint={`built ${ago(0)}`} />
        <Stat label="Competitions" value={db.meta.competitions} hint={`${db.meta.countries} countries`} />
        <Stat label="Results" value={db.meta.results.toLocaleString()} hint="rows retained" />
        <Stat label="Fixtures" value={db.meta.fixtures} hint={`${db.fixtures.filter((f) => f.odds.best).length} priced`} />
        <Stat label="Source files" value={audit.length} hint="hash-verified at build" />
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
          <div>
            <h2 className="text-[13.5px] font-semibold">Coverage by competition</h2>
            <p className="muted mt-0.5 text-[11px]">“Freshness” is days since the most recent result held for that competition.</p>
          </div>
          <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
            {([["fresh", "Freshness"], ["played", "Sample"], ["name", "A-Z"]] as [typeof sort, string][]).map(([k, l]) => (
              <button key={k} onClick={() => setSort(k)} className={clsx("rounded-[9px] px-2.5 py-1.5 text-[11px] transition", sort === k ? "bg-white/10 text-white" : "text-white/45")}>{l}</button>
            ))}
          </div>
        </div>
        <div className="max-h-[520px] overflow-auto">
          <table className="tbl min-w-[760px]">
            <thead>
              <tr>
                <th>Competition</th><th>Country</th><th>Season held</th><th>Teams</th><th>Matches</th>
                <th>Odds</th><th>xG</th><th>Upcoming</th><th>Last result</th><th>Freshness</th>
              </tr>
            </thead>
            <tbody>
              {comps.map((c) => (
                <tr key={c.id}>
                  <td className="max-w-[200px] truncate">{c.name}</td>
                  <td className="whitespace-nowrap text-white/50"><Flag cc={c.cc} country={c.country} /> {c.country}</td>
                  <td><span className={clsx("chip !px-2 !py-0.5", c.season === "2026/27" ? "chip-leaf" : "chip-gold")}>{c.season}</span></td>
                  <td className="num">{c.teams}</td>
                  <td className="num">{c.played}</td>
                  <td className="num">{c.odds}</td>
                  <td>{c.xg ? <span className="chip chip-mint !px-1.5 !py-0">yes</span> : <span className="muted text-[11px]">—</span>}</td>
                  <td className="num">{c.upcoming || "—"}</td>
                  <td className="num muted whitespace-nowrap">{c.last ?? "—"}</td>
                  <td className={clsx("num whitespace-nowrap", (c.freshDays ?? 999) > 90 ? "text-rose" : (c.freshDays ?? 999) > 45 ? "text-gold" : "text-leaf")}>
                    {c.freshDays == null ? "—" : `${c.freshDays}d`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
            <FileCheck2 size={14} className="text-mint" />
            <h2 className="text-[13.5px] font-semibold">Ingestion manifest</h2>
            <span className="num ml-auto text-[11px] text-white/30">{audit.length} files</span>
          </div>
          <div className="max-h-[400px] overflow-auto">
            <table className="tbl min-w-[480px]">
              <thead><tr><th>File</th><th>Rows used</th><th>SHA-256 (12)</th></tr></thead>
              <tbody>
                {audit.map((a, i) => (
                  <tr key={i}>
                    <td className="num max-w-[280px] truncate text-[11.5px] text-white/65">{a.file}</td>
                    <td className="num">{a.rows}</td>
                    <td className="num text-[11px] text-white/35">{a.sha}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-3">
          <section className="card pad">
            <SectionTitle title="Sources" />
            <div className="space-y-2.5">
              {db.meta.sources.map((s) => (
                <div key={s.name} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                  <div className="text-[12.5px] font-medium"><Ext href={s.url}>{s.name}</Ext></div>
                  <div className="muted mt-1 text-[11px] leading-relaxed">{s.what}</div>
                  <div className="mt-1 text-[10px] text-white/30">{s.license}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="card pad">
            <SectionTitle title="Known limitations" icon={<ShieldAlert size={14} className="text-rose" />} />
            <ul className="space-y-2 text-[11.5px] leading-relaxed text-white/60">
              {db.meta.limitations.map((l, i) => <li key={i} className="flex gap-2"><span className="text-rose/70">•</span><span>{l}</span></li>)}
            </ul>
          </section>

          <section className="card pad">
            <SectionTitle title="Engine" icon={<Database size={14} className="text-gold" />} />
            <p className="text-[11.5px] leading-relaxed text-white/60">{db.meta.engine}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg border border-white/[0.06] px-2 py-1.5"><div className="eyebrow">Built</div><div className="num mt-0.5">{db.meta.builtAt.replace("T", " ")}</div></div>
              <div className="rounded-lg border border-white/[0.06] px-2 py-1.5"><div className="eyebrow">Snapshot</div><div className="num mt-0.5">{db.meta.snapshot}</div></div>
            </div>
          </section>
        </div>
      </div>

      <Note>
        Nothing in this payload is generated at request time — the site ships a frozen, auditable snapshot and says so. If a
        competition is missing or stale, that is visible above rather than papered over.
      </Note>

      <p className="px-1 text-[10.5px] text-white/25">
        {pct(db.meta.coverage.withOdds / db.meta.competitions, 0)} of competitions carry bookmaker prices ·{" "}
        {pct(db.meta.coverage.withCurrentSeason / db.meta.competitions, 0)} have current-season results ·{" "}
        {db.meta.coverage.withUpcoming} have an upcoming fixture board.
      </p>
    </div>
  );
}
