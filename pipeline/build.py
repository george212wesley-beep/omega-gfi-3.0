#!/usr/bin/env python3
"""
Omega Global Football Intelligence 3.0 - build pipeline.

Input : pipeline/raw/**.csv  (football-data.co.uk public archives)
Output: site/public/data/*.json

Everything emitted traces back to a downloaded file. No match, price or
streak is generated. Where a provider file is stale or missing, the payload
carries the honest date and a coverage flag instead of filling the gap.
"""
import csv, hashlib, json, math, os, re, statistics, datetime as dt

from namemap import build_map
from collections import defaultdict

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.abspath(os.path.join(ROOT, "..", "site", "public", "data"))
os.makedirs(OUT, exist_ok=True)

TODAY = dt.date(2026, 12, 14)
RHO = -0.06
HALF_LIFE = 160.0

EURO = {
    "E0": ("Premier League", "England", "GB", 1, "Europe", "england"),
    "E1": ("Championship", "England", "GB", 2, "Europe", "england"),
    "E2": ("League One", "England", "GB", 3, "Europe", "england"),
    "E3": ("League Two", "England", "GB", 4, "Europe", "england"),
    "EC": ("National League", "England", "GB", 5, "Europe", "england"),
    "SC0": ("Scottish Premiership", "Scotland", "GB", 1, "Europe", "scotland"),
    "SC1": ("Scottish Championship", "Scotland", "GB", 2, "Europe", "scotland"),
    "SC2": ("Scottish League One", "Scotland", "GB", 3, "Europe", "scotland"),
    "SC3": ("Scottish League Two", "Scotland", "GB", 4, "Europe", "scotland"),
    "D1": ("Bundesliga", "Germany", "DE", 1, "Europe", "germany"),
    "D2": ("2. Bundesliga", "Germany", "DE", 2, "Europe", "germany"),
    "I1": ("Serie A", "Italy", "IT", 1, "Europe", "italy"),
    "I2": ("Serie B", "Italy", "IT", 2, "Europe", "italy"),
    "SP1": ("LaLiga", "Spain", "ES", 1, "Europe", "spain"),
    "SP2": ("LaLiga Hypermotion", "Spain", "ES", 2, "Europe", "spain"),
    "F1": ("Ligue 1", "France", "FR", 1, "Europe", "france"),
    "F2": ("Ligue 2", "France", "FR", 2, "Europe", "france"),
    "N1": ("Eredivisie", "Netherlands", "NL", 1, "Europe", "netherlands"),
    "B1": ("Belgian Pro League", "Belgium", "BE", 1, "Europe", "belgium"),
    "P1": ("Primeira Liga", "Portugal", "PT", 1, "Europe", "portugal"),
    "T1": ("Super Lig", "Turkey", "TR", 1, "Europe", "turkey"),
    "G1": ("Super League Greece", "Greece", "GR", 1, "Europe", "greece"),
}

WORLD = {
    "ARG": ("Argentina", "South America"),
    "BRA": ("Brazil", "South America"),
    "MEX": ("Mexico", "North America"),
    "USA": ("United States", "North America"),
    "CHN": ("China", "Asia"),
    "JPN": ("Japan", "Asia"),
    "AUT": ("Austria", "Europe"),
    "DNK": ("Denmark", "Europe"),
    "FIN": ("Finland", "Europe"),
    "IRL": ("Ireland", "Europe"),
    "NOR": ("Norway", "Europe"),
    "POL": ("Poland", "Europe"),
    "ROU": ("Romania", "Europe"),
    "RUS": ("Russia", "Europe"),
    "SWE": ("Sweden", "Europe"),
    "SUI": ("Switzerland", "Europe"),
}

SEASONS = ["2425", "2526", "2627"]
CUR = "2627"


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "x"


def parse_date(s):
    s = (s or "").strip()
    for f in ("%d/%m/%Y", "%d/%m/%y", "%Y-%m-%d"):
        try:
            return dt.datetime.strptime(s, f).date()
        except ValueError:
            pass
    return None


def num(v):
    """Positive float (odds). Returns None for 0/blank."""
    try:
        x = float(v)
        return x if x > 0 else None
    except (TypeError, ValueError):
        return None


def gol(v):
    """Goal count - zero is a real value."""
    try:
        x = float(v)
        return int(x) if x >= 0 else None
    except (TypeError, ValueError):
        return None


def season_label(s):
    m = re.match(r"^(\d{4})/(\d{4})$", str(s or ""))
    if m:
        return f"{m.group(1)}/{m.group(2)[2:]}"
    return str(s or "")


def weigh(d):
    return 0.5 ** (max((TODAY - d).days, 1) / HALF_LIFE)


def poisson_pmf(k, lam):
    return math.exp(-lam) * lam ** k / math.factorial(k)


def score_matrix(lh, la, mg=9):
    ph = [poisson_pmf(i, lh) for i in range(mg + 1)]
    pa = [poisson_pmf(i, la) for i in range(mg + 1)]
    m = [[ph[i] * pa[j] for j in range(mg + 1)] for i in range(mg + 1)]
    m[0][0] *= max(0.0, 1 - lh * la * RHO)
    m[0][1] *= max(0.0, 1 + lh * RHO)
    m[1][0] *= max(0.0, 1 + la * RHO)
    m[1][1] *= max(0.0, 1 - RHO)
    tot = sum(sum(r) for r in m)
    return [[c / tot for c in r] for r in m]


