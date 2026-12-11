import asyncio
import os
import random
import time
import unicodedata
from pathlib import Path
from typing import Dict, List, Optional, Set

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from data.loader import (
    LEAGUES,
    CLUBS,
    PLAYERS,
    BASE_PLAYERS,
    PLAYERS_BY_ID,
    PLAYERS_BY_CLUB,
    PLAYERS_BY_LEAGUE,
    FORMATIONS,
    reload_all_data,
)
from uefa_engine import select_european_participants, generate_swiss_schedule, club_ovr

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="FC 27 Avrupa & Süper Lig Draft + Kariyer (UEFA)")


def _norm_tr(text: str) -> str:
    s = (
        str(text or "")
        .lower()
        .replace("ı", "i")
        .replace("ğ", "g")
        .replace("ü", "u")
        .replace("ş", "s")
        .replace("ö", "o")
        .replace("ç", "c")
    )
    return "".join(ch for ch in unicodedata.normalize("NFD", s) if unicodedata.category(ch) != "Mn")


# ==================== HELPER: POSITION & EA FC 27 MULTI-LEAGUE CHEMISTRY ====================

POS_GROUPS = {
    "GK": ["GK"],
    "RB": ["RB", "CB"],
    "LB": ["LB", "CB"],
    "CB": ["CB", "RB", "LB", "CDM"],
    "CDM": ["CDM", "CM", "CB"],
    "CM": ["CM", "CDM", "CAM"],
    "CAM": ["CAM", "CM", "ST", "LW", "RW"],
    "RM": ["RM", "RW", "LM", "RB"],
    "RW": ["RW", "RM", "LW", "ST"],
    "LM": ["LM", "LW", "RM", "LB"],
    "LW": ["LW", "LM", "RW", "ST"],
    "ST": ["ST", "CAM", "LW", "RW"],
}

TOP5_AND_TUR = {"TUR_1", "ENG_1", "ESP_1", "GER_1", "ITA_1", "FRA_1"}


def is_in_position(player: dict, slot_pos: str) -> bool:
    return player["pos"] == slot_pos or slot_pos in player.get("alt", [])


def calculate_squad_metrics(formation_key: str, starters: Dict[str, dict], subs: Dict[str, dict]) -> dict:
    """Gerçek EA FC 27 Çoklu-Lig (Lig + Kulüp + Ülke) 0–33 Kimya ve Kadro Reytingi hesaplayıcısı."""
    formation = FORMATIONS.get(formation_key, FORMATIONS["4-3-3"])
    slot_pos_map = {s["id"]: s["pos"] for s in formation["slots"]}

    club_counts: Dict[str, int] = {}
    league_counts: Dict[str, int] = {}
    nation_counts: Dict[str, int] = {}

    for sid, p in starters.items():
        if not p:
            continue
        target_pos = slot_pos_map.get(sid, "")
        if is_in_position(p, target_pos):
            is_hero = p.get("card") == "hero"
            lg = p.get("league") or CLUBS.get(p.get("club", ""), {}).get("league", "TUR_1")
            club_counts[p["club"]] = club_counts.get(p["club"], 0) + 1
            league_counts[lg] = league_counts.get(lg, 0) + (2 if is_hero else 1)
            nation_counts[p["nation"]] = nation_counts.get(p["nation"], 0) + 1

    player_chem: Dict[str, int] = {}
    total_chem = 0
    ovr_values = []
    att_vals, mid_vals, def_vals, gk_vals = [], [], [], []
    total_value = 0.0

    for sid, p in starters.items():
        if not p:
            continue
        total_value += float(p.get("value", 0))
        target_pos = slot_pos_map.get(sid, "")
        in_pos = is_in_position(p, target_pos)
        if not in_pos:
            chem = 0
            eff_ovr = max(55, p["ovr"] - 6)
        else:
            if p.get("card") == "hero":
                chem = 3
            else:
                chem = 0
                lg = p.get("league") or CLUBS.get(p.get("club", ""), {}).get("league", "TUR_1")
                # Kulüp eşikleri (2 -> +1, 4 -> +2, 7 -> +3)
                cc = club_counts.get(p["club"], 0)
                if cc >= 7:
                    chem += 3
                elif cc >= 4:
                    chem += 2
                elif cc >= 2:
                    chem += 1
                # Lig eşikleri (3 -> +1, 5 -> +2, 8 -> +3)
                lc = league_counts.get(lg, 0)
                if lc >= 8:
                    chem += 3
                elif lc >= 5:
                    chem += 2
                elif lc >= 3:
                    chem += 1
                # Ülke eşikleri (2 -> +1, 5 -> +2, 8 -> +3)
                nc = nation_counts.get(p["nation"], 0)
                if nc >= 8:
                    chem += 3
                elif nc >= 5:
                    chem += 2
                elif nc >= 2:
                    chem += 1
                chem = min(3, chem)
            eff_ovr = p["ovr"]

        player_chem[sid] = chem
        total_chem += chem
        ovr_values.append(eff_ovr)

        if target_pos == "GK":
            gk_vals.append(eff_ovr)
        elif target_pos in ("CB", "LB", "RB"):
            def_vals.append(eff_ovr)
        elif target_pos in ("CDM", "CM", "CAM", "LM", "RM"):
            mid_vals.append(eff_ovr)
        else:
            att_vals.append(eff_ovr)

    sub_ovrs = sorted([p["ovr"] for p in subs.values() if p], reverse=True)[:3]
    if ovr_values:
        avg_starters = sum(ovr_values) / len(ovr_values)
        if sub_ovrs:
            avg_sub = sum(sub_ovrs) / len(sub_ovrs)
            ovr = round(avg_starters * 0.88 + avg_sub * 0.12)
        else:
            ovr = round(avg_starters)
    else:
        ovr = 0

    att = round(sum(att_vals) / len(att_vals)) if att_vals else ovr
    mid = round(sum(mid_vals) / len(mid_vals)) if mid_vals else ovr
    dfn = round(sum(def_vals) / len(def_vals)) if def_vals else ovr
    gk = round(sum(gk_vals) / len(gk_vals)) if gk_vals else ovr

    return {
        "ovr": ovr,
        "chem": total_chem,
        "totalScore": ovr + total_chem,
        "totalValue": round(total_value, 1),
        "playerChem": player_chem,
        "att": att,
        "mid": mid,
        "def": dfn,
        "gk": gk,
        "pickedStarters": len([v for v in starters.values() if v]),
        "pickedSubs": len([v for v in subs.values() if v]),
    }


def _filter_by_league_pool(source: List[dict], league_pool: str) -> List[dict]:
    if league_pool == "tur_only":
        return [p for p in source if p.get("league") == "TUR_1"]
    if league_pool == "top5_tur":
        return [p for p in source if p.get("league") in TOP5_AND_TUR]
    if league_pool in LEAGUES:
        return [p for p in source if p.get("league") == league_pool]
    return source


