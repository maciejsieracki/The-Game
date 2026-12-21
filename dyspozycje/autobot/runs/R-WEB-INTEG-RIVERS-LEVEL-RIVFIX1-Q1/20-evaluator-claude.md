STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1
GOAL: niezależna ocena kandydata r2 6d430f32b (baza e007954341f0e4b7dc56a8bbd3fbaefe08249725 = origin/main F1010)
ZMIANY/COMMIT: ocena bez zmian w kodzie; źródło gry po mutacji przywrócone (git diff --stat -- gra/src pusty). Ten raport = jedyny commit. Kandydat: 6d430f32b, rodzice: 2d5245c2f (merge 502f6108b -> e00795434); oba składniki są przodkami (merge-base --is-ancestor OK).
Allowlista (git diff --name-only baza..6d430f32b): gra/ = gen-helpers.ts, map-gen-hash-identity-test.cjs, river-interior-coverage-test.cjs, river-level-density-test.cjs (4 pliki kandydata), map-lakes-end-test.cjs (piny), river-orphan-flags-test.cjs (nowy) + raporty runs/ (w tym raporty tematów rzek z kandydata). Poza allowlistą nic. Brak zmian logiki gry poza gen-helpers.ts z kandydata; diff map-lakes-end-test = tylko 3 piny + komentarze (dowód a/b/c w pin-refresh-proof.md spójny i wiarygodny).

TESTY (własny przebieg na 6d430f32b, npm ci --ignore-scripts, bramki po kolei, surowe logi /tmp/claude-0/ev/):
- tsc --noEmit: 13x TS7006 w newGameFlow.ts (znana czerwień z main), poza tym 0.
- logic 0 / tech-tree 20/0 / research 0 / unit-replace 0 / combat 0: EXIT=0.
- river-always-created 15/0; best-effort 22/0 (1633 s); sea-buffer 9/0; mouth-gap 4/0; medium-river 29/0; path-adjacency 17794/0; interior-coverage 99/0; tree-proportion-test 72/0 (dispatch podawał 56 dla wariantu quick; pełny test 72/0).
- map-lakes-no-ships 40/0; map-lakes-end 25 PASS/0 FAIL; naval-water-access-gate 40/0; units-battle-rules-data 76/0.
- newgame-defaults-test EXIT=1 (strict mode violation .adv-lbl 'Bitwy' - znana czerwień z main wg dispatchu; nie sprawdzałem na main osobno, test UI niezwiązany z mapą). Uruchomienie nadpisało 2 pliki PNG w runs/R-WEB-NEWGAME-DEFAULTS-Q1/evidence - przywrócone git checkout.
- map-gen-hash-identity-test: 20/20 OK, "HASH-IDENTITY: PASS" (982 s, pojedynczo).
- river-level-density-test: 231 pass / 0 fail (EXIT=0, 640 s, pojedynczo).
- map-gen-regression-test: pierwszy przebieg EXIT=124 (mój limit 3000 s, nie błąd); drugi z limitem 9000 s: EXIT=0 (6290 s): 14296/14296 tras, 7910/7910 main, 0 sierot sieci, dopływy PASS, determinizm PASS, 0 twardych naruszeń, 2 ostrzeżenia wydajności (jak na bazie wg r1).
- vite build --outDir /home/user/vb-rivfix1-ev-out: EXIT=0.
- river-orphan-flags-test (nowy): bez mutacji 11/0, 828 s.
- Pomiar czasu: nie powtarzałem (r1 +0,6%, dispatch r2 zabrania).

MUTACJA WŁASNA (clearUnreachedRiverFlags): wyłączone WSZYSTKIE 3 wywołania w gen-helpers.ts (linie 9158, 9179, 13681; sed komentujący) w worktrze, test river-orphan-flags-test uruchomiony: EXIT=0, "WYNIK: 11 pass / 0 fail" (733 s) - wszystkie 10 map (Normalnie i Dużo, ziarna 42/7/123) PASS, sieroty=0. Źródło przywrócone (git checkout), diff pusty. Potwierdza mutation-proof.md Operatora: test NIE jest czerwony po mutacji.

ZARZUTY:
1. river-orphan-flags-test.cjs nie spełnia kryterium dispatchu pkt 3 ("test MA być czerwony, gdy wyłączysz clearUnreachedRiverFlags"). Dowód: własna mutacja (3 wywołania wyłączone) -> 11/0 PASS, EXIT=0 (log /tmp/claude-0/ev/mut.log); zgodne z mutation-proof.md ("NIE OSIĄGNIĘTO"). Test jest więc strażnikiem bez mocy wykrywania regresji tej funkcji (clearStrayWaterRiverMarks zdejmuje te same wąsy). Kryterium r2 niespełnione.
2. river-orphan-flags-test.cjs trwa 828 s (mutacja 733 s), dispatch wymagał "test szybki (< 120 s)". Dowód: log czasu EXIT=0 828s. Komentarz w nagłówku testu przyznaje "ok. 12 min".
3. Drobne: dispatch mówi o "obu wywołaniach", w kodzie są 3 (komentarz testu mówi poprawnie "3 miejsca"); opis testu w nagłówku ("zostaje po generatorze, jeśli brak wywołań") jest twierdzeniem niepotwierdzonym mutacją (zob. 1).
Pozostałe punkty (piny map-lakes-end z dowodem, hash-identity 20/20, level-density 231/0, brak osłabionych testów, allowlista) - bez zarzutów.

BLOKADY: zarzut 1 (kryterium mutacji) wymaga decyzji orkiestratora: znaleźć konfigurację/asercję, w której test czerwienieje po mutacji, albo świadomie zaakceptować test jako strażnika bez dowodu.
RUNDY: ocena Evaluatora r2/5
NASTĘPNY KROK: Obrona -> Final Control; FC własnym przebiegiem potwierdza hash/density (zrobione tu, 20/20 i 231/0).
DEPLOY-PUSH: NIE WYKONANO
