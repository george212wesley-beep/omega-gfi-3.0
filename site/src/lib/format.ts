export const pct = (v: number | null | undefined, digits = 1) =>
  v == null ? "—" : `${(v * 100).toFixed(digits)}%`;

export const pct0 = (v: number | null | undefined) => (v == null ? "—" : `${Math.round(v * 100)}%`);

export const money = (v: number | null | undefined, digits = 2) =>
  v == null ? "—" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}u`;

export const signedPct = (v: number | null | undefined) =>
  v == null ? "—" : `${v > 0 ? "+" : ""}${(v * 100).toFixed(1)}%`;

export const price = (v: number | null | undefined) => (v == null ? "—" : v.toFixed(2));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const TODAY = new Date("2026-12-14T00:00:00Z");

function d(iso: string) {
  return new Date(`${iso}T12:00:00Z`);
}

export function shortDate(iso: string) {
  const x = d(iso);
  return `${DAYS[x.getUTCDay()]} ${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`;
}

export function dayLabel(iso: string) {
  const x = d(iso);
  const diff = Math.round((x.getTime() - TODAY.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return DAYS[x.getUTCDay()];
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`;
}

export function fullDate(iso: string) {
  const x = d(iso);
  return `${DAYS[x.getUTCDay()]} ${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
}

export function ago(days: number | null | undefined) {
  if (days == null) return "unknown";
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const m = Math.round(days / 30);
  return m <= 1 ? "1 month ago" : `${m} months ago`;
}

export const formTone = (r: string) =>
  r === "W" ? "bg-leaf/15 text-leaf border-leaf/30"
    : r === "D" ? "bg-white/10 text-white/60 border-white/15"
      : "bg-rose/15 text-rose border-rose/30";

export function hashColor(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return `hsl(${h}, 52%, 46%)`;
}

export function initials(name: string) {
  const parts = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
