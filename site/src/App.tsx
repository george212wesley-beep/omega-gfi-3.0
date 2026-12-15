import { Suspense, lazy, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { DataContext, loadDB, type DB } from "./lib/data";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Soonest = lazy(() => import("./pages/Soonest"));
const Streaks = lazy(() => import("./pages/Streaks"));
const Odds = lazy(() => import("./pages/Odds"));
const Match = lazy(() => import("./pages/Match"));
const Leagues = lazy(() => import("./pages/Leagues"));
const LeagueDetail = lazy(() => import("./pages/LeagueDetail"));
const Teams = lazy(() => import("./pages/Teams"));
const TeamDetail = lazy(() => import("./pages/TeamDetail"));
const Explorer = lazy(() => import("./pages/Explorer"));
const Scanner = lazy(() => import("./pages/Scanner"));
const Ticket = lazy(() => import("./pages/Ticket"));
const Scores = lazy(() => import("./pages/Scores"));
const Record = lazy(() => import("./pages/Record"));
const Watchlist = lazy(() => import("./pages/Watchlist"));
const Alerts = lazy(() => import("./pages/Alerts"));
const Method = lazy(() => import("./pages/Method"));
const DataConsole = lazy(() => import("./pages/DataConsole"));
const MatchCentre = lazy(() => import("./pages/MatchCentre"));

function Boot() {
  const [db, setDb] = useState<DB | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    loadDB().then(setDb).catch((e) => setErr(String(e?.message ?? e)));
  }, []);

  if (err) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="font-display text-4xl text-gold">Ω</div>
        <div className="text-[15px] font-medium">Couldn’t load the data snapshot</div>
        <div className="muted max-w-sm text-[12.5px]">{err}. If you are offline for the first time, the app needs one online load before it can cache itself.</div>
        <button className="btn btn-gold mt-2" onClick={() => location.reload()}>Retry</button>
      </div>
    );
  }

  if (!db) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="font-display text-5xl text-gold/90">Ω</div>
          <div className="muted text-[11px] uppercase tracking-[0.3em]">Loading intelligence</div>
          <div className="h-[3px] w-32 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-1/2 animate-[shimmer_1.2s_ease_infinite] bg-gold/70" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <DataContext.Provider value={db}>
      <Suspense fallback={<div className="min-h-screen" />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/soonest" element={<Soonest />} />
            <Route path="/streaks" element={<Streaks />} />
            <Route path="/odds" element={<Odds />} />
            <Route path="/match/:id" element={<Match />} />
            <Route path="/match-centre" element={<MatchCentre />} />
            <Route path="/leagues" element={<Leagues />} />
            <Route path="/league/:id" element={<LeagueDetail />} />
            <Route path="/teams" element={<Teams />} />
            <Route path="/team/:id" element={<TeamDetail />} />
            <Route path="/explorer" element={<Explorer />} />
            <Route path="/scanner" element={<Scanner />} />
            <Route path="/ticket" element={<Ticket />} />
            <Route path="/scores" element={<Scores />} />
            <Route path="/scores/:id" element={<Scores />} />
            <Route path="/record" element={<Record />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="/method" element={<Method />} />
            <Route path="/data" element={<DataConsole />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </DataContext.Provider>
  );
}

export default Boot;
