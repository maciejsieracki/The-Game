# R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1
GOAL: liczba rywali AI = wybór „Cy” − 1 (Q93=A)
ZMIANY/COMMIT: kandydat d738e2ef244934e60ec0aa6cbbd7eb467c736e8f; baza 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 jest przodkiem (merge-base --is-ancestor: tak). diff --stat: 6 plików, +320: 2 raporty, pomiary/{count-entry.ts,menu-entry.ts,run-count.cjs}, gra/tools/newgame-ai-opponents-count-honored-test.cjs. gra/src BEZ ZMIAN; wszystko w allowliście (gra/tools + runs/<ID>/**).

## Własne bramki (kandydat d738e2ef2, npm ci --ignore-scripts w gra/)
- tsc --noEmit: 0 błędów
- newgame-ai-opponents-count-honored-test: 13 PASS / 0 FAIL
- civ-roster-test 115/0; civ-configurator-opponent-test 41/0
- logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6; ai-test 297/0
- Bramki referencyjne: baza = kandydat w gra/src, więc brak regresji z konstrukcji.
- Mutacji nie powtarzałem (raport obrony: 3 FAIL, przywrócono); NIE ZMIERZONO samodzielnie.

## Ocena zarzutów (bez etykiet ról)
1. Brak implementacji / czerwony→zielony — ODDAL (uwaga). Na bazie wybór jest honorowany w osiągalnych konfiguracjach (Żelazo „Cy” 14 → 13 AI, 3 ziarna, potwierdzone testem); jedyny limit to pula epoki Kamienia = 8 cywilizacji (dane), co dispatch przewiduje jako DECISION_REQUIRED. Brak czerwonego przypadku = brak błędu kodu do naprawy. Test przypinający i mutacja są wartościowe.
2. Brak pomiaru po zmianie / czasu tury 14 vs 7 — ODDAL. Brak zmiany implementacji, więc „po” = „przed”; czas tury NIE ZMIERZONO (osobny temat, jeśli właściciel chce).
3. Brak pomiaru realnego startu / niezreprodukowane „14→7” — luka jawna, bez naprawy: objaw UI nie odtworzony; hipoteza (przycięcie zapisanego wyboru w syncCivTypesOptions po zmianie epoki) NIE ZMIERZONA. Test używa tej samej funkcji assignAiCivTypes co main.ts.
4. Niespójność raportu — obrona skorygowała; poprawnie: Kamień Standardowy max „Cy” 7 (6 AI), Kamień Duży/Ogromny „Cy” 8 (7 AI); 14 tylko Ogromny + Żelazo. Przyjęte.
5. Pytanie ABC — ODDAL orkiestratorowi: szkic obrony nadal ma nazwy plików/danych w opisach wariantów (poza linią „Szczegóły”) i warianty bez pełnych 2 za / 2 przeciw; wymaga redakcji wg zasad ABC 1–4 i turnieju C-018. Rekomendacji w subagencie brak (poprawnie). Pytanie dotyczy kwestii pobocznej (Kamień nie oferuje 14), nie zgłoszonego objawu.
6. Porzucony pomiar Ogromny + Żelazo + 14 — uwaga; NIE ZMIERZONO (generowanie > 35 min).
7. OUTDIR run-count.cjs — naprawione w d738e2ef2.
8. Brak 00-dispatch-DODATEK-claude.md na gałęzi — potwierdzam, uwaga procesowa; pracowano wg 00-dispatch.md.

## UWAGI-DLA-ORKIESTRATORA
- Zgłoszenie K-AI-MAX-IGNORED („14→7”) NIE zreprodukowane w żadnej konfiguracji osiągalnej z menu na bazie; prawdopodobne źródła: Kamień (limit 8 cywilizacji) albo przycięcie zapisanych preferencji w UI. Rekomenduję krótki pomiar w przeglądarce zamiast zmiany kodu.
- Nie integrować kodu gry (brak zmian); ewentualnie wziąć sam test do bramek.
- Pytanie do właściciela (Kamień: zostaje / więcej narodów / napis w kreatorze) zredagować wg zasad ABC; nie zadawać bez turnieju C-018.

BLOKADY: brak technicznych; opcjonalna decyzja właściciela o limicie Epoki Kamienia; NIE ZMIERZONO: UI/przeglądarka, czas generowania i tury 14 vs 7, start Ogromny + Żelazo + 14.
RUNDY: FC po 2/5.
NASTĘPNY KROK: orkiestrator: redakcja pytania + turniej, ewentualny pomiar UI.
DEPLOY/PUSH: NIE WYKONANO
