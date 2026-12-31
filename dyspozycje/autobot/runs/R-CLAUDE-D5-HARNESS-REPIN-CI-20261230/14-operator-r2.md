# 14-operator-r2 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Regresja wykrywana przez harnessy repin-ui2c/3b/3c/3d czerwieni CI; porównanie z bazą różnic ma własny test jednostkowy. Runda 2: naprawa czerwonego kroku „Harnesy repin” (run 52827421726).
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repin-ci, gałąź claude-wip/d5-repin-ci, baza zakresu r2 308c7182cd. Commit: patrz pole `commit` w odpowiedzi strukturalnej (SHA końcowego commita tej rundy).
Allowlista (wszystko w allowliście tematu, `git add` konkretnych plików):
- `.github/workflows/frontend-v2.yml`: krok „Harnesy repin” przekazuje `--pix-report-only <powód>` do ui3b, ui3c, ui3d (ui2c bez zmian: gating PNG); komentarz poprawiony (ui2c DID biec w CI, patrz niżej).
- `src-tauri/frontend-v2/tools/dom-harness/pix-gate.mjs` (nowy): przełącznik PIX; flaga bez niepustego powodu = błąd użycia (exit 2).
- `src-tauri/frontend-v2/tools/dom-harness/pix-gate.test.mjs` (nowy): 5 testów.
- `src-tauri/frontend-v2/tools/dom-harness/baseline-compare.mjs`: opcja `ignoreKinds` (domyślnie pusta = zachowanie jak w r1).
- `src-tauri/frontend-v2/tools/dom-harness/baseline-compare.test.mjs`: +3 testy (ignorowany PIX; stale PIX ignorowany, stale DOM nadal czerwieni; bez opcji PIX bramkowany).
- `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3b.mjs`, `run-repin-ui3c.mjs`, `run-repin-ui3d.mjs`: obsługa flagi; bez flagi zachowanie identyczne jak w r1.
- Brak zmian w `gra/`, kodzie aplikacji, `expected-repin-ui3b-diffs.json` (baza NIE przeklasyfikowana, nie dopisano żadnego wpisu), `package.json`, `web-pins.tsv`, mapie bramek.

## Diagnoza czerwieni (run 52827421726, frontend-v2, -fc 02d6c6530)

Log: kopia `/tmp/claude-0/s/978716030049/scratchpad/fe55.log`, krok „Harnesy repin”, ui2c OK (EXIT 0, różnic=0, sha e8441162…), ui3b:
`BAZA-ODSTEPSTW: zaobserwowano=36 dopasowano=26 nieoczekiwanych=10 nieaktualnych=9`, potem `##[error] exit code 1`. ui3c i ui3d NIE doszły do wykonania (krok fail-fast).

- Wszystkie 19 rozbieżności (10 nieoczekiwanych + 9 nieaktualnych) to rodzaj PIX (PNG). Część DOM i VEC zgadza się z bazą w 100%: 26 dopasowanych, 0 nieoczekiwanych w DOM. Różnica nie jest w DOM.
- Mechanizm: baza PIX (9 wpisów, w tym 6 PIX_DERIVED i 3 PIX_TEXT_DIVERGENCE) pinuje `sha256` obu zrzutów PNG (web i port). Te bajty zależą od przeglądarki i fontów. Lokalnie: google-chrome 159 i fonty dev boxa. Na CI: Playwright Chromium (`playwright install chromium`) na Ubuntu z pakietami fonts-* z apt.
- Dowód niezależności od kodu: sceny identyczne lokalnie i różne na CI, bez zmiany kodu:
  - `siege-m0-g0-snull@1280x720`: CI RÓŻNY (`NIEOCZEKIWANA`), lokalnie identyczny (nie ma wpisu w bazie).
  - `ng-k4-autobuild-wl@360x640`: CI identyczny, lokalnie RÓŻNY (wpis bazy PIX_DERIVED).
  - pozostałe 4 różnice `NIEOCZEKIWANA` (siege-m7/m0 @360x640, ng-k4-ustawienia@1280x720, ng-k4-autobuild-wl@1280x720 i ~row) to te same sceny co wpisy bazy, z innymi bajtami PNG na CI.