def build_real_club_squad(club_code: str) -> dict:
    """Herhangi bir Avrupa veya Süper Lig kulübünün güncel 2026/27 ilk 11 ve yedeklerini üretir."""
    club_code = club_code.upper()
    if club_code not in CLUBS:
        raise HTTPException(status_code=404, detail=f"Kulüp bulunamadı: {club_code}")

    roster = sorted(PLAYERS_BY_CLUB.get(club_code, []), key=lambda x: x["ovr"], reverse=True)
    formation_key = "4-3-3"
    slots = FORMATIONS[formation_key]["slots"]
    starters: Dict[str, dict] = {}
    used: Set[str] = set()

    for sl in slots:
        match = next((p for p in roster if p["id"] not in used and is_in_position(p, sl["pos"])), None)
        if match:
            starters[sl["id"]] = match
            used.add(match["id"])

    for sl in slots:
        if sl["id"] in starters:
            continue
        near = POS_GROUPS.get(sl["pos"], [])
        match = next((p for p in roster if p["id"] not in used and p["pos"] in near), None)
        if not match:
            match = next((p for p in roster if p["id"] not in used), None)
        if match:
            starters[sl["id"]] = match
            used.add(match["id"])

    subs = {}
    for i, p in enumerate([x for x in roster if x["id"] not in used][:7], start=1):
        subs[f"sub{i}"] = p

    metrics = calculate_squad_metrics(formation_key, starters, subs)
    cinfo = CLUBS[club_code]
    return {
        "club": club_code,
        "name": cinfo["name"],
        "league": cinfo["league"],
        "leagueName": cinfo["leagueName"],
        "colors": [cinfo["primary"], cinfo["secondary"]],
        "formation": formation_key,
        "starters": starters,
        "subs": subs,
        "roster": roster,
        "metrics": metrics,
    }


def generate_offer(
    target_pos: str,
    exclude_names: Set[str],
    allow_specials: bool = True,
    count: int = 5,
    is_captain: bool = False,
    league_pool: str = "all_europe",
) -> List[dict]:
    """Belirli bir pozisyon ve seçili lig havuzu için 5 adet EA FC 27 Draft kartı üretir."""
    raw_source = PLAYERS if allow_specials else BASE_PLAYERS
    filtered = _filter_by_league_pool(raw_source, league_pool)
    if len(filtered) < 30:
        filtered = raw_source
    pool = [p for p in filtered if p["name"] not in exclude_names]

    if target_pos == "SUB":
        primary = pool
        secondary = []
    else:
        primary = [p for p in pool if p["pos"] == target_pos or target_pos in p.get("alt", [])]
        near_positions = POS_GROUPS.get(target_pos, [target_pos])
        secondary = [p for p in pool if p not in primary and p["pos"] in near_positions]

    candidates = primary[:]
    if len(candidates) < count * 2:
        candidates.extend(secondary)
    if len(candidates) < count:
        candidates.extend([p for p in pool if p not in candidates])

    # Çok büyük havuzda hızlı örnekleme için yüksek reyting ağırlıklı alt-küme
    if len(candidates) > 280:
        top_stars = [p for p in candidates if p["ovr"] >= 80 or p["isSpecial"]]
        others = [p for p in candidates if p["ovr"] < 80 and not p["isSpecial"]]
        candidates = top_stars + random.sample(others, k=min(140, len(others)))

    chosen: List[dict] = []
    chosen_names: Set[str] = set()

    def weight_for(p: dict) -> float:
        is_special = p["isSpecial"]
        if is_captain:
            if p["ovr"] >= 85:
                return 8.0 if not is_special else 5.5
            if p["ovr"] >= 81:
                return 4.5
            return 0.6
        if is_special:
            return 0.55 if p["card"] == "totw" else 0.35
        if p["ovr"] >= 85:
            return 3.8
        if p["ovr"] >= 80:
            return 3.2
        if p["ovr"] >= 76:
            return 2.4
        return 0.9

    attempts = 0
    while len(chosen) < count and candidates and attempts < 95:
        attempts += 1
        avail = [p for p in candidates if p["name"] not in chosen_names]
        if not avail:
            break
        weights = [weight_for(p) for p in avail]
        pick = random.choices(avail, weights=weights, k=1)[0]
        specials_in_chosen = sum(1 for c in chosen if c["isSpecial"])
        if pick["isSpecial"] and specials_in_chosen >= 2:
            continue
        chosen.append(pick)
        chosen_names.add(pick["name"])

    random.shuffle(chosen)
    return chosen


def generate_mystery_xi(clue_focus: str = "mixed", difficulty: str = "normal", league_pool: str = "tur_only") -> dict:
    formation_key = "4-3-3"
    slots = FORMATIONS[formation_key]["slots"]
    src = _filter_by_league_pool(BASE_PLAYERS, league_pool)
    min_ovr = 76 if (league_pool != "tur_only" and difficulty == "normal") else (75 if difficulty == "normal" else 0)
    pool = [p for p in src if p["ovr"] >= min_ovr]
    if len(pool) < 25:
        pool = src[:]

    used_ids: Set[str] = set()
    targets: Dict[str, dict] = {}

    for sl in slots:
        exact = [p for p in pool if p["id"] not in used_ids and is_in_position(p, sl["pos"])]
        if not exact:
            near = POS_GROUPS.get(sl["pos"], [])
            exact = [p for p in pool if p["id"] not in used_ids and p["pos"] in near]
        if not exact:
            exact = [p for p in pool if p["id"] not in used_ids]
        pick = random.choice(exact)
        used_ids.add(pick["id"])

        focus = clue_focus if clue_focus != "mixed" else random.choice(["rating", "value", "transfer"])
        targets[sl["id"]] = {
            "slotId": sl["id"],
            "pos": sl["pos"],
            "x": sl["x"],
            "y": sl["y"],
            "focus": focus,
            "player": pick,
        }

    return {
        "formation": formation_key,
        "clueFocus": clue_focus,
        "difficulty": difficulty,
        "leaguePool": league_pool,
        "slots": targets,
    }


def generate_transfer_chain_quiz(rounds: int = 10, league_pool: str = "all_europe") -> dict:
    src = _filter_by_league_pool(BASE_PLAYERS, league_pool)
    rich_pool = [p for p in src if len(p.get("career", [])) >= 3 and p["ovr"] >= 76]
    if len(rich_pool) < rounds:
        rich_pool = [p for p in src if len(p.get("career", [])) >= 2]
    selected = random.sample(rich_pool, k=min(rounds, len(rich_pool)))
    return {"rounds": len(selected), "questions": selected}


