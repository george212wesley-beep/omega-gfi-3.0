import os, urllib.request

BASE = os.path.dirname(os.path.abspath(_file_))
RAW  = os.path.join(BASE, "raw", "euro")
os.makedirs(RAW, exist_ok=True)

CODES = ["E0","E1","E2","E3","EC","SC0","SC1","SC2","SC3","D1","D2","I1","I2","SP1","SP2","F1","F2","N1","B1","P1","T1","G1"]
SEASON = "2526"

for code in CODES:
    fname = SEASON + "_" + code + ".csv"
    url = "https://www.football-data.co.uk/mmz4281/" + SEASON + "/" + code + ".csv"
    dest = os.path.join(RAW, fname)
    try:
        print("Downloading " + fname + " ...")
        urllib.request.urlretrieve(url, dest)
    except Exception as e:
        print("  FAILED " + fname + ": " + str(e))

print("Download step complete.")
