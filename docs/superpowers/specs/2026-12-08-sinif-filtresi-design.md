# Sınıf filtresi: kısa tasarım (2026-12-08)

## Amaç
Kullanıcı: "grade filtresi … okul öncesi, 1. sınıf, 2. sınıf … (ilkokul, ortaokul, okul öncesi ve lise) … 7. sınıf
seçildiyse 5. sınıf gezisi gelmemesi lazım". Görünüm: kullanıcı A'yı seçti (tür düğmeleri kalır, yanında sınıf dropdown'u).

## Kararlar
- Dropdown (native `<select>`, `<optgroup>`): Sınıf: Tümü · Okul öncesi · İlkokul (Tüm ilkokul 1–4, 1–4. sınıf) ·
  Ortaokul (Tüm ortaokul 5–8, 5–8. sınıf) · Lise (Tüm lise 9–12, 9–12. sınıf).
- Eşleşme aralık kesişimi: gezinin sınıfı (4, '5-6', 'Okul öncesi' = 0) seçilen aralıkla kesişirse gezi kalır.
  7. sınıf → 5, 6 ve 5-6 gezileri gitmez; "Tüm ortaokul" → 5–8 ile kesişen hepsi.
- Tür filtresiyle birlikte (VE). Etkiler: il etiketleri, arama, küredeki "Yurt dışı geziler" menüsü
  (boşsa "Bu seçimde yurt dışı gezi yok").
- Benim kararım: sınıf alanı tanınmazsa gezi yalnız "Tümü"de görünür; okul öncesi gezide kartta "Okul öncesi" yazar
  ("0. sınıf" değil). İl ekranında filtre görünmez, arama orada hepsinde arar (tür filtresiyle aynı).

## Yaklaşım
Saf mantık cekirdek.js (sinifAraligi, sinifaUyar, sinifYazisi; filtreliGeziler/filtreliYurtdisi'ye sınıf parametresi).
filtre.js seçimi `body[data-sinif]`'e yazar ve aynı `filtre` olayını yayar; harita.js, arama.js, kure.js okur.
