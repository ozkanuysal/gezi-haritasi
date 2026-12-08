// Sayfa düzeni ve dokunma davranışı için statik kontroller (tarayıcı olmadan).
// Gerçek davranış ekran görüntüsü ve cihazda kontrol edilir.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const oku = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = oku('harita.css');
const js = oku('harita.js');
const html = oku('index.html').replace(/<svg[^>]*id="svg-turkiye-haritasi"[\s\S]*?<\/svg>/, '');

test('dokunmada yapışan hover yok: :hover kuralı yalnızca (hover: hover) içinde', () => {
  const disarida = css.replace(/@media \(hover: hover\) \{[\s\S]*?\n\}/g, '');
  assert.ok(!/:hover/.test(disarida.replace(/#geri:hover[^}]*\}/, '')), 'harita :hover kuralı medya sorgusu dışında');
  assert.match(css, /@media \(hover: hover\) \{[\s\S]*g\[data-bolge\]:hover/);
});

test('fare yazısı yalnızca fareyle: pointer olayları, mouse dışı tür yok sayılır', () => {
  assert.ok(!/'mouse(over|move|out|leave)'/.test(js), 'mouse* olayı kaldı');
  assert.match(js, /'pointerover'/);
  assert.match(js, /pointerType !== 'mouse'/);
});

test('il kartı haritanın üstündeki araç çubuğunda, harita ekran yüksekliğiyle sınırlı', () => {
  assert.match(html, /<div class="arac-cubugu">[\s\S]*id="kart"[\s\S]*?<\/div>\s*<div class="harita">/);
  assert.match(css, /\.harita svg \{[^}]*max-height:/);
});

// v2 (2026-11-26): kullanıcı istekleri
test('açılışta Açı Okulları ekranı: logo ve yazı', () => {
  assert.match(html, /<div id="acilis"[^>]*>[\s\S]*src="gorseller\/aci-logo\.png"[\s\S]*Açı Okulları[\s\S]*?<\/div>/);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'gorseller', 'aci-logo.png')));
  assert.match(js, /acilis/);
});

test('kaldırılan yazılar: alt başlık, sol "Türkiye", harita kaynağı satırı', () => {
  assert.ok(!html.includes('Bir bölge seç'), 'alt başlık duruyor');
  assert.ok(!/id="bolge-basligi">Türkiye</.test(html), 'sol Türkiye yazısı duruyor');
  assert.ok(!/baslik\.textContent = [^;]*'Türkiye'/.test(js), 'Türkiye görünümünde başlık yazılıyor');
  assert.ok(!html.includes('<footer'), 'harita kaynağı satırı duruyor');
});

test('Türkiye haritasında bölge adı etiketi yok (kullanıcı istemedi, 2026-11-26)', () => {
  assert.ok(!/bolge-adlari|bolge-adi|bolge-zemin/.test(js), 'harita.js bölge adı etiketi üretiyor');
  assert.ok(!/\.bolge-adi|\.bolge-zemin|\.bolge-adlari/.test(css), 'CSS bölge adı stili taşıyor');
  assert.ok(!/etiket:/.test(oku('bolgeler.js')), 'bolgeler.js etiket konumu taşıyor');
  assert.match(js, /createElementNS\(SVG_NS, 'rect'\)/); // il etiketi zemini sürüyor
});

test('sayfanın kullandığı görseller git\'te izleniyor (yayına gidiyor)', () => {
  const { execFileSync } = require('node:child_process');
  const izlenen = execFileSync('git', ['ls-files'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' }).split('\n');
  const kaynaklar = [
    ...oku('index.html').matchAll(/src="([^"]+\.(?:png|jpe?g|svg|webp))"/g),
    ...oku('geziler.js').matchAll(/dosya: '([^']+)'/g),
    ...oku('kure.js').matchAll(/'(gorseller\/[^']+)'/g),
    ...oku('yurtdisi.js').matchAll(/dosya: '([^']+)'/g),
  ];
  for (const [, src] of kaynaklar) {
    assert.ok(izlenen.includes(src), `${src} git'te yok`);
  }
});