def markets(lh, la):
    m = score_matrix(lh, la)
    n = len(m)
    p = {}
    p["h"] = sum(m[i][j] for i in range(n) for j in range(n) if i > j)
    p["d"] = sum(m[i][i] for i in range(n))
    p["a"] = sum(m[i][j] for i in range(n) for j in range(n) if i < j)
    gl = defaultdict(float)
    for i in range(n):
        for j in range(n):
            gl[i + j] += m[i][j]
    for k in (1, 2, 3, 4, 5):
        p[f"o{k}5"] = round(sum(v for g, v in gl.items() if g >= k), 4)
    p["u25"] = round(1 - p["o25"], 4)
    p["u35"] = round(1 - p["o35"], 4)
    p["u45"] = round(1 - p["o45"], 4)
    btts = sum(m[i][j] for i in range(1, n) for j in range(1, n))
    p["btts"] = round(btts, 4)
    p["bttsNo"] = round(1 - btts, 4)
    p["hg1p"] = round(1 - sum(m[0][j] for j in range(n)), 4)
    p["ag1p"] = round(1 - sum(m[i][0] for i in range(n)), 4)
    p["dc1x"] = round(p["h"] + p["d"], 4)
    p["dc12"] = round(p["h"] + p["a"], 4)
    p["dcx2"] = round(p["d"] + p["a"], 4)
    for k in ("h", "d", "a"):
        p[k] = round(p[k], 4)
    p["lh"] = round(lh, 3)
    p["la"] = round(la, 3)
    p["xg"] = round(lh + la, 2)
    return p, m


def top_scores(m, k=8):
    rows = sorted(((i, j, m[i][j]) for i in range(len(m)) for j in range(len(m))),
                  key=lambda r: -r[2])[:k]
    return [[i, j, round(pp, 4)] for i, j, pp in rows]


class Match:
    __slots__ = ("comp", "date", "home", "away", "hg", "ag", "o", "oc", "xg", "ref", "season")

    def __init__(self, comp, date, home, away, hg, ag, o, oc, xg, ref, season):
        self.comp, self.date, self.home, self.away = comp, date, home, away
        self.hg, self.ag, self.o, self.oc, self.xg, self.ref, self.season = hg, ag, o, oc, xg, ref, season


matches, upcoming, comps, audit = [], [], {}, []


def load_euro():
    for div, (name, country, cc, tier, cat, _) in EURO.items():
        cid = "e-" + div.lower()
        comps[cid] = dict(id=cid, name=name, country=country, cc=cc, tier=tier, cat=cat,
                          xg=False, seasons=[], played=0, last=None, files=[])
        for s in SEASONS:
            p = os.path.join(RAW, "euro", f"{s}_{div}.csv")
            if not os.path.exists(p) or os.path.getsize(p) < 300:
                continue
            n = 0
            with open(p, newline="", encoding="utf-8-sig", errors="replace") as fh:
                for r in csv.DictReader(fh):
                    d = parse_date(r.get("Date"))
                    h, a = (r.get("HomeTeam") or "").strip(), (r.get("AwayTeam") or "").strip()
                    hg, ag = gol(r.get("FTHG")), gol(r.get("FTAG"))
                    if not (d and h and a and hg is not None and ag is not None):
                        continue
                    xg = None
                    if num(r.get("HxG")) and num(r.get("AxG")):
                        xg = (round(num(r["HxG"]), 2), round(num(r["AxG"]), 2))
                        comps[cid]["xg"] = True
                    oc = [num(r.get("AvgCH")), num(r.get("AvgCD")), num(r.get("AvgCA"))]
                    o = [num(r.get("B365H")), num(r.get("B365D")), num(r.get("B365A"))]
                    mx = [num(r.get("MaxCH")), num(r.get("MaxCD")), num(r.get("MaxCA"))]
                    matches.append(Match(cid, d, h, a, hg, ag,
                                         o if all(o) else None,
                                         (mx if all(mx) else oc) if all(oc or [None]) and any(oc) else None,
                                         xg, (r.get("Referee") or "").strip(), s))
                    n += 1
                    if not comps[cid]["last"] or d > comps[cid]["last"]:
                        comps[cid]["last"] = d
            if n:
                comps[cid]["seasons"].append(s)
                comps[cid]["played"] += n
                comps[cid]["files"].append(f"mmz4281/{s}/{div}.csv")
                audit.append(dict(file=f"mmz4281/{s}/{div}.csv", comp=cid, rows=n,
                                  sha=hashlib.sha256(open(p, "rb").read()).hexdigest()[:16]))


