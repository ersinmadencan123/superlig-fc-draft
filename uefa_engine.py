"""
UEFA Avrupa Kupaları Motoru (2026/27 Modern 36 Takımlı İsviçre Modeli + Eleme Turları)
- UEFA Şampiyonlar Ligi (UCL): Play-Off + 36 Takım Lig Aşaması (8 Maç) + 9-24 Play-Off + Son 16 + ÇF + YF + Final
- UEFA Avrupa Ligi (UEL): Play-Off + 36 Takım Lig Aşaması (8 Maç) + 9-24 Play-Off + Son 16 + ÇF + YF + Final
- UEFA Konferans Ligi (UECL): Play-Off + 36 Takım Lig Aşaması (6 Maç) + 9-24 Play-Off + Son 16 + ÇF + YF + Final
"""
import random
from typing import Dict, List, Set, Tuple

from data.loader import CLUBS, LEAGUES, PLAYERS_BY_CLUB


def club_ovr(code: str) -> int:
    roster = sorted(PLAYERS_BY_CLUB.get(code, []), key=lambda p: p["ovr"], reverse=True)[:11]
    if not roster:
        return 73
    return round(sum(p["ovr"] for p in roster) / len(roster))


def club_summary(code: str) -> dict:
    c = CLUBS[code]
    return {
        "code": code,
        "name": c["name"],
        "short": c["short"],
        "league": c["league"],
        "country": c["country"],
        "primary": c["primary"],
        "secondary": c["secondary"],
        "uefaCoeff": c["uefaCoeff"],
        "ovr": club_ovr(code),
    }


