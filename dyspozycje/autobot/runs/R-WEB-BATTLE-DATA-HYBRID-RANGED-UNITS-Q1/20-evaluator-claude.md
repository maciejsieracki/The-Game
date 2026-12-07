STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dane jednostek)
TEMAT: R-WEB-BATTLE-DATA-HYBRID-RANGED-UNITS-Q1
GOAL: niezależna ocena kandydata d54e27eb7c77fd4be86979ba11fc998180972542 (baza 032cc1cc5084c91d902ad5e943fb74f57e6dbb18) — dane jednostek wg ustaleń właściciela H1–H4, D5.
ZMIANY-COMMIT: tylko ten raport (Evaluator nie zmienia kodu). Oceniany kandydat: d54e27eb7.
TESTY: (wszystkie odtworzone osobno w worktree na d54e27eb7, `npm ci --ignore-scripts`)
- allowlista `git diff --name-only 032cc1cc5..d54e27eb7`: 10-operator-claude.md, gra/data/units.json, gra/tools/ranged-health-card-align-test.cjs, gra/tools/units-battle-rules-data-test.cjs — zgodna z dispatchem; zero zmian battleScene/combat/ai, WERSJE.md, gra-robocza.
- units.json: 26 zmienionych linii (13 par) — dokładnie wartości z ustaleń; kolejność wpisów zachowana.
- tsc --noEmit rc=0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0.
- units-battle-rules-data-test: kandydat 64 pass / 0 fail; na bazie (units.json z 032cc1cc5 przez UNITS_JSON) 51 pass / 13 fail (czerwony → zielony potwierdzone).
- Własne mutacje na kopiach pliku (bez git checkout), każda 63 pass / 1 fail (wykryta): Evocati pociski 3; champi zasięg 2; Hastati zasięg 1; Medżaj Atak 9; Gaesatae missileAttack 0; Thorakites pociski „—”; Triari Atak dystansowy 1.
- ranged-health-card-align 5/0; unit-replace-full-cost 40/0; promotion-table 32 wpisy bez cykli; unit-recruit-nazwa 17/0; ai-unit-replace-same-rules 45/0; chariot-move-6-data 163/0; pr141-production 96/0; pr141-data-wiki 15+9; auto-battle-power 14/0.
- Zmiana ranged-health-card-align-test: tylko oczekiwania Medżaj 3→4, champi 5→0, +Gaesatae 4 — dopasowanie do ustaleń, nie osłabienie.
- attackRange (battleScene.ts l. 1444) potwierdzony: reach>=2 zwraca reach, a dla dyst>0 max(2,reach) — zasięg 1 w danych byłby bez efektu, więc pozostawienie 2 jest zgodne z dispatchem pkt 4.
- NIE ZMIERZONO: testy *real-render* (przeglądarka), unit-top3-player-language / recruitment-panel-compact-row (padają wg Operatora na bazie z powodu loadera .webp; nie odtwarzane), zestaw battle-*.
BLOKADY: brak. Dodatek 00-dispatch-DODATEK-claude.md nie istnieje na gałęzi (potwierdzone); oceniono wg 00-dispatch.md i USTALENIA-WLASCICIELA.md z gałęzi claude/sprawdzenie-funkcjonalnosci-ek4ra0.
RUNDY: 1/5

ZARZUTY (numerowane):
1. gra/data/units.json — buforowane pole `fieldPower` NIEZREGENEROWANE dla 3 zmienionych jednostek, a `unit-power.ts` l. 192–196 czyta je z JSON przed obliczeniem. Pomiar (fieldPower(u).total z esbuild-bundle unit-power.ts vs JSON): Gaesatae JSON 29,5 / runtime 31,5; Gwardzista z champi JSON 44,5 / runtime 42; Medżaj JSON 64,5 / runtime 65. Na bazie wszystkie zgodne (29,5/44,5/64,5), czyli zmiana danych wprowadziła rozjazd. Skutek: ai-army-composition.ts l. 163 i moc w dyplomacji/panelach używają przestarzałych wartości dla tych jednostek. Żaden z uruchomionych testów tego nie łapie (unit-power-test sprawdza tylko Triari). Operator nie wspomniał o polu w raporcie. Zalecenie: zregenerować fieldPower (skrypt gen-panel-c.py / odpowiednik) dla 3 jednostek albo zapisać świadomą decyzję; dopisać do testu danych asercję zgodności JSON↔runtime dla zmienionych jednostek. Ocena wagi: umiarkowana (dane pochodne, nie ustalone przez właściciela).
2. 10-operator-claude.md — liczby w raporcie Operatora nieścisłe: nowy test ma 64 asercje (nie 56), na bazie 13 FAIL (nie 10), 51 pass (nie 46). Wyniki zielony/czerwony zgodne co do sensu; tylko dokumentacja (drobne).
3. (informacyjnie, nie wada) Zasięg hybryd w danych pozostaje 2 (Gaesatae ustawiony na 2) — zgodnie z dispatchem, zasięg 1 wymaga paczki kodowej B3; Operator zapisał propozycję pól. Wiki/opisy (wikiBundle, units.ts l. ~2814 komentarz) tylko wylistowane — poprawne wg zakresu.

NASTĘPNY KROK: Final Control (Sonnet); zarzut 1 do rozstrzygnięcia przed integracją (regeneracja fieldPower lub świadome pominięcie).
DEPLOY/PUSH: NIE WYKONANO
