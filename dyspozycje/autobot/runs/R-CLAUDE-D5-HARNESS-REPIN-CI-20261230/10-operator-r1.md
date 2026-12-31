# 10-operator-r1 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Regresja wykrywana przez harnessy repin-ui2c/3b/3c/3d czerwieni CI; porównanie z bazą różnic ma własny test jednostkowy.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repin-ci, gałąź claude-wip/d5-repin-ci (baza b26a56325f). Commit: patrz pole `commit` w odpowiedzi strukturalnej (SHA końcowego commita tego raportu).
Allowlista (wszystkie pliki w allowliście tematu):
- `.github/workflows/frontend-v2.yml` — nowy krok „Harnesy repin (ui2c, ui3b, ui3c, ui3d; Chromium)” po kroku dowodu newgame, przed „Check the web pins”; `timeout-minutes` joba 15 → 25 (krok ma 12 min).
- `src-tauri/frontend-v2/tools/dom-harness/baseline-compare.mjs` (nowy) — czysta funkcja `reconcileBaseline` (dopasowanie ŚCISŁE scenariusz|rodzaj|część|id; nieoczekiwana różnica i nieaktualny wpis = błąd).
- `src-tauri/frontend-v2/tools/dom-harness/baseline-compare.test.mjs` (nowy) — 8 testów node:test.
- `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3b.mjs` — reguła dopasowania przeniesiona do `baseline-compare.mjs` (zachowanie bez zmian: te same komunikaty, ten sam wynik).
- Brak zmian w kodzie aplikacji, w `gra/`, `package.json`, `web-pins.tsv`, `tools/bramki-przed-push.map.json`.

## Z1 — pomiar PRZED (baza b26a56325f + dispatch, przed zmianami)

Piny: web = `git archive <pin> gra/src gra/data` do katalogu tymczasowego (repin-ui3-9b019a7d8 z web-pins.tsv oraz 86d510c66 dla ui2c na bazie). Chromium: HeadlessChrome/159 (`/usr/bin/google-chrome`), Playwright z `/opt/node-tools`. Każdy harness uruchomiony 2 razy. Czasy: REAL (zegar), USER (CPU). Na maszynie działały inne tematy (4 rdzenie), czasy REAL są zawyżone względem CI.

| harness | pin web | wynik r1 / r2 | REAL s (r1 / r2) | USER s (r1 / r2) | deterministyczny |
|---|---|---|---|---|---|
| run-repin-ui2c | 86d510c66 | EXIT 1, różnic=557 / EXIT 1, różnic=557 | 39.7 / 38.2 | 6.1 / 5.6 | tak (ten sam webVectorsSha256 d69070ce…) |
| run-repin-ui2c | 9b019a7d8 | EXIT 0, różnic=0 (diagnoza) | — | — | sha e8441162… (zgodny z nagłówkiem harnessu) |
| run-repin-ui3b | 9b019a7d8 | EXIT 0, różnic=0 / EXIT 0, różnic=0 | 152.0 / 151.8 | 24.3 / 25.0 | tak (08e0c960…) |
| run-repin-ui3c | 9b019a7d8 | EXIT 0, różnic=0 / EXIT 0, różnic=0 | 43.0 / 43.2 | 8.0 / 7.6 | tak (eda1732d…) |
| run-repin-ui3d | 9b019a7d8 | EXIT 0, różnic=0 / EXIT 0, różnic=0 | 77.2 / n.z. | 9.3 / n.z. | tak (c4b75cfa…) |

Wniosek z pomiaru: na bazie czerwony jest tylko ui2c, i to przez pin (patrz „Przyczyna czerwieni ui2c”). Harnessy ui3b/3c/3d są zielone i deterministyczne.

## Przyczyna czerwieni ui2c (ustalona, nie poprawiano oczekiwań)

