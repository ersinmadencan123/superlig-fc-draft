"""
Modüler FC 27 Tüm Avrupa Ligleri & Oyuncu Yükleyici (RAM İndeksli O(1) Erişim)
"""
import json
from pathlib import Path
from typing import Dict, List

DATA_DIR = Path(__file__).resolve().parent
LEAGUES_DIR = DATA_DIR / "leagues"
NATIONS_FILE = DATA_DIR / "nations.json"
SPECIALS_FILE = DATA_DIR / "specials_fc27.json"

POS_NORMALIZE = {
    "RWB": "RB",
    "LWB": "LB",
    "CF": "CAM",
    "LF": "LW",
    "RF": "RW",
    "SS": "CAM",
    "DM": "CDM",
    "AM": "CAM",
    "GK": "GK", "CB": "CB", "LB": "LB", "RB": "RB",
    "CDM": "CDM", "CM": "CM", "CAM": "CAM", "LM": "LM", "RM": "RM",
    "LW": "LW", "RW": "RW", "ST": "ST",
}

LEAGUE_ORDER = [
    "TUR_1",
    "ENG_1", "ESP_1", "GER_1", "ITA_1", "FRA_1",
    "NED_1", "POR_1", "BEL_1",
    "SCO_1", "AUT_1", "SUI_1", "DEN_1", "NOR_1", "SWE_1", "POL_1", "ROU_1", "EUR_ROW",
    "ENG_2", "ESP_2", "GER_2", "ITA_2", "FRA_2",
]

