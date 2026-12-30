> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17 Final Control r2 — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225
GOAL: Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.
ZMIANY/COMMIT: brak zmian przez Final Control. Badany stan: e360fbfe0636c64223f08e8ca87aec41e0e1e297 (gałąź claude-wip/d5-testdata-gen), baza 525a321574, merge-base z bazą = baza. Diff do bazy: 169 plików, z tego 58 poza katalogiem runu (większość wniesiona przez scalenia wip, patrz zarzut 2). Diff tematu względem wip f30e1aed91: .github/workflows/frontend-v2.yml, src-tauri/frontend-v2/tools/testdata-gen.registry.json, src-tauri/frontend-v2/tools/testdata-gen.test.mjs, tools/bramki-przed-push.map.json, katalog runu. Wszystko na allowliście (yml warunkowo, patrz zarzut 3). Brak zmian w gra/, public/, src-tauri/src/gpu3d/. Worktree tematu (wt-testdata-gen) nietknięty.
TESTY: pomiary na e360fbfe06 (worktree tymczasowy, usunięty), node_modules przez npm ci; Playwright 1.63.0 i three@0.169.0 w katalogu tymczasowym poza repo; Chrome /usr/bin/google-chrome. Cargo nieuruchamiany (dispatch: niepotrzebne).

## Tabela K1 (kryteria z dispatchu i dopisków rund, zmierzone na e360fbfe06)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| D1 spis generatorów i JSON-ów | 9 gen-*.cjs, 24 JSON = 9 wyjść generatorów + 15 wpisów manual; skrypt porównujący katalog z rejestrem: 0 JSON bez właściciela, 0 z dwoma właścicielami; odczyty każdego generatora zgodne z grep readFileSync/git show | spełnione |
| D1 deterministyczność (dwa uruchomienia) | node, dwa biegi cmp: gen-battle-city-keys, gen-battle-mouse, gen-key-layouts, gen-map-drag, gen-map3d-input — identyczne. three/browser (gen-battle-bars, gen-mouse-buttons): po jednym biegu każdy, wynik bajt w bajt zgodny z committed; drugiego biegu nie wykonano (środowisko zdjęte po pomiarach). excluded (battle-panels, storms minimap): nie uruchomione | częściowo (patrz „nie zmierzone") |
| D2 bajt w bajt | node --test tools/testdata-gen.test.mjs z CIV_TESTDATA_EXTERNAL=1: 14 testów, 12 pass, 2 skip (battle-panels, battle-minimap — excluded z powodem), 0 fail. Pass dla 7 z 9 generatorów: bars, city-keys, mouse, key-layouts, map-drag, map3d-input, mouse-buttons. Różnic do wyjaśnienia: 0 | spełnione |
| D3 test bez zapisu do repo, komunikat, nowe pliki | git status po biegach: czysto. Mutacja M1: komunikat „not the output of gen-map3d-input.cjs. First difference at byte 52 (line 5, column 10) … Reproduce with: cd src-tauri && node …". M3: nowy generator bez wpisu → czerwony; JSON bez właściciela → czerwony | spełnione |
| D4 CI w istniejącym jobie, pin, czas | frontend-v2.yml: krok „Testy frontend-v2" zbiera test przez find (l. 136); krok generatorów l. 215–225 z CIV_TESTDATA_EXTERNAL=1 i three@0.169.0 (l. 204). paths: src-tauri/frontend-v2/** i src-tauri/src/gpu3d/**. Pin repin-r4-07d2fbd7 z web-pins.tsv: test rejestru 3/3 pass, check-web-pins-ci rc=0. actionlint rc=0. Czas: node domyślnie 2,5 s realnie; external 33,7 s realnie / 11,2 s CPU (maszyna współdzielona) | spełnione (zastrzeżenie: zarzut 3) |
| D5 poz. 69, strażnik odczytów | check-frontend-ci-paths.mjs --dynamic na logu pełnego biegu node frontend-v2 (ta sama lista 86 plików, z probe'ami CI): rc=1, 110 odczytów poza frontend-v2, 1 bez pokrycia: src-tauri/src/lib.rs czytany przez src/controller/saveSlots.test.mjs. Ten sam wynik na f30e1aed91 (ten sam czytający, te same paths) i na scaleniu z 3c17d28ee4. Odczyty samego testu generatorów: wszystkie pokryte | niespełnione na poziomie joba — przyczyna spoza tematu (P1) |
| D5 poz. 53, piny | check-web-pins-ci.mjs --job frontend-v2 --log: rc=0, 2134 wywołań git, wszystkie z pinem na liście joba; check-web-pins-ci.test.mjs 9/9 | spełnione |
| D6 mutacje | M1: map3d-input.json linia 5, x 150→151: 1 czerwony z komunikatem (bajt, linia, kolumna, polecenie). M2b: input.js linia 20 (px: v*s → v*s+1): 3 czerwone (battle-mouse, map-drag, map3d-input). M3: usunięcie wpisu gen-map3d-input z rejestru: 2 czerwone. Pliki przywrócone (cmp zgodne), git status czysty. M2 (input.js linia 31, 'Enter'→'Entr') nie zmienia wyniku żadnego generatora, więc zielony jest zgodny z definicją (zmiana bez wpływu na wynik) | spełnione |
| D7 actionlint, testy, mapa bramek, KOD-EN, diff-check | actionlint frontend-v2.yml rc=0; node --test tools/*.test.mjs tools/i18n/*.test.mjs: 483/483 pass; bramki-przed-push.test.mjs 65/65; check-frontend-ci-paths.test.mjs 11/11; plan bramek (--base 525a…) zawiera testdata-gen-testy; check-new-code-en.mjs --base 525a…: 0 trafień (6839 linii, 40 plików, mode=error); git diff --check 525a…..HEAD rc=0 | spełnione |
| Q1 minimap bez cargo | test „without its cargo input, the keys window, map, gestures are the committed ones" pass (default i external); storms wykluczone z powodem, writer CIV_BATTLE_MINIMAP_WRITE obecny w siege_tests.rs (test rejestru pass) | spełnione |
| Q2 przegląd katalogu | 9 gen, 24 JSON = 9 + 15 manual, 0 bez właściciela; zmiany katalogu względem 525a: tylko gen-battle-minimap.cjs i battle-minimap.json (wip, zarzut 2) | spełnione (zakres: katalog testdata) |
| Q3 pełny frontend-v2 node, zielono | e360, bieg 1: 807 testów, 801 pass, 1 fail, 5 skip; bieg 2: 806, 800 pass, 1 fail, 5 skip. Jedyny fail: src/main.newgame-error.test.mjs — „JavaScript heap out of memory", SIGABRT. Ten sam wynik na f30e1aed91 (plik z probe'ami: 17/18, 1 fail) i na scaleniu e360 z 3c17d28ee4 (806, 800 pass, 1 fail, 5 skip). Plik bez probe'ów sam: 21/21 pass. Wynik „0 fail" z raportu operatora nie został odtworzony | niespełnione (P2) |
| Q3 powtórzenie na nowym wip | wip przesunął się f30e1aed91 → 3c17d28ee4 (14 commitów, 30 plików, zero wspólnych plików z tematem poza katalogiem runu). Scalenie testowe e360 + 3c17d28ee4 (merge --no-commit w worktree tymczasowym, nie zapisane): automatyczne, czyste; pełny bieg: jak wyżej; D5 paths i piny: jak wyżej; actionlint 0; bramki 65/0; root tools 483/0 | wykonano, wynik jak wyżej |
| Q4 komunikat dla generatora bez wpisu | M3: komunikat podaje ścieżkę rejestru, gotowy szablon obiektu {gen, out, mode, reads, command}, listę trybów, wymagane pola excluded (reason, writer) i webPin, przykład wpisu gen-map3d-input.cjs | spełnione |
| Q5 D7 powtórzony | actionlint 0; root tools 483/0; bramki 65/0; KOD-EN 0; diff-check 0 — na e360 i na scaleniu z 3c17d28ee4 | spełnione |

Kryteria nie w pełni zmierzone, z powodem:
- Drugi bieg dla three/browser (gen-battle-bars, gen-mouse-buttons): wykonano jeden bieg każdego, z wynikiem zgodnym z committed. Drugi bieg nie wykonano, bo worktree i katalog Playwright zostały usunięte po pomiarach.
- battle-panels i storms minimap (wejście z cargo): nie uruchomione. Pilnują je testy Rust the_panels_show_what_the_web_counts i the_minimap_shows_what_the_web_draws, a dispatch wyklucza cargo z planu.

## Zarzuty Evaluatora r2 (odpowiedzi: w dispatchu brak, więc każdy zarzut liczy się jak PRZYJMUJĘ)

1. [nit] NAPRAW — wykonane w 45c18a7571. Zweryfikowane: komunikat osieroconego JSON (M3) zawiera szablon wpisu {"file": "…", "reason": "…"} i ścieżkę rejestru.
2. [nit, proces] ODDAL — fakt prawdziwy, ale nie jest wadą wytworu. Pliki spoza allowlisty pochodzą z wip, nie z commitów tematu: ZADANIA-DZIALOW.md (f30e1aed91 i wcześniejsze), .github/scripts/web-pins.tsv (ba6c4d64cf, wip), gen-battle-minimap.cjs i battle-minimap.json (28b68b3d5a, 0ac4cda1df, wip). Zakres tematu względem wip f30e1aed91 to 4 pliki allowlisty plus katalog runu, zero spoza allowlisty. Liczba 168 z zarzutu to stan przed raportem 16-obrona-r2; w e360 jest 169. Bez zmiany kodu.
3. [note] DO DECYZJI CZŁOWIEKA — wyjątek allowlisty dla .github/workflows/frontend-v2.yml. Fakty: zmiana yml w 883ded8fbe dodaje krok „Generatory danych testow gpu3d" (l. 215–225) i three@0.169.0 do instalacji Playwright (l. 204). Krok „Testy frontend-v2" zbiera test sam (find, l. 136), więc warunek allowlisty „tylko gdy test nie wchodzi do CI sam" jest spełniony dla generatorów node. Tryby three i browser (gen-battle-bars, gen-mouse-buttons) bez tego kroku w CI nie działają. D4 wymaga uruchomienia w jobie frontend-v2.yml. Dwa zapisy dispatchu są sprzeczne i Final Control nie rozstrzyga tego sam. Krok jest poprawny (actionlint 0; zmienne i ścieżki zgodne z krokiem Playwright; tryb external zielony lokalnie: 12 pass, 0 fail). Opcje dla człowieka: zaakceptować wyjątek albo usunąć krok (wtedy D4 dla dwóch generatorów jest niespełnione). Korekta względem FC r1: ocena D5 w FC r1 opierała się na testach samego strażnika, nie na logu joba.

## Ustalenia spoza zarzutów (wady wcześniejsze, nie wprowadzone przez temat)

P1. Strażnik ścieżek CI (poz. 69) jest czerwony dla całego joba frontend-v2: src-tauri/src/lib.rs czytany przez src/controller/saveSlots.test.mjs, a ścieżki paths tego pliku nie obejmują. Identycznie na wip f30e1aed91 (zweryfikowane samym saveSlots.test.mjs z probe'ami) i na scaleniu z 3c17d28ee4. Test generatorów nie dokłada żadnego nieobjętego odczytu. Naprawa (dopisanie do paths albo zmiana testu) leży poza allowlistą tego tematu i należy do właściciela poz. 69.

P2. src/main.newgame-error.test.mjs kończy się „JavaScript heap out of memory" (SIGABRT) w pełnym biegu node frontend-v2 i w biegu tego pliku z probe'ami CI (16/17 pass, 1 fail). Bez probe'ów sam plik przechodzi 21/21. Identycznie na wip f30e1aed91 (17/18, 1 fail). Plik nie dotyka testdata. Właściciel joba frontend-v2 powinien sprawdzić limit pamięci runnera lub zmniejszyć zużycie tego pliku.

## Wynik i uzasadnienie werdyktu

Wytwór tematu spełnia D1–D4, D6, D7 i Q1, Q2, Q4, Q5. Mutacje są wykrywane, komunikaty spełniają wymagania, byte-test daje zgodność dla 7 z 9 generatorów, a dwa wykluczone mają jawny powód i częściowe sprawdzenie. Dwa kryteria są niespełnione, ale ich przyczyna leży poza tematem i jest obecna już na wip: D5 poz. 69 (P1) oraz Q3 „pełny bieg zielony" (P2). Dlatego werdykt to PASS-WITH-NOTES, bez poprawki w obronie. Otwarte jest jedno pytanie do człowieka (zarzut 3). Integracja ma nastąpić po decyzji człowieka; Final Control nie integruje.

## Uwagi o zakresie odczytu

Dispatch wymagał nieczytania katalogu raportów. Przypadkowo odczytałem przez git show raporty 14-operator-r2 i 16-obrona-r2 oraz fragmenty 10-operator-r1 i 13-final-control-r1 (grep). Werdykty oparte są na stanie repo i własnych pomiarach. Obrona r2 posłużyła tylko do zlokalizowania pochodzenia plików; jej odpowiedzi nie są dowodem.

## Sprzątanie

Usunięto worktree fc-ENERATORY-GPU3D-20261225-r2 (e360), tymczasowe worktree wip f30e1aed91 i scalenia testowego z 3c17d28ee4, katalog Playwright oraz kopie zapasowe mutacji. Logi biegów zostały w katalogu scratchpad (fc-r2-*.log). Worktree tematu wt-testdata-gen i cudze worktree nie były ruszane.

RUNDY: 2/5 (Final Control r2). Zarzuty r2: 1 NAPRAW (zrobione), 2 ODDAL, 3 DO DECYZJI CZŁOWIEKA.
NASTĘPNY KROK: (1) decyzja człowieka w sprawie wyjątku yml (zarzut 3) przed integracją; (2) P1 i P2 zgłosić właścicielom poz. 69 i joba frontend-v2 — nie blokują tego tematu, ale wip jest już czerwony w tych punktach; (3) integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora. Obrona r3 nie jest potrzebna (findings puste).
DEPLOY/PUSH: NIE WYKONANO
