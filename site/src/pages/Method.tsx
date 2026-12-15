import { Link } from "react-router-dom";
import { Sigma } from "lucide-react";
import { useDB } from "../lib/data";
import { pct } from "../lib/format";
import { Note, SectionTitle, Stat } from "../components/ui";

export default function Method() {
  const db = useDB();
  const bt = db.backtest;

  return (
    <div className="fade-up space-y-4 px-3 sm:px-0">
      <header>
        <div className="eyebrow">Trust</div>
        <h1 className="h1 mt-1">Method</h1>
        <p className="muted mt-1.5 max-w-[78ch] text-[12.5px]">
          Exactly what the engine does, which numbers it uses, and where it is weak. If a claim on this site cannot be traced back
          to this page, treat it as decoration.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <section className="card pad">
            <SectionTitle title="1. The goal model" sub="Dixon-Coles adjusted Poisson, fitted per competition." />
            <p className="text-[12.5px] leading-relaxed text-white/70">
              Every competition is fitted separately. A club gets an attack rating and a defence rating, and each fixture’s expected
              goals are:
            </p>
            <pre className="mt-2 overflow-x-auto rounded-xl border border-white/[0.07] bg-black/40 p-3 text-[11.5px] leading-relaxed text-mint/90">
{`λ_home = exp(μ_league + attack_home + defence_away + home_advantage)
λ_away = exp(μ_league + attack_away + defence_home)`}
            </pre>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/70">
              Ratings are estimated by weighted fixed-point iteration over every recorded match, with an exponential time decay
              (half-life 160 days) so last spring’s form counts for less than last month’s. Ratings are centred on zero per league,
              which keeps “attack +0.30” comparable within that competition — not across divisions, except through the explicit
              carry-over noted on a fixture.
            </p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/70">
              A Dixon-Coles correction (ρ = −0.06) adjusts the 0-0, 1-0, 0-1 and 1-1 cells, which pure independent Poisson
              systematically misprices. The full score matrix is then summed into 1X2, totals, BTTS, team-goals and correct-score
              markets — so every market on the site comes from one coherent distribution.
            </p>
          </section>

          <section className="card pad">
            <SectionTitle title="2. Confidence" sub="What High / Medium / Low actually mean." />
            <div className="space-y-2 text-[12.5px] text-white/70">
              <p><span className="chip chip-leaf mr-1.5">High</span> both clubs played within 10 days of the snapshot date.</p>
              <p><span className="chip chip-gold mr-1.5">Medium</span> both clubs played within 45 days.</p>
              <p><span className="chip chip-rose mr-1.5">Low</span> older data, or a rating carried across divisions for a promoted club.</p>
            </div>
            <p className="muted mt-2.5 text-[11.5px] leading-relaxed">
              Confidence is a data-recency label, not a claim of accuracy. A High-confidence forecast can still be wrong — the track
              record shows how often it is.
            </p>
          </section>

          <section className="card pad">
            <SectionTitle title="3. Streaks" sub="Computed from stored matches, never from memory." />
            <p className="text-[12.5px] leading-relaxed text-white/70">
              For each club, matches are sorted chronologically inside its most recent recorded season. A run is the unbroken tail of
              that sequence satisfying the condition. If a match is missing from the dataset the run stops there — runs are never
              stitched across a gap or across a season boundary. Each streak row carries the exact matches in the run, the club’s
              historical hit rate over that season, and the date of the last match, so the claim is auditable in one click.
            </p>
          </section>

          <section className="card pad">
            <SectionTitle title="4. Odds and expected value" />
            <p className="text-[12.5px] leading-relaxed text-white/70">
              Prices are taken from the provider’s fixture file across several books. “Best available” is the highest price for each
              outcome, which no single book offers simultaneously. Expected value is{" "}
              <span className="num text-mint">model probability × price − 1</span>. Closing prices are used for the backtest, so the
              record is measured against the hardest number available, not a softer opening price.
            </p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/70">
              There is no live in-play feed and no movement indicator for upcoming matches — the “market drift” table only shows
              finished matches where both an opening and a closing price were captured.
            </p>
          </section>

          <section className="card pad">
            <SectionTitle title="5. What the engine does not do" />
            <ul className="space-y-1.5 text-[12.5px] leading-relaxed text-white/70">
              <li>• It does not use lineups, injuries, suspensions, travel, weather, referee tendencies or motivation.</li>
              <li>• It does not modify ratings after seeing a result, and no historical record is ever rewritten.</li>
              <li>• It does not invent fixtures for competitions the data provider does not cover — those are listed as unsupported.</li>
              <li>• It does not claim an edge it cannot demonstrate. The backtest is negative and published as-is.</li>
            </ul>
          </section>
        </div>

        <div className="space-y-3">
          <section className="card pad">
            <SectionTitle title="Model vs market" />
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Model Brier" value={bt.brier} tone="rose" hint="lower is better" />
              <Stat label="Market Brier" value={bt.brierMarket} hint="closing prices, de-margined" />
              <Stat label="Model log loss" value={bt.logLossModel ?? "—"} tone="rose" />
              <Stat label="Market log loss" value={bt.logLossMarket ?? "—"} />
            </div>
            <Note>
              The market wins on both. That is the finding, not a footnote: a rating-only model is a starting point for research, not
              a substitute for prices.
            </Note>
          </section>

          <section className="card pad">
            <SectionTitle title="Data pipeline" />
            <ol className="space-y-2 text-[12px] leading-relaxed text-white/60">
              <li><span className="num text-gold">01</span> Download the provider archives into a local cache.</li>
              <li><span className="num text-gold">02</span> Parse, validate and reject malformed rows (no silent repairs).</li>
              <li><span className="num text-gold">03</span> Fit ratings per competition with time decay.</li>
              <li><span className="num text-gold">04</span> Generate every market from the score matrix.</li>
              <li><span className="num text-gold">05</span> Walk-forward backtest, refitting only on prior data.</li>
              <li><span className="num text-gold">06</span> Emit JSON payloads with a hash for each source file.</li>
            </ol>
            <Link to="/data" className="btn mt-3 w-full"><Sigma size={13} /> Open the data console</Link>
          </section>

          <section className="card pad">
            <SectionTitle title="Reading the numbers" />
            <div className="space-y-1.5 text-[11.5px] leading-relaxed text-white/55">
              <p><span className="text-white/80">{pct(0.62)}</span> means the model thinks it happens about 62 times in 100 — not that it will happen.</p>
              <p><span className="text-white/80">Fair price</span> is 1 ÷ probability. If the offered price is shorter, the market disagrees with the model.</p>
              <p><span className="text-white/80">EV +8%</span> means the model and the price disagree by 8% — most of the time the price is right and the model is not.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
