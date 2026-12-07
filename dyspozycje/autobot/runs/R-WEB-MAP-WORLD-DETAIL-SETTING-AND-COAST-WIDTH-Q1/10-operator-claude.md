STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1
GOAL: Ustawienie „Szczegółowość świata” (niska/średnia/wysoka = pas Wybrzeża 1/2/3), domyślnie średnia = świat jak dziś.
ZMIANY/COMMIT: runda 2 (baza bb99f9d88). Zmieniony plik: gra/tools/map-gen-hash-identity-test.cjs (+4 konfiguracje worldDetail low/high, +4 NOWE skróty referencyjne, opcja worldDetail przekazywana do generujSwiat). Kod gry NIE zmieniony w tej rundzie. Commit: patrz pole sha.
TESTY:
- map-gen-hash-identity-test.cjs: PASS 20/20 (16 istniejących skrótów bez zmian, w tym średnia = tożsamość; 4 NOWE: kontynenty Standardowy rzDużo s42 wdLow 66e85003a420a206c24ea41719a86735, wdHigh c8dbfb0c6fecdeee6849d924c3a634ca; pangea Maly rzNormalnie s42 wdLow c358ad157498306d1f138e1a58d1c05f, wdHigh 017f6d6799bd283f4a23439a9e67513f). Determinizm: konfiguracja kontynenty wdLow uruchomiona 2x (capture i pełny przebieg) dała tę samą wartość.
- Czasy generowania (cpuS, pojedyncze przebiegi, orientacyjnie): kontynenty Std rzDużo s42 low 30,3 / high 58,5 (baza medium 40,9); pangea Maly low 7,2 / high 5,7 (baza medium 11,2). NIE ZMIERZONO metodycznie (brak >=6 ziaren, brak naprzemiennego pomiaru bazy i kandydata, brak mediany).
- NIE ZMIERZONO w tej rundzie: tsc --noEmit, logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, wiki-rules-text-guard-test, testy kreatora newgame-*, testy wybrzeza/rzek/ujsc dla 1 i 3 pasow (map-coast-*, river-coast-*, river-mouth-*, river-sea-buffer-*, world-density-test, map-gen-regression-sections).
- NIE ZMIERZONO: test kreatora/zapisu (GOAL 8a), test „grafika nie zmienia mapy” przez newGameMapDefaults (GOAL 8b), przeglad zalozen stalych 2 pasow w gen-helpers.ts (GOAL 3), weryfikacja Q69 w przegladarce i zrzut kreatora (GOAL 1), aktualizacja wiki/poradnik/wikiBundle.json (GOAL 1).
BLOKADY:
- Runda 2 obejmuje luki GOAL 1, 2, 3, 8 z dispatchu. Zrealizowana tylko luka 1 (skroty low/high) i czesciowo pomiar czasu (4 pojedyncze pomiary zamiast wymaganych >=6 ziaren, mediany i naprzemiennego porownania z baza).
- Brak pracy nad szerokoscia pasa w gen-helpers.ts oraz testami 1/3 pasow (GOAL 3) — glowna czesc zakresu rundy, nie wykonana.
- Dyspozycja wskazuje plik 00-dispatch-DODATEK-claude.md; nie istnieje na origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0. Zadanie rundy 2 odczytano z dopisku „DOPISEK RUNDA 2” w 00-dispatch.md.
- Pierwsze uruchomienie pelnego przebiegu w pierwszym planie przekroczylo 120 s i zostalo przeniesione w tlo przez narzedzie; przebiegi ponowiono przez nohup, zakonczone bez sierot.
RUNDY: 2/5. Ostatni werdykt rundy 1: FC FAIL 1e805c86f (luki GOAL 1,2,3,8). Decyzja wymagana: brak (Q101=B, Q102=B obowiazuja).
NASTEPNY KROK: runda 3 (ten sam ID): GOAL 3 (testy wybrzeza/rzek 1 i 3 pasow + zalozenia stalych 2 w gen-helpers.ts), GOAL 8a/8b (testy kreatora/zapisu i grafiki), GOAL 2 (>=6 ziaren, naprzemiennie, mediana), GOAL 1 (Q69 w przegladarce, zrzut, wiki).
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: brak znalezisk poza zakresem.

## RUNDA 3/5 (2026-12-07) — baza d6a113d3d (zakres r3 z DOPISKU RUNDA 3)

STATUS: PASS-WITH-NOTES (testy, teksty i wiki zrobione; pkt 4 Q69 w przegladarce NIE ZMIERZONO)
DOMAIN: GAME (ustawienie Szczegolowosc swiata: tylko szerokosc plytkiej wody 1/2/3; srednia = swiat jak dotad)
TEMAT: R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1
GOAL (zakres r3): zarzuty 3, 4, 7, 9 z FC r2 — testy kreatora/zapisu, test "grafika nie zmienia mapy", opis wiki, round-trip zapisu.
EFEKT DLA GRACZA: w kreatorze jest nowe ustawienie "Szczegolowosc swiata" (Niska/Srednia/Wysoka, domyslnie Srednia). Niska = 1 pas plytkiej wody przy lądzie, Wysoka = 3 pasy; Srednia = mapa bez zmian. Zapis z tym ustawieniem wczytuje sie poprawnie; stare zapisy wczytuja sie jako Srednia. Grafika (Jakosc renderu) nie zmienia mapy.

