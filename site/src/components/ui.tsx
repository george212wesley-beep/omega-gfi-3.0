import { Link } from "react-router-dom";
import clsx from "clsx";
import { AlertTriangle, ArrowUpRight, ChevronRight, Inbox, TrendingDown, TrendingUp } from "lucide-react";
import { flag, type Fixture, type Probs } from "../lib/data";
import { formTone, hashColor, initials, pct, price, signedPct } from "../lib/format";

/* ------------------------------------------------------------------ crest */
export function Crest({ name, size = 28, muted }: { name: string; size?: number; muted?: boolean }) {
  const bg = muted ? "#2a2f3d" : hashColor(name);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase tracking-tight text-white/90"
      style={{
        width: size, height: size, fontSize: size * 0.36,
        background: `linear-gradient(150deg, ${bg}, rgba(0,0,0,0.55))`,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 6px rgba(0,0,0,0.4)",
        border: "1px solid rgba(255,255,255,0.12)",
      }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function Flag({ cc, country, className }: { cc: string; country?: string; className?: string }) {
  return (
    <span className={clsx("inline-block leading-none", className)} title={country} aria-label={country}>
      {country === "Scotland" ? "🏴󠁧󠁢󠁳󠁣󠁴󠁿" : flag(cc)}
    </span>
  );
}

/* ------------------------------------------------------------------- form */
export function FormDots({ form, size = "sm" }: { form: string; size?: "sm" | "md" }) {
  if (!form) return <span className="muted text-[11px]">—</span>;
  return (
    <span className="inline-flex gap-1">
      {[...form].map((r, i) => (
        <span
          key={i}
          className={clsx(
            "inline-flex items-center justify-center rounded-[5px] border font-semibold",
            formTone(r),
            size === "sm" ? "h-4 w-4 text-[9px]" : "h-5 w-5 text-[10px]",
          )}
        >
          {r}
        </span>
      ))}
    </span>
  );
}

/* -------------------------------------------------------------- confidence */
export function ConfBadge({ conf }: { conf: string }) {
  const tone =
    conf === "High" ? "chip-leaf"
      : conf === "Medium" ? "chip-gold"
        : conf === "Low" ? "chip-rose" : "chip";
  return <span className={clsx("chip", tone)}>{conf}</span>;
}

/* ----------------------------------------------------------------- prob bar */
export function ProbBar({ h, d, a, height = 6 }: { h: number; d: number; a: number; height?: number }) {
  return (
    <div className="pbar" style={{ height }}>
      <span style={{ width: `${h * 100}%`, background: "linear-gradient(90deg,#e9bd63,#f3d89a)" }} />
      <span style={{ width: `${d * 100}%`, background: "rgba(255,255,255,0.28)" }} />
      <span style={{ width: `${a * 100}%`, background: "linear-gradient(90deg,#57d3c1,#8be6d8)" }} />
    </div>
  );
}

export function ThreeWay({ p, market }: { p: Probs; market?: number[] | null }) {
  const items = [
    { k: "Home", v: p.h, price: market?.[0] },
    { k: "Draw", v: p.d, price: market?.[1] },
    { k: "Away", v: p.a, price: market?.[2] },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((i) => (
        <div key={i.k} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
          <div className="eyebrow">{i.k}</div>
          <div className="num mt-0.5 text-[15px] font-semibold">{pct(i.v)}</div>
          {i.price ? (
            <div className="num muted mt-0.5 text-[11px]">
              {price(i.price)} · fair {price(1 / i.v)}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ section */
export function SectionTitle({
  title, sub, action, icon,
}: { title: string; sub?: string; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="h2">{title}</h2>
        </div>
        {sub ? <p className="muted mt-1 text-[12.5px] leading-relaxed">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------- empty */
export function Empty({
  title, body, icon, cta,
}: { title: string; body?: string; icon?: React.ReactNode; cta?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-white/40">
        {icon ?? <Inbox size={20} />}
      </div>
      <div>
        <div className="text-[14px] font-medium">{title}</div>
        {body ? <div className="muted mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed">{body}</div> : null}
      </div>
      {cta}
    </div>
  );
}

/* ------------------------------------------------------------------ stats */
export function Stat({
  label, value, hint, tone,
}: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "gold" | "mint" | "rose" | "leaf" }) {
  const color = tone === "gold" ? "text-gold" : tone === "mint" ? "text-mint" : tone === "rose" ? "text-rose" : tone === "leaf" ? "text-leaf" : "";
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
      <div className="eyebrow">{label}</div>
      <div className={clsx("num mt-1 text-[19px] font-semibold leading-none", color)}>{value}</div>
      {hint ? <div className="muted mt-1.5 text-[11px] leading-snug">{hint}</div> : null}
    </div>
  );
}

export function Delta({ v, suffix = "%" }: { v: number | null | undefined; suffix?: string }) {
  if (v == null) return <span className="muted">—</span>;
  const up = v > 0;
  return (
    <span className={clsx("num inline-flex items-center gap-0.5 text-[12px] font-medium", up ? "text-leaf" : v < 0 ? "text-rose" : "muted")}>
      {up ? <TrendingUp size={12} /> : v < 0 ? <TrendingDown size={12} /> : null}
      {signedPct(v)}
      {suffix && suffix !== "%" ? suffix : ""}
    </span>
  );
}

export function Note({ children, tone = "gold" }: { children: React.ReactNode; tone?: "gold" | "rose" }) {
  return (
    <div className={clsx(
      "flex gap-2.5 rounded-xl border px-3.5 py-3 text-[12px] leading-relaxed",
      tone === "gold" ? "border-gold/25 bg-gold/[0.06] text-gold-soft" : "border-rose/25 bg-rose/[0.06] text-rose",
    )}>
      <AlertTriangle size={15} className="mt-0.5 shrink-0 opacity-80" />
      <div>{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ links */
export function More({ to, label = "View all" }: { to: string; label?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-[12px] font-medium text-white/55 transition hover:text-gold">
      {label}
      <ChevronRight size={13} />
    </Link>
  );
}

export function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-gold/90 hover:text-gold">
      {children}
      <ArrowUpRight size={13} />
    </a>
  );
}

/* ------------------------------------------------------------------ fixture row (shared) */
export function FixtureRow({ f, compName, cc, country }: { f: Fixture; compName: string; cc: string; country: string }) {
  return (
    <Link
      to={`/match/${f.id}`}
      className="group grid grid-cols-[1fr_auto] items-center gap-3 px-3.5 py-3 transition hover:bg-white/[0.03]"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.14em] text-white/35">
          <Flag cc={cc} country={country} />
          <span className="truncate">{compName}</span>
          <span>·</span>
          <span className="num">{f.time || "TBC"}</span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-[13.5px] font-medium">
          <span className="truncate">{f.home.name}</span>
          <span className="muted text-[11px]">v</span>
          <span className="truncate">{f.away.name}</span>
        </div>
        {f.probs ? <div className="mt-1.5 max-w-[260px]"><ProbBar h={f.probs.h} d={f.probs.d} a={f.probs.a} height={4} /></div> : <div className="muted mt-1 text-[11px]">No model coverage</div>}
      </div>
      <div className="text-right">
        {f.probs ? (
          <div className="num text-[13px] font-semibold">{pct(Math.max(f.probs.h, f.probs.d, f.probs.a), 0)}</div>
        ) : null}
        <div className="muted text-[10.5px]">{f.probs ? (f.probs.h >= f.probs.a && f.probs.h >= f.probs.d ? "Home" : f.probs.a >= f.probs.d ? "Away" : "Draw") : "—"}</div>
        {f.odds.best ? <div className="num mt-1 text-[11px] text-gold/80">{price(Math.max(...f.odds.best))}</div> : null}
      </div>
    </Link>
  );
}
