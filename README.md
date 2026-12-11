# ⚽ Süper Lig FC 26 Draft — Online

EA FC 26 reytinglerini baz alan, **Trendyol Süper Lig** temalı, hem **Solo Turnuva** hem de **Online Arkadaşlarla (2–8 oyuncu)** oynanabilen futbol draft oyunu.

## Özellikler
- **EA FC 26 Reytingleri:** 130+ Trendyol Süper Lig oyuncusu (Galatasaray, Fenerbahçe, Beşiktaş, Trabzonspor ve tüm Süper Lig takımları) + **TOTW, TOTS ve Süper Lig Hero** (Hagi, Alex, Drogba, Roberto Carlos, Sergen, Quaresma vb.) özel kartları.
- **0–33 Kimya Sistemi:** EA FC tarzı kulüp, ülke ve lig kimyası + kartlar arası yer değiştirme (swap).
- **Online Oda Sistemi (2–8 Oyuncu):**
  - **Serbest Draft VS:** Herkes kendi 5'li paketlerinden kadrosunu kurar.
  - **Tekil Havuz:** Bir yıldızı (örn. Victor Osimhen) sadece ilk seçen oyuncu alabilir!
  - Canlı oda sohbeti, davet linki paylaşımı, canlı maç anlatımı, maç içi taktik değiştirme ve emoji tepkileri.
- **Solo Draft Turnuvası:** 4 turlu (Son 16 → Çeyrek Final → Yarı Final → Final) Süper Lig Draft Kupası.

## Nasıl Başlatılır?
1. `baslat.bat` dosyasına çift tıkla (veya terminalde `py server.py` çalıştır).
2. Tarayıcıda **http://localhost:8080** adresini aç.

## Arkadaşlarınla İnternetten Online Oynama
1. **Aynı Wi-Fi / Ağda:** Kendi yerel IP adresini (`ipconfig` ile `IPv4 Address`, örn. `http://192.168.1.35:8080`) arkadaşlarına gönder.
2. **Farklı Evlerden / İnternetten (Hızlı Tünel):**
   - [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) (`cloudflared tunnel --url http://localhost:8080`) veya `ngrok http 8080` ile anında herkese açık bir `https://...` linki alıp arkadaşlarına gönderebilirsin.
3. **Kalıcı Ücretsiz Yayınlama (Render):**
   - Bu klasörü GitHub'a yükleyip [Render.com](https://render.com) üzerinde `render.yaml` ile ücretsiz Web Service olarak açtığında 7/24 açık kendi linkin olur.
