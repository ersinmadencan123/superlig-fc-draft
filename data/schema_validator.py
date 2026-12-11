"""
FC 27 Modüler Avrupa Ligleri Şema ve Bütünlük Doğrulayıcısı
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from data.loader import LEAGUES, CLUBS, BASE_PLAYERS, PLAYERS, PLAYERS_BY_CLUB, reload_all_data

VALID_POS = {"GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LM", "RM", "LW", "RW", "ST"}


def validate() -> bool:
    reload_all_data()
    errors = []

    print(f"{'LİG KODU':<10} | {'LİG ADI':<30} | {'KULÜP':>5} | {'OYUNCU':>6}")
    print("-" * 62)
    for lid, lg in LEAGUES.items():
        print(f"{lid:<10} | {lg['name']:<30} | {lg['clubCount']:>5} | {lg['playerCount']:>6}")

    for ccode, cinfo in CLUBS.items():
        roster = PLAYERS_BY_CLUB.get(ccode, [])
        if len(roster) < 11:
            errors.append(f"Kulüp < 11 oyuncu: {ccode} ({cinfo['name']}) -> {len(roster)}")
        gks = [p for p in roster if p["pos"] == "GK"]
        if not gks:
            errors.append(f"Kulüpte GK yok: {ccode} ({cinfo['name']})")
        for p in roster:
            if p["pos"] not in VALID_POS:
                errors.append(f"Geçersiz mevki: {p['id']} -> {p['pos']}")
            if not (50 <= p["ovr"] <= 99):
                errors.append(f"Geçersiz OVR: {p['id']} -> {p['ovr']}")

    print("-" * 62)
    print(f"TOPLAM LİG: {len(LEAGUES)} | KULÜP: {len(CLUBS)} | BASE OYUNCU: {len(BASE_PLAYERS)} | TÜM KARTLAR: {len(PLAYERS)}")

    if errors:
        print(f"\n❌ {len(errors)} HATA BULUNDU:")
        for e in errors[:25]:
            print(" -", e)
        return False

    print("✅ TÜM ŞEMA VE KADRO KONTROLLERİ BAŞARILI!")
    return True


if __name__ == "__main__":
    ok = validate()
    sys.exit(0 if ok else 1)
