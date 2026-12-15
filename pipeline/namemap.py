import re, unicodedata, difflib

def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(fc|afc|cf|sc|ac|as|ss|us|cd|ud|sv|vfl|vfb|tsg|fsv|bsc|osc|aj|rc|rcd|sd|ca|club|calcio|football|the|de|da|do)\b", " ", s)
    s = re.sub(r"\b(1[89]\d\d|20\d\d)\b", " ", s)
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    return " ".join(s.split())

ALIAS = {
    "manchester united": "man united", "manchester city": "man city",
    "tottenham hotspur": "tottenham", "wolverhampton wanderers": "wolves",
    "brighton hove albion": "brighton", "newcastle united": "newcastle",
    "nottingham forest": "nott'm forest", "west ham united": "west ham",
    "leeds united": "leeds", "leicester city": "leicester", "sheffield united": "sheffield utd",
    "sheffield wednesday": "sheffield weds", "queens park rangers": "qpr",
    "west bromwich albion": "west brom", "norwich city": "norwich", "stoke city": "stoke",
    "swansea city": "swansea", "hull city": "hull", "cardiff city": "cardiff",
    "birmingham city": "birmingham", "derby county": "derby", "ipswich town": "ipswich",
    "coventry city": "coventry", "preston north end": "preston", "oxford united": "oxford utd",
    "charlton athletic": "charlton", "luton town": "luton", "milton keynes dons": "mk dons",
    "sport lisboa e benfica": "benfica", "fc porto": "porto", "sporting cp": "sp lisbon",
    "sporting clube de portugal": "sp lisbon", "vitoria de guimaraes": "vitoria guimaraes",
    "sporting clube de braga": "sp braga", "academico de viseu": "academico viseu",
    "cs maritimo": "maritimo", "rio ave": "rio ave",
    "internazionale milano": "inter", "internazionale": "inter", "ac milan": "milan",
    "hellas verona": "verona", "as roma": "roma", "ss lazio": "lazio", "frosinone": "frosinone",
    "borussia monchengladbach": "m gladbach", "borussia dortmund": "dortmund",
    "bayern munchen": "bayern munich", "eintracht frankfurt": "ein frankfurt",
    "bayer leverkusen": "leverkusen", "vfb stuttgart": "stuttgart", "sc freiburg": "freiburg",
    "schalke": "schalke 04", "paderborn": "paderborn", "elversberg": "elversberg",
    "olympique lyonnais": "lyon", "olympique de marseille": "marseille",
    "paris saint germain": "paris sg", "as monaco": "monaco", "lille osc": "lille",
    "stade rennais": "rennes", "ogc nice": "nice", "rc lens": "lens", "fc nantes": "nantes",
    "racing club de strasbourg": "strasbourg", "stade brestois": "brest",
    "es troyes": "troyes", "le mans": "le mans",
    "athletic club": "ath bilbao", "athletic": "ath bilbao", "real betis balompie": "real betis",
    "atletico de madrid": "ath madrid", "real sociedad": "real sociedad", "sevilla": "sevilla",
    "celta de vigo": "celta", "rcd mallorca": "mallorca", "rayo vallecano": "vallecano",
    "deportivo alaves": "alaves", "rc deportivo la coruna": "la coruna",
    "real racing club de santander": "santander", "malaga": "malaga",
    "afc ajax": "ajax", "az alkmaar": "az alkmaar", "fc twente": "twente", "fc utrecht": "utrecht",
    "sc heerenveen": "heerenveen", "nec": "nec nijmegen", "nec nijmegen": "nec nijmegen",
    "willem ii tilburg": "willem ii", "telstar": "telstar", "ado den haag": "den haag",
    "sc cambuur leeuwarden": "cambuur", "cambuur": "cambuur",
    "besiktas": "besiktas", "galatasaray": "galatasaray", "fenerbahce": "fenerbahce",
    "istanbul basaksehir": "istanbul bbfk",
}


ALIAS.update({
    "atletico madrid": "ath madrid", "club atletico madrid": "ath madrid",
    "real racing santander": "santander", "racing santander": "santander",
    "real betis balompie": "betis", "real betis": "betis",
    "real sociedad": "sociedad", "rayo vallecano": "vallecano",
    "espanyol": "espanol", "rcd espanyol": "espanol",
    "fortuna sittard": "for sittard", "nec": "nijmegen", "nec nijmegen": "nijmegen",
    "psv": "psv eindhoven", "sporting clube braga": "sp braga", "braga": "sp braga",
    "sporting clube portugal": "sp lisbon", "sporting cp": "sp lisbon",
    "vitoria guimaraes": "guimaraes", "vitoria de guimaraes": "guimaraes",
    "academico viseu": "ac viseu", "cs maritimo": "maritimo",
    "cambuur leeuwarden": "cambuur", "sc cambuur leeuwarden": "cambuur",
    "ado den haag": "den haag", "den haag": "den haag",
})

def build_map(registry_names, open_names):
    reg = {}
    for n in registry_names:
        reg.setdefault(norm(n), n)
    out = {}
    for o in open_names:
        n = norm(o)
        if n in reg:
            out[o] = reg[n]; continue
        cand = ALIAS.get(n, n)
        if cand in reg:
            out[o] = reg[cand]; continue
        hits = [k for k in reg if cand and (cand in k or k in cand)]
        if len(hits) == 1:
            out[o] = reg[hits[0]]; continue
        best = difflib.get_close_matches(cand, list(reg.keys()), n=1, cutoff=0.86)
        if best:
            out[o] = reg[best[0]]
    return out