`run-repin-ui2c.mjs` był przypięty do web `86d510c66` (argument `--web-dir`, brak wpisu w bazie oczekiwanych różnic). Port modułów (hud, empireDetailPanel, armyStackHud, unitRecruitCard) został przepięty w R-CLAUDE-D5-REPIN-UI3B-37 na web `9b019a7d8` (nagłówek `run-repin-ui3b.mjs`, `tools/repin-ui3-manifest.json` → `portDomUI3B`). Dowód: ten sam harness, ten sam port, tylko web zmieniony na 9b019a7d8 → 0 różnic (EXIT 0, webVectorsSha256 e8441162…, zgodny z wartością zapisaną w nagłówku harnessu z 2026-12-24) — uruchomione dwukrotnie (przebieg diagnostyczny i przebieg z sondą ścieżek). Przyczyna: nieaktualny pin harnessu, nie regresja portu. Dlatego CI uruchamia ui2c na pinie 9b019a7d8 (ten sam pin, który już należy do job frontend-v2 w web-pins.tsv).

## Z2 — krok CI

Dodany krok `Harnesy repin (ui2c, ui3b, ui3c, ui3d; Chromium)`:
- pin `repin-ui3-9b019a7d8` przez `web-pins.sh sha` i `git archive` do `$RUNNER_TEMP/pin-repin-ui3`;
- cztery harnessy kolejno, `--web-dir` na ten katalog, `--playwright "$PLAYWRIGHT_DIR"` (w CI Playwright jest w `pw-tool`, nie w `/opt/node-tools`), `PLAYWRIGHT_BROWSERS_PATH` z kroku instalacji; fail-fast;
- próg czasu: `timeout-minutes: 12` dla kroku, job 15 → 25. Uzasadnienie pomiarem: suma REAL ≈ 5,2 min na obciążonej maszynie (39 + 152 + 43 + 77 s), suma USER ≈ 48 s. Próg 12 min daje ok. 2x zapas nad zmierzonym czasem REAL.
- Ścieżki: przebieg z sondą odczytów (`check-frontend-ci-paths.probe.mjs`, `NODE_OPTIONS` jak w CI) dał 4561 wpisów odczytu, 54 pliki repo spoza `src-tauri/frontend-v2`; `check-frontend-ci-paths.mjs --dynamic` → „not covered by paths: 0”, `ok`. Odczyty `locales/` (build.mjs) już są w `paths`.
- Piny: przebieg z sondą pinów `check-web-pins-ci.mjs --job frontend-v2 --log` → „every pin named by a git call is listed for job frontend-v2” (4 procesy node, 0 wywołań git z nazwą pinu; pin z git archive w bashu nie jest widoczny dla sondy, jest dodany w `web-pins.tsv` dla job frontend-v2).
- Walidacja YAML: `actionlint` na wszystkich `.github/workflows/*.yml` → EXIT 0.
- Nie zweryfikowano na GitHub Actions (brak dostępu do runnera). Ryzyko: czas na ubuntu-latest (2 vCPU) może być dłuższy niż na maszynie dev; próg 12 min to założenie, do potwierdzenia pierwszym przebiegiem CI.

## Z3 — test jednostkowy porównania z bazą różnic

`baseline-compare.mjs` / `baseline-compare.test.mjs` (node:test, 8 testów, wszystkie PASS):
- zgodność dokładna → 0 nieoczekiwanych, 0 nieaktualnych;
- różnica spoza bazy → nieoczekiwana (CZERWONY przypadek);
- wpis bazy bez różnicy w uruchomionym scenariuszu → nieaktualny (CZERWONY przypadek);
- wpis scenariusza, którego nie uruchomiono → nie jest nieaktualny;
- pusta baza / brak obiektu bazy; dopasowanie wrażliwe na id (zmieniony hash = nieoczekiwana + nieaktualny);
- `recKey` (puste pole id = pusty ciąg).
`run-repin-ui3b.mjs` używa tej samej funkcji; wyniki po zmianie identyczne co przed (webVectorsSha256 08e0c960… i pixel/DOM bez zmian; BAZA-ODSTEPSTW bez zmian). Test jest zbierany przez glob `find src tools -name '*.test.mjs'` w CI.

## Z4 — parametry startu („Utwórz grę”)

