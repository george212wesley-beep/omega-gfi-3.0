import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  Activity, BarChart3, Bell, Bookmark, CalendarClock, ChevronRight, Compass, Database,
  Download, Flame, Globe2, Hash, LayoutDashboard, ListChecks, Menu, Search, Shield, Sigma,
  Sparkles, Target, TrendingUp, Trophy, WifiOff, X,
} from "lucide-react";
import { useDB, type Comp, type Team } from "../lib/data";
import { ageShort } from "../lib/age";
import { Crest, Flag } from "./ui";

export const NAV = [
  { group: "Intelligence", items: [
    { to: "/", label: "Dashboard", icon: LayoutDashboard },
    { to: "/soonest", label: "Soonest", icon: CalendarClock },
    { to: "/streaks", label: "Longest Streaks", icon: Flame },
    { to: "/odds", label: "Best Odds", icon: TrendingUp },
    { to: "/scanner", label: "Smart Scanner", icon: Sparkles },
  ]},
  { group: "Analysis", items: [
    { to: "/explorer", label: "Match Explorer", icon: Compass },
    { to: "/leagues", label: "Leagues", icon: Trophy },
    { to: "/teams", label: "Teams", icon: Hash },
    { to: "/match-centre", label: "Match Centre", icon: Activity },
  ]},
  { group: "Tools", items: [
    { to: "/ticket", label: "Ticket Intelligence", icon: ListChecks },
    { to: "/scores", label: "Correct Score", icon: Target },
    { to: "/watchlist", label: "Watchlist", icon: Bookmark },
    { to: "/alerts", label: "Alerts", icon: Bell },
  ]},
  { group: "Trust", items: [
    { to: "/record", label: "Track Record", icon: BarChart3 },
    { to: "/method", label: "Method", icon: Sigma },
    { to: "/data", label: "Data Console", icon: Database },
  ]},
];

const TABS = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/soonest", label: "Soonest", icon: CalendarClock },
  { to: "/streaks", label: "Streaks", icon: Flame },
  { to: "/odds", label: "Odds", icon: TrendingUp },
];

function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-gold/30 bg-gradient-to-br from-gold/25 to-transparent text-gold shadow-glow">
        <span className="font-display text-[19px] leading-none">Ω</span>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-[13px] font-semibold tracking-wide">GLOBAL FOOTBALL</span>
          <span className="block text-[10px] uppercase tracking-[0.28em] text-white/35">Intelligence 3.0</span>
        </span>
      )}
    </Link>
  );
}

