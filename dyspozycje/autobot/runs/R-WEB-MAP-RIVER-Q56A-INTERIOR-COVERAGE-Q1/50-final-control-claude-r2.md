# Final Control — runda 2/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: pokrycie wnętrz dużych lądów wraca do dawnego poziomu przy limicie ujść 7 — NIE OSIĄGNIĘTO
ZMIANY/COMMIT: kandydat 61e8b9c00074e028d3579356a50d270bc1e8b9fd; potomek bazy 4fea4b076 (merge-base --is-ancestor: tak). diff --stat: 3 pliki, +149/-2 (10-operator-claude.md, 30-obrona-claude.md, gra/tools/river-interior-coverage-measure.cjs). gra/src BEZ ZMIAN — żadnej naprawy generatora; allowlista zachowana.

## Werdykt co do zarzutów
1. Brak naprawy — POTWIERDZONY (diff: zero zmian w gen-helpers.ts). Własny przebieg (npm ci, node tools/river-interior-coverage-test.cjs) odtworzył: Kont. 42 PASS; Kont. 7 PASS (0,00% / 1,164); Kont. 777 B2 FAIL (1,992); Ziemia 42 B2 FAIL (1,898); Ziemia 7 B1 FAIL (12,67%) i B2 FAIL (2,57). Wynik 13/6 zgodny z raportami (ogon wyjścia przycięty limitem czasu; pozostałych asercji nie przeliczałem).
2. BLOCK zamiast DECISION_REQUIRED — częściowo POTWIERDZONY: warianty A/B/C są tylko w sekcji obrony, nie w raporcie operatora; kwestia formalna.
3. Diagnoza Ziemi niewystarczająca — POTWIERDZONY: 1 mapa zamiast >=3; filtry growRiverFromCoastInland/collectCoastInlandGrowCandidates i poluzowanie halo w fazie pokrycia (wprost dozwolone dispatchem r2 pkt 3) NIE ZBADANE; DECISION_REQUIRED o nieosiągalności jest przedwczesny.
4. CPU przeplatany — NIE ZMIERZONO (kryterium dispatchu niespełnione).
5. Bramki (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power, tree-proportion 88/0) — nie uruchomione przez operatora w r2; FC potwierdził tylko tsc EXIT 0. Reszty FC nie uruchamiał (kandydat nie zmienia gra/src, więc bramki gry nie mogą się różnić od bazy) — NIE URUCHOMIONO.
6. rivers=medium — NIE ZMIERZONO (kryterium dispatchu).
7. Progi testu 4% / 1,6 nadal przybliżeniem; brak asercji względem dawnego poziomu ±10% — POTWIERDZONY.
8. Sprzeczność „dawny poziom” vs „limit 7” (dc4149b70 łamie limit: Kont. 7 — 1 naruszenie, 777 — 3) — przyjmuję jako istotną uwagę i realny punkt decyzji właściciela, ale dopiero po wyczerpaniu dozwolonych luzowań z pkt 3 dispatchu.

## Uzasadnienie FAIL
Kryterium binarne r2 niespełnione: brak pokrycia >= dawny poziom ORAZ brak uzasadnionego DECISION_REQUIRED (diagnoza z 1 mapy, dozwolone luzowania niewypróbowane), brak CPU, brak rivers=medium. Zmieniono tylko narzędzie pomiarowe.

TESTY: tsc EXIT 0; river-interior-coverage-test czerwony (widoczne FAIL: 777 B2, Ziemia 42 B2, Ziemia 7 B1/B2; raporty: 13/6); pozostałe bramki NIE URUCHOMIONO.
BLOKADY: brak naprawy pokrycia na Ziemi i Kont. 777; diagnoza niepełna; CPU i medium NIE ZMIERZONO.
RUNDY: 2/5 zużyte; następna 3/5, ten sam ID.
NASTĘPNY KROK: runda 3 do Operatora: (a) diagnoza >=3 map Ziemi z rozkładem powodów odrzucenia (instrumentacja w repo/runs), (b) dozwolone luzowania tylko w fazie pokrycia (dłuższe krótkie rzeki, halo, filtry coast-inland), (c) CPU przeplatany >=5 powtórzeń, rivers=medium, pełne bramki. Dopiero potem DECISION_REQUIRED (baza „dawny poziom” vs limit 7; warianty dla gracza: A dłuższe cienkie rzeki, B rzeki na pola drzew głównych, C cel częściowy) przez orkiestratora wg ABC/C-018.
DEPLOY/PUSH: NIE WYKONANO