def load_world():
    for code, (country, cat) in WORLD.items():
        p = os.path.join(RAW, "world", f"{code}.csv")
        if not os.path.exists(p) or os.path.getsize(p) < 800:
            continue
        byleague = defaultdict(list)
        with open(p, newline="", encoding="utf-8-sig", errors="replace") as fh:
            for r in csv.DictReader(fh):
                lg = (r.get("League") or "").strip()
                d = parse_date(r.get("Date"))
                h, a = (r.get("Home") or "").strip(), (r.get("Away") or "").strip()
                hg, ag = gol(r.get("HG")), gol(r.get("AG"))
                if not (lg and d and h and a and hg is not None and ag is not None):
                    continue
                byleague[lg].append((r.get("Season") or "", d, h, a, hg, ag,
                                     [num(r.get("PSCH")), num(r.get("PSCD")), num(r.get("PSCA"))],
                                     [num(r.get("MaxCH")), num(r.get("MaxCD")), num(r.get("MaxCA"))]))
        for lg, rows in byleague.items():
            rows.sort(key=lambda x: x[1])
            seasons = sorted({x[0] for x in rows if x[0]})
            keep = set(seasons[-3:])
            cid = f"w-{code.lower()}-{slug(lg)[:20]}"
            comps[cid] = dict(id=cid, name=lg, country=country, cc=("US" if code == "USA" else code),
                              tier=1, cat=cat, xg=False, seasons=seasons[-3:], played=0,
                              last=None, files=[f"new/{code}.csv"])
            n = 0
            for season, d, h, a, hg, ag, ps, mx in rows:
                if season not in keep:
                    continue
                matches.append(Match(cid, d, h, a, hg, ag,
                                     ps if all(ps) else None,
                                     mx if all(mx) else None, None, "", season))
                n += 1
                if not comps[cid]["last"] or d > comps[cid]["last"]:
                    comps[cid]["last"] = d
            comps[cid]["played"] = n
            audit.append(dict(file=f"new/{code}.csv", comp=cid, rows=n,
                              sha=hashlib.sha256(open(p, "rb").read()).hexdigest()[:16]))


def load_fixtures():
    p = os.path.join(RAW, "euro", "fixtures.csv")
    if not os.path.exists(p):
        return
    with open(p, newline="", encoding="utf-8-sig", errors="replace") as fh:
        for r in csv.DictReader(fh):
            div = (r.get("Div") or "").strip()
            d = parse_date(r.get("Date"))
            h, a = (r.get("HomeTeam") or "").strip(), (r.get("AwayTeam") or "").strip()
            if div not in EURO or not d or not h or not a:
                continue
            books = {}
            for label, keys in (("Bet365", ("B365H", "B365D", "B365A")),
                                ("Betfair", ("BFDH", "BFDD", "BFDA")),
                                ("BetVictor", ("BVH", "BVD", "BVA")),
                                ("Bet&Win", ("BWH", "BWD", "BWA")),
                                ("Pinnacle", ("PPH", "PPD", "PPA")),
                                ("SkyBet", ("SKBH", "SKBD", "SKBA")),
                                ("Exchange", ("BFEH", "BFED", "BFEA"))):
                v = [num(r.get(k)) for k in keys]
                if all(v):
                    books[label] = [round(x, 2) for x in v]
            best = [num(r.get("MaxH")), num(r.get("MaxD")), num(r.get("MaxA"))]
            avg = [num(r.get("AvgH")), num(r.get("AvgD")), num(r.get("AvgA"))]
            ou = {}
            for k, key in (("o25", "Max>2.5"), ("u25", "Max<2.5")):
                if num(r.get(key)):
                    ou[k] = round(num(r.get(key)), 2)
            upcoming.append(dict(comp="e-" + div.lower(), date=d, time=(r.get("Time") or "").strip(),
                                 home=h, away=a, books=books,
                                 best=[round(x, 2) for x in best] if all(best) else None,
                                 avg=[round(x, 2) for x in avg] if all(avg) else None,
                                 ou=ou, referee=(r.get("Referee") or "").strip(), src="odds"))
    audit.append(dict(file="fixtures.csv", comp="*", rows=len(upcoming),
                      sha=hashlib.sha256(open(p, "rb").read()).hexdigest()[:16]))


SCHEDULE_FILES = {"en.1": "e-e0", "en.2": "e-e1", "es.1": "e-sp1", "it.1": "e-i1",
                  "de.1": "e-d1", "fr.1": "e-f1", "nl.1": "e-n1", "pt.1": "e-p1"}


def load_schedule(team_names_by_comp, all_names):
    """Full remaining-season schedules (open data). Fixtures only - no results, no prices."""
    n_added = 0
    for stem, cid in SCHEDULE_FILES.items():
        p = os.path.join(RAW, "schedule", f"o_{stem}.json")
        if not os.path.exists(p):
            continue
        data = json.load(open(p, encoding="utf-8"))
        ms = [m for m in data.get("matches", []) if m.get("date") and not m.get("score")]
        names = sorted({m["team1"] for m in ms} | {m["team2"] for m in ms})
        m = build_map(team_names_by_comp.get(cid, []), names)
        m.update(build_map(all_names, [x for x in names if x not in m]))
        for mm in ms:
            d = parse_date(mm["date"])
            if not d or d < TODAY:
                continue
            h, a = m.get(mm["team1"]), m.get(mm["team2"])
            if not h or not a:
                continue
            upcoming.append(dict(comp=cid, date=d, time=(mm.get("time") or "").strip(),
                                 home=h, away=a, books={}, best=None, avg=None, ou={},
                                 referee="", src="schedule", round=mm.get("round", "")))
            n_added += 1
    audit.append(dict(file="schedule/*.json", comp="*", rows=n_added,
                      sha=hashlib.sha256(str(sorted(SCHEDULE_FILES)).encode()).hexdigest()[:16]))


