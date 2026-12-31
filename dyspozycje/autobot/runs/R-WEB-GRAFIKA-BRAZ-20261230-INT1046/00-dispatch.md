# R-WEB-GRAFIKA-BRAZ-20261230-INT1046 — scalenie G4 + G8 + G9 (modele 3D epoki brązu, FALA 1046)

Właściciel (2026-12-31): „Wgraj FALĘ 1046”.
BAZA: gałąź claude-wip/braz-int1046 = origin/main (07f8a40c5, FALA 1045).
ZADANIE: kolejno `git merge --no-ff` i rozwiąż konflikty (obie strony):
- G4: bc690481e75169408ca2e5a33acedd29550b7159 (refs/keep/R-WEB-GRAFIKA-BRAZ-G4-fc)
- G8: 61d1e90ac504547e93b843fb36f0b9884a327714 (refs/keep/R-WEB-GRAFIKA-BRAZ-G8-fc)
- G9: c2d443811045209ab3b0feb6605bce710eea0bb5 (refs/keep/R-WEB-GRAFIKA-BRAZ-G9-fc)
GOAL: po scaleniu WSZYSTKIE jednostki z G1–G9 budują swoje najnowsze modele (żadna zmiana żadnej grupy nie ginie, żaden martwy import ani hak, FALA 1045 bez regresji).
ALLOWLISTA: merge commity; ręczne rozwiązanie tylko pliki w konflikcie w gra/src/render/ i gra/tools/; raporty w tym katalogu.
UWAGA z FC G4: w gra/tools/zelazo-celtowie-miecznik-rydwan-real-render-test.cjs (ok. linii 774) próg dKapM obniżono bez potrzeby — jeśli po scaleniu test przechodzi z poprzednim progiem, przywróć go.
KRYTERIA: tsc --noEmit exit 0; testy modeli/pamięci z gra/tools (braz-*, memory-*, small-part-lod, unit-info-card-contract, entity-card-contract, siege-tower*, battle-siege*) nie gorsze niż na rodzicach (porównanie z bazą);
dowód routingu: dla każdej nazwy PL i EN z units.json model po scaleniu jest identyczny z modelem na gałęzi grupy, która go zmieniła (sygnatura geometrii), pozostałe identyczne jak w bazie; zrzut zestawienia zmienionych jednostek w zrzuty/.
Bez npm run build/dev w gra/ (build poza repo dozwolony), bez git add -A, bez push/deploy. Wzór: run INT1045 na rust-port-wip/claude-braz-int1045-wip.