// İl ekranı (2026-11-26)
test('il ekranı ve OSM atfı sayfada', () => {
  assert.match(html, /id="il-ekrani"/);
  assert.match(html, /href="https:\/\/www\.openstreetmap\.org\/copyright"/);
  assert.match(html, /© OpenStreetMap katkıcıları/);
});

test('betik sırası: bolgeler, geziler, iller/34, cekirdek, harita', () => {
  const sira = ['bolgeler.js', 'geziler.js', 'iller/34.js', 'cekirdek.js', 'harita.js'].map(f => html.indexOf(`src="${f}"`));
  assert.ok(sira.every(i => i > 0), sira.join());
  assert.ok(sira.every((i, k) => k === 0 || sira[k - 1] < i), sira.join());
});

test('fotoğraf kutusu sabit oranlı (yüklenmezse yerleşim zıplamaz)', () => {
  assert.match(css, /\.gezi-foto \{[^}]*aspect-ratio:/);
});

test('ciz: harita görünür yapılmadan etiket zeminleri ölçülmez (il ekranından Türkiye\'ye dönüş)', () => {
  const govde = js.slice(js.indexOf('function ciz('), js.indexOf('function uygula('));
  const gorunur = govde.indexOf('haritaKutusu.hidden');
  const olcum = govde.indexOf('zeminleriBoyutla()');
  assert.ok(gorunur > 0 && olcum > 0 && gorunur < olcum, `görünürlük ${gorunur}, ölçüm ${olcum}`);
});

test('başlık: Açı Okulları 2026-2027 Gezi Haritası', () => {
  assert.match(html, /<h1>Açı Okulları 2026-2027 Gezi Haritası<\/h1>/);
  assert.match(html, /<title>Açı Okulları 2026-2027 Gezi Haritası<\/title>/);
});

