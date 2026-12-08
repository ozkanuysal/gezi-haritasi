// Arama kutusunun saf mantığı (cekirdek.js): kelime yazınca gezi bulunur, Türkçe harf farkı yok.
const test = require('node:test');
const assert = require('node:assert/strict');
const { sadelestir, aramaDizini, oneriler, aramaSonucu } = require('../cekirdek.js');
const dizin = aramaDizini(require('../geziler.js'), require('../yurtdisi.js'), { 34: 'İstanbul', 42: 'Konya' });
const ara = s => aramaSonucu(s, dizin);

test('sadelestir: büyük harf, şapka, Türkçe harfler ve işaretler fark etmez', () => {
  assert.equal(sadelestir('İSTANBUL'), 'istanbul');
  assert.equal(sadelestir('Mevlânâ Müzesi'), 'mevlana muzesi');
  assert.equal(sadelestir('  Kültür-lerarası  '), 'kultur lerarasi');
  assert.equal(sadelestir('ışık'), 'isik');
});

test('anahtar kelime tek geziyi bulur: pil → Santral İstanbul', () => {
  assert.deepEqual(ara('pil'), [
    { tur: 'il', plaka: 34, baslik: 'Santral İstanbul', alt: 'İstanbul · 4. sınıf · Fen Bilimleri · Zorunlu' },
  ]);
  assert.deepEqual(ara('elektrik').map(h => h.plaka), [34]);
});

test('il ve mekân adı da bulur, harf farkı olmadan', () => {
  assert.deepEqual(ara('MEVLANA').map(h => h.plaka), [42]);
  assert.deepEqual(ara('istanbul').map(h => h.plaka), [34]);
});

test('iki geziye uyan kelime: iki sonuç, önce yurt içi', () => {
  const s = ara('kültür');
  assert.equal(s.length, 2);
  assert.equal(s[0].plaka, 42);
  assert.equal(s[1].tur, 'yurtdisi');
  assert.equal(s[1].baslik, 'Almanya-Hollanda Matematik, Sanat ve Kültür Gezisi');
});

test('yurt dışı: şehir ya da ülke adıyla o ülke, gezi kelimesiyle ilk ülke', () => {
  assert.deepEqual(ara('amsterdam').map(h => [h.tur, h.ulke]), [['yurtdisi', 'Hollanda']]);
  assert.deepEqual(ara('almanya').map(h => h.ulke), ['Almanya']);
  assert.deepEqual(ara('hollanda').map(h => h.ulke), ['Hollanda']);
  assert.deepEqual(ara('sanat').map(h => h.ulke), ['Almanya']);
  assert.match(ara('amsterdam')[0].alt, /^Almanya · Hollanda · 5-6\. sınıf · Matematik & Sanat · Opsiyonel$/);
});

test('tek harf, boşluk ya da gezisi olmayan yer: sonuç yok', () => {
  assert.deepEqual(ara('p'), []);
  assert.deepEqual(ara('  '), []);
  assert.deepEqual(ara('ankara'), []);
});

test('öneriler: içerenler, önce bununla başlayanlar, en çok 8', () => {
  const kul = oneriler('kul', dizin);
  assert.ok(kul.length > 0);
  assert.ok(kul.every(t => t.sade.includes('kul')));
  assert.ok(oneriler('kultur', dizin).length <= 8);
  assert.ok(oneriler('mev', dizin)[0].sade.startsWith('mev'));
  assert.deepEqual(oneriler('k', dizin), []);
});

test('öneri kendi gezisine gider: "kültürel miras" yalnızca Konya', () => {
  const t = oneriler('kültürel miras', dizin).find(x => x.metin === 'kültürel miras');
  assert.deepEqual(t.hedefler.map(h => h.plaka), [42]);
});

test('katılım etiketi: zorunlu, opsiyonel, belirtilmemişse yok', () => {
  const { katilimEtiketi } = require('../cekirdek.js');
  assert.equal(katilimEtiketi({ zorunlu: true }), 'Zorunlu');
  assert.equal(katilimEtiketi({ zorunlu: false }), 'Opsiyonel');
  assert.equal(katilimEtiketi({}), null);
  assert.match(ara('mevlana')[0].alt, / · Opsiyonel$/);
  assert.match(ara('amsterdam')[0].alt, / · Opsiyonel$/);
});