/* ---------------------------------------------------------------- palette */
function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const db = useDB();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const needle = q.trim().toLowerCase();
  const comps = useMemo<Comp[]>(
    () => (!needle ? [] : db.comps.filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(needle)).slice(0, 5)),
    [db.comps, needle],
  );
  const teams = useMemo<Team[]>(
    () => (!needle ? [] : db.teams.filter((t) => t.name.toLowerCase().includes(needle)).slice(0, 7)),
    [db.teams, needle],
  );
  const fixtures = useMemo(
    () => (!needle ? [] : db.fixtures.filter((f) =>
      `${f.home.name} ${f.away.name}`.toLowerCase().includes(needle)).slice(0, 6)),
    [db.fixtures, needle],
  );

  if (!open) return null;
  const go = (to: string) => { onClose(); nav(to); };

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/70 p-4 pt-[12vh] backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-ink-850 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2.5 border-b border-white/[0.07] px-4 py-3">
          <Search size={16} className="text-white/40" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search countries, leagues, clubs, fixtures…"
            className="w-full bg-transparent text-[14px] outline-none placeholder:text-white/30"
          />
          <button onClick={onClose} className="rounded-lg border border-white/10 p-1 text-white/40 hover:text-white"><X size={14} /></button>
        </div>
        <div className="max-h-[52vh] overflow-y-auto p-2">
          {!needle && (
            <div className="px-2 py-6 text-center text-[12.5px] text-white/35">
              Try “Liverpool”, “Bundesliga”, “Japan”, “Over 2.5”…
            </div>
          )}
          {comps.length > 0 && <Group label="Competitions">{
            comps.map((c) => (
              <button key={c.id} onClick={() => go(`/league/${c.id}`)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/[0.05]">
                <Flag cc={c.cc} country={c.country} />
                <span className="flex-1 text-[13px]">{c.name}<span className="muted ml-2 text-[11px]">{c.country}</span></span>
                <ChevronRight size={12} className="text-white/25" />
              </button>
            ))
          }</Group>}
          {teams.length > 0 && <Group label="Teams">{
            teams.map((t) => (
              <button key={t.id} onClick={() => go(`/team/${t.id}`)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/[0.05]">
                <Crest name={t.name} size={22} />
                <span className="flex-1 text-[13px]">{t.name}</span>
                <span className="muted text-[11px]">{db.index.comp.get(t.comp)?.name}</span>
              </button>
            ))
          }</Group>}
          {fixtures.length > 0 && <Group label="Fixtures">{
            fixtures.map((f) => (
              <button key={f.id} onClick={() => go(`/match/${f.id}`)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/[0.05]">
                <CalendarClock size={14} className="text-white/30" />
                <span className="flex-1 truncate text-[13px]">{f.home.name} <span className="muted">v</span> {f.away.name}</span>
                <span className="muted num text-[11px]">{f.date}</span>
              </button>
            ))
          }</Group>}
          {needle && !comps.length && !teams.length && !fixtures.length && (
            <div className="px-2 py-8 text-center text-[12.5px] text-white/35">Nothing in the connected dataset matches that.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <div className="eyebrow px-2 py-1.5">{label}</div>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------- shell */
export default function Layout() {
  const db = useDB();
  const [search, setSearch] = useState(false);
  const [more, setMore] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [installEvt, setInstallEvt] = useState<any>(null);
  const loc = useLocation();

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); }
    };
    window.addEventListener("keydown", onKey);
    const bip = (e: Event) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener("beforeinstallprompt", bip);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeinstallprompt", bip);
    };
  }, []);

  useEffect(() => { setMore(false); window.scrollTo({ top: 0 }); }, [loc.pathname]);

  const install = async () => {
    if (installEvt) { installEvt.prompt(); await installEvt.userChoice; setInstallEvt(null); }
    else alert("To install: open the browser menu and choose “Add to Home screen”.");
  };

  return (
    <div className="relative z-10 min-h-full">
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-3 px-3 sm:px-5">
          <button className="rounded-lg border border-white/10 p-2 lg:hidden" onClick={() => setMore(true)} aria-label="Menu">
            <Menu size={16} />
          </button>
          <Brand />
          <div className="ml-auto flex items-center gap-2">
            <span className="chip hidden sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-leaf live-dot" />
              {db.meta.competitions} comps · {db.meta.countries} countries
            </span>
            <button className="btn !px-2.5 !py-2" onClick={() => setSearch(true)} aria-label="Search">
              <Search size={15} />
              <span className="hidden text-[12px] text-white/40 sm:inline">⌘K</span>
            </button>
            <button className="btn !px-2.5 !py-2" onClick={install} aria-label="Install app">
              <Download size={15} />
            </button>
          </div>
        </div>
      </header>

      {offline && (
        <div className="flex items-center justify-center gap-2 border-b border-gold/20 bg-gold/[0.08] px-4 py-1.5 text-[11.5px] text-gold-soft">
          <WifiOff size={12} /> Offline — showing the last synced snapshot.
        </div>
      )}

      <div className="mx-auto flex max-w-[1500px] gap-6 px-0 sm:px-5">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-[214px] shrink-0 overflow-y-auto py-5 lg:block">
          {NAV.map((g) => (
            <div key={g.group} className="mb-5">
              <div className="eyebrow mb-1.5 px-2.5">{g.group}</div>
              <div className="space-y-0.5">
                {g.items.map((it) => (
                  <NavLink
                    key={it.to}
                    to={it.to}
                    end={it.to === "/"}
                    className={({ isActive }) => clsx(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[12.5px] transition",
                      isActive ? "bg-white/[0.07] font-medium text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white/85",
                    )}
                  >
                    <it.icon size={14.5} className="opacity-80" />
                    {it.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
          <div className="mt-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <div className="eyebrow">Snapshot</div>
            <div className="num mt-1 text-[12px]">{db.meta.snapshot}</div>
            <div className="muted mt-1 text-[10.5px] leading-snug">Built {ageShort(db.meta.builtAt)} · static, hash-verified payloads</div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 pb-safe pt-4 sm:pb-8">
          <Outlet />
          <footer className="mt-10 border-t border-white/[0.06] pt-4 text-[10.5px] leading-relaxed text-white/25">
            Ω Global Football Intelligence 3.0 — research tool, not a betting service. Probabilities are model estimates from
            recorded match data, not guarantees. No live odds feed is connected; prices come from the provider's published
            fixture file and every page shows its own data date.
          </footer>
        </main>
      </div>

      {/* mobile tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-ink-950/95 backdrop-blur-xl lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="grid grid-cols-5">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.to === "/"} className={({ isActive }) => clsx(
              "flex flex-col items-center gap-1 py-2.5 text-[10px]", isActive ? "text-gold" : "text-white/45",
            )}>
              <t.icon size={18} />
              {t.label}
            </NavLink>
          ))}
          <button onClick={() => setMore(true)} className="flex flex-col items-center gap-1 py-2.5 text-[10px]">
            <Globe2 size={18} />
            More
          </button>
        </div>
      </nav>

      {/* mobile sheet */}
      {more && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm lg:hidden" onClick={() => setMore(false)}>
          <div className="absolute bottom-0 left-0 right-0 max-h-[82vh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-ink-900 p-4 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />
            {NAV.map((g) => (
              <div key={g.group} className="mb-4">
                <div className="eyebrow mb-1.5">{g.group}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {g.items.map((it) => (
                    <Link key={it.to} to={it.to} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[12.5px]">
                      <it.icon size={15} className="text-white/50" />
                      {it.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-2 flex items-center gap-2 text-[11px] text-white/35">
              <Shield size={12} /> {db.meta.results.toLocaleString()} recorded results · {db.meta.fixtures} upcoming fixtures
            </div>
          </div>
        </div>
      )}

      <SearchPalette open={search} onClose={() => setSearch(false)} />
    </div>
  );
}
