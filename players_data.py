"""
EA Sports FC 27 • 2026–27 Trendyol Süper Lig Tam Oyuncu Veritabanı
- Tüm 18 Trendyol Süper Lig kulübü (2026–27 sezonu)
- EA FC 27 / SoFIFA reytingleri
- Transfermarkt piyasa değerleri (€M) ve geldiği takımlar (prevClub)
"""

CLUBS = {
    "GS":   {"name": "Galatasaray",          "short": "GS",  "primary": "#A90432", "secondary": "#FDB912"},
    "FB":   {"name": "Fenerbahçe",           "short": "FB",  "primary": "#002D72", "secondary": "#FFED00"},
    "BJK":  {"name": "Beşiktaş",             "short": "BJK", "primary": "#1A1A1A", "secondary": "#FFFFFF"},
    "TS":   {"name": "Trabzonspor",          "short": "TS",  "primary": "#800020", "secondary": "#3BB9FF"},
    "IBFK": {"name": "İstanbul Başakşehir",  "short": "BFK", "primary": "#F37021", "secondary": "#1A2B49"},
    "GOZ":  {"name": "Göztepe",              "short": "GÖZ", "primary": "#E30A17", "secondary": "#FFD700"},
    "SAM":  {"name": "Samsunspor",           "short": "SAM", "primary": "#D50000", "secondary": "#FFFFFF"},
    "EYP":  {"name": "Eyüpspor",             "short": "EYP", "primary": "#4B1E78", "secondary": "#F5C400"},
    "KAS":  {"name": "Kasımpaşa",            "short": "KAS", "primary": "#1C3F94", "secondary": "#FFFFFF"},
    "KON":  {"name": "Konyaspor",            "short": "KON", "primary": "#007A3D", "secondary": "#FFFFFF"},
    "ALA":  {"name": "Alanyaspor",           "short": "ALA", "primary": "#F26522", "secondary": "#00843D"},
    "RIZ":  {"name": "Çaykur Rizespor",      "short": "RİZ", "primary": "#0055A5", "secondary": "#009A44"},
    "GFK":  {"name": "Gaziantep FK",         "short": "GFK", "primary": "#C8102E", "secondary": "#111111"},
    "KOC":  {"name": "Kocaelispor",          "short": "KOC", "primary": "#007A33", "secondary": "#111111"},
    "GEN":  {"name": "Gençlerbirliği",       "short": "GEN", "primary": "#C8102E", "secondary": "#111111"},
    "AMD":  {"name": "Amed SK",              "short": "AMD", "primary": "#006847", "secondary": "#CE1126"},
    "COR":  {"name": "Çorum FK",             "short": "ÇOR", "primary": "#D50000", "secondary": "#111111"},
    "ERZ":  {"name": "Erzurumspor FK",       "short": "ERZ", "primary": "#0057B8", "secondary": "#FFFFFF"},
}

NATION_FLAGS = {
    "TR": "🇹🇷", "NG": "🇳🇬", "AR": "🇦🇷", "DE": "🇩🇪", "UY": "🇺🇾",
    "CO": "🇨🇴", "BR": "🇧🇷", "PT": "🇵🇹", "MA": "🇲🇦", "SK": "🇸🇰",
    "HR": "🇭🇷", "PL": "🇵🇱", "NL": "🇳🇱", "GH": "🇬🇭", "BA": "🇧🇦",
    "RS": "🇷🇸", "IT": "🇮🇹", "ME": "🇲🇪", "CD": "🇨🇩", "CI": "🇨🇮",
    "HU": "🇭🇺", "GA": "🇬🇦", "SN": "🇸🇳", "XK": "🇽🇰", "AL": "🇦🇱",
    "NO": "🇳🇴", "FR": "🇫🇷", "ENG": "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "AT": "🇦🇹", "UA": "🇺🇦",
    "DZ": "🇩🇿", "DK": "🇩🇰", "CM": "🇨🇲", "TN": "🇹🇳", "SI": "🇸🇮",
    "SE": "🇸🇪", "GM": "🇬🇲", "RO": "🇷🇴", "GR": "🇬🇷", "BE": "🇧🇪",
    "ES": "🇪🇸", "CH": "🇨🇭", "JP": "🇯🇵", "CV": "🇨🇻", "ML": "🇲🇱",
    "EG": "🇪🇬", "IL": "🇮🇱", "MG": "🇲🇬", "SCO": "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "VE": "🇻🇪",
    "CZ": "🇨🇿", "US": "🇺🇸", "MX": "🇲🇽", "GN": "🇬🇳", "BF": "🇧🇫",
    "KR": "🇰🇷", "PA": "🇵🇦", "RU": "🇷🇺",
}

NATION_NAMES = {
    "TR": "Türkiye", "NG": "Nijerya", "AR": "Arjantin", "DE": "Almanya", "UY": "Uruguay",
    "CO": "Kolombiya", "BR": "Brezilya", "PT": "Portekiz", "MA": "Fas", "SK": "Slovakya",
    "HR": "Hırvatistan", "PL": "Polonya", "NL": "Hollanda", "GH": "Gana", "BA": "Bosna-Hersek",
    "RS": "Sırbistan", "IT": "İtalya", "ME": "Karadağ", "CD": "Kongo DC", "CI": "Fildişi Sahili",
    "HU": "Macaristan", "GA": "Gabon", "SN": "Senegal", "XK": "Kosova", "AL": "Arnavutluk",
    "NO": "Norveç", "FR": "Fransa", "ENG": "İngiltere", "AT": "Avusturya", "UA": "Ukrayna",
    "DZ": "Cezayir", "DK": "Danimarka", "CM": "Kamerun", "TN": "Tunus", "SI": "Slovenya",
    "SE": "İsveç", "GM": "Gambiya", "RO": "Romanya", "GR": "Yunanistan", "BE": "Belçika",
    "ES": "İspanya", "CH": "İsviçre", "JP": "Japonya", "CV": "Yeşil Burun", "ML": "Mali",
    "EG": "Mısır", "IL": "İsrail", "MG": "Madagaskar", "SCO": "İskoçya", "VE": "Venezuela",
    "CZ": "Çekya", "US": "ABD", "MX": "Meksika", "GN": "Gine", "BF": "Burkina Faso",
    "KR": "Güney Kore", "PA": "Panama", "RU": "Rusya",
}


def _card_tier(ovr: int) -> str:
    if ovr >= 78:
        return "gold_rare"
    if ovr >= 75:
        return "gold_common"
    return "silver"


def _p(pid, name, ovr, pos, club, nation, stats, value=2.5, prev_club="Altyapı", age=25, card=None, alt=None, career=None):
    c_type = card or _card_tier(ovr)
    club_name = CLUBS[club]["name"]
    chain = career if career else ([prev_club, club_name] if prev_club != "Altyapı" else [f"{club_name} Altyapı", club_name])
    return {
        "id": pid,
        "name": name,
        "ovr": ovr,
        "pos": pos,
        "alt": alt or [],
        "club": club,
        "clubName": club_name,
        "clubShort": CLUBS[club]["short"],
        "clubColors": [CLUBS[club]["primary"], CLUBS[club]["secondary"]],
        "nation": nation,
        "nationName": NATION_NAMES.get(nation, nation),
        "flag": NATION_FLAGS.get(nation, "🏳️"),
        "value": float(value),         # Transfermarkt piyasa değeri (€M)
        "prevClub": prev_club,         # Transfer olduğu önceki takım
        "career": chain,               # Transfer zinciri (kulüp geçmişi)
        "age": age,
        "card": c_type,                # gold_rare, gold_common, silver, totw, tots, hero
        "isSpecial": c_type in ("totw", "tots", "hero"),
        "stats": {
            "PAC": stats[0],
            "SHO": stats[1],
            "PAS": stats[2],
            "DRI": stats[3],
            "DEF": stats[4],
            "PHY": stats[5],
        },
    }