def generate_ai_squad(difficulty: int = 1, allow_specials: bool = True, league_pool: str = "all_europe") -> dict:
    formation_key = random.choice(list(FORMATIONS.keys()))
    formation = FORMATIONS[formation_key]
    used_names: Set[str] = set()
    starters: Dict[str, dict] = {}

    for i, slot in enumerate(formation["slots"]):
        offer = generate_offer(
            slot["pos"],
            used_names,
            allow_specials=allow_specials,
            is_captain=(i == 0),
            league_pool=league_pool,
        )
        if not offer:
            continue
        offer.sort(key=lambda x: x["ovr"], reverse=True)
        if difficulty >= 3:
            pick = offer[0]
        elif difficulty == 2:
            pick = random.choice(offer[:2])
        else:
            pick = random.choice(offer[:3])
        starters[slot["id"]] = pick
        used_names.add(pick["name"])

    metrics = calculate_squad_metrics(formation_key, starters, {})
    ai_names = [
        "UEFA All-Stars",
        "Boğaziçi Kartalları",
        "Avrupa Elit XI",
        "Kadıköy Fırtınası",
        "Aslanlar FC",
        "Champions XI",
    ]
    return {
        "name": random.choice(ai_names),
        "formation": formation_key,
        "starters": starters,
        "subs": {},
        "metrics": metrics,
    }


# ==================== LIVE MATCH SIMULATOR ====================

def pick_weighted_player(starters: Dict[str, dict], preferred_positions: List[str]) -> Optional[dict]:
    players = [p for p in starters.values() if p]
    if not players:
        return None
    preferred = [p for p in players if p["pos"] in preferred_positions]
    pool = preferred if preferred else players
    weights = [max(10, p["ovr"] - 60) for p in pool]
    return random.choices(pool, weights=weights, k=1)[0]


TACTIC_MODS = {
    "defensive": {"att": -3.5, "def": +4.0, "label": "Defansif"},
    "balanced": {"att": 0.0, "def": 0.0, "label": "Dengeli"},
    "attacking": {"att": +3.5, "def": -3.0, "label": "Ofansif"},
    "all_out": {"att": +6.5, "def": -6.0, "label": "Tüm Güçle Hücum"},
}

STYLE_MODS = {
    "balanced":   {"att": 0.0,  "mid": 0.0,  "def": 0.0,  "poss": 0,   "tempo": 0.0,  "label": "Dengeli Oyun"},
    "tiki_taka":  {"att": +1.5, "mid": +4.0, "def": +0.5, "poss": +12, "tempo": -0.02, "label": "Tiki-Taka"},
    "counter":    {"att": +4.5, "mid": -1.5, "def": +2.5, "poss": -10, "tempo": +0.03, "label": "Kontra Atak"},
    "gegenpress": {"att": +4.0, "mid": +3.0, "def": -2.0, "poss": +6,  "tempo": +0.06, "label": "Gegenpress"},
    "wing_play":  {"att": +3.5, "mid": +1.0, "def": -0.5, "poss": +2,  "tempo": +0.02, "label": "Kanat Oyunu"},
    "park_bus":   {"att": -4.5, "mid": -2.0, "def": +6.5, "poss": -14, "tempo": -0.06, "label": "Otobüs Çek"},
}