def generate_swiss_schedule(team_codes: List[str], matchdays: int = 8) -> List[List[Tuple[str, str]]]:
    """
    36 takım için dengeli İsviçre modeli (Swiss Model) fikstürü üretir.
    - UCL & UEL: 8 hafta (her hafta 18 maç; her takım 4 iç saha + 4 deplasman = 8 farklı rakiple oynar)
    - UECL: 6 hafta (her hafta 18 maç; her takım 3 iç saha + 3 deplasman = 6 farklı rakiple oynar)
    Aynı ülke takımlarının Lig Aşaması'nda eşleşmemesine öncelik verir.
    """
    teams = list(team_codes)
    n = len(teams)
    if n % 2 == 1:
        teams.append(teams[0])
        n += 1

    # Pot/torba karıştırmalı dairesel eşleştirme ile garantili tekrarsız rakipler + dengeli Ev/Deplasman
    # Farklı ülkelerin karşılıklı denk gelmesi için kulüpleri ülke-torba sırasıyla dağıtıyoruz
    teams_sorted = sorted(
        teams,
        key=lambda c: (CLUBS.get(c, {}).get("uefaCoeff", 10.0) + random.uniform(-4, 4)),
        reverse=True,
    )
    # Torbaları çapraz diz (Pot 1, Pot 3, Pot 2, Pot 4)
    interleaved = []
    quarter = max(1, n // 4)
    pots = [teams_sorted[i:i + quarter] for i in range(0, n, quarter)]
    for p in pots:
        random.shuffle(p)
    max_len = max(len(p) for p in pots)
    for idx in range(max_len):
        for p in pots:
            if idx < len(p):
                interleaved.append(p[idx])

    arr = interleaved[:n]
    all_rounds: List[List[Tuple[str, str]]] = []
    home_counts = {c: 0 for c in arr}

    # Circle method gives n-1 completely unique matchdays; pick `matchdays` rounds!
    candidate_rounds = []
    work = arr[:]
    for r in range(min(n - 1, matchdays + 6)):
        pairs = []
        same_country_penalties = 0
        for i in range(n // 2):
            a = work[i]
            b = work[n - 1 - i]
            if CLUBS.get(a, {}).get("country") == CLUBS.get(b, {}).get("country"):
                same_country_penalties += 1
            pairs.append((a, b))
        candidate_rounds.append((same_country_penalties, pairs))
        last = work.pop()
        work.insert(1, last)

    # En az aynı-ülke çakışması olan `matchdays` haftayı seç
    candidate_rounds.sort(key=lambda item: item[0])
    chosen_rounds = [pairs for _, pairs in candidate_rounds[:matchdays]]
    random.shuffle(chosen_rounds)

    target_homes = matchdays // 2
    for r_idx, pairs in enumerate(chosen_rounds):
        week_matches: List[Tuple[str, str]] = []
        for a, b in pairs:
            # Ev/deplasman dengesi
            if home_counts[a] < home_counts[b] and home_counts[a] < target_homes:
                h, aw = a, b
            elif home_counts[b] < home_counts[a] and home_counts[b] < target_homes:
                h, aw = b, a
            elif (r_idx % 2 == 0 and home_counts[a] < target_homes) or home_counts[b] >= target_homes:
                h, aw = a, b
            else:
                h, aw = b, a
            home_counts[h] += 1
            week_matches.append((h, aw))
        all_rounds.append(week_matches)

    return all_rounds


def select_european_participants(tur_qualifiers: dict) -> dict:
    """
    Türkiye Süper Lig'den gelen temsilciler + tüm Avrupa liglerindeki kulüplerden
    UCL (36 takım + Play-off), UEL (36 takım + Play-off) ve UECL (36 takım + Play-off) katılımcılarını seçer.

    tur_qualifiers örneği:
    {
        "ucl_direct": ["GS"],
        "ucl_playoff": ["FB"],
        "uel_direct": ["BJK"],
        "uel_playoff": ["TS"],
        "uecl_playoff": ["IBFK"]
    }
    """
    used: Set[str] = set()
    for lst in tur_qualifiers.values():
        for c in lst:
            if c in CLUBS:
                used.add(c)

    # Tier-1 Avrupa kulüplerini liglerine göre katsayı + OVR sırasına diz
    league_ranked: Dict[str, List[str]] = {}
    for lid, lg in LEAGUES.items():
        if lid == "TUR_1" or lg.get("tier", 1) != 1:
            continue
        l_clubs = [code for code, ci in CLUBS.items() if ci["league"] == lid]
        l_clubs.sort(key=lambda c: (CLUBS[c]["uefaCoeff"] * 0.6 + club_ovr(c) * 0.8 + random.uniform(-1.5, 1.5)), reverse=True)
        league_ranked[lid] = l_clubs

    ucl_direct: List[str] = [c for c in tur_qualifiers.get("ucl_direct", []) if c in CLUBS]
    ucl_po_tur: List[str] = [c for c in tur_qualifiers.get("ucl_playoff", []) if c in CLUBS]
    uel_direct: List[str] = [c for c in tur_qualifiers.get("uel_direct", []) if c in CLUBS]
    uel_po_tur: List[str] = [c for c in tur_qualifiers.get("uel_playoff", []) if c in CLUBS]
    uecl_po_tur: List[str] = [c for c in tur_qualifiers.get("uecl_playoff", []) if c in CLUBS]

    # 1. Her ligin uefaSpots kontenjanına göre ata
    ucl_pool, uel_pool, uecl_pool = [], [], []
    leftover_tier1 = []

    for lid, ranked in league_ranked.items():
        spots = LEAGUES[lid].get("uefaSpots", {"ucl": 0, "uel": 0, "uecl": 0})
        n_ucl = int(spots.get("ucl", 0))
        n_uel = int(spots.get("uel", 0))
        n_uecl = int(spots.get("uecl", 0))

        idx = 0
        for _ in range(n_ucl):
            if idx < len(ranked) and ranked[idx] not in used:
                ucl_pool.append(ranked[idx]); used.add(ranked[idx])
            idx += 1
        for _ in range(n_uel):
            if idx < len(ranked) and ranked[idx] not in used:
                uel_pool.append(ranked[idx]); used.add(ranked[idx])
            idx += 1
        for _ in range(n_uecl):
            if idx < len(ranked) and ranked[idx] not in used:
                uecl_pool.append(ranked[idx]); used.add(ranked[idx])
            idx += 1
        while idx < len(ranked):
            if ranked[idx] not in used:
                leftover_tier1.append(ranked[idx])
            idx += 1

    leftover_tier1.sort(key=lambda c: (CLUBS[c]["uefaCoeff"], club_ovr(c)), reverse=True)

    def fill_to(target_list: List[str], needed: int):
        while len(target_list) < needed and leftover_tier1:
            c = leftover_tier1.pop(0)
            if c not in used:
                target_list.append(c)
                used.add(c)

    # UCL Play-Off: 7 eşleşme (14 takım -> 7 kazanan UCL'ye, 7 kaybeden UEL'ye!)
    n_ucl_po_ties = 7 if ucl_po_tur else 6
    ucl_direct_needed = 36 - n_ucl_po_ties

    ucl_pool.sort(key=lambda c: (CLUBS[c]["uefaCoeff"], club_ovr(c)), reverse=True)
    while len(ucl_direct) < ucl_direct_needed and ucl_pool:
        ucl_direct.append(ucl_pool.pop(0))
    fill_to(ucl_direct, ucl_direct_needed)

    ucl_po_teams = list(ucl_po_tur)
    while len(ucl_po_teams) < n_ucl_po_ties * 2 and ucl_pool:
        ucl_po_teams.append(ucl_pool.pop(0))
    fill_to(ucl_po_teams, n_ucl_po_ties * 2)

    # UEL: 36 takım = uel_direct + 7 (UCL PO kaybedeni) + n_uel_po_ties (UEL PO kazananı)
    n_uel_po_ties = 7 if uel_po_tur else 6
    uel_direct_needed = 36 - n_ucl_po_ties - n_uel_po_ties

    uel_pool.sort(key=lambda c: (CLUBS[c]["uefaCoeff"], club_ovr(c)), reverse=True)
    while len(uel_direct) < uel_direct_needed and uel_pool:
        uel_direct.append(uel_pool.pop(0))
    fill_to(uel_direct, uel_direct_needed)

    uel_po_teams = list(uel_po_tur)
    while len(uel_po_teams) < n_uel_po_ties * 2 and uel_pool:
        uel_po_teams.append(uel_pool.pop(0))
    fill_to(uel_po_teams, n_uel_po_ties * 2)

    # UECL: 36 takım = uecl_direct + n_uel_po_ties (UEL PO kaybedeni) + n_uecl_po_ties (UECL PO kazananı)
    n_uecl_po_ties = 8 if uecl_po_tur else 7
    uecl_direct_needed = 36 - n_uel_po_ties - n_uecl_po_ties

    uecl_direct: List[str] = []
    uecl_pool.sort(key=lambda c: (CLUBS[c]["uefaCoeff"], club_ovr(c)), reverse=True)
    while len(uecl_direct) < uecl_direct_needed and uecl_pool:
        uecl_direct.append(uecl_pool.pop(0))
    fill_to(uecl_direct, uecl_direct_needed)

    uecl_po_teams = list(uecl_po_tur)
    while len(uecl_po_teams) < n_uecl_po_ties * 2 and uecl_pool:
        uecl_po_teams.append(uecl_pool.pop(0))
    fill_to(uecl_po_teams, n_uecl_po_ties * 2)

    def make_ties(pool_teams: List[str]) -> List[dict]:
        # Seri başı vs seri başı olmayan eşleştirme (Türk takımları birbiriyle eşleşmesin)
        t = list(pool_teams)
        random.shuffle(t)
        ties = []
        for i in range(0, len(t) - 1, 2):
            ties.append({
                "id": f"po_{i // 2 + 1}",
                "home": t[i],
                "away": t[i + 1],
                "leg1": None,
                "leg2": None,
                "winner": None,
                "loser": None,
            })
        return ties

    all_involved = set(ucl_direct + ucl_po_teams + uel_direct + uel_po_teams + uecl_direct + uecl_po_teams)
    clubs_meta = {c: club_summary(c) for c in all_involved if c in CLUBS}

    return {
        "clubs": clubs_meta,
        "cups": {
            "UCL": {
                "id": "UCL",
                "name": "UEFA Şampiyonlar Ligi",
                "short": "UCL",
                "matchdays": 8,
                "directTeams": ucl_direct,
                "playoffTies": make_ties(ucl_po_teams),
            },
            "UEL": {
                "id": "UEL",
                "name": "UEFA Avrupa Ligi",
                "short": "UEL",
                "matchdays": 8,
                "directTeams": uel_direct,
                "playoffTies": make_ties(uel_po_teams),
            },
            "UECL": {
                "id": "UECL",
                "name": "UEFA Konferans Ligi",
                "short": "UECL",
                "matchdays": 6,
                "directTeams": uecl_direct,
                "playoffTies": make_ties(uecl_po_teams),
            },
        },
    }
