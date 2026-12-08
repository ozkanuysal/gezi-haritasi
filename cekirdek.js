// Haritanın saf mantığı: DOM'a dokunmaz, Node'da test edilir.
// Durum: { bolge: bölge id'si ya da null (Türkiye görünümü), plaka: seçili il ya da null }.
const GEZI = (function () {
  const liste = typeof module === 'object' ? require('./bolgeler.js') : BOLGELER;
  const geziler = typeof module === 'object' ? require('./geziler.js') : GEZILER;
  const BOS = { bolge: null, plaka: null };

  function ilGezileri(plaka) {
    return geziler.filter(g => g.plaka === plaka);
  }

  function ilEkraniMi(durum) {
    return durum.plaka !== null && ilGezileri(durum.plaka).length > 0;
  }

  // '#marmara/34' → il ekranı; il o bölgede değilse ya da gezisi yoksa yalnızca bölge açılır.
  function hashtenDurum(hash) {
    const [b, p] = hash.replace(/^#/, '').split('/');
    const bolge = hashtenBolge('#' + (b || ''));
    if (!bolge) return { ...BOS };
    const plaka = Number(p);
    const ilAcilir = /^\d+$/.test(p || '') && bolgeBul(plaka) === bolge && ilGezileri(plaka).length > 0;
    return { bolge, plaka: ilAcilir ? plaka : null };
  }

  function durumdanHash(durum) {
    if (!durum.bolge) return '';
    return ilEkraniMi(durum) ? `#${durum.bolge}/${durum.plaka}` : `#${durum.bolge}`;
  }

  // İl ölçeğinde eşdikdörtgen projeksiyon; iller/<plaka>.js aynı formülle üretilir.
  function projeksiyon(enlem, boylam, p) {
    return { x: (boylam - p.lon0) * p.kos * p.olcek, y: (p.lat0 - enlem) * p.olcek };
  }

  function bolgeBul(plaka) {
    const bolge = liste.find(b => b.plakalar.includes(plaka));
    return bolge ? bolge.id : null;
  }

  function ilAdiSade(ad) {
    return ad.replace(/\s*\(.*\)$/, '');
  }

  function hashtenBolge(hash) {
    const id = hash.replace(/^#/, '');
    return liste.some(b => b.id === id) ? id : null;
  }

  function sonrakiDurum(durum, olay) {
    if (olay.tur === 'geri') return { ...BOS };
    if (olay.tur === 'hash') return hashtenDurum(olay.hash);
    if (olay.tur === 'il-ac') return { bolge: bolgeBul(olay.plaka), plaka: olay.plaka };
    if (olay.tur === 'bolgeye-don') return { bolge: durum.bolge, plaka: null };
    if (olay.tur === 'tik') {
      const bolge = bolgeBul(olay.plaka);
      if (!bolge) return { ...durum };
      if (durum.bolge === bolge) return { bolge, plaka: olay.plaka };
      return { bolge, plaka: null };
    }
    return { ...durum };
  }

  function kutuBirlestir(kutular, bosluk) {
    const x1 = Math.min(...kutular.map(k => k.x)) - bosluk;
    const y1 = Math.min(...kutular.map(k => k.y)) - bosluk;
    const x2 = Math.max(...kutular.map(k => k.x + k.width)) + bosluk;
    const y2 = Math.max(...kutular.map(k => k.y + k.height)) + bosluk;
    return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
  }

  // İl etiketi için yer: noktanın üstü, altı, sağı, solu; ilk boş olan (hepsi doluysa üst).
  function etiketYeri(nokta, olcu, bosluk, engeller) {
    const adaylar = [
      ['ust', nokta.x - olcu.w / 2, nokta.y - bosluk - olcu.h],
      ['alt', nokta.x - olcu.w / 2, nokta.y + bosluk],
      ['sag', nokta.x + bosluk, nokta.y - olcu.h / 2],
      ['sol', nokta.x - bosluk - olcu.w, nokta.y - olcu.h / 2],
    ].map(([yon, x, y]) => ({ yon, x, y, width: olcu.w, height: olcu.h }));
    const cakisir = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    return adaylar.find(k => !engeller.some(e => cakisir(k, e))) || adaylar[0];
  }

  // Arama: Türkçe büyük/küçük harf ve işaretler (â, ç, ş, ğ, ö, ü, ı) fark etmesin.
  function sadelestir(metin) {
    return String(metin).toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  // Gezinin sınıf aralığı: 4 → [4, 4], '5-6' → [5, 6], 'Okul öncesi' → [0, 0]; tanınmazsa null.
  function sinifAraligi(sinif) {
    if (typeof sinif === 'number') return [sinif, sinif];
    const metin = String(sinif);
    if (sadelestir(metin).includes('okul oncesi')) return [0, 0];
    // Aralık: 5-6, 5–6 (uzun tire), 5/6, 5 ve 6; ters yazılsa da küçükten büyüğe.
    const a = metin.match(/(\d+)\s*(?:[-–—\/]|ve)\s*(\d+)/);
    if (a) return [Math.min(a[1], a[2]), Math.max(a[1], a[2])];
    const b = metin.match(/\d+/);
    return b ? [Number(b[0]), Number(b[0])] : null;
  }

  // Sınıf filtresi (filtre.js dropdown'u): tum, okul-oncesi, ilkokul, ortaokul, lise ya da '1'…'12'.
  const KADEMELER = { 'okul-oncesi': [0, 0], ilkokul: [1, 4], ortaokul: [5, 8], lise: [9, 12] };
  function sinifaUyar(gezi, secim) {
    const hedef = KADEMELER[secim] || (/^\d+$/.test(secim || '') ? [Number(secim), Number(secim)] : null);
    if (!hedef) return true; // tum ya da bilinmeyen seçim → hepsi
    const aralik = sinifAraligi(gezi.sinif);
    return !!aralik && aralik[0] <= hedef[1] && hedef[0] <= aralik[1];
  }

  // Kartta sınıf yazısı: '4. sınıf', '5-6. sınıf'; okul öncesi gezide 'Okul öncesi'.
  function sinifYazisi(sinif) {
    const aralik = sinifAraligi(sinif);
    return aralik && aralik[1] === 0 ? 'Okul öncesi' : `${sinif}. sınıf`;
  }

  // Gezi türü filtresi (filtre.js düğmeleri): tum, yurt-ici, sehir-ici, sehir-disi, yurt-disi; bilinmeyen → hepsi.
  // Sınıf filtresiyle birlikte (ikisine de uyan geziler).
  function filtreliGeziler(gezilerListesi, filtre, sinif = 'tum') {
    if (filtre === 'yurt-disi') return [];
    const turdeki = filtre === 'sehir-ici' ? gezilerListesi.filter(g => g.tur === 'Şehir içi')
      : filtre === 'sehir-disi' ? gezilerListesi.filter(g => g.tur === 'Şehir dışı') : gezilerListesi;
    return turdeki.filter(g => sinifaUyar(g, sinif));
  }

  function filtreliYurtdisi(yurtdisi, filtre, sinif = 'tum') {
    if (['yurt-ici', 'sehir-ici', 'sehir-disi'].includes(filtre)) return [];
    return yurtdisi.filter(g => sinifaUyar(g, sinif));
  }

  // Gezinin katılım etiketi: zorunlu: true → 'Zorunlu', false → 'Opsiyonel', yazılmamışsa yok.
  function katilimEtiketi(g) {
    return g.zorunlu === true ? 'Zorunlu' : g.zorunlu === false ? 'Opsiyonel' : null;
  }

  const hedefAnahtari = h => h.tur === 'il' ? `il:${h.plaka}` : `yd:${h.baslik}`;

  // Aranabilen kelimeler: her biri açacağı gezilerle (hedefler). Aynı kelime iki gezideyse tek terimde birleşir.
  function aramaDizini(gezilerListesi, yurtdisi, ilAdlari) {
    const terimler = new Map();
    const ekle = (metin, hedef) => {
      const sade = sadelestir(metin);
      if (!sade) return;
      if (!terimler.has(sade)) terimler.set(sade, { metin, sade, hedefler: [] });
      const t = terimler.get(sade);
      if (!t.hedefler.some(h => hedefAnahtari(h) === hedefAnahtari(hedef))) t.hedefler.push(hedef);
    };
    for (const g of gezilerListesi) {
      const il = ilAdlari[g.plaka] || '';
      const hedef = { tur: 'il', plaka: g.plaka, baslik: g.mekan, alt: [il, sinifYazisi(g.sinif), g.ders, katilimEtiketi(g)].filter(Boolean).join(' · ') };
      for (const k of [...g.anahtarKelimeler, g.mekan, il]) ekle(k, hedef);
    }
    for (const g of yurtdisi) {
      const hedef = ulke => ({ tur: 'yurtdisi', ulke, baslik: g.ad,
        alt: [...g.ulkeler.map(u => u.ad), sinifYazisi(g.sinif), g.ders, katilimEtiketi(g)].filter(Boolean).join(' · ') });
      // Önce ülke ve şehirler: "hollanda" yazınca gezinin adındaki Almanya değil, Hollanda açılsın.
      for (const u of g.ulkeler) {
        ekle(u.ad, hedef(u.ad));
        for (const s of u.sehirler || []) ekle(s.ad, hedef(u.ad));
      }
      for (const k of [g.ad, ...g.anahtarKelimeler]) ekle(k, hedef(g.ulkeler[0].ad));
    }
    return [...terimler.values()];
  }

  // Yazarken önerilecek kelimeler: önce yazılanla başlayanlar.
  function oneriler(sorgu, dizin, adet = 8) {
    const q = sadelestir(sorgu);
    if (q.length < 2) return [];
    const uyan = dizin.filter(t => t.sade.includes(q));
    return [...uyan.filter(t => t.sade.startsWith(q)), ...uyan.filter(t => !t.sade.startsWith(q))].slice(0, adet);
  }

  // Enter'a basınca: yazılanı içeren bütün kelimelerin gezileri, tekrarsız.
  function aramaSonucu(sorgu, dizin) {
    const q = sadelestir(sorgu);
    if (q.length < 2) return [];
    const sonuc = [];
    for (const t of dizin) {
      if (!t.sade.includes(q)) continue;
      for (const h of t.hedefler) if (!sonuc.some(x => hedefAnahtari(x) === hedefAnahtari(h))) sonuc.push(h);
    }
    return sonuc;
  }

  return {
    bolgeBul, ilAdiSade, hashtenBolge, sonrakiDurum, kutuBirlestir, etiketYeri,
    ilGezileri, ilEkraniMi, hashtenDurum, durumdanHash, projeksiyon,
    sadelestir, aramaDizini, oneriler, aramaSonucu, katilimEtiketi, filtreliGeziler, filtreliYurtdisi,
    sinifAraligi, sinifaUyar, sinifYazisi,
  };
})();

if (typeof module === 'object') module.exports = GEZI;