async def run_live_match(
    home_data: dict,
    away_data: dict,
    get_tactics,
    emit_event,
    tick_delay: float = 0.24,
    control: Optional[dict] = None,
) -> dict:
    home_m = home_data["metrics"]
    away_m = away_data["metrics"]

    state = {
        "homeName": home_data["name"],
        "awayName": away_data["name"],
        "homeOvr": home_m["ovr"],
        "homeChem": home_m["chem"],
        "awayOvr": away_m["ovr"],
        "awayChem": away_m["chem"],
        "homeScore": 0,
        "awayScore": 0,
        "minute": 0,
        "homeShots": 0,
        "awayShots": 0,
        "homeOnTarget": 0,
        "awayOnTarget": 0,
        "homeXG": 0.0,
        "awayXG": 0.0,
        "homePoss": 50,
        "events": [],
        "finished": False,
        "motm": None,
    }

    scorer_points: Dict[str, int] = {}
    await emit_event({"type": "match_start", "state": state})
    await asyncio.sleep(0.6)

    for minute in range(3, 93, 3):
        while control and control.get("paused"):
            if control.get("pending_subs"):
                while control["pending_subs"]:
                    sub = control["pending_subs"].pop(0)
                    ev = {
                        "minute": state["minute"],
                        "kind": "sub",
                        "side": sub.get("side", "home"),
                        "player": sub["inName"],
                        "text": f"🔄 OYUNCU DEĞİŞİKLİĞİ: {sub['outName']} çıktı, {sub['inName']} oyuna girdi!",
                    }
                    state["events"].append(ev)
                    state["homeOvr"] = home_data["metrics"]["ovr"]
                    state["homeChem"] = home_data["metrics"]["chem"]
                    state["awayOvr"] = away_data["metrics"]["ovr"]
                    state["awayChem"] = away_data["metrics"]["chem"]
                    await emit_event({"type": "match_tick", "state": state, "event": ev})
            await asyncio.sleep(0.12)

        if control and control.get("pending_subs"):
            while control["pending_subs"]:
                sub = control["pending_subs"].pop(0)
                ev = {
                    "minute": state["minute"],
                    "kind": "sub",
                    "side": sub.get("side", "home"),
                    "player": sub["inName"],
                    "text": f"🔄 OYUNCU DEĞİŞİKLİĞİ: {sub['outName']} çıktı, {sub['inName']} oyuna girdi!",
                }
                state["events"].append(ev)
                state["homeOvr"] = home_data["metrics"]["ovr"]
                state["homeChem"] = home_data["metrics"]["chem"]
                state["awayOvr"] = away_data["metrics"]["ovr"]
                state["awayChem"] = away_data["metrics"]["chem"]
                await emit_event({"type": "match_tick", "state": state, "event": ev})

        home_m = home_data["metrics"]
        away_m = away_data["metrics"]
        home_power = home_m["ovr"] + (home_m["chem"] / 33.0) * 6.5
        away_power = away_m["ovr"] + (away_m["chem"] / 33.0) * 6.5

        tactics = get_tactics()
        h_tac = TACTIC_MODS.get(tactics.get("home", "balanced"), TACTIC_MODS["balanced"])
        a_tac = TACTIC_MODS.get(tactics.get("away", "balanced"), TACTIC_MODS["balanced"])
        h_sty = STYLE_MODS.get(tactics.get("homeStyle", "balanced"), STYLE_MODS["balanced"])
        a_sty = STYLE_MODS.get(tactics.get("awayStyle", "balanced"), STYLE_MODS["balanced"])

        h_bonus = home_data.get("trainingBonus") or {}
        a_bonus = away_data.get("trainingBonus") or {}
        h_att = home_power + (home_m["att"] + float(h_bonus.get("att", 0)) - 77) * 0.35 + h_tac["att"] + h_sty["att"]
        h_def = home_power + (home_m["def"] + float(h_bonus.get("def", 0)) - 77) * 0.35 + h_tac["def"] + h_sty["def"]
        a_att = away_power + (away_m["att"] + float(a_bonus.get("att", 0)) - 77) * 0.35 + a_tac["att"] + a_sty["att"]
        a_def = away_power + (away_m["def"] + float(a_bonus.get("def", 0)) - 77) * 0.35 + a_tac["def"] + a_sty["def"]

        mid_diff = (home_m["mid"] + float(h_bonus.get("mid", 0)) + h_sty["mid"] + home_m["chem"] * 0.15) - (
            away_m["mid"] + float(a_bonus.get("mid", 0)) + a_sty["mid"] + away_m["chem"] * 0.15
        )
        poss_bonus = float(h_bonus.get("poss", 0)) - float(a_bonus.get("poss", 0))
        target_poss = max(
            25, min(76, round(50 + mid_diff * 1.0 + h_sty["poss"] - a_sty["poss"] + poss_bonus + random.uniform(-4, 4)))
        )
        state["homePoss"] = round(state["homePoss"] * 0.7 + target_poss * 0.3)
        state["minute"] = min(90, minute)

        event = None
        chance_rate = max(0.22, min(0.46, 0.34 + h_sty["tempo"] + a_sty["tempo"]))
        if random.random() < chance_rate:
            h_chance = max(0.26, min(0.74, 0.5 + (h_att - a_att) * 0.016))
            is_home = random.random() < h_chance

            att_team = home_data if is_home else away_data
            def_team = away_data if is_home else home_data
            att_score = h_att if is_home else a_att
            def_score = a_def if is_home else h_def
            def_gk = away_m["gk"] if is_home else home_m["gk"]
            side = "home" if is_home else "away"

            shooter = pick_weighted_player(att_team["starters"], ["ST", "LW", "RW", "CAM", "LM", "RM"])
            assister = pick_weighted_player(att_team["starters"], ["CAM", "CM", "LW", "RW", "LM", "RM", "LB", "RB"])
            keeper = pick_weighted_player(def_team["starters"], ["GK"])

            if shooter:
                if is_home:
                    state["homeShots"] += 1
                else:
                    state["awayShots"] += 1

                diff = att_score - (def_score * 0.7 + def_gk * 0.3)
                goal_prob = max(0.13, min(0.54, 0.28 + diff * 0.018))
                xg_val = round(random.uniform(0.08, 0.45) * (1 + max(-0.3, diff * 0.02)), 2)

                if is_home:
                    state["homeXG"] = round(state["homeXG"] + xg_val, 2)
                else:
                    state["awayXG"] = round(state["awayXG"] + xg_val, 2)

                roll = random.random()
                if roll < goal_prob:
                    if is_home:
                        state["homeScore"] += 1
                        state["homeOnTarget"] += 1
                    else:
                        state["awayScore"] += 1
                        state["awayOnTarget"] += 1

                    scorer_points[shooter["name"]] = scorer_points.get(shooter["name"], 0) + 3
                    assist_txt = ""
                    if assister and assister["name"] != shooter["name"] and random.random() < 0.75:
                        scorer_points[assister["name"]] = scorer_points.get(assister["name"], 0) + 1
                        assist_txt = f" (Asist: {assister['name']})"

                    phrases = [
                        f"GOL! {shooter['name']} ceza sahasından nefis bir vuruşla ağları havalandırdı!{assist_txt}",
                        f"GOL! {shooter['name']} kaleciyi çaresiz bıraktı, tribünler ayakta!{assist_txt}",
                        f"GOL! {shooter['name']} uzak köşeye harika bir plase bıraktı!{assist_txt}",
                        f"GOL! {shooter['name']} savunmanın arkasına sarktı ve bitirdi!{assist_txt}",
                    ]
                    event = {
                        "minute": state["minute"],
                        "kind": "goal",
                        "side": side,
                        "player": shooter["name"],
                        "text": random.choice(phrases),
                    }
                elif roll < goal_prob + 0.34:
                    if is_home:
                        state["homeOnTarget"] += 1
                    else:
                        state["awayOnTarget"] += 1
                    k_name = keeper["name"] if keeper else "Kaleci"
                    scorer_points[k_name] = scorer_points.get(k_name, 0) + 1
                    event = {
                        "minute": state["minute"],
                        "kind": "save",
                        "side": side,
                        "player": k_name,
                        "text": f"🧤 İnanılmaz kurtarış! {k_name}, {shooter['name']}'ın sert şutunu çıkardı!",
                    }
                else:
                    event = {
                        "minute": state["minute"],
                        "kind": "miss",
                        "side": side,
                        "player": shooter["name"],
                        "text": f"💨 {shooter['name']} kaleyi yokladı ama top az farkla auta gitti.",
                    }
        elif random.random() < 0.08:
            is_home = random.random() < 0.5
            team = home_data if is_home else away_data
            culprit = pick_weighted_player(team["starters"], ["CDM", "CB", "RB", "LB", "CM"])
            if culprit:
                event = {
                    "minute": state["minute"],
                    "kind": "yellow",
                    "side": "home" if is_home else "away",
                    "player": culprit["name"],
                    "text": f"🟨 {culprit['name']} kritik bir faul sonrası sarı kart gördü.",
                }

        if event:
            state["events"].append(event)

        await emit_event({"type": "match_tick", "state": state, "event": event})
        spd = max(0.25, min(4.0, float((control or {}).get("speed", 1.0))))
        base_wait = tick_delay / spd
        await asyncio.sleep(base_wait * (2.2 if event and event["kind"] == "goal" else 1.0))

    if scorer_points:
        motm_name = max(scorer_points.items(), key=lambda kv: kv[1])[0]
    else:
        all_p = list(home_data["starters"].values()) + list(away_data["starters"].values())
        motm_name = max(all_p, key=lambda p: p["ovr"])["name"] if all_p else "—"

    state["motm"] = motm_name
    state["finished"] = True
    await emit_event({"type": "match_end", "state": state})
    return state


# ==================== MULTIPLAYER ROOM MANAGER ====================

