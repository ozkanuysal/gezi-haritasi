// Gezi türü filtresi (haritanın üstü): seçim body[data-filtre]'ye yazılır ve 'filtre' olayı yayılır;
// harita.js il etiketlerini, arama.js sonuçları buna göre süzer. Yurt dışı seçilince küre açılır.
(function () {
  const satir = document.getElementById('filtreler');
  const dugmeler = [...satir.querySelectorAll('button[data-filtre]')];
  // Küre yoksa (file://, WebGL yok, doku yüklenemedi) yurt dışı gezileri gösterilemez.
  const kureVar = () => location.protocol !== 'file:' && KURE.destekleniyor();
  const yurtdisiDugmesi = satir.querySelector('[data-filtre="yurt-disi"]');
  yurtdisiDugmesi.hidden = !kureVar();
  document.body.dataset.filtre = 'tum';

  // Sınıf dropdown'u: aynı 'filtre' olayı; harita, arama ve küre menüsü body[data-sinif]'i okur.
  const sinifSecimi = document.getElementById('sinif-secimi');
  sinifSecimi.value = 'tum'; // tarayıcı eski seçimi geri getirmesin
  document.body.dataset.sinif = 'tum';
  sinifSecimi.addEventListener('change', () => {
    document.body.dataset.sinif = sinifSecimi.value;
    sinifSecimi.classList.toggle('secili', sinifSecimi.value !== 'tum');
    document.dispatchEvent(new CustomEvent('filtre', { detail: document.body.dataset.filtre }));
  });

  satir.addEventListener('click', e => {
    const d = e.target.closest('button[data-filtre]');
    if (!d) return;
    const filtre = d.dataset.filtre;
    if (filtre === 'yurt-disi') {
      // Küre açılamazsa (doku yüklenemedi, açılış küresi sürüyor) seçim ve ekran olduğu gibi kalır.
      if (!kureVar() || !KURE.ac()) { yurtdisiDugmesi.hidden = !kureVar(); return; }
      if (location.hash.length > 1) location.hash = ''; // küreden dönünce Türkiye haritası görünsün
    }
    for (const x of dugmeler) x.setAttribute('aria-pressed', String(x === d));
    if (document.body.dataset.filtre !== filtre) {
      document.body.dataset.filtre = filtre;
      document.dispatchEvent(new CustomEvent('filtre', { detail: filtre }));
    }
  });
})();