- Nierozstrzygnięte: czy web/port różnica `siege-m0-g0-snull@1280x720` na CI jest realną różnicą wizualną. Krok CI nie zapisuje zrzutów (`--png-dir` nie podano), więc obrazu z CI nie ma. Dlatego nie dopisano żadnego wpisu do bazy (zakaz: wpisy bez wyjaśnienia) i nie zmieniono bajtów bazy.
- Wniosek: bramkowanie PNG bajt-w-bajt nie jest przenośne między lokalnym środowiskiem a runnerem. Zgodnie z dispatchem r2 (punkt: „jeśli zrzutów PIX nie da się uczynić przenośnymi, rozdziel”) PIX idzie do raportu z jawnym powodem i testem, a DOM/VEC/ERR/COVER zostają bramkowane.

## Zmiana

- `pix-gate.mjs`: `pixGate(argv)` zwraca `{reportOnly, reason}`. Flaga `--pix-report-only` bez niepustego tekstu zaraz po niej kończy harness kodem 2.
- `baseline-compare.mjs`: `reconcileBaseline(..., {ignoreKinds})` wyłącza rodzaj z obu stron (obserwacje i wpisy bazy). Domyślnie bez zmian.
- `run-repin-ui3b.mjs`: w trybie raportu PIX nie wchodzi do dopasowania; wypisuje `PIX-REPORTED (not gated, --pix-report-only): differing=… reason: …`. Wynik `BAZA-ODSTEPSTW` ma dopisek `(PIX not gated)`. Podsumowanie `PIX_różnych` pozostaje.
- `run-repin-ui3c.mjs`, `run-repin-ui3d.mjs`: w trybie raportu różnica PNG nie dolicza się do `diffs`; wypisywany jest `PIX-REPORTED`.
- Krok CI: `--pix-report-only` dla ui3b, ui3c, ui3d (ui2c bez flagi: jego PNG przeszły na CI z 0 różnic). Powód przekazany jako zmienna `pix_reason` w kroku.
- Komentarz kroku poprawiony: w r1 napisano, że ui2c „had no run in CI”. Log r2 pokazuje, że biegł i przeszedł (0 różnic), więc komentarz to prostuje.

## Sprawdzenie ui2c, ui3c, ui3d w CI (zgodnie z dispatchem)

- ui2c: doszedł do wykonania w CI i przeszedł (EXIT 0, 0 różnic, webVectorsSha256 e8441162…), PNG bramkowane w pełni. Nie wymaga zmiany.
- ui3c i ui3d: NIE doszły do wykonania w CI (fail-fast po ui3b). Zmierzone lokalnie w trybie CI (EXIT 0): ui3c 47,9 s, ui3d 79,0 s, 0 różnic, PIX 0 różnych lokalnie. Ich PNG (web === port) przełączono na raport prewencyjnie, z tego samego powodu co ui3b (ta sama mechanika porównania bajtów przeglądarki na CI). Brak dowodu z CI, że tam padają. Pierwszy przebieg CI pokaże.

## Z-kontrola (ten sam tryb co CI, lokalnie)

Pin: `git archive 9b019a7d89090c7491a4c2ad75278a7a60d42a90 gra/src gra/data` (repin-ui3-9b019a7d). Chromium: google-chrome 159 (autodetekcja). Playwright: /opt/node-tools. Czasy REAL pod obciążeniem innych tematów, tryb CI, jeden przebieg:

| harness | tryb | EXIT | BAZA / wynik | REAL s |
|---|---|---|---|---|
| run-repin-ui2c | gated (bez flagi) | 0 | różnic=0, e8441162… | 39,8 |
| run-repin-ui3b | --pix-report-only | 0 | BAZA 26 dopasowano, 0 nieoczekiwanych, 0 nieaktualnych; PIX zgłoszone 9; różnic=0, 08e0c960… | 161,7 |
| run-repin-ui3c | --pix-report-only | 0 | różnic=0, eda1732d… | 47,9 |
| run-repin-ui3d | --pix-report-only | 0 | różnic=0, c4b75cfa… | 79,0 |