class RoomPlayer:
    def __init__(self, pid: str, name: str, ws: WebSocket, is_host: bool = False):
        self.id = pid
        self.name = name
        self.ws = ws
        self.is_host = is_host
        self.formation: Optional[str] = None
        self.formation_choices: List[str] = []
        self.starters: Dict[str, dict] = {}
        self.subs: Dict[str, dict] = {}
        self.pending_offers: Dict[str, List[dict]] = {}
        self.selected_club: Optional[str] = None
        self.ready: bool = False
        self.tactic: str = "balanced"
        self.style: str = "balanced"
        self.points: int = 0
        self.wins: int = 0
        self.draws: int = 0
        self.losses: int = 0
        self.gf: int = 0
        self.ga: int = 0
        self.mystery_score: int = 0
        self.mystery_solved: int = 0
        self.mystery_done: bool = False

    def picked_names(self) -> Set[str]:
        names = set()
        for p in self.starters.values():
            if p:
                names.add(p["name"])
        for p in self.subs.values():
            if p:
                names.add(p["name"])
        return names

    def metrics(self) -> dict:
        if not self.formation:
            return {"ovr": 0, "chem": 0, "totalScore": 0, "totalValue": 0, "playerChem": {}, "att": 0, "mid": 0, "def": 0, "gk": 0, "pickedStarters": 0, "pickedSubs": 0}
        return calculate_squad_metrics(self.formation, self.starters, self.subs)

    def public_summary(self) -> dict:
        m = self.metrics()
        return {
            "id": self.id,
            "name": self.name,
            "isHost": self.is_host,
            "formation": self.formation,
            "selectedClub": self.selected_club,
            "ready": self.ready,
            "ovr": m["ovr"],
            "chem": m["chem"],
            "totalScore": m["totalScore"],
            "pickedCount": m["pickedStarters"] + m["pickedSubs"],
            "pickedStarters": m["pickedStarters"],
            "pickedSubs": m["pickedSubs"],
            "points": self.points,
            "wins": self.wins,
            "draws": self.draws,
            "losses": self.losses,
            "gf": self.gf,
            "ga": self.ga,
            "mysteryScore": self.mystery_score,
            "mysterySolved": self.mystery_solved,
            "mysteryDone": self.mystery_done,
        }


class Room:
    def __init__(
        self,
        code: str,
        mode: str = "simultaneous",
        allow_specials: bool = True,
        clue_focus: str = "mixed",
        league_pool: str = "all_europe",
    ):
        self.code = code
        self.mode = mode
        self.allow_specials = False if mode in ("authentic_draft", "real_clubs", "mystery_xi", "transfer_chain") else allow_specials
        self.clue_focus = clue_focus
        self.league_pool = league_pool
        self.phase = "lobby"
        self.players: Dict[str, RoomPlayer] = {}
        self.global_claimed_names: Set[str] = set()
        self.mystery_puzzle: Optional[dict] = None
        self.match_task: Optional[asyncio.Task] = None
        self.match_history: List[dict] = []
        self.created_at = time.time()

    def state_payload(self) -> dict:
        return {
            "code": self.code,
            "mode": self.mode,
            "allowSpecials": self.allow_specials,
            "clueFocus": self.clue_focus,
            "leaguePool": self.league_pool,
            "phase": self.phase,
            "players": [p.public_summary() for p in self.players.values()],
            "matchHistory": self.match_history,
        }

    async def broadcast(self, msg: dict):
        dead = []
        for pid, p in list(self.players.items()):
            try:
                await p.ws.send_json(msg)
            except Exception:
                dead.append(pid)
        for pid in dead:
            self.players.pop(pid, None)


ROOMS: Dict[str, Room] = {}


def generate_room_code() -> str:
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(50):
        code = "".join(random.choices(chars, k=5))
        if code not in ROOMS:
            return code
    return "".join(random.choices(chars, k=6))


# ==================== REST ENDPOINTS ====================

class CreateRoomReq(BaseModel):
    mode: str = "simultaneous"
    allowSpecials: bool = True
    clueFocus: str = "mixed"
    leaguePool: str = "all_europe"


class SoloOfferReq(BaseModel):
    pos: str
    excludeNames: List[str] = []
    allowSpecials: bool = True
    isCaptain: bool = False
    leaguePool: str = "all_europe"


class SoloMetricsReq(BaseModel):
    formation: str
    starters: Dict[str, dict]
    subs: Dict[str, dict] = {}


class SoloAISquadReq(BaseModel):
    difficulty: int = 1
    allowSpecials: bool = True
    leaguePool: str = "all_europe"


class MysteryReq(BaseModel):
    clueFocus: str = "mixed"
    difficulty: str = "normal"
    leaguePool: str = "tur_only"


class UEFAInitReq(BaseModel):
    turQualifiers: Dict[str, List[str]]


class SwissScheduleReq(BaseModel):
    teamCodes: List[str]
    matchdays: int = 8


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "leagues": len(LEAGUES),
        "clubs": len(CLUBS),
        "basePlayers": len(BASE_PLAYERS),
        "players": len(PLAYERS),
        "rooms": len(ROOMS),
    }


@app.get("/api/meta")
def get_meta():
    """Hafif başlangıç verisi: formasyonlar, lig özetleri, kulüp özetleri ve Süper Lig temel oyuncu havuzu."""
    tur_players = PLAYERS_BY_LEAGUE.get("TUR_1", [])
    return {
        "formations": FORMATIONS,
        "leagues": list(LEAGUES.values()),
        "clubs": CLUBS,
        "totalPlayers": len(PLAYERS),
        "totalBasePlayers": len(BASE_PLAYERS),
        "basePlayers": tur_players,  # Süper Lig hızlı başlangıç için; tüm Avrupa /api/players/search ile anlık sorgulanır
    }


@app.get("/api/leagues")
def get_leagues():
    return {"leagues": list(LEAGUES.values())}


@app.get("/api/players/search")
def search_players(
    q: str = "",
    league: str = "",
    club: str = "",
    pos: str = "",
    maxPrice: float = 9999.0,
    minOvr: int = 0,
    excludeClub: str = "",
    limit: int = Query(default=60, le=250),
):
    """Tüm Avrupa (~5.500+ oyuncu) üzerinde <15ms filtreli arama."""
    qn = _norm_tr(q.strip())
    if league and league != "ALL" and league in PLAYERS_BY_LEAGUE:
        source = PLAYERS_BY_LEAGUE[league]
    elif league == "top5_tur":
        source = [p for lid in TOP5_AND_TUR for p in PLAYERS_BY_LEAGUE.get(lid, [])]
    elif league == "tur_only":
        source = PLAYERS_BY_LEAGUE.get("TUR_1", [])
    elif club and club.upper() in PLAYERS_BY_CLUB:
        source = PLAYERS_BY_CLUB[club.upper()]
    else:
        source = BASE_PLAYERS

    pos_u = pos.upper().strip()
    ex_club = excludeClub.upper().strip()
    cl_filter = club.upper().strip()

    def match_pos(p_pos: str) -> bool:
        if not pos_u:
            return True
        if pos_u == "DEF":
            return p_pos in ("CB", "LB", "RB")
        if pos_u == "MID":
            return p_pos in ("CDM", "CM", "CAM", "LM", "RM")
        if pos_u == "FWD":
            return p_pos in ("ST", "LW", "RW")
        return p_pos == pos_u

    results = []
    for p in source:
        if ex_club and p["club"] == ex_club:
            continue
        if cl_filter and p["club"] != cl_filter:
            continue
        if p["ovr"] < minOvr:
            continue
        if not match_pos(p["pos"]):
            continue
        ask_price = round(max(0.8, p["value"] * 1.1), 1)
        if ask_price > maxPrice:
            continue
        if qn and qn not in _norm_tr(p["name"]) and qn not in _norm_tr(p["clubName"]):
            continue
        results.append(p)

    results.sort(key=lambda x: (x["ovr"], x["value"]), reverse=True)
    return {"players": results[:limit], "totalMatched": len(results)}


