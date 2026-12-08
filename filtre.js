// Gezi türü filtresi (haritanın üstü): seçim body[data-filtre]'ye yazılır ve 'filtre' olayı yayılır;
// harita.js il etiketlerini, arama.js sonuçları buna göre süzer. Yurt dışı seçilince küre açılır.
(function () {
  const satir = document.getElementById('filtreler');
  const dugmeler = [...satir.querySelectorAll('button[data-filtre]')];
  // Küre yoksa (file://, WebGL yok) yurt dışı gezileri gösterilemez.
  satir.querySelector('[data-filtre="yurt-disi"]').hidden = !(location.protocol !== 'file:' && KURE.destekleniyor());
  document.body.dataset.filtre = 'tum';

  satir.addEventListener('click', e => {
    const d = e.target.closest('button[data-filtre]');
    if (!d) return;
    const filtre = d.dataset.filtre;
    for (const x of dugmeler) x.setAttribute('aria-pressed', String(x === d));
    if (document.body.dataset.filtre !== filtre) {
      document.body.dataset.filtre = filtre;
      document.dispatchEvent(new CustomEvent('filtre', { detail: filtre }));
    }
    if (filtre === 'yurt-disi') {
      if (location.hash.length > 1) location.hash = ''; // küreden dönünce Türkiye haritası görünsün
      KURE.ac();
    }
  });
})();
