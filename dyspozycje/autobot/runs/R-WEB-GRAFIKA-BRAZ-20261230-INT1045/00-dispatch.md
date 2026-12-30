# R-WEB-GRAFIKA-BRAZ-20261230-INT1045 — scalenie G6 z G5+G7 (konflikt w gra/src/render/units.ts)

Właściciel (2026-12-30): „Tak, wgraj G5–G7 do roboczej.”
BAZA: gałąź claude-wip/braz-int1045 (origin/main F1044 + merge G5 + merge G7).
ZADANIE: `git merge --no-ff e12b825053dfe8a980968fd914b627a9f4d65542` (refs/keep/R-WEB-GRAFIKA-BRAZ-G6-fc) i rozwiąż konflikty.
GOAL: po scaleniu WSZYSTKIE jednostki z G5 i G6 i G7 budują swoje nowe modele (żadna zmiana z żadnej grupy nie ginie, żaden martwy import/hak).
ALLOWLISTA: merge commit; ręczne rozwiązanie tylko gra/src/render/units.ts i pliki w konflikcie w gra/src/render/; raporty w tym katalogu.
KRYTERIA: tsc --noEmit exit 0; testy modeli/pamięci z gra/tools (braz-*, memory-*, small-part-lod, unit-info-card-contract, entity-card-contract) nie gorsze niż na rodzicach;
dowód routingu: dla każdej nazwy PL i EN z units.json model po scaleniu jest identyczny z modelem na gałęzi grupy, która go zmieniła (sygnatura geometrii), pozostałe identyczne jak w bazie.
Bez npm run build/dev w gra/ (build poza repo dozwolony), bez push/deploy.
