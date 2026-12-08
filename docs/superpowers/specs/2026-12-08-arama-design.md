# Arama kutusu: kısa tasarım (2026-12-08)

## Amaç
Ziyaretçi bir anahtar kelime (ya da il, mekân, ülke, şehir adı) yazınca o gezi doğrudan açılsın.
Kullanıcının sözü: "bir keyword girerse eğer o açılıcak şekilde"; birden çok gezi uyarsa "liste açılsın".

## Kararlar (kullanıcı)
- Yer: haritanın hemen üstündeki satır (araç çubuğu), her ekranda aynı yer.
- Kelime yazıp Enter (ya da öneriyi seçme) → gezi açılır. Birden çok gezi uyarsa kısa liste, kullanıcı seçer.

## Kararlar (benim; kullanıcıya söylendi, itiraz gelmedi)
- Aranan: anahtar kelimeler + il adı + mekân adı + yurt dışı gezi adı, ülke ve şehir adları.
- Büyük/küçük harf ve Türkçe işaretler fark etmez ("mevlana" = "Mevlânâ", "KULTUR" = "kültür"); yarım kelime de bulur.
- Yazarken altta eşleşen kelimeler öneri olarak çıkar (en çok 8); seçince doğrudan açılır.
- Bulunamazsa: "Bu kelimeyle gezi bulunamadı".
- Yurt içi → il ekranı (`#bolge/plaka`). Yurt dışı → küre açılır, ilgili ülkeye uçar, bilgi kartı açılır
  (şehir ya da ülke adıyla bulunduysa o ülke, değilse gezinin ilk ülkesi). Küre desteklenmiyorsa (file://)
  yurt dışı sonuçlar çıkmaz.

## Yaklaşımlar
1. **Seçilen:** saf arama mantığı `cekirdek.js`'te (Node testli), kutu ve liste ayrı `arama.js`'te; yurt içi açma
   adres (hash) üzerinden, yurt dışı `KURE.ac(ulke)` ile. Mevcut düzene uyar, harita.js'e dokunmaz.
2. Tarayıcının `<datalist>` önerisi: az kod ama öneriyi seçince açma tarayıcıya göre değişiyor; elendi.
3. Her harfte sonuç gezilerini listelemek: kullanıcının "yazınca açılsın" isteğine uymuyor; elendi.

## Kapsam dışı
Gezisi olmayan il/bölge adlarıyla haritada gezinme; kazanım metinlerinde arama.