FORMATIONS = {
    "4-3-3": {
        "name": "4-3-3 Hücum",
        "slots": [
            {"id": "gk", "pos": "GK", "x": 50, "y": 89},
            {"id": "lb", "pos": "LB", "x": 15, "y": 70},
            {"id": "cb1", "pos": "CB", "x": 38, "y": 73},
            {"id": "cb2", "pos": "CB", "x": 62, "y": 73},
            {"id": "rb", "pos": "RB", "x": 85, "y": 70},
            {"id": "cm1", "pos": "CM", "x": 26, "y": 48},
            {"id": "cdm", "pos": "CDM", "x": 50, "y": 53},
            {"id": "cm2", "pos": "CM", "x": 74, "y": 48},
            {"id": "lw", "pos": "LW", "x": 18, "y": 22},
            {"id": "st", "pos": "ST", "x": 50, "y": 16},
            {"id": "rw", "pos": "RW", "x": 82, "y": 22},
        ],
    },
    "4-4-2": {
        "name": "4-4-2 Klasik",
        "slots": [
            {"id": "gk", "pos": "GK", "x": 50, "y": 89},
            {"id": "lb", "pos": "LB", "x": 15, "y": 70},
            {"id": "cb1", "pos": "CB", "x": 38, "y": 73},
            {"id": "cb2", "pos": "CB", "x": 62, "y": 73},
            {"id": "rb", "pos": "RB", "x": 85, "y": 70},
            {"id": "lm", "pos": "LM", "x": 15, "y": 45},
            {"id": "cm1", "pos": "CM", "x": 38, "y": 48},
            {"id": "cm2", "pos": "CM", "x": 62, "y": 48},
            {"id": "rm", "pos": "RM", "x": 85, "y": 45},
            {"id": "st1", "pos": "ST", "x": 36, "y": 18},
            {"id": "st2", "pos": "ST", "x": 64, "y": 18},
        ],
    },
    "4-2-3-1": {
        "name": "4-2-3-1 Geniş",
        "slots": [
            {"id": "gk", "pos": "GK", "x": 50, "y": 89},
            {"id": "lb", "pos": "LB", "x": 15, "y": 70},
            {"id": "cb1", "pos": "CB", "x": 38, "y": 73},
            {"id": "cb2", "pos": "CB", "x": 62, "y": 73},
            {"id": "rb", "pos": "RB", "x": 85, "y": 70},
            {"id": "cdm1", "pos": "CDM", "x": 36, "y": 54},
            {"id": "cdm2", "pos": "CDM", "x": 64, "y": 54},
            {"id": "lm", "pos": "LM", "x": 17, "y": 33},
            {"id": "cam", "pos": "CAM", "x": 50, "y": 35},
            {"id": "rm", "pos": "RM", "x": 83, "y": 33},
            {"id": "st", "pos": "ST", "x": 50, "y": 15},
        ],
    },
    "3-5-2": {
        "name": "3-5-2 Kontrollü",
        "slots": [
            {"id": "gk", "pos": "GK", "x": 50, "y": 89},
            {"id": "cb1", "pos": "CB", "x": 24, "y": 72},
            {"id": "cb2", "pos": "CB", "x": 50, "y": 74},
            {"id": "cb3", "pos": "CB", "x": 76, "y": 72},
            {"id": "lm", "pos": "LM", "x": 14, "y": 44},
            {"id": "cdm1", "pos": "CDM", "x": 36, "y": 53},
            {"id": "cdm2", "pos": "CDM", "x": 64, "y": 53},
            {"id": "rm", "pos": "RM", "x": 86, "y": 44},
            {"id": "cam", "pos": "CAM", "x": 50, "y": 34},
            {"id": "st1", "pos": "ST", "x": 36, "y": 16},
            {"id": "st2", "pos": "ST", "x": 64, "y": 16},
        ],
    },
    "4-1-2-1-2": {
        "name": "4-1-2-1-2 Baklava",
        "slots": [
            {"id": "gk", "pos": "GK", "x": 50, "y": 89},
            {"id": "lb", "pos": "LB", "x": 15, "y": 70},
            {"id": "cb1", "pos": "CB", "x": 38, "y": 73},
            {"id": "cb2", "pos": "CB", "x": 62, "y": 73},
            {"id": "rb", "pos": "RB", "x": 85, "y": 70},
            {"id": "cdm", "pos": "CDM", "x": 50, "y": 56},
            {"id": "cm1", "pos": "CM", "x": 27, "y": 43},
            {"id": "cm2", "pos": "CM", "x": 73, "y": 43},
            {"id": "cam", "pos": "CAM", "x": 50, "y": 31},
            {"id": "st1", "pos": "ST", "x": 36, "y": 15},
            {"id": "st2", "pos": "ST", "x": 64, "y": 15},
        ],
    },
    "4-3-2-1": {
        "name": "4-3-2-1 Noel Ağacı",
        "slots": [
            {"id": "gk", "pos": "GK", "x": 50, "y": 89},
            {"id": "lb", "pos": "LB", "x": 15, "y": 70},
            {"id": "cb1", "pos": "CB", "x": 38, "y": 73},
            {"id": "cb2", "pos": "CB", "x": 62, "y": 73},
            {"id": "rb", "pos": "RB", "x": 85, "y": 70},
            {"id": "cm1", "pos": "CM", "x": 25, "y": 50},
            {"id": "cdm", "pos": "CDM", "x": 50, "y": 54},
            {"id": "cm2", "pos": "CM", "x": 75, "y": 50},
            {"id": "lw", "pos": "CAM", "x": 32, "y": 31},
            {"id": "rw", "pos": "CAM", "x": 68, "y": 31},
            {"id": "st", "pos": "ST", "x": 50, "y": 15},
        ],
    },
}

LEAGUES: Dict[str, dict] = {}
CLUBS: Dict[str, dict] = {}
BASE_PLAYERS: List[dict] = []
SPECIAL_PLAYERS: List[dict] = []
PLAYERS: List[dict] = []
PLAYERS_BY_ID: Dict[str, dict] = {}
PLAYERS_BY_CLUB: Dict[str, List[dict]] = {}
PLAYERS_BY_LEAGUE: Dict[str, List[dict]] = {}
NATIONS: Dict[str, dict] = {}


def _card_tier(ovr: int) -> str:
    if ovr >= 78:
        return "gold_rare"
    if ovr >= 75:
        return "gold_common"
    return "silver"


def _default_stats(ovr: int, pos: str) -> dict:
    if pos == "GK":
        return {"PAC": ovr, "SHO": max(50, ovr - 2), "PAS": max(50, ovr - 5), "DRI": min(95, ovr + 1), "DEF": 48, "PHY": max(55, ovr - 2)}
    if pos in ("CB", "LB", "RB"):
        return {"PAC": ovr - (4 if pos == "CB" else -3), "SHO": max(42, ovr - 24), "PAS": max(55, ovr - 8), "DRI": max(55, ovr - 7), "DEF": ovr, "PHY": min(94, ovr + 2)}
    if pos in ("CDM", "CM", "CAM"):
        return {"PAC": max(58, ovr - 4), "SHO": max(58, ovr - 5), "PAS": min(95, ovr + 2), "DRI": ovr, "DEF": max(48, ovr - (2 if pos == "CDM" else 14)), "PHY": max(58, ovr - 3)}
    return {"PAC": min(96, ovr + 4), "SHO": ovr, "PAS": max(58, ovr - 5), "DRI": min(96, ovr + 2), "DEF": max(34, ovr - 36), "PHY": max(55, ovr - 5)}


