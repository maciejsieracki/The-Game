STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Obrona rundy 2 (zarzuty 1–4 z 15-evaluator-r2.md) na bazie c2c3a57223: poprawka testu PL/EN panelu miasta według przyjętych zarzutów, dowody bramek, zgłoszenie punktu 4 do decyzji właściciela.
ZMIANY/COMMIT: commit f66d3f8bb20fd92c5a96254f1c1e1c2c9be827c0 (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta, gałąź claude-wip/d5-panel-miasta, bez push). Allowlista: tylko src-tauri/frontend-v2/src/main.cityPanel.test.mjs (+46 / -21). Bez zmian w src/ paneli, locales/, tools/, gra/. Plik raportu 16-obrona-r2.md jest nieśledzony (katalog runu), tak jak 15-evaluator-r2.md. Worktree nie usunięte. Cargo nie uruchamiano (brak zmian w Rust), CARGO_TARGET_DIR nie powstał.
TESTY:
- Przed poprawką: node --test src/main.cityPanel.test.mjs 27/27 (test z globalnym ENGINE_NAME zielony przy niezamkniętym celu).
- Po poprawce: node --test src/main.cityPanel.test.mjs: tests 27, pass 27, fail 0.
- Mutacja (src/controller/cityPanelSections.ts:234, `t('k07b-p1-szczegoly')` zastąpione literałem „ℹ Szczegóły”): not ok 19 „the EN panel repeats no Polish text… (the engine names listed above excepted)” oraz not ok 20 „a new language changes every text…”; 25 pass / 2 fail. Plik przywrócony z kopii; git status czysty poza testem i raportem Evaluatora.
- npm run typecheck: exit 0.
- npm run check: exit 0.
- npm run test:i18n: exit 0.
- npm run harness:i18n: exit 0, WYNIK: PASS.
- npm run harness:newgame: exit 0, run-repin-ui2f-baza: oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0.
- node --test tools/*.test.mjs tools/dom-harness/*.test.mjs: tests 593, pass 593, fail 0.
- KOD-EN (tools/i18n/check-new-code-en.test.mjs, z katalogu tools/i18n): pass 122, fail 0.
- git diff --check: exit 0.
- Nie uruchamiano natywnej aplikacji Tauri ani npm run build/dev.

POMIAR (K1, bez zmian w tej rundzie): 155 unikalnych tekstów EN, 157 PL, część wspólna 12 — bez zmian względem 14-operator-r2.md. Zakres: jeden fixture CITY_WITH_UNITS.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — wyjątek zawężony: ENGINE_NAMES = ['Rzym', 'Wojownik', 'Zwiadowca', 'stolarnia'] (main.cityPanel.test.mjs:780) z komentarzem wskazującym dane silnika: Rzym ← rust-port/engine/data/city-names-pools.json:120 (także civs.json:181), Wojownik ← rust-port/engine/data/units.json:3, Zwiadowca ← units.json:299, stolarnia ← buildings.json:3. ENGINE_NAME (:781) jest sprawdzany w pętli jako pierwszy, a nazwy trafione są zbierane do zbioru engineNames; test kończy się asercją `assert.deepEqual([...engineNames].sort(), [...ENGINE_NAMES].sort())` (:814). Nowa lub zniknięta nazwa silnika daje czerwień. Nazwa testu zawiera „(the engine names listed above excepted)”. Cel tematu nadal NIE jest zamknięty przez ten test: cztery nazwy zostają po polsku w EN; to decyzja właściciela (BLOKADA 1 z 15-evaluator-r2.md), nie zmiana kodu frontendu.
2. PRZYJMUJĘ — liczba zakładek: `const tabCount = tabs().length;` i `assert.equal(tabCount, 9);` w obu testach (main.cityPanel.test.mjs:793–794 oraz :827–828); pętle `for (let i = 0; i < tabCount; ...)` (:798, :830). Brak literału `i < 9`.
3. PRZYJMUJĘ — choose('pl') w try/finally: test „the EN panel repeats…” (try :797, finally :810–811); test „a new language changes…” (try :829, finally :844–845), ten drugi zmieniony też, bo ma identyczny wzorzec. Dowód: test 19 i 20 działają z finally; przy mutacji (pkt. TESTY) test 20 czerwieni się bez kaskady na kolejne testy (wynik 25 pass / 2 fail).
4. DO DECYZJI CZŁOWIEKA — zarzut trafny: pomiar i test obejmują jeden fixture. src-tauri/frontend-v2/src/cityPanel.fixture.mjs:11 eksportuje tylko EMPTY_CITY i CITY_WITH_UNITS z src/gpu3d/testdata/city-panel.json; nie dodano fixture z budynkami i kolejką produkcji, więc K1 jest spełnione częściowo. Ta runda nie zawiera tej naprawy (dispatch dopuszcza listę zaległości zamiast blokady). Wybór należy do właściciela: runda 3 z fixture budynków i kolejki (ta sama technika zrzutu) albo jawna akceptacja zakresu jednego fixture.

BLOKADY:
1. Nazwy z danych silnika (Rzym, Wojownik, Zwiadowca, stolarnia; title z jednostkami) zostają po polsku w EN — decyzja właściciela (dane silnika, poza allowlistą tego tematu). Test je teraz asertuje jako znane wyjątki.
2. Pokrycie pomiaru: jeden fixture CITY_WITH_UNITS (src-tauri/frontend-v2/src/cityPanel.fixture.mjs:11). Brak stanów z budynkami i kolejką (pkt 4 powyżej).
3. Pomiar znacznikiem (tools/dom-harness/i18n-dto-marker-entry.ts) nie wykonany; zrzut DOM z testu montażu.
4. „Prod.” w EN (locales/en/ui-city.ftl, k01a-fundament-prod) zostaje jako skrót; zmiana na „Production” to decyzja właściciela.

RUNDY: 2/10 (obrona rundy 2; limit 10 nieosiągnięty).

NASTĘPNY KROK: Evaluator (ten sam ID) sprawdza commit f66d3f8bb20fd92c5a96254f1c1e1c2c9be827c0 i punkty 1–3; punkt 4 i BLOKADY 1, 2, 4 do decyzji właściciela (runda 3 z fixture budynków i kolejki albo akceptacja zakresu). Potem Final Control. Orkiestrator integruje; ta obrona nie integruje, nie pushuje.

DEPLOY/PUSH: NIE WYKONANO