@app.get("/api/players/random")
def random_players(leaguePool: str = "all_europe", count: int = 20):
    pool = _filter_by_league_pool(BASE_PLAYERS, leaguePool)
    if not pool:
        pool = BASE_PLAYERS
    sample = random.sample(pool, k=min(max(2, count), 80, len(pool)))
    return {"players": sample}


@app.get("/api/clubs")
def list_clubs(league: str = "TUR_1"):
    lid = league.upper().strip()
    out = []
    for code, info in CLUBS.items():
        if lid and lid != "ALL" and info["league"] != lid:
            continue
        roster = sorted(PLAYERS_BY_CLUB.get(code, []), key=lambda x: x["ovr"], reverse=True)
        top11 = roster[:11]
        ovr = round(sum(p["ovr"] for p in top11) / len(top11)) if top11 else 72
        tot_val = round(sum(p["value"] for p in top11), 1)
        out.append({
            "code": code,
            "name": info["name"],
            "short": info["short"],
            "league": info["league"],
            "leagueName": info["leagueName"],
            "country": info["country"],
            "colors": [info["primary"], info["secondary"]],
            "ovr": ovr,
            "chem": 33,
            "totalValue": tot_val,
            "uefaCoeff": info["uefaCoeff"],
            "budget": info["budget"],
            "playerCount": len(roster),
            "starPlayer": roster[0]["name"] if roster else "",
            "starOvr": roster[0]["ovr"] if roster else 0,
        })
    out.sort(key=lambda x: (x["ovr"], x["totalValue"]), reverse=True)
    return {"clubs": out}


@app.get("/api/clubs/{club_code}/squad")
def get_club_squad(club_code: str):
    return build_real_club_squad(club_code)


@app.post("/api/uefa/init-season")
def api_uefa_init(req: UEFAInitReq):
    return select_european_participants(req.turQualifiers)


@app.post("/api/uefa/swiss-schedule")
def api_uefa_swiss(req: SwissScheduleReq):
    rounds = generate_swiss_schedule(req.teamCodes, matchdays=req.matchdays)
    return {"rounds": rounds}


@app.post("/api/mystery-xi/new")
def new_mystery_xi(req: MysteryReq):
    return generate_mystery_xi(clue_focus=req.clueFocus, difficulty=req.difficulty, league_pool=req.leaguePool)


@app.get("/api/transfer-chain/new")
def new_transfer_chain(rounds: int = 10, leaguePool: str = "all_europe"):
    return generate_transfer_chain_quiz(rounds=min(20, max(5, rounds)), league_pool=leaguePool)


@app.post("/api/rooms")
def create_room(req: CreateRoomReq):
    code = generate_room_code()
    room = Room(
        code=code,
        mode=req.mode,
        allow_specials=req.allowSpecials,
        clue_focus=req.clueFocus,
        league_pool=req.leaguePool,
    )
    ROOMS[code] = room
    return {"code": code, "mode": room.mode, "allowSpecials": room.allow_specials, "leaguePool": room.league_pool}


@app.post("/api/solo/offer")
def solo_offer(req: SoloOfferReq):
    offer = generate_offer(
        req.pos,
        set(req.excludeNames),
        allow_specials=req.allowSpecials,
        is_captain=req.isCaptain,
        league_pool=req.leaguePool,
    )
    return {"offer": offer}


@app.post("/api/solo/metrics")
def solo_metrics(req: SoloMetricsReq):
    return calculate_squad_metrics(req.formation, req.starters, req.subs)


@app.post("/api/solo/ai-squad")
def solo_ai_squad(req: SoloAISquadReq):
    return generate_ai_squad(difficulty=req.difficulty, allow_specials=req.allowSpecials, league_pool=req.leaguePool)


# ==================== WEBSOCKET: SOLO LIVE MATCH ====================

@app.websocket("/ws/solo-match")
async def solo_match_ws(ws: WebSocket):
    await ws.accept()
    tactics = {"home": "balanced", "away": "balanced", "homeStyle": "balanced", "awayStyle": "balanced"}
    control = {"paused": False, "pending_subs": [], "speed": 1.0}
    try:
        init = await ws.receive_json()
        home_data = init["home"]
        away_data = init["away"]
        user_side = "away" if init.get("userSide") == "away" else "home"

        async def listen_controls():
            try:
                while True:
                    msg = await ws.receive_json()
                    mtype = msg.get("type")
                    if mtype == "set_tactic":
                        tactics[user_side] = msg.get("tactic", "balanced")
                    elif mtype == "set_style":
                        style_key = "homeStyle" if user_side == "home" else "awayStyle"
                        tactics[style_key] = msg.get("style", "balanced")
                    elif mtype == "set_speed":
                        try:
                            control["speed"] = max(0.5, min(4.0, float(msg.get("speed", 1.0))))
                        except Exception:
                            pass
                    elif mtype == "pause":
                        control["paused"] = True
                    elif mtype == "resume":
                        control["paused"] = False
                    elif mtype == "substitute":
                        out_slot = msg.get("outSlot")
                        in_player = msg.get("inPlayer")
                        target_team = home_data if user_side == "home" else away_data
                        if out_slot and in_player and out_slot in target_team["starters"]:
                            out_p = target_team["starters"][out_slot]
                            target_team["starters"][out_slot] = in_player
                            target_team["metrics"] = calculate_squad_metrics(
                                target_team.get("formation", "4-3-3"),
                                target_team["starters"],
                                {},
                            )
                            control["pending_subs"].append({
                                "side": user_side,
                                "outName": out_p["name"],
                                "inName": in_player["name"],
                            })
            except Exception:
                pass

        listener = asyncio.create_task(listen_controls())

        async def emit(payload):
            await ws.send_json(payload)

        await run_live_match(home_data, away_data, lambda: tactics, emit, tick_delay=0.22, control=control)
        listener.cancel()
    except (WebSocketDisconnect, Exception):
        pass


# ==================== WEBSOCKET: ONLINE MULTIPLAYER ROOM ====================

