# R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1
GOAL: niezależny werdykt dla kandydata f17070d5acae335d2e273139f7963f608af1aded (baza a806667b23b931eae230a6a28a1aa6697ec0bbe7): czy 2 czerwone asercje world-density-test to błąd gry czy wada testu; ocena zarzutów Evaluatora i obrony.
ZMIANY/COMMIT: kandydat f17070d5a. `git merge-base --is-ancestor a806667b2 f17070d5a` = TAK. `git diff --stat` = 13 plików, +421: wyłącznie runs/<ID>/** oraz gra/tools/world-density-diag-{table,isolate}.cjs; gra/src i gra/data: zero zmian (git diff --name-only | grep '^gra/(src|data)' puste). Allowlista zachowana.

## Własne bramki (kandydat f17070d5a, gra/, npm ci --ignore-scripts)
- npx tsc --noEmit: 0 błędów
- logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0
- world-density-test (testy tematu): 29 pass, 2 fail — identycznie jak r1: `rzeki sum low=600 med=570 high=583`, `pustynia sum low=504 med=503 high=503` (odtworzone niezależnie)
- Izolacja: przeliczyłem 4 CSV (Mały, 5 ziaren): ścieżki/heksy = 570/6279 (25,cap6), 565/6438 (25,cap8), 619/6854 (35,cap6), 583/6595 (35,cap8) — zgodne z raportem obrony i z wartościami Normalnie/Dużo z pomiar-maly-all.csv.
- Kod: newGameMapDefaults.ts:342 `tierCap = low 5 / high 8 / medium 6` potwierdzone; `riverGridTraceMinLen` (:298) bez wywołań w gra/src (grep); gen-helpers.ts:3392–3400 nadpisanie terenu bazowego przez pas klimatyczny (mechanizm martwego suwaka pustyni) potwierdzone w kodzie.

## Ocena zarzutów Evaluatora i obrony
1. Błędne zdanie „Normalnie < Dużo” — obrona poprawiła (15749/16245/16195). ZAŁATWIONE.
2. Standardowy nieodtworzony — obrona dołączyła odtworzenie 15/15 (pomiar-std-all-r2-odtworzenie.csv). Samodzielnie nie powtarzałem generowania Standardowego (1–3 min/mapa): NIE ZMIERZONO przeze mnie; opieram się na CSV obrony zgodnym 15/15 z r1 i na zgodności Mały. Nota, nie blokada.
3. Hipoteza minLen 35 nieprzetestowana — obrona zmierzyła izolację i OBALIŁA hipotezę minLen (35 vs 25: 583 vs 565), wskazała tierCap (8 vs 6) jako główny czynnik (583 -> 619). Wniosek spójny z kodem i CSV. Zastrzeżenia (jawne w obronie): izolacja tylko na Małym; inwersja Mało > Normalnie nie rozdzielona. NOTA.
4. Jawne maksimum — obrona wskazała „Dużo” (zmierzone) i lukę rozmiarów Duży/Ogromny/Super Huge (NIE ZMIERZONO). ZAŁATWIONE.

## Werdykt merytoryczny
- „rzeki sum”: BŁĄD GRY (niemonotoniczność Mało > Normalnie; Dużo < Mało; przyczyna Dużo vs Normalnie: tierCap). Test jest zgodny z intencją UI.
- „pustynia sum”: BŁĄD GRY (suwak pustyni praktycznie nie działa, pas klimatyczny nadpisuje; różnica 504/503/503 to szum).
- Zmiany w grze zmieniają mapy wszystkich graczy -> DECISION_REQUIRED (wg zasad ABC).

## BLOKADY
Brak. NIE ZMIERZONO: Duży/Ogromny/Super Huge; izolacja rzek na Standardowym (przeze mnie); przyczyna inwersji Mało > Normalnie.

## RUNDY
2/5. Ostatni werdykt: Evaluator (zarzuty 1–4) -> obrona PASS-WITH-NOTES -> FC PASS-WITH-NOTES.

## UWAGI-DLA-ORKIESTRATORA
- Diagnoza gotowa do turnieju ABC (C-018) dla: rzek (tierCap Dużo 8->6 albo zmiana oczekiwania testu) oraz pustyni (suwak działa / usunąć suwak). Pytanie w języku skutków dla gracza.
- Temat DENSITYLABEL (#334) jest powiązany: bez niego wybór „Dużo” w kreatorze daje Normalnie; sprawdzić, czy jest już w main przed pytaniem.
- Dług: nieużywana riverGridTraceMinLen.

## NASTĘPNY KROK
Orkiestrator: integracja dokumentacji/narzędzi (runs/ + gra/tools) bez zmian gry; turniej ABC dla wariantów rzek i pustyni; po decyzji temat naprawczy z pomiarem na Małym i Standardowym.

DEPLOY/PUSH: NIE WYKONANO