PLAYERS = [
    # ==================== 1. GALATASARAY (2026-27 Resmi Kadro • FC 27) ====================
    _p("gs_osimhen", "Victor Osimhen", 85, "ST", "GS", "NG", [89, 85, 68, 82, 42, 85], 75.0, "Napoli", 27, career=["Wolfsburg", "Charleroi", "Lille", "Napoli", "Galatasaray"]),
    _p("gs_leao", "Rafael Leão", 83, "LW", "GS", "PT", [92, 79, 78, 87, 34, 78], 55.0, "AC Milan", 27, alt=["LM", "ST"], career=["Sporting CP", "Lille", "AC Milan", "Galatasaray"]),
    _p("gs_gundogan", "İlkay Gündoğan", 82, "CM", "GS", "DE", [60, 78, 85, 83, 71, 70], 8.0, "Manchester City", 36, alt=["CAM", "CDM"], career=["Borussia Dortmund", "Manchester City", "FC Barcelona", "Manchester City", "Galatasaray"]),
    _p("gs_torreira", "Lucas Torreira", 81, "CDM", "GS", "UY", [75, 69, 79, 80, 82, 79], 16.0, "Arsenal", 30, alt=["CM"], career=["Sampdoria", "Arsenal", "Atlético Madrid", "Fiorentina", "Galatasaray"]),
    _p("gs_sane", "Leroy Sané", 80, "RW", "GS", "DE", [88, 79, 78, 85, 39, 67], 28.0, "Bayern Münih", 30, alt=["LW", "RM"], career=["Schalke 04", "Manchester City", "Bayern Münih", "Galatasaray"]),
    _p("gs_sara", "Gabriel Sara", 80, "CM", "GS", "BR", [75, 77, 83, 81, 71, 76], 22.0, "Norwich City", 27, alt=["CAM", "CDM"], career=["São Paulo", "Norwich City", "Galatasaray"]),
    _p("gs_baris", "Barış Alper Yılmaz", 80, "RM", "GS", "TR", [89, 77, 74, 80, 62, 85], 25.0, "Ankara Keçiörengücü", 26, alt=["RW", "LW", "LM"], career=["Rize Özel İdare", "Ankara Demirspor", "Ankara Keçiörengücü", "Galatasaray"]),
    _p("gs_ugurcan", "Uğurcan Çakır", 80, "GK", "GS", "TR", [81, 78, 74, 83, 49, 79], 12.0, "Trabzonspor", 30, career=["1461 Trabzon", "Trabzonspor", "Galatasaray"]),
    _p("gs_davinson", "Davinson Sánchez", 80, "CB", "GS", "CO", [81, 50, 67, 70, 81, 83], 20.0, "Tottenham", 30, career=["Atlético Nacional", "Ajax", "Tottenham", "Galatasaray"]),
    _p("gs_singo", "Wilfried Singo", 80, "RB", "GS", "CI", [87, 63, 72, 76, 78, 83], 24.0, "AS Monaco", 25, alt=["CB"], career=["Torino", "AS Monaco", "Galatasaray"]),
    _p("gs_yunus", "Yunus Akgün", 79, "RW", "GS", "TR", [84, 76, 77, 83, 46, 65], 16.0, "Leicester City", 26, alt=["RM", "CAM"], career=["Galatasaray", "Adana Demirspor", "Leicester City", "Galatasaray"]),
    _p("gs_abdulkerim", "Abdülkerim Bardakcı", 79, "CB", "GS", "TR", [71, 58, 73, 70, 80, 82], 8.0, "Konyaspor", 32, alt=["LB"], career=["Adana Demirspor", "Denizlispor", "Altay", "Konyaspor", "Galatasaray"]),
    _p("gs_batrakov", "Aleksey Batrakov", 78, "CAM", "GS", "RU", [78, 76, 80, 81, 54, 66], 18.0, "Lokomotiv Moskova", 21, alt=["CM"], career=["Lokomotiv Moskova", "Galatasaray"]),
    _p("gs_ugochukwu", "Lesley Ugochukwu", 78, "CDM", "GS", "FR", [74, 64, 75, 76, 78, 82], 18.0, "Chelsea", 22, alt=["CM"], career=["Stade Rennais", "Chelsea", "Southampton", "Galatasaray"]),
    _p("gs_lemina", "Mario Lemina", 78, "CDM", "GS", "GA", [75, 69, 75, 78, 78, 82], 7.5, "Wolverhampton", 33, alt=["CM"], career=["Juventus", "Southampton", "OGC Nice", "Wolverhampton", "Galatasaray"]),
    _p("gs_sallai", "Roland Sallai", 78, "RM", "GS", "HU", [83, 75, 73, 79, 64, 77], 10.0, "SC Freiburg", 29, alt=["RB", "RW"], career=["Palermo", "APOEL", "SC Freiburg", "Galatasaray"]),
    _p("gs_bitshiabu", "El-Chadaille Bitshiabu", 77, "CB", "GS", "FR", [76, 44, 67, 66, 78, 83], 15.0, "RB Leipzig", 21, career=["Paris Saint-Germain", "RB Leipzig", "Galatasaray"]),
    _p("gs_jakobs", "Ismail Jakobs", 77, "LB", "GS", "SN", [85, 58, 71, 75, 74, 77], 8.5, "AS Monaco", 27, alt=["LM"], career=["1. FC Köln", "AS Monaco", "Galatasaray"]),
    _p("gs_eren", "Eren Elmalı", 76, "LB", "GS", "TR", [81, 56, 70, 73, 74, 75], 6.0, "Trabzonspor", 26, career=["Kasımpaşa", "Trabzonspor", "Galatasaray"]),
    _p("gs_kaan", "Kaan Ayhan", 75, "CB", "GS", "TR", [65, 64, 74, 71, 76, 77], 4.0, "Sassuolo", 32, alt=["RB", "CDM"], career=["Schalke 04", "Fortuna Düsseldorf", "Sassuolo", "Galatasaray"]),
    _p("gs_gunay", "Günay Güvenç", 75, "GK", "GS", "TR", [76, 74, 70, 77, 45, 75], 1.5, "Gaziantep FK", 35, career=["Beşiktaş", "Göztepe", "Gaziantep FK", "Galatasaray"]),

    # ==================== 2. FENERBAHÇE (2026-27 Resmi Kadro • FC 27) ====================
    _p("fb_kante", "N'Golo Kanté", 83, "CDM", "FB", "FR", [76, 66, 79, 81, 85, 82], 12.0, "Al-Ittihad", 35, alt=["CM"], career=["SM Caen", "Leicester City", "Chelsea", "Al-Ittihad", "Fenerbahçe"]),
    _p("fb_greenwood", "Mason Greenwood", 83, "RW", "FB", "ENG", [86, 84, 78, 85, 42, 72], 38.0, "Olympique Marsilya", 25, alt=["RM", "ST"], career=["Manchester United", "Getafe", "Olympique Marsilya", "Fenerbahçe"]),
    _p("fb_ederson", "Ederson", 82, "GK", "FB", "BR", [82, 80, 90, 84, 62, 81], 22.0, "Manchester City", 33, career=["Rio Ave", "Benfica", "Manchester City", "Fenerbahçe"]),
    _p("fb_lukaku", "Romelu Lukaku", 82, "ST", "FB", "BE", [77, 84, 73, 75, 39, 87], 18.0, "Napoli", 33, career=["Manchester United", "Inter Milan", "Chelsea", "AS Roma", "Napoli", "Fenerbahçe"]),
    _p("fb_asensio", "Marco Asensio", 82, "CAM", "FB", "ES", [78, 82, 83, 83, 45, 66], 20.0, "Paris Saint-Germain", 30, alt=["RW", "RM"], career=["Espanyol", "Real Madrid", "Paris Saint-Germain", "Aston Villa", "Fenerbahçe"]),
    _p("fb_guendouzi", "Mattéo Guendouzi", 81, "CDM", "FB", "FR", [77, 71, 80, 81, 79, 82], 28.0, "Lazio", 27, alt=["CM"], career=["Arsenal", "Hertha Berlin", "Olympique Marsilya", "Lazio", "Fenerbahçe"]),
    _p("fb_skriniar", "Milan Škriniar", 81, "CB", "FB", "SK", [69, 44, 67, 68, 83, 83], 15.0, "Paris Saint-Germain", 31, career=["Sampdoria", "Inter Milan", "Paris Saint-Germain", "Fenerbahçe"]),
    _p("fb_muriqi", "Vedat Muriqi", 81, "ST", "FB", "XK", [71, 82, 70, 74, 48, 86], 10.0, "RCD Mallorca", 32, career=["Çaykur Rizespor", "Fenerbahçe", "Lazio", "RCD Mallorca", "Fenerbahçe"]),
    _p("fb_ake", "Nathan Aké", 80, "CB", "FB", "NL", [76, 52, 74, 74, 82, 79], 24.0, "Manchester City", 31, alt=["LB"], career=["Chelsea", "AFC Bournemouth", "Manchester City", "Fenerbahçe"]),
    _p("fb_semedo", "Nélson Semedo", 79, "RB", "FB", "PT", [85, 63, 75, 80, 75, 74], 10.0, "Wolverhampton", 33, alt=["RM"], career=["Benfica", "FC Barcelona", "Wolverhampton", "Fenerbahçe"]),
    _p("fb_kerem", "Kerem Aktürkoğlu", 79, "LW", "FB", "TR", [85, 78, 77, 82, 48, 66], 22.0, "Benfica", 28, alt=["LM", "RW"], career=["24 Erzincanspor", "Galatasaray", "Benfica", "Fenerbahçe"]),
    _p("fb_irfan", "İrfan Can Kahveci", 78, "RM", "FB", "TR", [73, 79, 80, 79, 55, 69], 8.0, "Başakşehir", 31, alt=["RW", "CAM"], career=["Gençlerbirliği", "Başakşehir", "Fenerbahçe"]),
    _p("fb_oosterwolde", "Jayden Oosterwolde", 78, "LB", "FB", "NL", [87, 56, 68, 74, 76, 82], 15.0, "Parma", 25, alt=["CB"], career=["FC Twente", "Parma", "Fenerbahçe"]),
    _p("fb_ismail", "İsmail Yüksek", 78, "CDM", "FB", "TR", [76, 66, 75, 76, 78, 81], 14.0, "Bursaspor", 27, alt=["CM"], career=["Gölcükspor", "Bursaspor", "Fenerbahçe"]),
    _p("fb_nene", "Dorgeles Nene", 78, "LW", "FB", "ML", [88, 75, 72, 81, 44, 68], 16.0, "RB Salzburg", 23, alt=["RW", "ST"], career=["FC Liefering", "KVC Westerlo", "RB Salzburg", "Fenerbahçe"]),
    _p("fb_mertg", "Mert Günok", 77, "GK", "FB", "TR", [77, 76, 74, 78, 46, 77], 2.0, "Beşiktaş", 37, career=["Fenerbahçe", "Bursaspor", "Başakşehir", "Beşiktaş", "Fenerbahçe"]),
    _p("fb_brown", "Archie Brown", 77, "LB", "FB", "ENG", [85, 58, 72, 76, 73, 79], 12.0, "KAA Gent", 24, alt=["LM"], career=["Derby County", "Lausanne-Sport", "KAA Gent", "Fenerbahçe"]),
    _p("fb_mertm", "Mert Müldür", 77, "RB", "FB", "TR", [80, 62, 72, 75, 75, 76], 7.0, "Sassuolo", 27, alt=["LB"], career=["Rapid Wien", "Sassuolo", "Fenerbahçe"]),
    _p("fb_oguz", "Oğuz Aydın", 77, "LW", "FB", "TR", [85, 74, 73, 79, 52, 70], 11.0, "Alanyaspor", 26, alt=["RW", "LM"], career=["Bucaspor", "Alanyaspor", "Fenerbahçe"]),

    # ==================== 3. BEŞİKTAŞ (2026-27 Resmi Kadro • FC 27) ====================
    _p("bjk_orkun", "Orkun Kökçü", 82, "CM", "BJK", "TR", [74, 80, 85, 82, 70, 75], 28.0, "Benfica", 25, alt=["CAM", "CDM"], career=["Feyenoord", "Benfica", "Beşiktaş"]),
    _p("bjk_vlahovic", "Dušan Vlahović", 81, "ST", "BJK", "RS", [79, 84, 70, 77, 36, 81], 32.0, "Juventus", 26, career=["Partizan", "Fiorentina", "Juventus", "Beşiktaş"]),
    _p("bjk_trossard", "Leandro Trossard", 81, "LW", "BJK", "BE", [81, 81, 80, 84, 48, 66], 20.0, "Arsenal", 32, alt=["LM", "CAM", "ST"], career=["KRC Genk", "Brighton", "Arsenal", "Beşiktaş"]),
    _p("bjk_nubel", "Alexander Nübel", 80, "GK", "BJK", "DE", [81, 78, 76, 82, 50, 79], 12.0, "VfB Stuttgart", 30, career=["Schalke 04", "Bayern Münih", "AS Monaco", "VfB Stuttgart", "Beşiktaş"]),
    _p("bjk_ndidi", "Wilfred Ndidi", 79, "CDM", "BJK", "NG", [73, 65, 72, 73, 80, 83], 15.0, "Leicester City", 29, alt=["CM"], career=["KRC Genk", "Leicester City", "Beşiktaş"]),
    _p("bjk_agbadou", "Emmanuel Agbadou", 79, "CB", "BJK", "CI", [78, 52, 69, 68, 79, 84], 16.0, "Wolverhampton", 29, career=["KAS Eupen", "Stade de Reims", "Wolverhampton", "Beşiktaş"]),
    _p("bjk_cerny", "Václav Černý", 78, "RW", "BJK", "CZ", [84, 77, 76, 81, 44, 66], 11.0, "VfL Wolfsburg", 29, alt=["RM"], career=["Ajax", "FC Twente", "VfL Wolfsburg", "Rangers", "Beşiktaş"]),
    _p("bjk_salihozcan", "Salih Özcan", 78, "CDM", "BJK", "TR", [71, 66, 76, 75, 78, 82], 10.0, "Borussia Dortmund", 28, alt=["CM"], career=["1. FC Köln", "Borussia Dortmund", "VfL Wolfsburg", "Beşiktaş"]),
    _p("bjk_djalo", "Tiago Djaló", 78, "CB", "BJK", "PT", [80, 48, 68, 70, 79, 80], 12.0, "Juventus", 26, alt=["RB"], career=["Lille", "Juventus", "FC Porto", "Beşiktaş"]),
    _p("bjk_miretti", "Fabio Miretti", 77, "CM", "BJK", "IT", [75, 70, 78, 79, 66, 70], 14.0, "Juventus", 23, alt=["CAM"], career=["Juventus", "Genoa", "Beşiktaş"]),
    _p("bjk_murillo", "Amir Murillo", 77, "RB", "BJK", "PA", [83, 62, 72, 75, 75, 79], 10.0, "Olympique Marsilya", 30, career=["New York Red Bulls", "RSC Anderlecht", "Olympique Marsilya", "Beşiktaş"]),
    _p("bjk_rashica", "Milot Rashica", 77, "RM", "BJK", "XK", [84, 74, 74, 79, 55, 68], 7.5, "Norwich City", 30, alt=["RW", "LM"], career=["Werder Bremen", "Norwich City", "Galatasaray", "Beşiktaş"]),
    _p("bjk_semih", "Semih Kılıçsoy", 77, "ST", "BJK", "TR", [82, 77, 69, 80, 39, 76], 16.0, "Altyapı", 21, alt=["LW"]),
    _p("bjk_oh", "Oh Hyeon-gyu", 77, "ST", "BJK", "KR", [82, 77, 67, 75, 42, 81], 9.0, "KRC Genk", 25, career=["Suwon Bluewings", "Celtic", "KRC Genk", "Beşiktaş"]),
    _p("bjk_ridvan", "Rıdvan Yılmaz", 76, "LB", "BJK", "TR", [84, 60, 72, 76, 72, 68], 6.5, "Rangers", 25, alt=["LM"], career=["Beşiktaş", "Rangers", "Beşiktaş"]),
    _p("bjk_emirhan", "Emirhan Topçu", 76, "CB", "BJK", "TR", [74, 46, 67, 67, 77, 78], 7.0, "Çaykur Rizespor", 26, alt=["LB"], career=["Çaykur Rizespor", "Beşiktaş"]),
    _p("bjk_yasin", "Yasin Özcan", 76, "CB", "BJK", "TR", [77, 48, 68, 69, 77, 78], 10.0, "Aston Villa", 20, alt=["LB"], career=["Kasımpaşa", "Aston Villa", "Beşiktaş"]),
    _p("bjk_poku", "Ernest Poku", 75, "RW", "BJK", "NL", [89, 70, 68, 78, 40, 66], 7.5, "AZ Alkmaar", 22, alt=["LW", "ST"], career=["AZ Alkmaar", "Beşiktaş"]),
    _p("bjk_dogan", "Doğan Alemdar", 74, "GK", "BJK", "TR", [75, 73, 70, 76, 44, 74], 3.5, "Stade Rennais", 24, career=["Kayserispor", "Stade Rennais", "Troyes", "Beşiktaş"]),

    # ==================== 4. TRABZONSPOR (2026-27 Resmi Kadro • FC 27) ====================
    _p("ts_salah", "Mohamed Salah", 87, "RW", "TS", "EG", [87, 87, 84, 88, 45, 76], 40.0, "Liverpool", 34, alt=["RM", "ST"], career=["FC Basel", "Chelsea", "AS Roma", "Liverpool", "Trabzonspor"]),
    _p("ts_fabinho", "Fabinho", 82, "CDM", "TS", "BR", [68, 69, 79, 77, 83, 83], 14.0, "Al-Ittihad", 33, alt=["CB", "CM"], career=["AS Monaco", "Liverpool", "Al-Ittihad", "Trabzonspor"]),
    _p("ts_onana", "André Onana", 78, "GK", "TS", "CM", [80, 76, 82, 81, 56, 77], 18.0, "Manchester United", 30, career=["Ajax", "Inter Milan", "Manchester United", "Trabzonspor"]),
    _p("ts_malinovskyi", "Ruslan Malinovskyi", 78, "CAM", "TS", "UA", [71, 82, 81, 78, 58, 75], 6.0, "Genoa", 33, alt=["CM", "RW"], career=["KRC Genk", "Atalanta", "Olympique Marsilya", "Genoa", "Trabzonspor"]),
    _p("ts_onuachu", "Paul Onuachu", 77, "ST", "TS", "NG", [70, 79, 64, 71, 45, 87], 10.0, "Southampton", 32, career=["FC Midtjylland", "KRC Genk", "Southampton", "Trabzonspor"]),
    _p("ts_muci", "Ernest Muçi", 77, "CAM", "TS", "AL", [79, 77, 75, 80, 44, 67], 11.0, "Beşiktaş", 25, alt=["LW"], career=["KF Tirana", "Legia Varşova", "Beşiktaş", "Trabzonspor"]),
    _p("ts_savic", "Stefan Savić", 77, "CB", "TS", "ME", [65, 42, 65, 65, 79, 78], 3.0, "Atlético Madrid", 35, career=["Manchester City", "Fiorentina", "Atlético Madrid", "Trabzonspor"]),
    _p("ts_zubkov", "Oleksandr Zubkov", 77, "RW", "TS", "UA", [82, 75, 75, 79, 48, 72], 8.0, "Shakhtar Donetsk", 30, alt=["RM"], career=["Ferencváros", "Shakhtar Donetsk", "Trabzonspor"]),
    _p("ts_mendy", "Batista Mendy", 77, "CDM", "TS", "FR", [74, 62, 72, 73, 77, 83], 11.0, "Angers SCO", 26, alt=["CB", "CM"], career=["FC Nantes", "Angers SCO", "Trabzonspor"]),
    _p("ts_aral", "Aral Şimşir", 76, "LM", "TS", "TR", [82, 73, 75, 81, 42, 65], 9.0, "FC Midtjylland", 24, alt=["LW", "CAM"], career=["FC Midtjylland", "Trabzonspor"]),
    _p("ts_batagov", "Arseniy Batagov", 76, "CB", "TS", "UA", [73, 48, 70, 67, 77, 77], 5.5, "Zorya Luhansk", 24, career=["Dnipro-1", "Zorya Luhansk", "Trabzonspor"]),
    _p("ts_bouchouari", "Benjamin Bouchouari", 75, "CM", "TS", "MA", [77, 65, 75, 79, 68, 70], 6.0, "AS Saint-Étienne", 25, alt=["CDM"], career=["Roda JC", "AS Saint-Étienne", "Trabzonspor"]),
    _p("ts_cenk", "Cenk Özkacar", 75, "CB", "TS", "TR", [73, 45, 66, 65, 76, 78], 4.5, "Valencia", 26, alt=["LB"], career=["Altay", "Olympique Lyon", "Valencia", "Real Valladolid", "Trabzonspor"]),
    _p("ts_mustafa", "Mustafa Eskihellaç", 74, "LB", "TS", "TR", [82, 62, 70, 74, 70, 72], 3.5, "Gaziantep FK", 29, alt=["LM", "RB"], career=["Yeni Malatyaspor", "Gaziantep FK", "Trabzonspor"]),
    _p("ts_pina", "Wagner Pina", 74, "RB", "TS", "CV", [82, 58, 70, 74, 72, 75], 5.0, "Estoril Praia", 24, career=["Belenenses", "Estoril Praia", "Trabzonspor"]),
    _p("ts_okay", "Okay Yokuşlu", 72, "CDM", "TS", "TR", [62, 62, 71, 69, 74, 78], 2.5, "West Bromwich", 32, alt=["CB"], career=["Kayserispor", "Trabzonspor", "Celta Vigo", "West Bromwich", "Trabzonspor"]),

    # ==================== 5. İSTANBUL BAŞAKŞEHİR ====================
    _p("bfk_piatek", "Krzysztof Piątek", 78, "ST", "IBFK", "PL", [75, 81, 66, 74, 40, 77], 7.5, "Hertha Berlin", 31, career=["Genoa", "AC Milan", "Hertha Berlin", "Fiorentina", "İstanbul Başakşehir"]),
    _p("bfk_crespo", "Miguel Crespo", 76, "CM", "IBFK", "PT", [73, 70, 75, 76, 74, 78], 5.0, "Fenerbahçe", 30, alt=["CDM"]),
    _p("bfk_kemen", "Olivier Kemen", 75, "CM", "IBFK", "CM", [77, 68, 73, 76, 72, 79], 4.5, "Kayserispor", 30, alt=["CDM"]),
    _p("bfk_berat", "Berat Özdemir", 75, "CDM", "IBFK", "TR", [70, 64, 73, 72, 75, 77], 4.0, "Al-Ettifaq", 28, alt=["CM"]),
    _p("bfk_duarte", "Léo Duarte", 75, "CB", "IBFK", "BR", [73, 44, 65, 66, 76, 76], 4.0, "AC Milan", 30),
    _p("bfk_opoku", "Jerome Opoku", 75, "CB", "IBFK", "GH", [75, 45, 63, 64, 75, 81], 5.5, "Arouca", 28, alt=["LB"]),
    _p("bfk_muhammed", "Muhammed Şengezer", 75, "GK", "IBFK", "TR", [76, 74, 70, 77, 44, 74], 3.5, "Bursaspor", 29),
    _p("bfk_turuc", "Deniz Türüç", 75, "RM", "IBFK", "TR", [75, 75, 77, 76, 56, 68], 2.5, "Fenerbahçe", 33, alt=["RW"]),
    _p("bfk_yusuf", "Yusuf Sarı", 75, "RW", "IBFK", "TR", [85, 71, 73, 79, 44, 62], 5.5, "Adana Demirspor", 28, alt=["RM"]),
    _p("bfk_lima", "Lucas Lima", 73, "LB", "IBFK", "BR", [75, 60, 72, 72, 71, 73], 1.5, "Al-Ahli", 35),
    _p("bfk_onur", "Onur Bulut", 73, "RB", "IBFK", "TR", [76, 61, 71, 72, 71, 74], 2.0, "Beşiktaş", 32),

    # ==================== 6. GÖZTEPE ====================
    _p("goz_romulo", "Rômulo", 78, "ST", "GOZ", "BR", [82, 78, 70, 78, 41, 80], 14.0, "Athletico Paranaense", 24),
    _p("goz_dennis", "Anthony Dennis", 76, "CDM", "GOZ", "NG", [77, 63, 73, 75, 76, 80], 8.0, "Altyapı", 22, alt=["CM"]),
    _p("goz_heliton", "Héliton", 75, "CB", "GOZ", "BR", [71, 46, 64, 63, 76, 82], 3.5, "CSKA 1948", 31),
    _p("goz_lis", "Mateusz Lis", 75, "GK", "GOZ", "PL", [76, 74, 70, 77, 45, 76], 3.0, "Southampton", 29),
    _p("goz_tijanic", "David Tijanić", 75, "CAM", "GOZ", "SI", [75, 74, 76, 77, 50, 66], 3.5, "Al-Adalah", 29, alt=["CM"]),
    _p("goz_juan", "Juan", 75, "ST", "GOZ", "BR", [83, 75, 66, 76, 39, 73], 6.5, "São Paulo", 24),
    _p("goz_bokele", "Malcom Bokele", 74, "CB", "GOZ", "CM", [76, 46, 64, 65, 74, 78], 4.0, "Bordeaux", 26, alt=["RB"]),
    _p("goz_djalma", "Djalma Silva", 74, "LB", "GOZ", "BR", [79, 59, 71, 73, 71, 73], 2.5, "AEL Limassol", 32, alt=["LM"]),
    _p("goz_oguz", "Ogün Bayrak", 73, "RB", "GOZ", "TR", [78, 56, 68, 70, 71, 72], 2.0, "Keçiörengücü", 28),
    _p("goz_miroshi", "Novatus Miroshi", 74, "CM", "GOZ", "GH", [75, 64, 72, 74, 72, 76], 4.0, "Zulte Waregem", 24, alt=["CDM", "LB"]),
    _p("goz_emersonn", "Emersonn", 74, "RW", "GOZ", "BR", [84, 72, 68, 77, 40, 69], 4.5, "Athletico Paranaense", 22, alt=["ST"]),

    # ==================== 7. SAMSUNSPOR ====================
    _p("sam_holse", "Carlo Holse", 76, "CAM", "SAM", "DK", [80, 74, 76, 78, 54, 69], 6.5, "Rosenborg", 27, alt=["RM", "RW"]),
    _p("sam_ntcham", "Olivier Ntcham", 76, "CM", "SAM", "CM", [74, 75, 77, 78, 65, 76], 5.0, "Swansea City", 30, alt=["CAM"]),
    _p("sam_marius", "Marius Mouandilmadji", 75, "ST", "SAM", "CM", [79, 75, 64, 72, 41, 82], 5.5, "RFC Seraing", 28),
    _p("sam_drongelen", "Rick van Drongelen", 75, "CB", "SAM", "NL", [72, 47, 66, 65, 76, 79], 4.5, "Union Berlin", 27),
    _p("sam_okan", "Okan Kocuk", 75, "GK", "SAM", "TR", [76, 73, 71, 77, 44, 74], 3.0, "Galatasaray", 31),
    _p("sam_emrek", "Emre Kılınç", 75, "LM", "SAM", "TR", [80, 72, 74, 77, 55, 67], 3.0, "Galatasaray", 32, alt=["LW", "RM"]),
    _p("sam_satka", "Ľubomír Šatka", 74, "CB", "SAM", "SK", [69, 45, 67, 65, 75, 76], 3.0, "Lech Poznań", 31),
    _p("sam_bennasser", "Youssef Aït Bennasser", 74, "CDM", "SAM", "MA", [69, 63, 74, 73, 74, 77], 2.5, "Adanaspor", 30, alt=["CM"]),
    _p("sam_bola", "Marc Bola", 74, "LB", "SAM", "ENG", [80, 56, 69, 72, 72, 75], 3.0, "Middlesbrough", 28),
    _p("sam_zeki", "Zeki Yavru", 73, "RB", "SAM", "TR", [71, 62, 76, 71, 71, 72], 1.0, "Giresunspor", 35),
    _p("sam_dimata", "Landry Dimata", 74, "RW", "SAM", "BE", [81, 73, 66, 74, 42, 78], 3.5, "Espanyol", 29, alt=["ST"]),

    # ==================== 8. EYÜPSPOR ====================
    _p("eyp_berke", "Berke Özer", 78, "GK", "EYP", "TR", [79, 77, 73, 80, 47, 77], 8.5, "Portimonense", 26, career=["Altınordu", "Fenerbahçe", "KVC Westerlo", "Portimonense", "Eyüpspor"]),
    _p("eyp_kutucu", "Ahmed Kutucu", 76, "LW", "EYP", "TR", [81, 76, 72, 77, 45, 74], 7.0, "SV Sandhausen", 26, alt=["ST", "LM"], career=["Schalke 04", "Başakşehir", "SV Sandhausen", "Eyüpspor"]),
    _p("eyp_akbaba", "Emre Akbaba", 75, "CAM", "EYP", "TR", [71, 76, 76, 77, 50, 67], 2.5, "Adana Demirspor", 34, alt=["CM"], career=["Alanyaspor", "Galatasaray", "Adana Demirspor", "Eyüpspor"]),
    _p("eyp_mor", "Emre Mor", 75, "RW", "EYP", "TR", [86, 70, 73, 83, 38, 56], 3.0, "Fenerbahçe", 29, alt=["RM"], career=["Borussia Dortmund", "Celta Vigo", "Galatasaray", "Fenerbahçe", "Eyüpspor"]),
    _p("eyp_claro", "Luiz Claro", 74, "CB", "EYP", "BR", [70, 44, 65, 64, 75, 77], 2.5, "Ceará", 35),
    _p("eyp_robin", "Robin Yalçın", 74, "CB", "EYP", "TR", [68, 52, 69, 68, 75, 76], 2.0, "Sivasspor", 32, alt=["CDM"]),
    _p("eyp_melih", "Melih Kabasakal", 74, "CDM", "EYP", "TR", [71, 63, 72, 72, 74, 76], 2.5, "İstanbulspor", 30, alt=["CM"]),
    _p("eyp_tayfur", "Tayfur Bingöl", 73, "RB", "EYP", "TR", [78, 63, 70, 72, 70, 74], 1.5, "Beşiktaş", 33, alt=["LB", "RM"]),
    _p("eyp_umut", "Umut Bozok", 74, "ST", "EYP", "TR", [74, 76, 68, 73, 40, 73], 3.0, "Trabzonspor", 30),
    _p("eyp_caner", "Caner Erkin", 73, "LB", "EYP", "TR", [68, 68, 80, 72, 69, 71], 0.8, "Başakşehir", 38, alt=["LM"]),
    _p("eyp_yalcin", "Yalçın Kayan", 73, "CM", "EYP", "TR", [73, 66, 72, 73, 69, 74], 2.0, "Göztepe", 27),

    # ==================== 9. KASIMPAŞA ====================
    _p("kas_hajra", "Haris Hajradinović", 76, "CAM", "KAS", "BA", [73, 74, 78, 78, 55, 69], 3.5, "NK Osijek", 32, alt=["CM"]),
    _p("kas_dacosta", "Nuno da Costa", 75, "ST", "KAS", "CV", [80, 76, 66, 75, 42, 76], 2.5, "AJ Auxerre", 35, alt=["RW"]),
    _p("kas_benouanes", "Mortadha Ben Ouanes", 75, "LB", "KAS", "TN", [80, 66, 73, 75, 72, 76], 3.0, "Étoile du Sahel", 32, alt=["LM"]),
    _p("kas_fall", "Mamadou Fall", 75, "RW", "KAS", "SN", [85, 73, 69, 76, 46, 73], 3.0, "Charleroi", 34, alt=["RM"]),
    _p("kas_gianniotis", "Andreas Gianniotis", 74, "GK", "KAS", "GR", [75, 73, 69, 76, 44, 74], 2.0, "Atromitos", 33),
    _p("kas_opoku", "Nicholas Opoku", 74, "CB", "KAS", "GH", [73, 44, 63, 64, 75, 78], 2.5, "Amiens SC", 29),
    _p("kas_saddiki", "Dries Saddiki", 73, "CB", "KAS", "MA", [72, 48, 68, 69, 74, 77], 2.0, "Umm Salal", 30, alt=["CDM"]),
    _p("kas_aytac", "Aytaç Kara", 74, "CM", "KAS", "TR", [66, 74, 74, 72, 71, 77], 2.0, "Galatasaray", 33, alt=["CDM"]),
    _p("kas_winck", "Cláudio Winck", 74, "RB", "KAS", "BR", [77, 65, 72, 73, 72, 74], 2.5, "Marítimo", 32),
    _p("kas_gokhan", "Gökhan Gül", 73, "CDM", "KAS", "TR", [68, 60, 71, 70, 74, 76], 2.0, "Gençlerbirliği", 28),
    _p("kas_brekalo", "Josip Brekalo", 75, "LW", "KAS", "HR", [80, 74, 75, 79, 44, 65], 4.0, "Fiorentina", 28, alt=["LM", "CAM"]),

    # ==================== 10. KONYASPOR ====================
    _p("kon_guilherme", "Guilherme", 75, "LB", "KON", "BR", [75, 64, 78, 74, 73, 74], 2.0, "Jagiellonia", 36),
    _p("kon_kramer", "Blaž Kramer", 75, "ST", "KON", "SI", [78, 76, 64, 71, 39, 81], 4.0, "Legia Varşova", 30),
    _p("kon_pedrinho", "Pedrinho", 75, "CAM", "KON", "BR", [76, 73, 77, 77, 50, 66], 3.5, "CSKA 1948", 29, alt=["CM"]),
    _p("kon_bazoer", "Riechedly Bazoer", 75, "CB", "KON", "NL", [73, 66, 75, 74, 75, 78], 3.5, "AZ Alkmaar", 30, alt=["CDM"]),
    _p("kon_adil", "Adil Demirbağ", 74, "CB", "KON", "TR", [72, 45, 65, 64, 75, 77], 3.5, "Adana Demirspor", 28),
    _p("kon_slowik", "Jakub Słowik", 74, "GK", "KON", "PL", [75, 73, 69, 76, 44, 74], 1.5, "FC Tokyo", 35),
    _p("kon_yusuf", "Yusuf Erdoğan", 74, "LM", "KON", "TR", [81, 71, 72, 76, 52, 65], 1.5, "Adana Demirspor", 34, alt=["LW"]),
    _p("kon_ndao", "Alassane Ndao", 74, "RW", "KON", "SN", [83, 71, 69, 76, 46, 68], 2.5, "İstanbulspor", 29, alt=["RM"]),
    _p("kon_jevtovic", "Marko Jevtović", 74, "CDM", "KON", "RS", [65, 65, 72, 69, 74, 79], 2.0, "Gaziantep FK", 33, alt=["CM"]),
    _p("kon_ogulcan", "Oğulcan Ülgün", 73, "CM", "KON", "TR", [73, 65, 72, 73, 70, 74], 2.0, "Altınordu", 28),
    _p("kon_boranijasevic", "Nikola Boranijašević", 73, "RB", "KON", "RS", [77, 58, 70, 71, 71, 74], 1.5, "FC Zürich", 34),

    # ==================== 11. ALANYASPOR ====================
    _p("ala_hadergjonaj", "Florent Hadergjonaj", 74, "RB", "ALA", "XK", [78, 63, 73, 73, 72, 74], 2.5, "Kasımpaşa", 32),
    _p("ala_efecan", "Efecan Karaca", 74, "RM", "ALA", "TR", [76, 71, 75, 77, 50, 64], 1.2, "Kartalspor", 37, alt=["RW"]),
    _p("ala_ertugrul", "Ertuğrul Taşkıran", 74, "GK", "ALA", "TR", [75, 73, 69, 75, 44, 74], 1.5, "Kasımpaşa", 37),
    _p("ala_cordova", "Sergio Córdova", 74, "ST", "ALA", "VE", [80, 74, 65, 73, 40, 78], 3.5, "Vancouver Whitecaps", 29),
    _p("ala_lima", "Nuno Lima", 74, "CB", "ALA", "PT", [72, 46, 66, 65, 75, 77], 3.0, "Paços de Ferreira", 25),
    _p("ala_aliti", "Fidan Aliti", 74, "CB", "ALA", "XK", [71, 45, 66, 65, 75, 76], 2.0, "FC Zürich", 33, alt=["LB"]),
    _p("ala_richard", "Richard", 74, "CDM", "ALA", "BR", [70, 62, 73, 72, 74, 78], 2.5, "Cruzeiro", 32, alt=["CM"]),
    _p("ala_makouta", "Gaius Makouta", 74, "CM", "ALA", "CD", [76, 67, 73, 75, 70, 77], 3.0, "Boavista", 29),
    _p("ala_augusto", "Loide Augusto", 74, "LW", "ALA", "PT", [83, 71, 69, 76, 44, 70], 3.0, "Mafra", 26, alt=["LM"]),
    _p("ala_balkovec", "Jure Balkovec", 73, "LB", "ALA", "SI", [75, 64, 74, 71, 71, 74], 2.0, "Fatih Karagümrük", 32),
    _p("ala_hwang", "Ui-Jo Hwang", 74, "ST", "ALA", "JP", [75, 75, 68, 73, 41, 74], 2.5, "Nottingham Forest", 34),

    # ==================== 12. ÇAYKUR RİZESPOR ====================
    _p("riz_ghezzal", "Rachid Ghezzal", 75, "RW", "RIZ", "DZ", [72, 75, 81, 79, 44, 64], 2.0, "Beşiktaş", 34, alt=["RM", "CAM"], career=["Olympique Lyon", "AS Monaco", "Leicester City", "Beşiktaş", "Çaykur Rizespor"]),
    _p("riz_sowe", "Ali Sowe", 75, "ST", "RIZ", "GM", [81, 75, 64, 73, 40, 80], 4.0, "FK Rostov", 32),
    _p("riz_olawoyin", "Ibrahim Olawoyin", 75, "CM", "RIZ", "NG", [80, 71, 74, 77, 68, 76], 4.5, "Keçiörengücü", 29, alt=["CAM"]),
    _p("riz_akintola", "David Akintola", 74, "LW", "RIZ", "NG", [84, 71, 68, 75, 44, 71], 2.5, "Adana Demirspor", 30, alt=["LM", "RW"]),
    _p("riz_hojer", "Casper Højer", 74, "LB", "RIZ", "DK", [75, 64, 75, 71, 72, 75], 2.5, "Sparta Prag", 32),
    _p("riz_grbic", "Ivo Grbić", 74, "GK", "RIZ", "HR", [75, 73, 70, 76, 44, 75], 3.0, "Sheffield United", 30),
    _p("riz_mocsi", "Attila Mocsi", 74, "CB", "RIZ", "HU", [72, 46, 65, 64, 75, 77], 3.5, "Zalaegerszeg", 26),
    _p("riz_aliqulov", "Husniddin Aliqulov", 74, "CB", "RIZ", "TR", [73, 48, 66, 65, 74, 77], 3.0, "Nasaf Qarshi", 27),
    _p("riz_taha", "Taha Şahin", 74, "RB", "RIZ", "TR", [80, 58, 70, 73, 71, 73], 4.0, "Manisa FK", 26),
    _p("riz_hadziahmetovic", "Amir Hadžiahmetović", 75, "CDM", "RIZ", "BA", [68, 67, 76, 74, 74, 75], 4.5, "Beşiktaş", 29, alt=["CM"]),
    _p("riz_varen", "Dal Varešanović", 74, "CAM", "RIZ", "BA", [76, 72, 74, 76, 48, 67], 3.5, "FK Sarajevo", 25),

    # ==================== 13. GAZİANTEP FK ====================
    _p("gfk_maxim", "Alexandru Maxim", 75, "CAM", "GFK", "RO", [71, 76, 79, 78, 48, 65], 2.0, "Mainz 05", 36, alt=["CM"]),
    _p("gfk_sorescu", "Deian Sorescu", 75, "RM", "GFK", "RO", [82, 72, 73, 76, 64, 72], 3.5, "Raków Częstochowa", 29, alt=["RB", "RW"]),
    _p("gfk_okereke", "David Okereke", 75, "ST", "GFK", "NG", [84, 74, 65, 75, 38, 74], 4.0, "Cremonese", 29, alt=["LW"]),
    _p("gfk_kozlowski", "Kacper Kozłowski", 75, "CM", "GFK", "PL", [77, 70, 75, 78, 62, 70], 6.0, "Brighton", 23, alt=["CAM"]),
    _p("gfk_dioudis", "Sokratis Dioudis", 74, "GK", "GFK", "GR", [75, 73, 69, 76, 44, 74], 1.5, "Zagłębie Lubin", 33),
    _p("gfk_viana", "Bruno Viana", 74, "CB", "GFK", "BR", [70, 45, 64, 63, 75, 78], 2.5, "Coritiba", 31),
    _p("gfk_kizildag", "Arda Kızıldağ", 73, "CB", "GFK", "TR", [71, 46, 64, 64, 74, 76], 2.0, "Gençlerbirliği", 28),
    _p("gfk_ndiaye", "Badou Ndiaye", 74, "CDM", "GFK", "SN", [76, 67, 72, 74, 73, 78], 1.5, "Pendikspor", 36, alt=["CM"]),
    _p("gfk_lungoyi", "Christopher Lungoyi", 73, "LW", "GFK", "CH", [83, 69, 68, 75, 42, 70], 2.5, "Juventus", 26, alt=["LM"]),
    _p("gfk_mba", "Cyril Mandouki", 73, "RB", "GFK", "FR", [75, 58, 70, 70, 72, 76], 1.5, "Paris FC", 35),
    _p("gfk_salem", "Salem M'Bakata", 73, "LB", "GFK", "CD", [79, 55, 67, 71, 71, 74], 2.0, "Aris Selanik", 28, alt=["RB"]),

    # ==================== 14. KOCAELİSPOR (2026-27) ====================
    _p("koc_markao", "Markão", 75, "ST", "KOC", "BR", [73, 77, 64, 70, 40, 84], 3.0, "Al-Ahli", 30),
    _p("koc_mendes", "Ryan Mendes", 74, "LW", "KOC", "CV", [82, 72, 71, 77, 45, 68], 1.8, "Fatih Karagümrük", 36, alt=["LM", "RW"]),
    _p("koc_pedrinho", "Pedrinho", 74, "CM", "KOC", "PT", [74, 70, 76, 76, 64, 70], 3.0, "MKE Ankaragücü", 33, alt=["CAM"]),
    _p("koc_serhat", "Serhat Öztaşdelen", 74, "GK", "KOC", "TR", [75, 73, 69, 76, 44, 73], 3.5, "Altınordu", 22),
    _p("koc_appindangoye", "Aaron Appindangoyé", 73, "CB", "KOC", "GA", [69, 44, 62, 62, 74, 79], 1.5, "Sivasspor", 34),
    _p("koc_caner", "Caner Osmanpaşa", 73, "CB", "KOC", "TR", [66, 45, 64, 63, 74, 76], 1.0, "Sivasspor", 38),
    _p("koc_ahmet", "Ahmet Oğuz", 73, "RB", "KOC", "TR", [77, 60, 70, 71, 72, 75], 1.8, "Konyaspor", 33),
    _p("koc_muharrem", "Muharrem Cinan", 73, "LB", "KOC", "TR", [78, 56, 69, 71, 71, 73], 2.0, "Keçiörengücü", 28),
    _p("koc_vukovic", "Josip Vuković", 73, "CDM", "KOC", "HR", [67, 62, 72, 70, 73, 76], 1.8, "Pendikspor", 34, alt=["CM"]),
    _p("koc_ogulcan", "Oğulcan Çağlayan", 73, "RW", "KOC", "TR", [79, 72, 68, 74, 44, 72], 2.0, "Kasımpaşa", 30, alt=["ST", "RM"]),
    _p("koc_cihat", "Cihat Çelik", 73, "CM", "KOC", "TR", [72, 66, 73, 73, 69, 74], 2.2, "İstanbulspor", 30),

    # ==================== 15. GENÇLERBİRLİĞİ (2026-27) ====================
    _p("gen_salih", "Salih Uçan", 76, "CM", "GEN", "TR", [70, 73, 78, 77, 68, 72], 4.5, "Beşiktaş", 32, alt=["CAM", "CDM"], career=["Fenerbahçe", "AS Roma", "Empoli", "Alanyaspor", "Beşiktaş", "Gençlerbirliği"]),
    _p("gen_goutas", "Dimitrios Goutas", 75, "CB", "GEN", "GR", [68, 48, 65, 64, 76, 79], 3.5, "Cardiff City", 32),
    _p("gen_gouveia", "Tiago Gouveia", 75, "RW", "GEN", "PT", [84, 72, 73, 79, 46, 66], 6.0, "Benfica", 25, alt=["RM", "LW"]),
    _p("gen_koita", "Sékou Koïta", 75, "ST", "GEN", "ML", [83, 75, 68, 77, 39, 72], 5.5, "CSKA Moskova", 27),
    _p("gen_adama", "Adama Traoré", 75, "RM", "GEN", "ML", [84, 72, 74, 78, 50, 73], 4.0, "Ferencváros", 31, alt=["RW", "CAM"]),
    _p("gen_pereira", "Pedro Pereira", 74, "RB", "GEN", "PT", [79, 60, 71, 73, 72, 73], 3.5, "AC Monza", 28),
    _p("gen_rodrigues", "Kevin Rodrigues", 74, "LB", "GEN", "PT", [77, 63, 74, 73, 71, 72], 2.5, "Adana Demirspor", 32, alt=["LM"]),
    _p("gen_tongya", "Franco Tongya", 74, "CAM", "GEN", "IT", [79, 71, 73, 77, 48, 68], 4.0, "Salernitana", 24, alt=["CM", "LW"]),
    _p("gen_niasse", "Cheikh Niasse", 74, "CDM", "GEN", "SN", [73, 62, 71, 71, 75, 79], 4.5, "Young Boys", 26, alt=["CM"]),
    _p("gen_thalisson", "Thalisson Kelven", 73, "CB", "GEN", "BR", [72, 46, 64, 63, 74, 77], 2.5, "Antalyaspor", 28),
    _p("gen_erhan", "Erhan Erentürk", 73, "GK", "GEN", "TR", [74, 72, 68, 75, 43, 73], 1.5, "Konyaspor", 31),

    # ==================== 16. AMED SK (2026-27) ====================
    _p("amd_orban", "Gift Orban", 77, "ST", "AMD", "NG", [86, 78, 67, 77, 37, 74], 15.0, "Olympique Lyon", 24, career=["Stabæk", "KAA Gent", "Olympique Lyon", "TSG Hoffenheim", "Amed SK"]),
    _p("amd_saba", "Dia Saba", 76, "CAM", "AMD", "IL", [77, 77, 78, 80, 44, 65], 4.5, "Maccabi Haifa", 34, alt=["RW", "CM"]),
    _p("amd_krasniqi", "Ermal Krasniqi", 75, "LW", "AMD", "XK", [84, 72, 71, 78, 44, 68], 4.5, "Sparta Prag", 28, alt=["LM", "RW"]),
    _p("amd_raveloson", "Rayan Raveloson", 75, "CDM", "AMD", "MG", [74, 67, 74, 74, 75, 78], 4.0, "AJ Auxerre", 29, alt=["CM", "CB"]),
    _p("amd_dellova", "Lumbardh Dellova", 74, "CB", "AMD", "XK", [73, 48, 66, 65, 75, 77], 3.5, "CSKA Sofya", 27),
    _p("amd_bates", "David Bates", 74, "CB", "AMD", "SCO", [68, 45, 63, 62, 75, 79], 2.5, "KV Mechelen", 30),
    _p("amd_sor", "Yira Sor", 74, "RW", "AMD", "NG", [88, 71, 67, 76, 40, 67], 4.0, "KRC Genk", 26, alt=["RM", "ST"]),
    _p("amd_ballet", "Samuel Ballet", 74, "RM", "AMD", "CH", [82, 71, 70, 76, 46, 70], 3.0, "Como 1907", 25, alt=["RW"]),
    _p("amd_umut", "Cengiz Umut Meraş", 73, "LB", "AMD", "TR", [76, 56, 69, 70, 72, 73], 1.8, "Eyüpspor", 30),
    _p("amd_furkan", "Furkan Soyalp", 73, "CM", "AMD", "TR", [72, 69, 74, 73, 64, 70], 1.5, "Gaziantep FK", 31, alt=["CAM"]),
    _p("amd_murat", "Murat Uçar", 72, "RB", "AMD", "TR", [76, 58, 69, 70, 70, 72], 1.2, "Eyüpspor", 35),
    _p("amd_nurullah", "Nurullah Aslan", 73, "GK", "AMD", "TR", [74, 72, 68, 75, 43, 73], 1.5, "Samsunspor", 29),

    # ==================== 17. ÇORUM FK (2026-27) ====================
    _p("cor_moukoko", "Youssoufa Moukoko", 77, "ST", "COR", "DE", [84, 78, 69, 80, 38, 70], 14.0, "Borussia Dortmund", 22, career=["Borussia Dortmund", "OGC Nice", "Çorum FK"]),
    _p("cor_cengiz", "Cengiz Ünder", 77, "RW", "COR", "TR", [82, 78, 76, 81, 40, 62], 8.5, "Fenerbahçe", 29, alt=["RM"], career=["Başakşehir", "AS Roma", "Leicester City", "Olympique Marsilya", "Fenerbahçe", "Çorum FK"]),
    _p("cor_thiam", "Mame Thiam", 75, "ST", "COR", "SN", [78, 77, 67, 74, 42, 76], 2.5, "Eyüpspor", 34, alt=["LW"]),
    _p("cor_kyziridis", "Alexandros Kyziridis", 74, "LW", "COR", "GR", [81, 72, 72, 77, 44, 67], 3.0, "Debreceni VSC", 26, alt=["LM"]),
    _p("cor_karlsbakk", "Markus Karlsbakk", 74, "CM", "COR", "NO", [74, 70, 75, 75, 66, 73], 3.5, "Aalesunds FK", 26, alt=["CAM"]),
    _p("cor_ramirez", "Jesús Ramírez", 74, "ST", "COR", "VE", [77, 75, 65, 72, 40, 78], 2.5, "Vitória Guimarães", 28),
    _p("cor_toure", "Zargo Touré", 73, "CB", "COR", "SN", [68, 45, 64, 64, 74, 77], 1.0, "Dijon FCO", 37),
    _p("cor_landre", "Loïck Landre", 73, "CB", "COR", "FR", [69, 44, 64, 63, 74, 76], 1.5, "Manisa FK", 34),
    _p("cor_ferhat", "Ferhat Yazgan", 73, "CDM", "COR", "TR", [69, 64, 73, 71, 73, 75], 1.2, "İstanbulspor", 34, alt=["CM"]),
    _p("cor_erkan", "Erkan Kaş", 72, "LB", "COR", "TR", [74, 58, 70, 70, 70, 72], 0.8, "Konyaspor", 35),
    _p("cor_kerem", "Kerem Kalafat", 73, "RB", "COR", "TR", [78, 56, 68, 71, 71, 72], 1.8, "Beşiktaş", 25),
    _p("cor_hasan", "Hasan Hüseyin Akınay", 73, "GK", "COR", "TR", [74, 72, 68, 75, 43, 73], 1.2, "Giresunspor", 32),

    # ==================== 18. ERZURUMSPOR FK (2026-27) ====================
    _p("erz_eren", "Eren Tozlu", 74, "ST", "ERZ", "TR", [74, 76, 67, 72, 40, 76], 1.5, "Giresunspor", 35),
    _p("erz_crociata", "Giovanni Crociata", 74, "CM", "ERZ", "IT", [73, 70, 76, 75, 66, 70], 2.2, "Lecco", 29, alt=["CAM", "CDM"]),
    _p("erz_mamba", "Streli Mamba", 74, "RW", "ERZ", "DE", [85, 72, 67, 75, 40, 71], 2.0, "Dalian Pro", 32, alt=["ST", "RM"]),
    _p("erz_azubuike", "Okechukwu Azubuike", 74, "CDM", "ERZ", "NG", [73, 62, 71, 72, 74, 78], 2.0, "Başakşehir", 29, alt=["CM"]),
    _p("erz_mustafa", "Mustafa Yumlu", 73, "CB", "ERZ", "TR", [62, 48, 63, 61, 75, 78], 0.8, "Denizlispor", 39),
    _p("erz_yakup", "Yakup Kırtay", 73, "CB", "ERZ", "TR", [72, 44, 63, 63, 74, 76], 1.8, "Altyapı", 24),
    _p("erz_orhan", "Orhan Ovacıklı", 73, "RB", "ERZ", "TR", [75, 58, 70, 70, 71, 73], 0.9, "Bandırmaspor", 38),
    _p("erz_giorbelidze", "Guram Giorbelidze", 73, "LB", "ERZ", "TR", [78, 56, 69, 71, 71, 73], 1.5, "Vojvodina", 30),
    _p("erz_sefa", "Sefa Akgün", 73, "CAM", "ERZ", "TR", [74, 70, 74, 75, 52, 67], 1.8, "Kocaelispor", 26, alt=["CM"]),
    _p("erz_furkan", "Furkan Özhan", 73, "LW", "ERZ", "TR", [80, 70, 69, 75, 44, 67], 1.8, "Altyapı", 26, alt=["LM"]),
    _p("erz_ataberk", "Ataberk Dadakdeniz", 74, "GK", "ERZ", "TR", [75, 73, 69, 76, 44, 74], 2.0, "Antalyaspor", 27),

    # ==================== ÖZEL KARTLAR: FC 27 TOTW, TOTS & SÜPER LİG HERO ====================
    # (Sadece Klasik Draft modunda çıkar, Güncel Süper Lig modunda ÇIKMAZ)
    _p("tots_salah", "Mohamed Salah", 94, "RW", "TS", "EG", [94, 94, 91, 95, 54, 84], 40.0, "Liverpool", 34, card="tots", alt=["RM", "ST"]),
    _p("tots_osimhen", "Victor Osimhen", 93, "ST", "GS", "NG", [96, 93, 79, 90, 52, 92], 75.0, "Napoli", 27, card="tots"),
    _p("tots_kante", "N'Golo Kanté", 91, "CDM", "FB", "FR", [85, 77, 88, 90, 93, 91], 12.0, "Al-Ittihad", 35, card="tots", alt=["CM"]),
    _p("tots_leao", "Rafael Leão", 91, "LW", "GS", "PT", [97, 88, 86, 94, 44, 86], 55.0, "AC Milan", 27, card="tots", alt=["LM", "ST"]),
    _p("tots_orkun", "Orkun Kökçü", 90, "CM", "BJK", "TR", [83, 89, 93, 91, 79, 84], 28.0, "Benfica", 25, card="tots", alt=["CAM"]),
    _p("tots_ederson", "Ederson", 90, "GK", "FB", "BR", [90, 88, 95, 92, 68, 89], 22.0, "Manchester City", 33, card="tots"),

    _p("totw_greenwood", "Mason Greenwood", 87, "RW", "FB", "ENG", [90, 88, 82, 89, 46, 76], 38.0, "Olympique Marsilya", 25, card="totw", alt=["RM", "ST"]),
    _p("totw_vlahovic", "Dušan Vlahović", 86, "ST", "BJK", "RS", [84, 89, 75, 82, 41, 86], 32.0, "Juventus", 26, card="totw"),
    _p("totw_guendouzi", "Mattéo Guendouzi", 86, "CDM", "FB", "FR", [82, 77, 85, 86, 84, 87], 28.0, "Lazio", 27, card="totw", alt=["CM"]),
    _p("totw_baris", "Barış Alper Yılmaz", 85, "RM", "GS", "TR", [93, 83, 80, 86, 68, 90], 25.0, "Ankara Keçiörengücü", 26, card="totw", alt=["RW", "LW"]),
    _p("totw_sara", "Gabriel Sara", 85, "CM", "GS", "BR", [80, 83, 88, 86, 76, 81], 22.0, "Norwich City", 27, card="totw", alt=["CAM"]),
    _p("totw_orban", "Gift Orban", 84, "ST", "AMD", "NG", [92, 85, 74, 84, 44, 81], 15.0, "Olympique Lyon", 24, card="totw"),
    _p("totw_moukoko", "Youssoufa Moukoko", 84, "ST", "COR", "DE", [90, 85, 76, 87, 44, 77], 14.0, "Borussia Dortmund", 22, card="totw"),

    _p("hero_hagi", "Gheorghe Hagi", 91, "CAM", "GS", "RO", [84, 92, 94, 93, 48, 76], 0.0, "FC Barcelona", 61, card="hero", alt=["CM", "RW"]),
    _p("hero_alex", "Alex de Souza", 90, "CAM", "FB", "BR", [79, 91, 93, 91, 45, 74], 0.0, "Cruzeiro", 49, card="hero", alt=["ST", "CM"]),
    _p("hero_drogba", "Didier Drogba", 90, "ST", "GS", "CI", [87, 92, 78, 84, 50, 93], 0.0, "Shanghai Shenhua", 48, card="hero"),
    _p("hero_rcarlos", "Roberto Carlos", 90, "LB", "FB", "BR", [93, 86, 86, 84, 84, 86], 0.0, "Real Madrid", 53, card="hero", alt=["LM"]),
    _p("hero_sneijder", "Wesley Sneijder", 89, "CAM", "GS", "NL", [80, 89, 92, 88, 54, 72], 0.0, "Inter Milan", 42, card="hero", alt=["CM"]),
    _p("hero_sergen", "Sergen Yalçın", 88, "CAM", "BJK", "TR", [78, 88, 92, 90, 44, 72], 0.0, "Altyapı", 54, card="hero", alt=["CM"]),
    _p("hero_quaresma", "Ricardo Quaresma", 88, "RW", "BJK", "PT", [89, 84, 87, 93, 42, 70], 0.0, "Inter Milan", 43, card="hero", alt=["RM", "LW"]),
    _p("hero_muslera", "Fernando Muslera", 88, "GK", "GS", "UY", [88, 87, 83, 90, 56, 87], 0.0, "Lazio", 40, card="hero"),
    _p("hero_gokdeniz", "Gökdeniz Karadeniz", 87, "LM", "TS", "TR", [89, 84, 85, 88, 58, 76], 0.0, "Altyapı", 46, card="hero", alt=["LW", "RM"]),
]

BASE_PLAYERS = [p for p in PLAYERS if not p["isSpecial"]]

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

PLAYERS_BY_ID = {p["id"]: p for p in PLAYERS}
