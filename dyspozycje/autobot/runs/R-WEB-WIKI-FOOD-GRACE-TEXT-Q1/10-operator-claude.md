STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WIKI-FOOD-GRACE-TEXT-Q1 (tag WIKITXT)
GOAL: teksty wiki niezgodne z zasadami po FALACH 935–941 (żywność nie blokuje tury; głód wojska z karencją 3 tury) poprawione; logika i balans nietknięte.
ZMIANY/COMMIT: 1e65b38b3 — docs/encyklopedia/pojecia/spichlerz.md; docs/PORADNIK-GRACZA/03-pasek-zasobow.md, 06-miasto-spoleczenstwo.md, 08-ekonomia-imperium.md; gra/src/data/wikiBundle.json (wygenerowany, diff 1 linia); dyspozycje/analizy/TEKSTY-WIKI-GLOD-LASKA-2026-11-28.md (inwentarz 18 pozycji). Brak zmian w gra/src poza bundlem.
TESTY (liczby z surowego wyjścia):
- tsc --noEmit: exit 0
- logic-test: 213/213; tech-tree-test: 20 pass/0; research-test: 33/33; combat-test: 6/6
- unit-replace-test: 21/21; archer-slinger 51 OK/0; army-multi-select 36/36; full-cost 40/0; multitype-walk 25/0; promotion-table PASS
- ai-test: 297 passed, 0 failed
- civpedia-oslabienie-docs-guard: 7 PASS/0; polish-language-audit-q1-guard: 7623 ok/0 fail; glod-wojska-karencja: 40/0; gold-deficit: 55/0; pr141-matrix-only-data-wiki: OK; ids-leak-audit: 1725/0; terminology-trade-vs-tax: 799/0; card-resource-purpose: 103/0; ui-text-leftovers: OK; civpedia-historia-infra: 18/0; diplo-wiki-weariness: PASS
- CZERWONE, NIEZWIĄZANE (pliki nie dotknięte): civpedia-budynki-historia-test 150/1 (mury.md); civpedia-jednostki-j1-test 148/14 (jezdziec-chinski.md, katapulta.md)
- NIE ZMIERZONO: pomiar live w Chromium tekstów tooltipów i samouczka (zmiana tylko wiki).
- Uwaga środowiskowa: w worktree brakowało node_modules; wykonano `npm ci --ignore-scripts` w gra/ (tylko instalacja zależności, bez build/dev).
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator decyduje o UWAGACH (poz. 13–16 w inwentarzu) i o dwóch czerwonych testach historii (osobny temat).
UWAGI-DLA-ORKIESTRATORA:
- gra/src/game/no-negative-stocks.ts:106 — komunikat bramki skarbca wymienia „zmniejsz racje”, którego nie ma wśród dźwigni skarbca; wymaga warunku w logice, nie wdrożono.
- Luki w wiki (nie sprzeczności): okno łaski 15 tur (barbarzyńcy: ai-params barbarzyncy_okno_laski_tury; utrzymanie gracza: utrzymanie_gracza_okno_laski_tury), blokada zapisu przed pierwszym miastem (main.ts:43088). Decyzja, czy wiki ma je opisywać.
- Komentarze dev w no-negative-stocks.ts (l. 3, 11) nadal mówią o blokadzie żywności; nie są tekstem gry.
- Stan worktree przed pracą: czysty, HEAD = 1b08a616c (bez niezacommitowanej pracy do odzyskania).
DEPLOY/PUSH: NIE WYKONANO