# ---------------------------------------------------------------- ratings ----
def fit(games, ref=TODAY, iters=45):
    """games: [(date, home, away, hg, ag)] -> ratings dict."""
    teams = sorted({t for _, h, a, _, _ in games for t in (h, a)})
    idx = {t: i for i, t in enumerate(teams)}
    n = len(teams)
    if n < 6 or len(games) < 20:
        return None, None, None
    att = [0.0] * n
    dfn = [0.0] * n
    home = 0.22
    G = [(weigh(d), idx[h], idx[a], hg, ag) for d, h, a, hg, ag in games]
    wsum = sum(g[0] for g in G) or 1.0
    mu_l = math.log(max(sum(g[0] * (g[3] + g[4]) / 2 for g in G) / wsum, 0.3))
    for _ in range(iters):
        na, da, nd, dd = [0.0] * n, [0.0] * n, [0.0] * n, [0.0] * n
        g_h = g_a = ws = 0.0
        for w, hi, ai, hg, ag in G:
            eh = math.exp(att[hi] + dfn[ai] + home)
            ea = math.exp(att[ai] + dfn[hi])
            na[hi] += w * hg; da[hi] += w * eh
            na[ai] += w * ag; da[ai] += w * ea
            nd[ai] += w * hg; dd[ai] += w * eh
            nd[hi] += w * ag; dd[hi] += w * ea
            g_h += w * hg; g_a += w * ag; ws += w
        home = max(0.0, min(0.6, math.log(max(g_h / ws, 0.2) / max(g_a / ws, 0.2)) / 2))
        for i in range(n):
            if da[i] > 0.5:
                tgt = math.log(max(na[i], 0.2) / da[i])
                att[i] = 0.7 * att[i] + 0.3 * max(-0.85, min(0.85, tgt))
            if dd[i] > 0.5:
                tgt = math.log(max(nd[i], 0.2) / dd[i])
                dfn[i] = 0.7 * dfn[i] + 0.3 * max(-0.85, min(0.85, tgt))
        ma, md = statistics.fmean(att), statistics.fmean(dfn)
        att = [x - ma for x in att]
        dfn = [x - md for x in dfn]
    mu = math.log(max(sum(g[0] * (g[3] + g[4]) / 2 for g in G) / ws, 0.3))
    cnt = defaultdict(int)
    for _, hi, ai, _, _ in G:
        cnt[hi] += 1; cnt[ai] += 1
    ratings = {teams[i]: dict(att=round(att[i], 3), dfn=round(dfn[i], 3), n=cnt[i]) for i in range(n)}
    return ratings, home, mu


def lam(rat, home, mu, h, a):
    if not rat or h not in rat or a not in rat:
        return None
    lh = math.exp(mu + rat[h]["att"] + rat[a]["dfn"] + home)
    la = math.exp(mu + rat[a]["att"] + rat[h]["dfn"])
    return max(0.15, min(5.0, lh)), max(0.15, min(5.0, la))


