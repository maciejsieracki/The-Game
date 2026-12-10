# K1 — audyt tekstów bitwy (B6-Q1), runda 1/5, baza ebfb05805

Status: CZĘŚCIOWY. Pełny audyt (wszystkie miejsca w UI/wiki/poradniku) NIE ZROBIONY w tej rundzie.
Zmierzono: dane jednostek (gra/data/units.json, pola "Atak dystansowy", "Zasięg ataku (hex)", "Rola (linia)") i wybrane miejsca tekstowe.

## Dane jednostek hybrydowych (stan bazy, źródło: units.json)

| Jednostka | Rola | Atak dystansowy (siła rzutu) | Zasięg ataku (hex) | Ocena |
|---|---|---|---|---|
| Hastati | Wręcz | 6 | 1 | zgodne z Q92 (6) |
| Evocati | Wręcz | 6 | 1 | zgodne z Q92 (6) |
| Thorakites | Wręcz | 4 | 1 | zgodne z Q92 (4) |
| Drużynnik | Wręcz | 4 | 1 | zgodne z Q92 (4) |
| Wojownik germański | Wręcz | 4 | 1 | zgodne z Q92 (4) |
| Gaesatae | Wręcz | 4 | 1 | zgodne z Q92 (4) |
| Triari | Wręcz | 0 | — | nie hybryda (H1), zgodne |
| Medżaj (Gwardia Faraona) | Dystans | 4 | 2 | rola i atak dystansowy zgodne z Q82; zasięg 2 do weryfikacji vs D1 (zasięg 1 i strzał z sąsiedniego pola) |

Liczby pocisków (H3: Hastati 2, Evocati 2, Wojownik germański 4, Thorakites 2, Gaesatae 4, Drużynnik 2) nie są w units.json jako osobne pole. NIE ZMIERZONO, czy występują w danych.

## Znalezione niezgodności i uwagi tekstowe (do K2)

1. gra/data/units.json ok. l.2910 (opis: „Atakuje z dystansu 4 heksów...”) dotyczy jednostek z zasięgiem ataku 4 (Procarz, Łucznik sumeryjski, Łucznik akadyjski wg pola „Zasięg ataku (hex)”). Ocena: zgodne, bez zmian.
2. docs/PORADNIK-GRACZA/13-cywilizacje.md:192 — „Medżaj — elitarny łucznik ... z mocnym zwarciem”. Dane: atak wręcz 10. Zgodne liczbowo; brak opisu zwarcia zblokowanego (D2). Do uzupełnienia w K2.
3. docs/PORADNIK-GRACZA/57-katalog-jednostek.md:17 — „Dystans: Atak z bezpiecznej odległości — słaby w zwarciu”. Nie opisuje zasady zwarcia (Z1–Z3). Do uzupełnienia w K2.
4. docs/PORADNIK-GRACZA/57-katalog-jednostek.md:476 — Medżaj „dystans (łucznik)”. Zgodne z D5.
5. docs/encyklopedia/jednostki/medzaj-gwardia-faraona.md:36 — „Broń: łuk; w zwarciu krótkie włócznie, pałki i sztylety”. Zgodne z D2/D5.
6. gra/data/units.json ok. l.902 (Uwagi Hastati): „pilum — 2 rzuty przed zwarciem”. Liczba zgodna z H3; sformułowanie „przed zwarciem” do potwierdzenia w K2 (salwa: ruch, wszystkie oszczepy, cios w jednej turze).
7. Test zelazo-super (gra/tools/zelazo-super-rzym-grecja-real-render-test.cjs) dotyczy renderu modelu (H6–H15), a nie zasięgu Hastati 3→6. Wartość Atak dystansowy Hastati w danych to już 6. NIE ZMIERZONO, czy test jest czerwony (nie uruchamiano).

## Nieprzejrzane w tej rundzie (do K1 r2)
- gra/src/ui/** (panel jednostki, tooltipy zasięgu rzutu vs wręcz; punkt 2 dispatchu).
- wikiBundle.json i docs/encyklopedia/pojecia/ruch-i-cios-w-bitwie.md (ogólna zasada zwarcia; punkt 3).
- Frazy „zasięg 2 wręcz” (zakaz w K3).