NIE ZROBIONO (opis braków zamiast kodu, zgodnie z kryterium Z4). Driver scenariuszy ng-* w harnessach repin klika tylko `.nav .nb.next` i nigdy „Utwórz grę”, więc `onStart` portu nie jest wywoływany i jego parametry (m.in. `autoBuildEnabled`) nie są porównywane. Brakuje: (1) klik startu po stronie portu w driverze, (2) ponowna klasyfikacja wpisów `RUST_START_STEP` w `expected-repin-ui3b-diffs.json` (ekran „Podsumowanie nowej gry” zamiast „Generowanie świata…”), (3) to samo w bazie harness:newgame. Baza sama to wskazuje jako osobny temat. Mutacje N1 i N4 z poz. 54 nadal przeżywają — nie mierzono ponownie w tym biegu (wynik znany z nagłówka bazy); nie są czerwone. Zakres allowlisty na to pozwala (`tools/dom-harness/**`), ale zmiana wymaga przerobienia trzech baz i jest poza tym biegiem.

## Z5 — testy i bramki

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (korzeń repo): 683/683 PASS.
- Testy frontendu: `baseline-compare.test.mjs` 8/8 PASS; `check-dom-harness-ci.test.mjs`, `check-frontend-ci-paths.test.mjs`, `check-web-pins-ci.test.mjs` (strażniki workflow) PASS (26/26 w jednym biegu).
- `npm run check` (src-tauri/frontend-v2) → EXIT 0 (wszystkie weryfikatory kopii pinów, r4, port-completeness: bez_wpisu=0).
- `actionlint` na wszystkich workflow → EXIT 0.
- KOD-EN: `tools/i18n/check-new-code-en.mjs --base b26a56325f2764beceadc4d986d2fb9e2ebfb7b9` → 0 trafień (uwaga: skrypt liczy commity własne; zmiany tej rundy są w worktree, nie w commicie — KOD-EN należy powtórzyć po commicie; wynik przed commitem: 0 in-scope added lines).
- `git diff --check` → EXIT 0.
- Mapa bramek (`bramki-przed-push.test.mjs`) w biegu root: PASS.

## Pomiar PO (po zmianach)

Te same cztery harnessy, 2 przebiegi, pin ui3 (ui2c na pinie 86d510c66, jak w poprzednim biegu, tylko do porównania):
- ui3b: EXIT 0, różnic=0, webVectorsSha256 08e0c960… (identyczny z PRZED), REAL 151.8 / 155.4 s, USER 25.4 / 26.4 s;
- ui3c: EXIT 0, różnic=0, eda1732d… (identyczny), REAL 42.4 / 42.2 s, USER 7.1 / 7.1 s;
- ui3d: EXIT 0, różnic=0, c4b75cfa… (identyczny), REAL 76.3 / 76.4 s, USER 8.1 / 7.7 s;
- ui2c na 86d510c66: EXIT 1, różnic=557 (bez zmian, znana przyczyna); na 9b019a7d8: EXIT 0 (patrz wyżej).
Czasy PO nie różnią się istotnie od PRZED (harness nie zmienił ścieżki obliczeń poza porównaniem w pamięci).

## Pozostałe uwagi

- Przebieg PRZED dla ui3d r2 i przebiegi z sondą były częściowo nakładane w czasie (pomiar 3 i 4 równolegle z innymi tematami) — czasy są orientacyjne.
- Worktree tematu nie został usunięty. Katalog `.target` (CARGO) nie był tworzony (Cargo nie był potrzebny). `node_modules` w `src-tauri/frontend-v2` zainstalowane przez `npm ci` (ignorowane przez git).
- Tymczasowe dane pomiarów: `/tmp/claude-0/s/978716030049/scratchpad/repin-ci-pre/` oraz `/tmp/claude-0/s/978716030049/scratchpad/repin-ci-probe/`.

ODPOWIEDZI (Obrona): nie dotyczy.

BLOKADY: brak blokad technicznych. Nie zweryfikowano na GitHub Actions (wymaga pushu, zakazanego w tym temacie). Z4 nie zrealizowano (opisano braki, dozwolone kryterium).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r1 — sprawdzić commit, zmiany w allowliście, pomiary PRZED/PO i diagnozę ui2c; Final Control po Evaluatorze. Po READY_FOR_DEPLOY osobna autoryzacja push; po pierwszym przebiegu CI potwierdzić czas kroku Harnesy repin.
DEPLOY/PUSH: NIE WYKONANO