async def run_room_tournament(room: Room):
    room.phase = "matching"
    room.match_history = []
    plist = list(room.players.values())
    for p in plist:
        p.points = p.wins = p.draws = p.losses = p.gf = p.ga = 0

    await room.broadcast({"type": "room_state", "room": room.state_payload()})

    fixtures = []
    for i in range(len(plist)):
        for j in range(i + 1, len(plist)):
            fixtures.append((plist[i], plist[j]))

    for idx, (home_p, away_p) in enumerate(fixtures):
        if home_p.id not in room.players or away_p.id not in room.players:
            continue
        home_p.tactic = "balanced"
        away_p.tactic = "balanced"

        h_label = f"{home_p.name} ({CLUBS[home_p.selected_club]['short']})" if home_p.selected_club and home_p.selected_club in CLUBS else home_p.name
        a_label = f"{away_p.name} ({CLUBS[away_p.selected_club]['short']})" if away_p.selected_club and away_p.selected_club in CLUBS else away_p.name

        home_data = {
            "id": home_p.id,
            "name": h_label,
            "formation": home_p.formation,
            "starters": home_p.starters,
            "metrics": home_p.metrics(),
        }
        away_data = {
            "id": away_p.id,
            "name": a_label,
            "formation": away_p.formation,
            "starters": away_p.starters,
            "metrics": away_p.metrics(),
        }

        await room.broadcast({
            "type": "fixture_announce",
            "fixtureIndex": idx + 1,
            "totalFixtures": len(fixtures),
            "homeId": home_p.id,
            "awayId": away_p.id,
            "homeName": h_label,
            "awayName": a_label,
        })
        await asyncio.sleep(1.3)

        def get_tactics():
            return {
                "home": home_p.tactic,
                "away": away_p.tactic,
                "homeStyle": home_p.style,
                "awayStyle": away_p.style,
            }

        async def emit(payload):
            payload["homeId"] = home_p.id
            payload["awayId"] = away_p.id
            await room.broadcast(payload)

        result = await run_live_match(home_data, away_data, get_tactics, emit, tick_delay=0.24)

        hs, as_ = result["homeScore"], result["awayScore"]
        home_p.gf += hs
        home_p.ga += as_
        away_p.gf += as_
        away_p.ga += hs
        if hs > as_:
            home_p.wins += 1
            home_p.points += 3
            away_p.losses += 1
        elif as_ > hs:
            away_p.wins += 1
            away_p.points += 3
            home_p.losses += 1
        else:
            home_p.draws += 1
            away_p.draws += 1
            home_p.points += 1
            away_p.points += 1

        room.match_history.append({
            "homeName": h_label,
            "awayName": a_label,
            "homeScore": hs,
            "awayScore": as_,
            "motm": result["motm"],
        })
        await room.broadcast({"type": "room_state", "room": room.state_payload()})
        if idx < len(fixtures) - 1:
            await asyncio.sleep(3.2)

    room.phase = "finished"
    standings = sorted(
        [p.public_summary() for p in room.players.values()],
        key=lambda x: (x["points"], x["gf"] - x["ga"], x["gf"]),
        reverse=True,
    )
    await room.broadcast({
        "type": "tournament_finished",
        "standings": standings,
        "room": room.state_payload(),
    })