def reload_all_data():
    LEAGUES.clear()
    CLUBS.clear()
    BASE_PLAYERS.clear()
    SPECIAL_PLAYERS.clear()
    PLAYERS.clear()
    PLAYERS_BY_ID.clear()
    PLAYERS_BY_CLUB.clear()
    PLAYERS_BY_LEAGUE.clear()
    NATIONS.clear()

    if NATIONS_FILE.exists():
        with open(NATIONS_FILE, "r", encoding="utf-8") as f:
            NATIONS.update(json.load(f))

    raw_files = []
    if LEAGUES_DIR.exists():
        for fp in sorted(LEAGUES_DIR.glob("*.json")):
            try:
                with open(fp, "r", encoding="utf-8") as f:
                    doc = json.load(f)
                lid = doc["league"]["id"]
                raw_files.append((lid, doc))
            except Exception as exc:
                print(f"[loader] Warning: failed to load {fp.name}: {exc}")

    # Sort so TUR_1 is processed first (protects verified Turkish transfers from duplicate names)
    order_rank = {lid: i for i, lid in enumerate(LEAGUE_ORDER)}
    raw_files.sort(key=lambda item: order_rank.get(item[0], 999))

    seen_ids = set()
    seen_club_codes = set()
    seen_tur_names = set()

    for lid, doc in raw_files:
        lg = doc["league"]
        LEAGUES[lid] = {
            "id": lid,
            "name": lg["name"],
            "country": lg.get("country", "EUR"),
            "tier": int(lg.get("tier", 1)),
            "uefaSpots": lg.get("uefaSpots", {"ucl": 0, "uel": 0, "uecl": 0}),
            "clubCount": 0,
            "playerCount": 0,
        }
        PLAYERS_BY_LEAGUE[lid] = []

        for c in doc.get("clubs", []):
            ccode = str(c["code"]).upper()
            if ccode in seen_club_codes:
                ccode = f"{lid}_{ccode}"
            seen_club_codes.add(ccode)

            primary = c.get("primary", "#1e293b")
            secondary = c.get("secondary", "#f8fafc")
            CLUBS[ccode] = {
                "code": ccode,
                "name": c["name"],
                "short": str(c.get("short", c["name"][:3])).upper()[:4],
                "league": lid,
                "leagueName": lg["name"],
                "country": c.get("country", lg.get("country", "EUR")),
                "primary": primary,
                "secondary": secondary,
                "uefaCoeff": float(c.get("uefaCoeff", 12.0)),
                "budget": float(c.get("budget", 15.0)),
            }
            PLAYERS_BY_CLUB[ccode] = []
            LEAGUES[lid]["clubCount"] += 1

            for idx, p in enumerate(c.get("players", [])):
                pname = str(p["name"]).strip()
                if lid != "TUR_1" and pname.lower() in seen_tur_names:
                    # Skip duplicate of player already transferred to Süper Lig in 2026/27
                    continue
                if lid == "TUR_1":
                    seen_tur_names.add(pname.lower())

                pid = str(p.get("id") or f"{ccode.lower()}_{idx}").lower()
                if pid in seen_ids:
                    pid = f"{ccode.lower()}_{pid}_{idx}"
                seen_ids.add(pid)

                ovr = max(55, min(95, int(p.get("ovr", 72))))
                raw_pos = str(p.get("pos", "CM")).upper()
                pos = POS_NORMALIZE.get(raw_pos, "CM")
                alt = [POS_NORMALIZE[a.upper()] for a in p.get("alt", []) if a.upper() in POS_NORMALIZE and POS_NORMALIZE[a.upper()] != pos]

                nat = str(p.get("nation", c.get("country", "EUR"))).upper()
                nat_info = NATIONS.get(nat, {"flag": "🏳️", "name": nat})

                raw_stats = p.get("stats") or _default_stats(ovr, pos)
                stats = {
                    "PAC": int(raw_stats.get("PAC", ovr)),
                    "SHO": int(raw_stats.get("SHO", ovr - 5)),
                    "PAS": int(raw_stats.get("PAS", ovr - 3)),
                    "DRI": int(raw_stats.get("DRI", ovr)),
                    "DEF": int(raw_stats.get("DEF", 50)),
                    "PHY": int(raw_stats.get("PHY", ovr - 2)),
                }

                prev_club = str(p.get("prevClub") or "Altyapı")
                career = p.get("career")
                if not career or not isinstance(career, list):
                    career = [prev_club, c["name"]] if prev_club != "Altyapı" else [f"{c['name']} Altyapı", c["name"]]

                val = float(p.get("value", round(max(0.4, (ovr - 64) * 1.4), 1)))
                card = _card_tier(ovr)

                p_obj = {
                    "id": pid,
                    "name": pname,
                    "ovr": ovr,
                    "pos": pos,
                    "alt": alt,
                    "club": ccode,
                    "clubName": c["name"],
                    "clubShort": CLUBS[ccode]["short"],
                    "clubColors": [primary, secondary],
                    "league": lid,
                    "leagueName": lg["name"],
                    "nation": nat,
                    "nationName": nat_info["name"],
                    "flag": nat_info["flag"],
                    "value": val,
                    "prevClub": prev_club,
                    "career": career,
                    "age": int(p.get("age", 25)),
                    "card": card,
                    "isSpecial": False,
                    "stats": stats,
                }
                BASE_PLAYERS.append(p_obj)
                PLAYERS_BY_ID[pid] = p_obj
                PLAYERS_BY_CLUB[ccode].append(p_obj)
                PLAYERS_BY_LEAGUE[lid].append(p_obj)
                LEAGUES[lid]["playerCount"] += 1

    # Load special cards (TOTW / TOTS / Hero)
    if SPECIALS_FILE.exists():
        try:
            with open(SPECIALS_FILE, "r", encoding="utf-8") as f:
                sp_list = json.load(f)
            for sp in sp_list:
                ccode = sp.get("club", "GS")
                cinfo = CLUBS.get(ccode, {
                    "name": ccode,
                    "short": ccode[:3],
                    "league": sp.get("league", "TUR_1"),
                    "leagueName": LEAGUES.get(sp.get("league", "TUR_1"), {}).get("name", "Avrupa"),
                    "primary": "#1e293b",
                    "secondary": "#f5c451",
                })
                nat = str(sp.get("nation", "TR")).upper()
                nat_info = NATIONS.get(nat, {"flag": "🏳️", "name": nat})
                pid = sp["id"]
                if pid in seen_ids:
                    pid = f"sp_{pid}"
                seen_ids.add(pid)
                sp_obj = {
                    "id": pid,
                    "name": sp["name"],
                    "ovr": int(sp["ovr"]),
                    "pos": POS_NORMALIZE.get(sp["pos"], "CM"),
                    "alt": [POS_NORMALIZE[a] for a in sp.get("alt", []) if a in POS_NORMALIZE],
                    "club": ccode,
                    "clubName": cinfo["name"],
                    "clubShort": cinfo["short"],
                    "clubColors": [cinfo["primary"], cinfo["secondary"]],
                    "league": cinfo["league"],
                    "leagueName": cinfo["leagueName"],
                    "nation": nat,
                    "nationName": nat_info["name"],
                    "flag": nat_info["flag"],
                    "value": float(sp.get("value", 0.0)),
                    "prevClub": sp.get("prevClub", "Altyapı"),
                    "career": sp.get("career", [sp.get("prevClub", "Altyapı"), cinfo["name"]]),
                    "age": int(sp.get("age", 27)),
                    "card": sp.get("card", "totw"),
                    "isSpecial": True,
                    "stats": sp["stats"],
                }
                SPECIAL_PLAYERS.append(sp_obj)
                PLAYERS_BY_ID[pid] = sp_obj
        except Exception as exc:
            print(f"[loader] Warning: failed to load specials: {exc}")

    PLAYERS.extend(BASE_PLAYERS)
    PLAYERS.extend(SPECIAL_PLAYERS)


reload_all_data()