ZMIANY-COMMIT:
- NOWY gra/tools/world-detail-save-wizard-test.cjs (13 sprawdzen): A kreator (ui-params: opcje Niska/Srednia/Wysoka, domyslny = Srednia); B qualityTierFromLabel; C zapis/wczytanie (round-trip low/medium/high; zapis bez pola -> medium; wartosc nieznana -> medium); D regeneracja (ten sam seed+worldDetail = ten sam swiat x2; brak pola == medium; low!=medium!=high; mapQuality/renderQuality/mapDetailQuality low/medium/high podane w opcjach nie zmieniaja hasha mapy); E wiazanie statyczne (generator.ts nie czyta jakosci grafiki; newGameFlow.ts czyta world_detail; main.ts przekazuje worldDetail do zapisu i z zapisu); wikiBundle zawiera opis bez wzmianki o jeziorach.
- docs/PORADNIK-GRACZA/01-pierwsze-kroki.md: wiersz "Szczegolowosc swiata" w tabeli parametrow kreatora + akapit skrotu (1/2/3 pasy, grafika osobno, ten sam ziarno+szczegolowosc = ten sam swiat).
- gra/src/data/wikiBundle.json: przegenerowany przez gra/tools/bundle-wiki-for-game.cjs (2 linie zmienione, 22 rozdz. + 185 hasel).

TESTY (surowe wyniki, uruchomione w tym przebiegu):
- npm ci --ignore-scripts w gra/ (exit 0, node_modules swieze).
- npx tsc --noEmit: TSC_EXIT=0.
- node tools/world-detail-save-wizard-test.cjs: WYNIK: 13 OK / 0 FAIL.
- MUTACJA M1 (gra/src/game/save.ts: fallback worldDetail 'medium' -> 'low', w worktree, po tescie przywrocone git checkout): test wykryl 3 FAIL (round-trip medium, legacy -> medium, nieznana -> medium). Plik przywrocony, git status czysty poza nowymi plikami.
- node tools/wiki-rules-text-guard-test.cjs: GREEN 18 fraz PASS, 3 zakazanych nieobecnych PASS, 0 FAIL (bundle po regeneracji).
- node tools/world-detail-test.cjs: WORLD-DETAIL: PASS (exit 0): low=1, medium=2, brak=2, high=3; determinizm low x2 i high x2; plytka woda low<medium<high (2155 < 2641 < 3137); pangea 201 < 378 < 576; lad nie styka sie z Morzem 0/0/0.
- node tools/map-gen-hash-identity-test.cjs: HASH-IDENTITY: PASS, 20/20 (HASH_EXIT=0; 16 skrotow sredniej bez zmian, 4 skroty low/high z r2/r3).

NIE ZMIERZONO / BLOKADY:
- pkt 4 (Q69 w zywej przegladarce: pamiec ustawienia w preferencjach v4, oznaczenie odchylenia, "Przywroc domyslne" -> Srednia, zrzut kreatora): NIE ZMIERZONO w tej rundzie. Powod: budowa vite do /tmp i sesja Chromium na obciazonej maszynie nie zmiescily sie w tym przebiegu; zakaz npm run build zachowany. Pozostaje otwarte do nastepnej rundy.
- Testy wybrzeza/rzek dla 1 i 3 pasow oraz pomiar czasu (>=6 ziaren): POZA ZAKRESEM r3 (osobny temat WORLDDETAIL-TIME, #420).
- Test mutacyjny grafiki (pkt 2 zarzutu 4) wykonany statycznie + w ttescie D (hash), bez mutacji generatora.

DECYZJA: wariant A z DECISION_REQUIRED r2 (srednia = swiat jak dotad, niska -1 pierscien, wysoka +1) — zgodnie z dyspozycja r3, mapa sredniej nie zmieniona.

RUNDY: 3/5. Ostatni werdykt: FC r2 FAIL (eefe37ac9). Decyzja wymagana: brak.
NASTEPNY KROK: FC r3 (weryfikacja diffu 275d1f4d2..HEAD + tych bramek); pozostaje pkt 4 Q69 w przegladarce (NIE ZMIERZONO) i WORLDDETAIL-TIME.
UWAGI-DLA-ORKIESTRATORA: brak znalezisk poza zakresem. Zarzut 6 (testy wybrzeza/rzek 1 i 3 pasow) i pomiar czasu nadal otwarte (osobny temat).
DEPLOY/PUSH: NIE WYKONANO