@app.websocket("/ws/room/{code}")
async def room_ws(ws: WebSocket, code: str):
    code = code.upper().strip()
    room = ROOMS.get(code)
    if not room:
        await ws.accept()
        await ws.send_json({"type": "error", "message": "Oda bulunamadı! Oda kodunu kontrol et."})
        await ws.close()
        return

    await ws.accept()
    player: Optional[RoomPlayer] = None

    try:
        while True:
            data = await ws.receive_json()
            mtype = data.get("type")

            if mtype == "join":
                name = str(data.get("name", "Oyuncu")).strip()[:18] or "Oyuncu"
                pid = str(data.get("playerId", "")).strip() or f"p_{random.randint(10000,99999)}"
                if len(room.players) >= 8 and pid not in room.players:
                    await ws.send_json({"type": "error", "message": "Oda dolu (maksimum 8 oyuncu)."})
                    continue

                is_host = len(room.players) == 0
                player = RoomPlayer(pid=pid, name=name, ws=ws, is_host=is_host)
                room.players[pid] = player

                await ws.send_json({
                    "type": "joined",
                    "playerId": pid,
                    "isHost": is_host,
                    "room": room.state_payload(),
                })
                await room.broadcast({"type": "room_state", "room": room.state_payload()})
                await room.broadcast({
                    "type": "chat",
                    "sender": "Sistem",
                    "text": f"⚽ {name} odaya katıldı!",
                    "system": True,
                })

            elif not player:
                continue

            elif mtype == "chat":
                text = str(data.get("text", "")).strip()[:200]
                if text:
                    await room.broadcast({
                        "type": "chat",
                        "sender": player.name,
                        "text": text,
                        "system": False,
                    })

            elif mtype == "start_draft":
                if not player.is_host:
                    continue
                if len(room.players) < 2:
                    await ws.send_json({"type": "error", "message": "Online oyun için odada en az 2 kişi olmalı!"})
                    continue

                room.global_claimed_names.clear()
                room.match_history = []
                for p in room.players.values():
                    p.formation = None
                    p.starters = {}
                    p.subs = {}
                    p.pending_offers = {}
                    p.selected_club = None
                    p.ready = False
                    p.mystery_score = 0
                    p.mystery_solved = 0
                    p.mystery_done = False

                if room.mode == "mystery_xi":
                    room.phase = "mystery"
                    room.mystery_puzzle = generate_mystery_xi(
                        clue_focus=room.clue_focus, difficulty="normal", league_pool=room.league_pool
                    )
                    await room.broadcast({"type": "room_state", "room": room.state_payload()})
                    await room.broadcast({"type": "mystery_started", "puzzle": room.mystery_puzzle})

                elif room.mode == "transfer_chain":
                    room.phase = "mystery"
                    quiz = generate_transfer_chain_quiz(rounds=10, league_pool=room.league_pool)
                    await room.broadcast({"type": "room_state", "room": room.state_payload()})
                    await room.broadcast({"type": "transfer_chain_started", "quiz": quiz})

                elif room.mode == "real_clubs":
                    room.phase = "club_select"
                    await room.broadcast({"type": "room_state", "room": room.state_payload()})
                    await room.broadcast({"type": "club_select_started"})

                else:
                    room.phase = "drafting"
                    all_forms = list(FORMATIONS.keys())
                    for p in room.players.values():
                        p.formation_choices = random.sample(all_forms, k=min(5, len(all_forms)))
                    await room.broadcast({"type": "room_state", "room": room.state_payload()})
                    for p in room.players.values():
                        await p.ws.send_json({
                            "type": "draft_started",
                            "formationChoices": p.formation_choices,
                        })

            elif mtype == "select_real_club":
                if room.phase != "club_select":
                    continue
                club_code = str(data.get("club", "")).upper()
                if club_code not in CLUBS:
                    continue
                sq = build_real_club_squad(club_code)
                player.selected_club = club_code
                player.formation = sq["formation"]
                player.starters = sq["starters"]
                player.subs = sq["subs"]
                player.ready = True
                await room.broadcast({"type": "room_state", "room": room.state_payload()})
                await room.broadcast({
                    "type": "chat",
                    "sender": "Sistem",
                    "text": f"🏟️ {player.name}, {CLUBS[club_code]['name']} takımını seçti! ({sq['metrics']['ovr']} OVR)",
                    "system": True,
                })
                if len(room.players) >= 2 and all(p.ready for p in room.players.values()):
                    if room.match_task and not room.match_task.done():
                        room.match_task.cancel()
                    room.match_task = asyncio.create_task(run_room_tournament(room))

            elif mtype == "mystery_progress":
                if room.phase != "mystery":
                    continue
                player.mystery_score = int(data.get("score", 0))
                player.mystery_solved = int(data.get("solved", 0))
                player.mystery_done = bool(data.get("done", False))
                await room.broadcast({"type": "room_state", "room": room.state_payload()})
                if all(p.mystery_done for p in room.players.values()):
                    room.phase = "finished"
                    standings = sorted(
                        [p.public_summary() for p in room.players.values()],
                        key=lambda x: (x["mysteryScore"], x["mysterySolved"]),
                        reverse=True,
                    )
                    await room.broadcast({
                        "type": "mystery_finished",
                        "standings": standings,
                        "room": room.state_payload(),
                    })

            elif mtype == "select_formation":
                fkey = data.get("formation")
                if fkey in FORMATIONS and room.phase == "drafting":
                    player.formation = fkey
                    player.starters = {}
                    player.subs = {}
                    player.pending_offers = {}
                    await ws.send_json({
                        "type": "formation_confirmed",
                        "formation": fkey,
                        "metrics": player.metrics(),
                    })
                    await room.broadcast({"type": "room_state", "room": room.state_payload()})

            elif mtype == "request_offer":
                if room.phase != "drafting" or not player.formation:
                    continue
                slot_key = data.get("slotKey")
                target_pos = data.get("pos", "SUB")

                existing = player.pending_offers.get(slot_key)
                if existing and room.mode != "unique_pool":
                    await ws.send_json({"type": "offer", "slotKey": slot_key, "cards": existing})
                    continue

                exclude = set(player.picked_names())
                if room.mode == "unique_pool":
                    exclude |= room.global_claimed_names

                is_cap = len(player.starters) == 0 and not slot_key.startswith("sub")
                cards = generate_offer(
                    target_pos,
                    exclude,
                    allow_specials=room.allow_specials,
                    is_captain=is_cap,
                    league_pool=room.league_pool,
                )
                player.pending_offers[slot_key] = cards
                await ws.send_json({"type": "offer", "slotKey": slot_key, "cards": cards})

            elif mtype == "pick_player":
                if room.phase != "drafting" or not player.formation:
                    continue
                slot_key = data.get("slotKey")
                card_id = data.get("cardId")
                offer = player.pending_offers.get(slot_key, [])
                chosen = next((c for c in offer if c["id"] == card_id), None)
                if not chosen:
                    continue

                if room.mode == "unique_pool" and chosen["name"] in room.global_claimed_names:
                    await ws.send_json({
                        "type": "error",
                        "message": f"{chosen['name']} az önce başka bir oyuncu tarafından seçildi! Yeni kartlar aç.",
                    })
                    player.pending_offers.pop(slot_key, None)
                    continue

                if slot_key.startswith("sub"):
                    player.subs[slot_key] = chosen
                else:
                    player.starters[slot_key] = chosen

                player.pending_offers.pop(slot_key, None)
                if room.mode == "unique_pool":
                    room.global_claimed_names.add(chosen["name"])

                await ws.send_json({
                    "type": "squad_update",
                    "starters": player.starters,
                    "subs": player.subs,
                    "metrics": player.metrics(),
                })
                await room.broadcast({"type": "room_state", "room": room.state_payload()})

            elif mtype == "swap_players":
                if room.phase != "drafting" or not player.formation or player.ready:
                    continue
                a = data.get("slotA")
                b = data.get("slotB")
                if not a or not b or a == b:
                    continue

                def get_slot(sk):
                    return player.subs.get(sk) if sk.startswith("sub") else player.starters.get(sk)

                def set_slot(sk, val):
                    target = player.subs if sk.startswith("sub") else player.starters
                    if val is None:
                        target.pop(sk, None)
                    else:
                        target[sk] = val

                va, vb = get_slot(a), get_slot(b)
                set_slot(a, vb)
                set_slot(b, va)

                await ws.send_json({
                    "type": "squad_update",
                    "starters": player.starters,
                    "subs": player.subs,
                    "metrics": player.metrics(),
                })
                await room.broadcast({"type": "room_state", "room": room.state_payload()})

            elif mtype == "ready_squad":
                if room.phase != "drafting" or not player.formation:
                    continue
                if len(player.starters) < 11:
                    await ws.send_json({"type": "error", "message": "İlk 11'in tamamını seçmeden hazır olamazsın!"})
                    continue
                player.ready = True
                await room.broadcast({"type": "room_state", "room": room.state_payload()})
                await room.broadcast({
                    "type": "chat",
                    "sender": "Sistem",
                    "text": f"✅ {player.name} kadrosunu onayladı! ({player.metrics()['ovr']} OVR • {player.metrics()['chem']} Kimya)",
                    "system": True,
                })
                if len(room.players) >= 2 and all(p.ready for p in room.players.values()):
                    if room.match_task and not room.match_task.done():
                        room.match_task.cancel()
                    room.match_task = asyncio.create_task(run_room_tournament(room))

            elif mtype == "set_tactic":
                tac = data.get("tactic", "balanced")
                if tac in TACTIC_MODS:
                    player.tactic = tac
                    await room.broadcast({
                        "type": "tactic_changed",
                        "playerId": player.id,
                        "playerName": player.name,
                        "tactic": tac,
                        "label": TACTIC_MODS[tac]["label"],
                    })

            elif mtype == "set_style":
                sty = data.get("style", "balanced")
                if sty in STYLE_MODS:
                    player.style = sty
                    await room.broadcast({
                        "type": "tactic_changed",
                        "playerId": player.id,
                        "playerName": player.name,
                        "tactic": sty,
                        "label": STYLE_MODS[sty]["label"],
                    })

            elif mtype == "react":
                emoji = str(data.get("emoji", "🔥"))[:4]
                await room.broadcast({
                    "type": "reaction",
                    "sender": player.name,
                    "emoji": emoji,
                })

            elif mtype == "rematch":
                if not player.is_host:
                    continue
                room.phase = "lobby"
                for p in room.players.values():
                    p.ready = False
                    p.formation = None
                    p.starters = {}
                    p.subs = {}
                    p.selected_club = None
                    p.mystery_done = False
                await room.broadcast({"type": "room_state", "room": room.state_payload()})

    except WebSocketDisconnect:
        if player and player.id in room.players:
            room.players.pop(player.id, None)
            if not room.players:
                ROOMS.pop(code, None)
            else:
                if player.is_host:
                    next(iter(room.players.values())).is_host = True
                await room.broadcast({"type": "room_state", "room": room.state_payload()})
                await room.broadcast({
                    "type": "chat",
                    "sender": "Sistem",
                    "text": f"🚪 {player.name} odadan ayrıldı.",
                    "system": True,
                })


# ==================== STATIC FRONTEND ====================

STATIC_DIR.mkdir(exist_ok=True)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
def serve_index():
    return FileResponse(str(STATIC_DIR / "index.html"))


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", 8080))
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=False)
