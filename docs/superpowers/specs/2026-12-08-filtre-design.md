# Gezi türü filtresi: kısa tasarım (2026-12-08)

## Amaç
Ziyaretçi gezileri türe göre süzebilsin. Kullanıcının sözü: "geziler, yurt içi, şehir içi (istanbul için geçerli
sadece), şehir dışı, yurt dışı diye filtreler". Onaylanan öneri (sohbette, "evet öyle yapalım"):

- Arama satırının altında beş düğme: Tüm geziler · Yurt içi · Şehir içi · Şehir dışı · Yurt dışı. Yalnızca Türkiye
  haritası ve bölge görünümünde; il ekranında yok. Varsayılan "Tüm geziler"; seçili düğme lacivert.
- Haritada yalnızca seçili türdeki gezilerin il etiketleri kalır (Şehir içi → İstanbul, Şehir dışı → Konya,
  Yurt içi → ikisi).
- Yurt dışı seçilince dünya küresi açılır.
- Arama seçili filtreye göre sonuç verir ("Şehir dışı" + "kültür" → yalnız Konya).

## Benim kararlarım
- Tür, gezinin `tur` alanından: 'Şehir içi' / 'Şehir dışı' yurt içi; YURTDISI_GEZILER yurt dışı.
- Yurt dışı seçili kalır (küreden dönünce haritada etiket yok, arama yalnız yurt dışı); düğmeye yeniden basınca
  küre yine açılır; "Tüm geziler" ile sıfırlanır.
- Küre yoksa (file://, WebGL yok) "Yurt dışı" düğmesi gizli.
- İl ekranında filtre görünmediği için arama orada "Tüm geziler" gibi davranır.
- Filtre il etiketlerini süzer; haritada ile tıklamak değişmez.

## Yaklaşım
Saf süzme `cekirdek.js`'te (filtreliGeziler, filtreliYurtdisi; Node testli). Düğmeler yeni `filtre.js`: seçimi
`body[data-filtre]`'ye yazar, `filtre` olayı yayar; harita.js etiketleri, arama.js dizini buna göre seçer.
Elenen: filtre durumunu adrese (hash) koymak; şimdilik gerek yok, adres yapısını değiştirir.