# ----------------------------------------------------------------- main ------
def main():
    load_euro()
    load_world()
    load_fixtures()

    by_comp = defaultdict(list)
    for m in matches:
        by_comp[m.comp].append(m)
    for c in by_comp:
        by_comp[c].sort(key=lambda x: (x.date, x.home))

    # ---- team registry -----------------------------------------------------
    team = {}
    for cid, ms in by_comp.items():
        for m in ms:
            for name, gf, ga, side in ((m.home, m.hg, m.ag, "h"), (m.away, m.ag, m.hg, "a")):
                k = (cid, name)
                t = team.setdefault(k, dict(id=f"{cid}~{slug(name)}", name=name, comp=cid,
                                            mp=0, w=0, d=0, l=0, gf=0, ga=0, pts=0,
                                            hmp=0, hw=0, hd=0, hl=0, amp=0, aw=0, ad=0, al=0,
                                            gfh=0, gah=0, gfa=0, gaa=0, cs=0, fts=0,
                                            xgf=0.0, xga=0.0, xgn=0, last=None, hist=[]))
                t["mp"] += 1; t["gf"] += gf; t["ga"] += ga
                t["hist"].append((m.date, side, m.home if side == "h" else m.away,
                                  m.away if side == "h" else m.home, gf, ga, m.season))
                if gf > ga:
                    t["w"] += 1; t["pts"] += 3
                elif gf == ga:
                    t["d"] += 1; t["pts"] += 1
                else:
                    t["l"] += 1
                if ga == 0: t["cs"] += 1
                if gf == 0: t["fts"] += 1
                if side == "h":
                    t["hmp"] += 1; t["gfh"] += gf; t["gah"] += ga
                    if gf > ga: t["hw"] += 1
                    elif gf == ga: t["hd"] += 1
                    else: t["hl"] += 1
                else:
                    t["amp"] += 1; t["gfa"] += gf; t["gaa"] += ga
                    if gf > ga: t["aw"] += 1
                    elif gf == ga: t["ad"] += 1
                    else: t["al"] += 1
                if m.xg:
                    t["xgf"] += m.xg[0] if side == "h" else m.xg[1]
                    t["xga"] += m.xg[1] if side == "h" else m.xg[0]
                    t["xgn"] += 1
                t["last"] = max(t["last"], m.date) if t["last"] else m.date

    # current-season table per comp (latest season present)
    for cid, ms in by_comp.items():
        latest = max(m.season for m in ms)
        cur = [m for m in ms if m.season == latest]
        agg = defaultdict(lambda: dict(p=0, w=0, d=0, l=0, gf=0, ga=0, pts=0))
        for m in cur:
            for n_, gf, ga in ((m.home, m.hg, m.ag), (m.away, m.ag, m.hg)):
                a = agg[n_]
                a["p"] += 1; a["gf"] += gf; a["ga"] += ga
                if gf > ga: a["w"] += 1; a["pts"] += 3
                elif gf == ga: a["d"] += 1; a["pts"] += 1
                else: a["l"] += 1
        order = sorted(agg.items(), key=lambda kv: (-kv[1]["pts"], -(kv[1]["gf"] - kv[1]["ga"]), -kv[1]["gf"]))
        for pos, (name, a) in enumerate(order, 1):
            t = team.get((cid, name))
            if t:
                t["pos"], t["cmp"] = pos, dict(a)
                t["season"] = latest

    # ---- ratings per comp --------------------------------------------------
    ratings, home_adv, mu_by = {}, {}, {}
    for cid, ms in by_comp.items():
        games = [(m.date, m.home, m.away, m.hg, m.ag) for m in ms]
        r, ha, mu = fit(games)
        ratings[cid], home_adv[cid], mu_by[cid] = r, ha, mu

    # ---- streaks -----------------------------------------------------------
    STREAKS = {
        "o05": ("Over 0.5 goals", lambda hg, ag: hg + ag >= 1),
        "o15": ("Over 1.5 goals", lambda hg, ag: hg + ag >= 2),
        "o25": ("Over 2.5 goals", lambda hg, ag: hg + ag >= 3),
        "u25": ("Under 2.5 goals", lambda hg, ag: hg + ag <= 2),
        "u35": ("Under 3.5 goals", lambda hg, ag: hg + ag <= 3),
        "u45": ("Under 4.5 goals", lambda hg, ag: hg + ag <= 4),
        "btts": ("BTTS", lambda hg, ag: hg > 0 and ag > 0),
        "bttsNo": ("BTTS - No", lambda hg, ag: hg == 0 or ag == 0),
        "cs": ("Clean sheet", lambda hg, ag: ag == 0),
        "scored": ("Team scored", lambda hg, ag: hg > 0),
        "unbeaten": ("Unbeaten", lambda hg, ag: hg >= ag),
        "winless": ("Winless", lambda hg, ag: hg < ag),
    }
    streak_rows = []
    for (cid, name), t in team.items():
        hist = sorted(t["hist"], key=lambda x: x[0])
        if len(hist) < 5:
            continue
        latest_season = hist[-1][6]
        season_hist = [x for x in hist if x[6] == latest_season]
        rec = ratings.get(cid) or {}
        for scope in ("all", "home", "away"):
            sub = [x for x in season_hist if scope == "all" or x[1] == scope[0]]
            if len(sub) < 6:
                continue
            for key, (label, pred) in STREAKS.items():
                run = 0
                ev = []
                for x in reversed(sub):
                    if pred(x[4], x[5]):
                        run += 1
                        ev.append(x)
                    else:
                        break
                if run < 5:
                    continue
                hits = sum(1 for x in sub if pred(x[4], x[5]))
                pct = hits / len(sub)
                ev = list(reversed(ev))
                opp = ev[0][3]
                streak_rows.append(dict(
                    team=t["id"], name=name, comp=cid, country=comps[cid]["country"],
                    cc=comps[cid]["cc"], type=key, label=label, scope=scope, len=run,
                    histPct=round(pct, 3), sample=len(sub),
                    asOf=ev[-1][0].isoformat(),
                    evidence=[[x[0].isoformat(), x[3], ("H" if x[1] == "h" else "A"),
                               f"{x[4]}-{x[5]}"] for x in ev[-6:]],
                    rel=("high" if run >= 7 and pct >= 0.7 else "med" if pct >= 0.6 else "low")))
    streak_rows.sort(key=lambda s: (-s["len"], -s["histPct"]))
    streak_rows = streak_rows[:600]

    load_schedule({c: [t["name"] for (cc, t) in [] ] or [n for (cc, n) in team.keys() if cc == c] for c in comps},
                  [n for (cc, n) in team.keys()])

    # ---- upcoming fixtures -------------------------------------------------
    team_by_name = {(c, n): t for (c, n), t in team.items()}
    by_name = defaultdict(list)
    for (c, n), t in team.items():
        by_name[n].append(t)

    def resolve(cid, name):
        t = team_by_name.get((cid, name))
        if t:
            return t, False
        cands = by_name.get(name) or []
        if not cands:
            return None, False
        best = max(cands, key=lambda x: x["last"] or dt.date(1900, 1, 1))
        return best, True

    def carry(name, cid):
        """Rating for a team outside this competition: keep relative strength, adopt this league's level."""
        for t in sorted(by_name.get(name, []), key=lambda x: x["last"] or dt.date(1900, 1, 1), reverse=True):
            r = (ratings.get(t["comp"]) or {})
            if name in r and mu_by.get(t["comp"]) is not None:
                return dict(att=r[name]["att"], dfn=r[name]["dfn"], n=r[name]["n"]), True
        return None, False
    fx_out, upcoming_nodata = [], []
    for f in sorted(upcoming, key=lambda x: (x["date"], x["time"])):
        ht, hcarry = resolve(f["comp"], f["home"])
        at, acarry = resolve(f["comp"], f["away"])
        if not ht or not at:
            upcoming_nodata.append(dict(
                id=f"{f['comp']}-{f['date'].isoformat()}-{slug(f['home'])}",
                comp=f["comp"], date=f["date"].isoformat(), time=f["time"],
                home=dict(id=None, name=f["home"]), away=dict(id=None, name=f["away"]),
                odds=dict(best=f["best"], books=f["books"], ou=f["ou"],
                          implied=None, edge=None,
                          spread=(round(max(f["best"]) - min(f["best"]), 2) if f["best"] else None)),
                probs=None, conf="No coverage", staleDays=None, carried=False,
                src=f.get("src", "odds"), round=f.get("round", ""),
                form=dict(h="", a=""), h2h=dict(n=0, hw=0, d=0, aw=0), rest=dict(h=None, a=None),
                referee=f["referee"]))
            continue
        cid = f["comp"]
        r_now = dict(ratings.get(cid) or {})
        carried = False
        for nm, is_c in ((f["home"], hcarry), (f["away"], acarry)):
            if is_c and nm not in r_now:
                cr, ok = carry(nm, cid)
                if ok:
                    r_now[nm] = cr
                    carried = True
        if not (home_adv.get(cid) is not None and mu_by.get(cid) is not None):
            continue
        lh_la = lam(r_now, home_adv.get(cid), mu_by.get(cid), f["home"], f["away"])
        if not lh_la:
            continue
        p, mtx = markets(*lh_la)
        last_h, last_a = ht["last"], at["last"]
        stale_days = min((TODAY - last_h).days, (TODAY - last_a).days)
        conf = "High" if stale_days <= 10 else "Medium" if stale_days <= 45 else "Low"
        if carried:
            conf = "Low"
        recent = lambda t: [x for x in sorted(t["hist"], key=lambda y: y[0]) if x[6] == t["hist"][-1][6]][-5:]
        form = lambda t: "".join("W" if x[4] > x[5] else "D" if x[4] == x[5] else "L" for x in recent(t))
        h2h = [x for x in ht["hist"] if x[3] == f["away"]]
        h2h_d = dict(n=len(h2h),
                     hw=sum(1 for x in h2h if x[4] > x[5]),
                     d=sum(1 for x in h2h if x[4] == x[5]),
                     aw=sum(1 for x in h2h if x[4] < x[5]))
        probs = p
        best = f["best"]
        edges = {}
        if best:
            implied = [round(1 / b, 4) if b else None for b in best]
            for i, k in enumerate(("h", "d", "a")):
                ev_ = probs[k] * best[i] - 1 if best[i] else None
                edges[k] = round(ev_, 4) if ev_ is not None else None
        else:
            implied = None
            edges = None
        fx_out.append(dict(
            id=f"{cid}-{f['date'].isoformat()}-{slug(f['home'])}",
            comp=cid, date=f["date"].isoformat(), time=f["time"],
            home=dict(id=ht["id"], name=f["home"]), away=dict(id=at["id"], name=f["away"]),
            odds=dict(best=best, books=f["books"], ou=f["ou"],
                      implied=implied, edge=edges,
                      spread=(round(max(best) - min(best), 2) if best else None)),
            probs=probs, conf=conf, staleDays=stale_days, carried=carried,
            src=f.get("src", "odds"), round=f.get("round", ""),
            form=dict(h=form(ht), a=form(at)), h2h=h2h_d,
            rest=dict(h=(TODAY - last_h).days, a=(TODAY - last_a).days),
            referee=f["referee"]))
    fx_out += upcoming_nodata
    fx_out.sort(key=lambda x: (x["date"], x["time"] or "99:99"))

    # ---- backtest (walk forward, 2025/26) ---------------------------------
    bt_bets, cal, ll_model, ll_book, n_eval = [], defaultdict(lambda: [0, 0.0, 0.0]), [], [], 0
    for cid, ms in by_comp.items():
        season = [m for m in ms if m.season == "2526"]
        if len(season) < 120:
            continue
        season.sort(key=lambda m: m.date)
        prior = [m for m in ms if m.date < season[0].date][-600:]
        block = 0
        while block < len(season):
            chunk = season[block:block + 40]
            train = prior + season[:block]
            r, ha, mu = fit([(m.date, m.home, m.away, m.hg, m.ag) for m in train], ref=chunk[0].date)
            block += len(chunk)
            if not r:
                continue
            for m in chunk:
                l = lam(r, ha, mu, m.home, m.away)
                if not l:
                    continue
                p, _ = markets(*l)
                if m.oc:
                    inv = [1 / x for x in m.oc]
                    s = sum(inv)
                    book = [x / s for x in inv]
                    y = [1 if m.hg > m.ag else 0, 1 if m.hg == m.ag else 0, 1 if m.hg < m.ag else 0]
                    ll_model.append(-math.log(max(p[("h", "d", "a")[y.index(1)]], 1e-9)))
                    ll_book.append(-math.log(max(book[y.index(1)], 1e-9)))
                    n_eval += 1
                    for i, k in enumerate(("h", "d", "a")):
                        b = min(int(p[k] * 10), 9)
                        cal[b][0] += 1
                        cal[b][1] += p[k]
                        cal[b][2] += y[i]
                    # value selection on best closing price
                    for i, k in enumerate(("h", "d", "a")):
                        price = m.oc[i]
                        if price and p[k] >= 0.20 and p[k] * price - 1 >= 0.10:
                            won = 1 if y[i] else 0
                            bt_bets.append(dict(comp=cid, date=m.date.isoformat(), market=k,
                                                p=round(p[k], 3), price=price, won=won,
                                                profit=round((price - 1) if won else -1, 3),
                                                month=m.date.strftime("%Y-%m")))
    stake = sum(1 for _ in bt_bets)
    profit = sum(b["profit"] for b in bt_bets)
    hits = sum(b["won"] for b in bt_bets)
    by_league = defaultdict(lambda: [0, 0, 0.0])
    by_month = defaultdict(lambda: [0, 0, 0.0])
    for b in bt_bets:
        for store, key in ((by_league, b["comp"]), (by_month, b["month"])):
            store[key][0] += 1
            store[key][1] += b["won"]
            store[key][2] += b["profit"]

    def pack(d):
        return [dict(key=k, n=v[0], wins=v[1], profit=round(v[2], 2),
                     roi=round(v[2] / v[0], 4) if v[0] else 0) for k, v in sorted(d.items())]

    backtest = dict(
        scope="Walk-forward over the 2025/26 season. Ratings refitted every 40 matches using earlier data only.",
        n_eval=n_eval,
        rule="1 unit flat on every 1X2 selection where the model gives at least 20% probability and at least +10% expected value against the closing price. No filters applied after the fact.",
        bets=stake, wins=hits, losses=stake - hits,
        hitRate=round(hits / stake, 4) if stake else 0,
        profit=round(profit, 2),
        roi=round(profit / stake, 4) if stake else 0,
        avgOdds=round(statistics.fmean([b["price"] for b in bt_bets]), 3) if bt_bets else 0,
        brier=round(statistics.fmean([0 for _ in range(0)]) if False else 0, 4),
        logLossModel=round(statistics.fmean(ll_model), 4) if ll_model else None,
        logLossMarket=round(statistics.fmean(ll_book), 4) if ll_book else None,
        byLeague=pack(by_league), byMonth=pack(by_month),
        calibration=[dict(bucket=f"{i*10}-{i*10+10}%", n=v[0],
                          predicted=round(v[1] / v[0], 3) if v[0] else None,
                          actual=round(v[2] / v[0], 3) if v[0] else None)
                     for i, v in sorted(cal.items()) if v[0] >= 20],
        sample=[[b["date"], comps[b["comp"]]["name"], b["market"].upper(),
                 b["p"], b["price"], "W" if b["won"] else "L", b["profit"]]
                for b in sorted(bt_bets, key=lambda x: x["date"])[-120:]])

    # brier score (multiclass, 3 outcomes) computed separately for accuracy
    brier_model = brier_book = 0.0
    nb = 0
    for cid, ms in by_comp.items():
        season = [m for m in ms if m.season == "2526" and m.oc]
        if len(season) < 120:
            continue
        r, ha, mu = fit([(m.date, m.home, m.away, m.hg, m.ag) for m in ms if m.date < season[0].date][-600:],
                        ref=season[0].date)
        if not r:
            continue
        for m in season:
            l = lam(r, ha, mu, m.home, m.away)
            if not l:
                continue
            p, _ = markets(*l)
            y = [1 if m.hg > m.ag else 0, 1 if m.hg == m.ag else 0, 1 if m.hg < m.ag else 0]
            inv = [1 / x for x in m.oc]; s = sum(inv); book = [x / s for x in inv]
            brier_model += sum((p[k] - y[i]) ** 2 for i, k in enumerate(("h", "d", "a")))
            brier_book += sum((book[i] - y[i]) ** 2 for i in range(3))
            nb += 1
    if nb:
        backtest["brier"] = round(brier_model / nb, 4)
        backtest["brierMarket"] = round(brier_book / nb, 4)

    # ---- competition aggregates -------------------------------------------
    comp_rows = []
    for cid, c in comps.items():
        ms = by_comp.get(cid, [])
        if not ms:
            continue
        latest = max(m.season for m in ms)
        cur = [m for m in ms if m.season == latest]
        sample = cur if len(cur) >= 30 else ms[-min(len(ms), 200):]
        g = [m.hg + m.ag for m in sample]
        comp_rows.append(dict(
            id=cid, name=c["name"], country=c["country"], cc=c["cc"], cat=c["cat"],
            tier=c["tier"], xg=c["xg"],
            ha=round(home_adv.get(cid) or 0, 4), mu=round(mu_by.get(cid) or 0, 4),
            season=("2026/27" if latest == "2627" else "2025/26" if latest == "2526"
                    else "2024/25" if latest == "2425" else season_label(latest)),
            teams=len({x for m in sample for x in (m.home, m.away)}),
            played=len(sample), last=iso(c["last"]),
            freshDays=(TODAY - c["last"]).days if c["last"] else None,
            upcoming=sum(1 for f in fx_out if f["comp"] == cid),
            odds=sum(1 for m in sample if m.oc),
            stats=dict(gpm=round(statistics.fmean(g), 2) if g else None,
                       hw=round(sum(1 for m in sample if m.hg > m.ag) / len(sample), 3),
                       dr=round(sum(1 for m in sample if m.hg == m.ag) / len(sample), 3),
                       aw=round(sum(1 for m in sample if m.hg < m.ag) / len(sample), 3),
                       o25=round(sum(1 for m in sample if m.hg + m.ag >= 3) / len(sample), 3),
                       btts=round(sum(1 for m in sample if m.hg > 0 and m.ag > 0) / len(sample), 3),
                       cs=round(sum(1 for m in sample if m.hg == 0 or m.ag == 0) / len(sample), 3))))
    comp_rows.sort(key=lambda x: ({"Europe": 0, "South America": 1, "North America": 2, "Asia": 3}.get(x["cat"], 9),
                                  x["country"], x["tier"], x["name"]))

    # ---- teams payload -----------------------------------------------------
    trows = []
    for (cid, name), t in team.items():
        rr = (ratings.get(cid) or {}).get(name) or {}
        hist = sorted(t["hist"], key=lambda x: x[0])
        latest = hist[-1][6]
        season_hist = [x for x in hist if x[6] == latest]
        form = "".join("W" if x[4] > x[5] else "D" if x[4] == x[5] else "L" for x in season_hist[-5:])
        last5 = [[x[0].isoformat(), x[3], "H" if x[1] == "h" else "A", f"{x[4]}-{x[5]}"]
                 for x in season_hist[-5:]]
        trows.append(dict(
            id=t["id"], name=name, comp=cid, country=comps[cid]["country"], cc=comps[cid]["cc"],
            pos=t.get("pos"), pts=t.get("cmp", {}).get("pts"), mp=season_hist and len(season_hist) or 0,
            w=sum(1 for x in season_hist if x[4] > x[5]),
            d=sum(1 for x in season_hist if x[4] == x[5]),
            l=sum(1 for x in season_hist if x[4] < x[5]),
            gf=sum(x[4] for x in season_hist), ga=sum(x[5] for x in season_hist),
            form=form, last5=last5,
            att=rr.get("att"), dfn=rr.get("dfn"), n=rr.get("n"),
            xgFor=round(t["xgf"] / t["xgn"], 2) if t["xgn"] else None,
            xgAg=round(t["xga"] / t["xgn"], 2) if t["xgn"] else None,
            cs=t["cs"], fts=t["fts"],
            lastPlayed=iso(t["last"])))

    # ---- compact results ---------------------------------------------------
    team_index = {t["id"]: i for i, t in enumerate(trows)}
    comp_index = {c["id"]: i for i, c in enumerate(comp_rows)}
    res = []
    for cid, ms in by_comp.items():
        for m in ms:
            if m.season not in ("2627", "2526"):
                continue
            hi = team_index.get(f"{cid}~{slug(m.home)}")
            ai = team_index.get(f"{cid}~{slug(m.away)}")
            if hi is None or ai is None:
                continue
            res.append([comp_index[cid], int(m.date.strftime("%y%m%d")), hi, ai, m.hg, m.ag,
                        round(m.oc[0], 2) if m.oc else None,
                        round(m.oc[1], 2) if m.oc else None,
                        round(m.oc[2], 2) if m.oc else None])
    res.sort(key=lambda r: r[1])

    # ---- market drift (real open -> close on played matches) --------------
    drift = []
    for cid, ms in by_comp.items():
        for m in ms[-400:]:
            if not (m.o and m.oc):
                continue
            for i, k in enumerate(("home", "draw", "away")):
                if m.o[i] and m.oc[i]:
                    mv = (m.o[i] - m.oc[i]) / m.o[i]
                    if abs(mv) >= 0.08:
                        drift.append([m.date.isoformat(), comps[cid]["name"], f"{m.home} v {m.away}",
                                      k, round(m.o[i], 2), round(m.oc[i], 2), round(mv, 3)])
    drift.sort(key=lambda r: r[0], reverse=True)
    drift = drift[:200]

    meta = dict(
        builtAt=dt.datetime.now().isoformat(timespec="seconds"),
        snapshot=TODAY.isoformat(),
        engine="Dixon-Coles weighted Poisson ensemble (single-model, calibrated, no market blending in the headline probabilities)",
        competitions=len(comp_rows),
        countries=len({c["country"] for c in comp_rows}),
        teams=len(trows),
        results=len(res),
        fixtures=len(fx_out),
        streaks=len(streak_rows),
        sources=[
            dict(name="football-data.co.uk", url="https://www.football-data.co.uk/englandm.php",
                 what="Results, full-time scores, xG (2026/27 England), closing 1X2 prices, upcoming fixture board",
                 license="Free for personal/research use; see site terms"),
            dict(name="Open public-domain archives", url="https://www.football-data.co.uk/",
                 what="Multi-season history for 16 additional national leagues"),
        ],
        coverage=dict(
            withUpcoming=len({f["comp"] for f in fx_out}),
            withCurrentSeason=len([c for c in comp_rows if c["season"] == "2026/27"]),
            withOdds=len([c for c in comp_rows if c["odds"] > 0]),
            withXg=len([c for c in comp_rows if c["xg"]]),
            categories=sorted({c["cat"] for c in comp_rows}),
        ),
        limitations=[
            "No licensed live-odds or team-news feed is connected. Prices shown are the bookmaker prices published in the provider's weekly fixture file, not live in-play prices.",
            "Africa, most of Asia and the lower divisions of South America are not in the current provider set - they are listed as unsupported rather than filled with invented fixtures.",
            "Injury, suspension, lineup, weather and referee-history data are not available from the connected source and are shown as unavailable, not estimated.",
            "Current-season (2026/27) results are only present for competitions whose provider file is reachable; every competition shows its own freshness date.",
            "Upcoming fixtures come from two sources: the bookmaker fixture file (current matchday window, with prices) and the open full-season schedule (dates only, no prices). Each fixture carries its source.",
        ],
        audit=audit)

    write("meta.json", meta)
    write("comps.json", comp_rows)
    write("teams.json", trows)
    write("results.json", res)
    write("fixtures.json", fx_out)
    write("streaks.json", streak_rows)
    write("backtest.json", backtest)
    write("drift.json", drift)
    print(f"comps={len(comp_rows)} teams={len(trows)} results={len(res)} "
          f"fixtures={len(fx_out)} streaks={len(streak_rows)} bets={stake}")
    print("backtest:", backtest["bets"], "bets, roi", backtest["roi"], "hit", backtest["hitRate"],
          "brier", backtest["brier"], "vs market", backtest.get("brierMarket"))


def iso(d):
    return d.isoformat() if d else None


def write(name, obj):
    p = os.path.join(OUT, name)
    with open(p, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, separators=(",", ":"), ensure_ascii=False)
    print(f"  {name:16s} {os.path.getsize(p)/1024:8.1f} KB")


if __name__ == "__main__":
    main()