Suma ≈ 329 s ≈ 5,5 min (r1: ≈ 5,3 min). Próg kroku 12 min ma ok. 2,2x zapasu. Na ubuntu-latest (2 vCPU) nieznany; korekta z logu pierwszego przebiegu CI.

Dodatkowo, tryb bramkowany (bez flagi) ui3b: `BAZA-ODSTEPSTW: zaobserwowano=35 dopasowano=35 nieoczekiwanych=0 nieaktualnych=0`, `różnic=0`, webVectorsSha256 08e0c960… (ten sam co r1). Baza i jej ręczne wpisy bez zmian.

Błąd użycia: `run-repin-ui3b.mjs --web-dir … --pix-report-only` bez powodu → komunikat i EXIT 2.

## Testy i bramki

- `node --test tools/dom-harness/*.test.mjs` (src-tauri/frontend-v2): 61/61 pass (w tym 16 w baseline-compare + pix-gate).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (korzeń repo): 683/683 pass.
- `node tools/check-dom-harness-ci.mjs`: ok, harness files reached from CI: 12. Test strażnika: 15/15 pass.
- `bash .github/scripts/web-pins.test.sh`: all passed.
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0.
- `git diff --check`: EXIT 0.
- KOD-EN (`tools/i18n/check-new-code-en.mjs --base b26a56325f2764beceadc4d986d2fb9e2ebfb7b9`): pierwszy commit miał 4 trafienia (polskie znaki w komentarzu i w trzech komunikatach konsoli nowych linii). Poprawka po angielsku w kolejnym commicie; wynik po poprawce: patrz sekcja „Po commicie”.
- Nie uruchamiano (wymagają logów probe z CI, jak w r1): `check-frontend-ci-paths.mjs --dynamic`, `check-web-pins-ci.mjs --job frontend-v2 --log`. Nowe pliki (pix-gate.mjs, pix-gate.test.mjs) leżą w `src-tauri/frontend-v2/tools/dom-harness/**`, objętym `paths:` joba. Piny: bez nowego pinu, krok używa tylko `repin-ui3-9b019a7d`.
- Cargo: nie używany, katalog `.target` nie powstał.

## Po commicie

Po poprawce KOD-EN: patrz wynik w odpowiedzi strukturalnej (pole `summary`).

## Czego nie wykonano i ryzyka

- Nie zweryfikowano na GitHub Actions: wymaga push, który jest zakazany w tym temacie. Pierwszy przebieg po osobnej autoryzacji pokaże: czas kroku (próg 12 min), czy ui3c i ui3d przechodzą, i czy PIX-REPORTED zgadza się z lokalnym obrazem.
- Ryzyko luki: PNG nie są bramkowane na CI dla ui3b, ui3c, ui3d. Regresja wizualna wyłącznie w pikselach nie zaczerwieni kroku. Lokalnie PIX nadal bramkuje (tryb domyślny). Dla pełnej ochrony potrzebny byłby przenośny porównywacz obrazów z tolerancją (poza zakresem: „szeroka tolerancja” jest zakazana) albo zapis zrzutów CI jako artefakt, żeby rozstrzygnąć przypadek `siege-m0-g0-snull@1280x720`. Oba wykraczają poza tę rundę; zgłaszam jako kolejny temat.
- Sprzeczność z r1 nierozstrzygnięta: nagłówek dispatchu mówi „RUNDA 2/10”, a procedura naprawcza „po 5 rundach LIMIT-5-EXCEEDED”. Nie wpływa na werdykt, do decyzji orkiestratora.
- Z4 (klik „Utwórz grę”, wpisy RUST_START_STEP): bez zmian w tej rundzie, jak w r1 (zrobione w r1 wg relacji Final Control).

ODPOWIEDZI (Obrona): nie dotyczy.

BLOKADY: brak blokad technicznych lokalnie. Weryfikacja na CI wymaga push (zakazany).
RUNDY: 2/10 (wg nagłówka dispatchu).
NASTĘPNY KROK: Evaluator r2 (sprawdzić commit, allowlistę, tryb CI lokalnie i testy), potem Final Control. Po READY_FOR_DEPLOY osobna autoryzacja push i pierwszy przebieg CI: czas kroku „Harnesy repin” i wynik ui3c/ui3d.
DEPLOY/PUSH: NIE WYKONANO
