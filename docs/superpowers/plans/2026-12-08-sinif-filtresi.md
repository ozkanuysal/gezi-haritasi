# Sınıf Filtresi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Filtre satırına sınıf dropdown'u; etiketler, arama ve küre menüsü sınıfa göre süzülür.
**Spec:** `docs/superpowers/specs/2026-12-08-sinif-filtresi-design.md`

## Global Constraints
- Seçenek değerleri: `tum`, `okul-oncesi`, `ilkokul`, `1`–`4`, `ortaokul`, `5`–`8`, `lise`, `9`–`12`.
- Seçenek metinleri: `Sınıf: Tümü`, `Okul öncesi`, `Tüm ilkokul (1–4)`, `<n>. sınıf`, `Tüm ortaokul (5–8)`, `Tüm lise (9–12)`.

## Review Focus
- Tanınmayan sınıf değeri olan gezi: yalnız "Tümü"de.
- Tür + sınıf birlikte (ör. Şehir dışı + 6 → Konya).
- Küre menüsü tümüyle boşalınca mesaj.
- İl ekranında gizli filtreler aramayı daraltmaz.

### Task 1: Mantık (cekirdek.js; tests/arama.test.js)
**Produces:** `sinifAraligi(sinif) → [min,max] | null`; `sinifaUyar(gezi, secim) → boolean`; `sinifYazisi(sinif) → string`;
`filtreliGeziler(geziler, filtre, sinif = 'tum')`, `filtreliYurtdisi(yurtdisi, filtre, sinif = 'tum')`.
- [ ] Test → FAIL → yaz → PASS → commit.

### Task 2: Arayüz (index.html, filtre.js, harita.js, arama.js, kure.js, il-ekrani.js, harita.css; tests/sayfa.test.js)
- [ ] Statik test → FAIL → yaz → PASS; ekran: 7. sınıf (etiket yok), 6. sınıf + küre menüsü, telefon → commit, push.

### Task 3: Fable incelemesi; Important bulgular test önce düzeltilir.