// 2026-11-26: bölge görünümünde il etiketi; il ekranında büyük harita
test('il etiketi bölge görünümünde de görünür (yalnızca o bölgenin illeri), boyu sabit', () => {
  assert.ok(!/\.bolge-acik \.il-etiketleri \{ display: none/.test(css), 'bölge açıkken etiketler gizleniyor');
  assert.match(js, /classList\.toggle\('gizli'/);
  assert.match(css, /\.il-etiketi\.gizli \{ display: none/);
  assert.match(js, /scale\(\$\{/); // yakınlaşmada ters ölçek
});

test('il ekranında harita sol tarafı kaplar: geniş sol sütun, kartın boyunca uzayan kutu', () => {
  assert.match(css, /\.il-ekrani \{[^}]*grid-template-columns: minmax\(0, 2fr\) minmax\(320px, 1fr\)/);
  // Kart uzun olsa da harita ekranda bütün görünsün: kutu ekran yüksekliğinde ve yerinde sabit (Konya, 2026-11-26).
  assert.match(css, /\.il-harita-kutusu \{[^}]*position: sticky/);
  assert.match(css, /\.il-harita-kutusu \{[^}]*height: calc\(100vh/);
  assert.match(css, /body\.il-modu main \{[^}]*max-width:/);
  assert.match(js, /classList\.toggle\('il-modu'/);
});

test('her gezili il için ilçe haritası dosyası ve script satırı var', () => {
  for (const plaka of new Set(require('../geziler.js').map(g => g.plaka))) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'iller', `${plaka}.js`)), `iller/${plaka}.js yok`);
    const i = html.indexOf(`src="iller/${plaka}.js"`);
    assert.ok(i > 0 && i < html.indexOf('src="cekirdek.js"'), `iller/${plaka}.js script satırı yok ya da cekirdek.js'ten sonra`);
  }
});

// Küre açılışı (2026-11-26)
test('küre katmanı, iki tuval ve betik sırası', () => {
  for (const id of ['kure', 'kure-yildiz', 'kure-tuval']) assert.match(html, new RegExp(`id="${id}"`), id);
  const i = f => html.indexOf(`src="${f}"`);
  assert.ok(i('cekirdek.js') > 0 && i('cekirdek.js') < i('kure.js') && i('kure.js') < i('harita.js'));
  assert.match(js, /KURE\.baslat\(/);
  assert.match(oku('kure.js'), /'gorseller\/dunya\.jpg'/);
});

// Küre sağlamlaştırma (gözden geçirme, 2026-11-26)
test('küre: yavaş/başarısız dokuda yumuşak çıkış, kısa bekleme, atlanınca doku yüklenmez', () => {
  const k = oku('kure.js');
  assert.match(k, /if \(hata\) return bitir\(true\)/);
  assert.match(k, /> bekleSiniri \? bitir\(true\)/);
  assert.match(k, /const BEKLEME_MS = 800;/);
  assert.match(k, /yildizlariCiz\(\);\s*\n\s*\/\/ Dokular/);
});

test('küre: bekçi — baslat hiç çağrılmazsa ya da kare hata verirse katman kalkar', () => {
  const k = oku('kure.js');
  assert.match(k, /setTimeout\(\(\) => \{ if \(!basladi\) bitir\(true\); \}, 8000\)/);
  assert.match(k, /catch \(e\) \{ return bitir\(true\); \}/);
});

test('küre: kutup arkasındaki dikişte mip sapması bastırılır', () => {
  assert.match(oku('kure.js'), /abs\(fark\) > 175\.0 \? -16\.0 : 0\.0/);
});

// İl ekranında sağ üstte Türkiye haritasına dönüş simgesi (2026-11-26)
test('il ekranında harita simgesi: Türkiye görünümüne döner', () => {
  assert.match(html, /<button id="turkiyeye-don"[^>]*aria-label="Türkiye haritasına dön"[^>]*hidden[^>]*>\s*<svg/);
  assert.match(js, /turkiyeyeDon\.hidden = !ilde;/);
  assert.match(js, /turkiyeyeDon\.addEventListener\('click', \(\) => uygula\(\{ tur: 'geri' \}\)\)/);
  assert.match(css, /#turkiyeye-don, #kureyi-ac \{[^}]*margin-left: auto/);
});

// Türkiye görünümünde dünya simgesi: küreyi yeniden oynatır (2026-11-26)
test('Türkiye görünümünde dünya simgesi küreyi yeniden açar', () => {
  assert.match(html, /<button id="kureyi-ac"[^>]*aria-label="Dünya küresini aç"[^>]*hidden[^>]*>\s*<svg/);
  assert.match(js, /kureyiAc\.hidden = !!bolge \|\| !KURE\.destekleniyor\(\);/);
  assert.match(js, /kureyiAc\.addEventListener\('click', \(\) => KURE\.ac\(\)\)/);
});

test('küre katmanı bitince silinmez, gizlenir; tekrar oynatılabilir', () => {
  const k = oku('kure.js');
  assert.ok(!/katman\.remove\(\)/.test(k), 'katman siliniyor');
  assert.match(k, /katman\.hidden = true/);
  assert.match(k, /function ac\(ulke\)/); // 2026-12-08: aramadan ülkeyle açılabilir
  assert.match(k, /return \{ baslat, ac, destekleniyor \}/);
});

test('etkileşimli küre: çıkış simgesi katmanın içinde; Esc, tekerlek ve sürükleme dinleniyor', () => {
  assert.match(html, /<div id="kure"[^>]*>[\s\S]*<button id="kureden-cik"[^>]*aria-label="Türkiye haritasına dön"[^>]*hidden[\s\S]*?<\/div>/);
  const k = oku('kure.js');
  assert.match(k, /e\.key === 'Escape'/);
  assert.match(k, /addEventListener\('wheel'/);
  assert.match(k, /addEventListener\('pointerdown'/);
  assert.match(css, /\.kure\.etkilesimli \{[^}]*touch-action: none/);
});

test('etkileşimli kürede Türkiye adı: katmanın içinde, her karede konumlanır', () => {
  assert.match(html, /<div id="kure"[^>]*>[\s\S]*<div id="kure-turkiye" class="kure-turkiye" hidden>Türkiye<\/div>/);
  assert.match(oku('kure.js'), /etiketKonumu\(gorunum, cx, cy\)/); // cx, cy: menünün kapatmadığı alanın ortası
  assert.match(oku('kure.js'), /const olcek = etiketOlcegi\(gorunum\.R, Math\.min\(gen\(\), yuk\(\)\)\);[\s\S]*scale\(\$\{olcek\}\)/);
  assert.match(oku('kure.js'), /const enBuyukR = \(\) => Math\.min\(gen\(\), yuk\(\)\) \* 10;/);
  assert.match(css, /\.kure-turkiye \{[^}]*pointer-events: none/);
});

test('kürede Türkiye\'ye dokunuş haritayı açar: sınır verisi yüklü, dokunuş denetleniyor', () => {
  const i = f => html.indexOf(`src="${f}"`);
  assert.ok(i('turkiye-sinir.js') > 0 && i('turkiye-sinir.js') < i('kure.js'));
  assert.match(oku('kure.js'), /turkiyeIcindeMi\(k\.lon, k\.lat\)\) kapat\(\)/);
});

test('sayfada artık "Açı Schools" yok, "Açı Okulları" var (2026-11-26)', () => {
  const tam = oku('index.html');
  assert.ok(!tam.includes('Açı Schools'));
  assert.match(tam, /aria-label="Açı Okulları"/);
  // 2026-11-26: yazı, kullanıcının indirdiği kurumsal görseldeki "AÇI OKULLARI" satırı (yazı tipi birebir)
  assert.match(tam, /<img class="acilis-yazi" src="gorseller\/aci-okullari-yazi\.png" alt="Açı Okulları"/);
});

test('kürede sol menü: yurt dışı geziler kartı ve ülke işaretleri', () => {
  assert.match(html, /<div id="kure"[^>]*>[\s\S]*<aside id="kure-menu" class="kure-menu" hidden>[\s\S]*Yurt dışı geziler/);
  const i = f => html.indexOf(`src="${f}"`);
  assert.ok(i('yurtdisi.js') > 0 && i('yurtdisi.js') < i('kure.js'));
  const k = oku('kure.js');
  assert.match(k, /YURTDISI_GEZILER/);
  assert.match(k, /kure-isaret/);
  // Ülke etiketi tıklanınca şehir noktaları açılır/kapanır ve küre ülkeye yaklaşır (2026-11-26).
  assert.match(k, /kure-isaret--ulke/);
  assert.match(k, /kure-isaret--sehir/);
  assert.match(k, /acikUlkeler\.(has|add|delete)\(/);
  assert.match(k, /ulkeyeYakinlas\(/);
  assert.match(css, /\.kure-isaret--ust \.kure-isaret-ad \{/);
  assert.match(css, /\.kure-isaret--ulke \.kure-isaret-ad[^{]*\{[^}]*pointer-events: auto/);
  assert.match(k, /gecisGorunumu\(/);
  assert.match(css, /\.kure-menu \{/);
});

test('yurt dışı: soldaki listede yalnızca ad ve ülkeler; ayrıntı ülkeye tıklayınca sağdaki bilgi kartında (2026-11-26)', () => {
  const k = oku('kure.js');
  assert.match(k, /g\.ulkeler\.map\(u => u\.ad\)\.join\(' · '\)/);
  assert.ok(!/kure-ayrinti/.test(k), 'listede açılır-kapanır ayrıntı kalmış');
  assert.match(html, /<div id="kure"[^>]*>[\s\S]*<aside id="kure-bilgi" class="kure-bilgi" hidden>[\s\S]*id="kure-bilgi-kapat"/);
  assert.match(k, /function ulkeyiAc\(ad\)/);
  assert.match(k, /const u = ulkeBul\(k\.lon, k\.lat\);\s*if \(u\) ulkeyiAc\(u\);/);
  const i = f => html.indexOf(`src="${f}"`);
  assert.ok(i('ulke-sinirlari.js') > 0 && i('ulke-sinirlari.js') < i('kure.js'));
  assert.match(css, /\.kure-bilgi \{/);
});

test('girişte yeni Açı logosu, kırpılmadan (2026-11-26)', () => {
  const crypto = require('node:crypto');
  const ozet = crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, '..', 'gorseller', 'aci-logo.png'))).digest('hex');
  assert.equal(ozet, '5ad07370fe124a8c74242db775b77a00e0a511ff3ff7ede9beaaabb9248ad2ba');
  assert.ok(!/\.acilis-sembol \{[^}]*aspect-ratio/.test(css), 'logo hâlâ kırpılıyor');
  assert.ok(!/\.acilis-sembol \{[^}]*overflow: hidden/.test(css), 'logo hâlâ kırpılıyor');
});

// 2026-12-08: koyu mod eklentisi (Dark Reader) ve tarayıcının otomatik koyu modu siteyi karartmasın
test('site hep açık renkli: Dark Reader kilidi ve yalnızca açık renk şeması', () => {
  const bas = oku('index.html').split('</head>')[0];
  assert.match(bas, /<meta name="darkreader-lock">/);
  assert.match(bas, /<meta name="color-scheme" content="only light">/);
});

test('zemin koyu kum, kutular kum: krem ve beyaz çok parlaktı (kullanıcı seçimi 2026-12-08)', () => {
  assert.match(css, /--zemin: #ddd5c3;/);
  assert.match(css, /--kutu: #ece6d9;/);
  assert.match(css, /--kenar: #d3cab6;/);
  for (const secici of ['#geri {', '.il-harita-kutusu {', '.gezi-karti {', '.kart {']) {
    const kural = css.slice(css.indexOf(secici), css.indexOf('}', css.indexOf(secici)));
    assert.match(kural, /background: var\(--kutu\)/, secici + ' kum kutu rengi değil');
  }
});

test('Türkiye haritasında başlık haritanın altında, il ekranında üstte (2026-12-08)', () => {
  assert.match(css, /body \{[^}]*display: flex; flex-direction: column;/);
  assert.match(css, /main \{[^}]*width: 100%;/); // esnek kutuda main daralmasın
  assert.match(css, /body:not\(\.il-modu\) \.ust \{[^}]*order: 1;/);
});

// 2026-12-08: arama kutusu (docs/superpowers/specs/2026-12-08-arama-design.md)
test('arama kutusu haritanın üstündeki satırda: başlıktan sonra, il kartından önce', () => {
  assert.match(html, /<div class="arac-cubugu">[\s\S]*id="bolge-basligi"[\s\S]*id="arama-kutusu"[\s\S]*id="arama-listesi"[\s\S]*id="kart"/);
  assert.match(html, /<script src="harita\.js"><\/script>\s*<script src="arama\.js"><\/script>/);
});

test('küre bir ülkeyle açılabilir: KURE.ac(ulke) bilgi kartını açar', () => {
  const kure = oku('kure.js');
  assert.match(kure, /function ac\(ulke\)/);
  assert.ok((kure.match(/bekleyenUlke/g) || []).length >= 3);
  assert.match(kure, /ulkeyiAc\(u\)|ulkeyiAc\(bekleyen/);
});

test('arama.js: yurt dışı yalnızca küre varsa, klavye, Türkçe metinler', () => {
  const a = oku('arama.js');
  assert.match(a, /KURE\.destekleniyor\(\)/);
  assert.match(a, /location\.hash = /);
  assert.match(a, /KURE\.ac\(/);
  for (const tus of ["'ArrowDown'", "'ArrowUp'", "'Escape'", "'Enter'"]) assert.ok(a.includes(tus), tus);
  assert.ok(a.includes('Bu kelimeyle gezi bulunamadı'));
  assert.ok(a.includes('Birden çok gezi bulundu, birini seç:'));
  assert.match(html, /placeholder="Gezi ara: kelime, il, ülke…"/);
});

// İnceleme (2026-12-08): küre yokken yurt dışı çıkmasın; küre açılamazsa arama ve ekran kaybolmasın
test('arama: yurt dışı sonuçlar arama anında karar verilir, file:// ile hiç çıkmaz', () => {
  const a = oku('arama.js');
  assert.ok(!/aramaDizini\([^)]*KURE\.destekleniyor\(\)/.test(a), 'karar yükleme anında veriliyor');
  assert.match(a, /location\.protocol !== 'file:' && KURE\.destekleniyor\(\)/);
});

test('arama: küre açılamazsa ekran ve kutu olduğu gibi kalır, mesaj çıkar', () => {
  const k = oku('kure.js');
  assert.match(k, /function ac\(ulke\) \{\s*if \(!gl \|\| !bitti\) return false;/);
  assert.match(k, /\}\)\(\);\s*return true;\s*\}\s*function kapat\(\)/);
  const a = oku('arama.js');
  assert.match(a, /if \(!KURE\.ac\(h\.ulke\)\) return mesaj\('Küre şu an açılamıyor, biraz sonra yeniden dene'\);/);
  assert.ok(a.indexOf('KURE.ac(h.ulke)') < a.indexOf("location.hash = ''"), 'adres küre açılmadan siliniyor');
});

test('kartlarda katılım etiketi: il ekranı ve küre bilgi kartı', () => {
  for (const f of ['il-ekrani.js', 'kure.js']) {
    const k = oku(f);
    assert.match(k, /katilimEtiketi\(g\)/, f);
    assert.match(k, /katilim katilim--\$\{/, f);
  }
  assert.match(css, /\.katilim--zorunlu \{/);
  assert.match(css, /\.katilim--opsiyonel \{/);
});

// 2026-12-08: gezi türü filtresi (docs/superpowers/specs/2026-12-08-filtre-design.md)
test('filtre düğmeleri araç çubuğunda, sırayla beş tür', () => {
  const blok = html.match(/<div id="filtreler"[\s\S]*?<\/div>/);
  assert.ok(blok, 'filtre satırı yok');
  assert.match(html, /<div class="arac-cubugu">[\s\S]*<div id="filtreler"[\s\S]*?<\/div>\s*<\/div>\s*<div class="harita">/);
  const dugmeler = [...blok[0].matchAll(/data-filtre="([^"]+)" aria-pressed="(true|false)">([^<]+)</g)].map(m => [m[1], m[2], m[3]]);
  assert.deepEqual(dugmeler, [
    ['tum', 'true', 'Tüm geziler'], ['yurt-ici', 'false', 'Yurt içi'], ['sehir-ici', 'false', 'Şehir içi'],
    ['sehir-disi', 'false', 'Şehir dışı'], ['yurt-disi', 'false', 'Yurt dışı'],
  ]);
  assert.match(html, /<script src="arama\.js"><\/script>\s*<script src="filtre\.js"><\/script>/);
  assert.match(css, /body\.il-modu \.filtreler \{[^}]*display: none/);
});

test('filtre: harita etiketleri, arama ve küre seçime uyar', () => {
  const h = oku('harita.js'), a = oku('arama.js'), f = oku('filtre.js');
  assert.match(h, /addEventListener\('filtre'/);
  assert.match(h, /filtreliGeziler\(/);
  assert.match(a, /filtreliGeziler\(/);
  assert.match(a, /filtreliYurtdisi\(/);
  assert.match(a, /il-modu/); // il ekranında filtre görünmez, arama hepsinde arar
  assert.match(f, /new CustomEvent\('filtre'/);
  assert.match(f, /KURE\.ac\(\)/);
  assert.match(f, /location\.protocol !== 'file:' && KURE\.destekleniyor\(\)/);
});

// İnceleme (2026-12-08): küre açılamazsa Yurt dışı seçili kalıp sayfayı boş bırakmasın
test('filtre: küre açılamazsa seçim ve ekran değişmez; arama yurt dışında küre yoksa hepsine döner', () => {
  const f = oku('filtre.js'), a = oku('arama.js');
  assert.match(f, /if \(!kureVar\(\) \|\| !KURE\.ac\(\)\)/);
  assert.ok(f.indexOf('KURE.ac()') < f.indexOf("location.hash = ''"), 'adres küre açılmadan siliniyor');
  assert.match(a, /filtre === 'yurt-disi' && !kure/);
});

// 2026-12-08: sınıf filtresi (docs/superpowers/specs/2026-12-08-sinif-filtresi-design.md)
test('sınıf dropdown filtre satırında: gruplar ve seçenekler sırayla', () => {
  const sec = html.match(/<select id="sinif-secimi"[\s\S]*?<\/select>/);
  assert.ok(sec, 'sınıf dropdown yok');
  assert.match(html, /<div id="filtreler"[\s\S]*data-filtre="yurt-disi"[\s\S]*<select id="sinif-secimi"/);
  assert.deepEqual([...sec[0].matchAll(/<optgroup label="([^"]+)"/g)].map(m => m[1]), ['Okul öncesi', 'İlkokul', 'Ortaokul', 'Lise']);
  const degerler = [...sec[0].matchAll(/<option value="([^"]+)">([^<]+)</g)].map(m => [m[1], m[2]]);
  const sinif = n => [String(n), `${n}. sınıf`];
  assert.deepEqual(degerler, [['tum', 'Sınıf: Tümü'], ['okul-oncesi', 'Okul öncesi'],
    ['ilkokul', 'Tüm ilkokul (1–4)'], sinif(1), sinif(2), sinif(3), sinif(4),
    ['ortaokul', 'Tüm ortaokul (5–8)'], sinif(5), sinif(6), sinif(7), sinif(8),
    ['lise', 'Tüm lise (9–12)'], sinif(9), sinif(10), sinif(11), sinif(12)]);
});

test('sınıf filtresi: harita, arama, küre menüsü ve kartlar', () => {
  const f = oku('filtre.js'), h = oku('harita.js'), a = oku('arama.js'), k = oku('kure.js'), i = oku('il-ekrani.js');
  assert.match(f, /addEventListener\('change'/);
  assert.match(f, /dataset\.sinif = /);
  assert.match(h, /filtreliGeziler\(GEZILER, [^)]*dataset\.sinif/);
  assert.match(a, /dataset\.sinif/);
  assert.match(k, /filtreliYurtdisi\(/);
  assert.match(k, /addEventListener\('filtre'/);
  assert.ok(k.includes('Bu seçimde yurt dışı gezi yok'));
  assert.match(k, /sinifYazisi\(g\.sinif\)/);
  assert.match(i, /sinifYazisi\(g\.sinif\)/);
});

test('sınıf filtresi: seçime uymayan ülkelerin işareti ve kartı kürede açılmaz; dropdown seçili yazı kadar', () => {
  const k = oku('kure.js');
  assert.ok((k.match(/gizliUlkeler/g) || []).length >= 4);
  assert.match(k, /function ulkeyiAc\(ad\) \{\s*if \(gizliUlkeler\.has\(ad\)\) return;/);
  assert.match(css, /\.secici \{[^}]*field-sizing: content/);
});

test('aramadan özellikle istenen ülke, filtre gizlese de kürede açılır', () => {
  const k = oku('kure.js');
  // İnceleme: istisna bütün geziyi kapsar (ülkeleri, menü kartı) ve bir sonraki açılışa taşınmaz.
  assert.match(k, /bekleyenUlke = ulke \|\| null;\s*menuyuSuz\(\);[^\n]*\n\s*if \(ulke\) geziyiGoster\(ulke\);/);
  assert.match(k, /function geziyiGoster\(ulke\) \{[\s\S]*?for \(const u of g\.ulkeler\) gizliUlkeler\.delete\(u\.ad\);[\s\S]*?m\.kart\.hidden = false;[\s\S]*?menuBos\.hidden = true;/);
});
