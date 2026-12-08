// Arama kutusu (haritanın üstündeki satır): kelime yazıp Enter'a basınca ya da öneriyi seçince gezi açılır;
// birden çok gezi uyarsa kısa liste çıkar. Arama mantığı cekirdek.js'te (aramaDizini, oneriler, aramaSonucu).
(function () {
  const { aramaDizini, oneriler, aramaSonucu, sadelestir, durumdanHash, bolgeBul, ilAdiSade,
    filtreliGeziler, filtreliYurtdisi } = GEZI;
  const kutu = document.getElementById('arama-kutusu');
  const liste = document.getElementById('arama-listesi');

  const ilAdlari = {};
  for (const g of document.querySelectorAll('#svg-turkiye-haritasi g[data-plakakodu]')) {
    ilAdlari[g.dataset.plakakodu] = ilAdiSade(g.dataset.iladi);
  }
  // Yurt dışı geziler kürede açılır; küre yoksa (file://, WebGL yok, doku yüklenemedi) aramada da çıkmaz.
  // Doku hatası sonradan anlaşıldığı için karar her aramada verilir. Seçili filtre (filtre.js) aramayı da daraltır;
  // il ekranında filtre görünmediği için orada bütün gezilerde aranır.
  const onbellek = new Map();
  function dizin() {
    const ilde = document.body.classList.contains('il-modu');
    let filtre = ilde ? 'tum' : document.body.dataset.filtre || 'tum';
    const sinif = ilde ? 'tum' : document.body.dataset.sinif || 'tum';
    const kure = location.protocol !== 'file:' && KURE.destekleniyor();
    if (filtre === 'yurt-disi' && !kure) filtre = 'tum'; // küre sonradan bozulduysa arama boş kalmasın
    const anahtar = `${filtre}|${sinif}|${kure}`;
    if (!onbellek.has(anahtar)) {
      onbellek.set(anahtar, aramaDizini(filtreliGeziler(GEZILER, filtre, sinif),
        kure ? filtreliYurtdisi(YURTDISI_GEZILER, filtre, sinif) : [], ilAdlari));
    }
    return onbellek.get(anahtar);
  }

  let secenekler = []; // listedeki satırlar: { ana, yan, is }
  let vurgu = -1;

  function el(ad, sinif, metin) {
    const e = document.createElement(ad);
    e.className = sinif;
    if (metin) e.textContent = metin;
    return e;
  }

  function kapat() {
    liste.hidden = true;
    liste.replaceChildren();
    secenekler = [];
    vurgu = -1;
    kutu.setAttribute('aria-expanded', 'false');
    kutu.removeAttribute('aria-activedescendant');
  }

  function goster(baslik, satirlar) {
    liste.replaceChildren();
    if (baslik) liste.appendChild(el('li', 'arama-baslik', baslik));
    secenekler = satirlar;
    vurgu = -1;
    satirlar.forEach((s, i) => {
      const li = el('li', 'arama-secenek');
      li.id = `arama-secenek-${i}`;
      li.setAttribute('role', 'option');
      li.append(el('span', 'arama-ana', s.ana), el('span', 'arama-yan', s.yan));
      li.addEventListener('pointerdown', e => e.preventDefault()); // kutu odağını kaybetmesin
      li.addEventListener('click', () => s.is());
      liste.appendChild(li);
    });
    liste.hidden = !liste.children.length;
    kutu.setAttribute('aria-expanded', String(!liste.hidden));
  }

  function vurgula() {
    secenekler.forEach((_, i) => {
      const li = document.getElementById(`arama-secenek-${i}`);
      li.classList.toggle('vurgulu', i === vurgu);
      li.setAttribute('aria-selected', String(i === vurgu));
      if (i === vurgu) li.scrollIntoView({ block: 'nearest' });
    });
    kutu.setAttribute('aria-activedescendant', `arama-secenek-${vurgu}`);
  }

  function mesaj(metin) {
    liste.replaceChildren(el('li', 'arama-mesaj', metin));
    secenekler = [];
    vurgu = -1;
    liste.hidden = false;
    kutu.setAttribute('aria-expanded', 'true');
  }

  // Gezi açılır: yurt içi il ekranı (adres), yurt dışı küre (ilgili ülke ve bilgi kartı).
  function git(h) {
    if (h.tur === 'yurtdisi') {
      // Küre açılamazsa (açılış küresi sürüyor ya da zaten açık) ekran ve kutu olduğu gibi kalır.
      if (!KURE.ac(h.ulke)) return mesaj('Küre şu an açılamıyor, biraz sonra yeniden dene');
      if (location.hash.length > 1) location.hash = ''; // küreden dönünce Türkiye haritası görünsün
    } else {
      location.hash = durumdanHash({ bolge: bolgeBul(h.plaka), plaka: h.plaka });
    }
    kapat();
    kutu.value = '';
    kutu.blur();
  }

  function hedefleriAc(hedefler) {
    if (!hedefler.length) return mesaj('Bu kelimeyle gezi bulunamadı');
    if (hedefler.length === 1) return git(hedefler[0]);
    goster('Birden çok gezi bulundu, birini seç:', hedefler.map(h => ({ ana: h.baslik, yan: h.alt, is: () => git(h) })));
  }

  // Yazarken: eşleşen kelimeler öneri olarak; seçince o kelimenin gezisi açılır.
  kutu.addEventListener('input', () => {
    const t = oneriler(kutu.value, dizin());
    if (!t.length) return kapat();
    goster(null, t.map(x => {
      const h = x.hedefler[0];
      const yan = x.hedefler.length > 1 ? `${x.hedefler.length} gezi` : h.baslik !== x.metin ? h.baslik : h.alt;
      return { ana: x.metin, yan, is: () => hedefleriAc(x.hedefler) };
    }));
  });

  kutu.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!secenekler.length) return;
      e.preventDefault();
      const n = secenekler.length;
      vurgu = e.key === 'ArrowDown' ? (vurgu + 1) % n : (vurgu - 1 + n) % n;
      vurgula();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (vurgu >= 0) return secenekler[vurgu].is();
      if (sadelestir(kutu.value).length < 2) return;
      hedefleriAc(aramaSonucu(kutu.value, dizin()));
    } else if (e.key === 'Escape' && !liste.hidden) {
      e.preventDefault();
      kapat();
    }
  });

  document.addEventListener('filtre', kapat);
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('.arama')) kapat();
  });
})();
