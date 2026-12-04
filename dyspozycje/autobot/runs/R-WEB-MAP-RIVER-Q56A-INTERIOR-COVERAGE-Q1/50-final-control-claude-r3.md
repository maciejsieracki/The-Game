# FINAL CONTROL — R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (runda 3/5, kandydat 33e5f9055)

STATUS: DECISION_REQUIRED (werdykt FC: BLOCK — blokada decyzyjna, nie techniczna; bez FAIL kodu)
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — pokrycie wnętrz dużych lądów rzekami wraca do dawnego poziomu, limit ujść 7 bez zmian.
ZMIANY/COMMIT: kandydat 33e5f9055cf6d07f1bc2aced4930e7156ccbbf1c; baza 61e8b9c00074e028d3579356a50d270bc1e8b9fd jest jego przodkiem (merge-base --is-ancestor OK). diff --stat bazy do kandydata: 5 plików, +363/-43: gra/src/map/gen-helpers.ts, gra/tools/river-interior-coverage-measure.cjs, gra/tools/river-interior-coverage-test.cjs, runs/.../10-operator-claude.md, runs/.../30-obrona-claude.md. W allowliście. Limit ujść (maxMouthGapForLandSize, 7) nietknięty.

TESTY (własny przebieg FC na kandydacie, surowe wyniki):
- tsc --noEmit: exit 0
- logic 213/213; tech-tree 20/0; research 33/0; unit-power 6/0; combat 6/6; ai-unit-replace-same-rules 45/0 (bramka "unit-replace 21" nie ma pod tą nazwą pliku w tools/, uruchomiono najbliższy odpowiednik)
- river-mouth-gap-scaled 10/0; river-mouth-gap-enforce 4/0; river-coast-streams-q47b 12/0; river-sea-buffer 9/0; river-tree-proportion 88/0
- river-interior-coverage-test: 35 pass / 5 fail (odtworzone identycznie jak w raporcie obrony): B3a Kontynenty 42 (0,839 > 0,8305), B3a Wyspy 42/7/777 (1,265/1,400/1,452), B3b Wyspy 777 (0,93% > 0,57%). A (0 łamań limitu ujść na 9 mapach) PASS, C determinizm PASS, B1/B2 (4%/1,6) PASS.
- CPU (process.cpuUsage procesu potomnego, rivers=high, udział lądu 0,3, faza wyłączona RIV_ALGO=off vs włączona, przeplatane, 5 powtórzeń; maszyna obciążona, load ~15): Kontynenty 84x60 s42 mediana 9746 ms (off) vs 10191 ms (on) = +4,6%; Ziemia 168x120 s42 mediana 35868 vs 37066 = +3,3%. Kryterium <= +25% SPEŁNIONE. Ścieżki: Kontynenty 102 -> 177, Ziemia 128 -> 296.
- NIE ZMIERZONO: rivers=medium (pokrycie i CPU), Wyspy CPU, odtworzenie dawnego poziomu na dc4149b70 (wartości OLD_LEVEL przyjęte z raportów).

OCENA ZARZUTÓW (bez etykiet ról):
1. Zakres fazy: obrona podniosła do 57 (zgodne z "duże lądy"); skutek: Wyspy poniżej dawnego poziomu (testy czerwone). Zarzut zasadny, naprawa kodu poprawna, ale pozostaje decyzja gry (A=57+, B=8+). ODDAL do właściciela.
2. Cel 0,8/0 pól >5 ostrzejszy niż dawny (Ziemia 2–4x więcej ścieżek, śr. 0,76 przy dawnej 1,50): zasadny, potwierdzone pomiarem (296 vs 128 ścieżek). Decyzja gry. Wygląd w przeglądarce NIE ZMIERZONO.
3. Faza ignoruje gęstość rzek: zasadny (obrona potwierdza w kodzie). Decyzja gry.
4. OLD_LEVEL nieodtwarzalne: zasadny, NIE ZMIERZONO przeze mnie; luz 0,5 pp słaby, ale testu nie osłabiono w tej rundzie.
5. Kontynenty 42: 0,33% lądu >5 i średnia 0,839 > 0,8305 — to REALNY brak na dużym lądzie w zakresie 57+ (zakres go nie tłumaczy); test B3a czerwony. Drobny (+1,0% ponad próg), ale kryterium "pokrycie >= dawny -10% na 9 mapach" niespełnione.
6. Martwy kod: usunięty (grow, EXTRA_ROUNDS, coverTried, diagTarget); zostaje moduł-globalne riverInteriorCoverTuning z hookiem onAttempt (nit).

UZASADNIENIE WERDYKTU: kryterium binarne rundy dopuszcza DECISION_REQUIRED z tabelą zamiast pokrycia >= dawny na 9 mapach. Tabela 9 map w raporcie obrony zgadza się z moim przebiegiem testu (0 łamań limitu na wszystkich). Kod nie łamie bramek (tsc, bramki referencyjne, testy rzek zielone, CPU w normie). Nie wystawiam PASS, bo test tematu jest czerwony (5 fail), a cel liczbowy nie jest spełniony na 4 z 9 map (Wyspy x3, Kontynenty 42); wariant zakresu zmienia wygląd małych lądów (obszar Q55/Q61). Nie wystawiam FAIL do ponownej rundy Operatora, bo brakująca zasada (zakres A/B, cel gęstości, wpływ ustawienia gęstości) jest decyzją gry.

DECISION_REQUIRED (jedno zdanie per wariant, bez rekomendacji):
- A (57+, kod obecny): wyspy i małe lądy mają mniej rzek niż dawniej (śr. odległość od rzeki ~1,3–1,45 zamiast ~0,9), duże lądy gęściej pokryte niż dawniej.
- B (8+, stan r3): wyspy wracają do dawnego poziomu, ale małe lądy i wyspy dostają więcej krótkich rzek (zmiana obrazu małych lądów, styk z Q55/Q61; 57 -> 215 ścieżek na wyspach).
- Dodatkowo: czy cel to "dawny poziom x1,1 per mapa" czy stały próg 0,8; czy ustawienie gęstości rzek low/medium/high ma wpływać na fazę pokrycia (obecnie nie: low daje więcej ścieżek niż high po fazie).

BLOKADY: decyzja właściciela (zakres A/B, cel gęstości, wpływ ustawienia gęstości). Brak blokad technicznych.
RUNDY: 3/5 (r3 FC); ostatni werdykt: BLOCK/DECISION_REQUIRED.
NASTĘPNY KROK: orkiestrator redaguje pytanie ABC wg zasad (turniej C-018); po odpowiedzi jedna runda dostosowania progów testu B3 (i ewentualnie zakresu/gęstości) oraz pomiar rivers=medium. Integracja z main osobną rundą po RIVQ55C r2.
UWAGI-DLA-ORKIESTRATORA: bramka "unit-replace 21" ma inną nazwę w tools/ (uruchomiono ai-unit-replace-same-rules 45/0; sprawdź właściwy plik). Test B3a Kontynenty 42 jest czerwony nawet przy zakresie 57+ (0,839 vs 0,8305): przy wariancie A wymaga poluzowania progu albo drobnej poprawki celu.
DEPLOY/PUSH: NIE WYKONANO