test('filtre: türe göre yurt içi ve yurt dışı geziler', () => {
  const { filtreliGeziler, filtreliYurtdisi } = require('../cekirdek.js');
  const G = require('../geziler.js'), Y = require('../yurtdisi.js');
  const p = f => filtreliGeziler(G, f).map(g => g.plaka);
  assert.deepEqual(p('sehir-ici'), [34]);
  assert.deepEqual(p('sehir-disi'), [42]);
  assert.deepEqual(p('yurt-ici'), [34, 42]);
  assert.deepEqual(p('tum'), [34, 42]);
  assert.deepEqual(p('yurt-disi'), []);
  assert.deepEqual(p('xyz'), [34, 42]);
  assert.equal(filtreliYurtdisi(Y, 'sehir-ici').length, 0);
  assert.equal(filtreliYurtdisi(Y, 'yurt-ici').length, 0);
  assert.equal(filtreliYurtdisi(Y, 'yurt-disi').length, 1);
  assert.equal(filtreliYurtdisi(Y, 'tum').length, 1);
  const d = aramaDizini(filtreliGeziler(G, 'sehir-disi'), filtreliYurtdisi(Y, 'sehir-disi'), { 34: 'İstanbul', 42: 'Konya' });
  assert.deepEqual(aramaSonucu('kültür', d).map(h => h.plaka), [42]);
});

test('sınıf filtresi: aralık kesişimi; 7. sınıf seçilince 5, 6 ve 5-6 gezileri gelmez', () => {
  const { sinifAraligi, sinifaUyar, sinifYazisi, filtreliGeziler, filtreliYurtdisi } = require('../cekirdek.js');
  const G = require('../geziler.js'), Y = require('../yurtdisi.js');
  assert.deepEqual(sinifAraligi(4), [4, 4]);
  assert.deepEqual(sinifAraligi('5-6'), [5, 6]);
  assert.deepEqual(sinifAraligi('9 - 12'), [9, 12]);
  assert.deepEqual(sinifAraligi('Okul öncesi'), [0, 0]);
  assert.equal(sinifAraligi('abc'), null);
  const konya = { sinif: 6 }, yd = { sinif: '5-6' }, ist = { sinif: 4 }, bilinmez = { sinif: 'abc' };
  assert.equal(sinifaUyar(konya, '7'), false);
  assert.equal(sinifaUyar(konya, '6'), true);
  assert.equal(sinifaUyar(konya, 'ortaokul'), true);
  assert.equal(sinifaUyar(konya, 'ilkokul'), false);
  assert.equal(sinifaUyar(yd, '7'), false);
  assert.equal(sinifaUyar(yd, '5'), true);
  assert.equal(sinifaUyar(ist, 'ilkokul'), true);
  assert.equal(sinifaUyar(ist, 'okul-oncesi'), false);
  assert.equal(sinifaUyar({ sinif: 'Okul öncesi' }, 'okul-oncesi'), true);
  assert.equal(sinifaUyar(konya, 'tum'), true);
  assert.equal(sinifaUyar(konya, 'xyz'), true); // bilinmeyen seçim → hepsi
  assert.equal(sinifaUyar(bilinmez, 'tum'), true);
  assert.equal(sinifaUyar(bilinmez, 'ortaokul'), false);
  const p = (f, s) => filtreliGeziler(G, f, s).map(g => g.plaka);
  assert.deepEqual(p('tum', '7'), []);
  assert.deepEqual(p('tum', 'ilkokul'), [34]);
  assert.deepEqual(p('sehir-disi', '6'), [42]);
  assert.deepEqual(p('sehir-ici', '6'), []);
  assert.deepEqual(p('tum'), [34, 42]);
  assert.equal(filtreliYurtdisi(Y, 'tum', '7').length, 0);
  assert.equal(filtreliYurtdisi(Y, 'yurt-disi', '6').length, 1);
  assert.equal(filtreliYurtdisi(Y, 'sehir-ici', '6').length, 0);
  assert.equal(sinifYazisi(4), '4. sınıf');
  assert.equal(sinifYazisi('5-6'), '5-6. sınıf');
  assert.equal(sinifYazisi('Okul öncesi'), 'Okul öncesi');
  const d = aramaDizini(filtreliGeziler(G, 'tum', '7'), filtreliYurtdisi(Y, 'tum', '7'), { 34: 'İstanbul', 42: 'Konya' });
  assert.deepEqual(aramaSonucu('kültür', d), []);
});

test('sınıf aralığı farklı yazımlarla: uzun tire, eğik çizgi, "ve", ters sıra', () => {
  const { sinifAraligi, sinifaUyar } = require('../cekirdek.js');
  assert.deepEqual(sinifAraligi('5–6'), [5, 6]);
  assert.deepEqual(sinifAraligi('5/6'), [5, 6]);
  assert.deepEqual(sinifAraligi('5 ve 6'), [5, 6]);
  assert.deepEqual(sinifAraligi('6-5'), [5, 6]);
  assert.equal(sinifaUyar({ sinif: '5–6' }, '6'), true);
});
