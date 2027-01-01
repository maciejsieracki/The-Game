# 10-operator-r1 — R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101
GOAL: Poz. 200: skrócenie najwolniejszego joba CI bez wyłączania testów, z pomiarem przed i po.
ZMIANY/COMMIT: allowlista (.github/**, tools/**, katalog runu). Zmieniony plik: `.github/workflows/frontend-v2.yml` (krok „Harnesy repin"; cztery harnessy uruchamiane równolegle zamiast sekwencyjnie, nazwy logów `dom-repin-<harness>`, komentarz o czasie). Dodany raport: `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101/10-operator-r1.md`. Baza: 6ffc27538e (gałąź claude-wip/d5-njob, dispatch f81583272b). SHA commita: w polu `commit` wyniku (`git log -1 claude-wip/d5-njob`). Nie zmieniono gra/, nie wypchnięto, nie scalono, nie uruchomiono CI.

## K1: pomiar PRZED (CI, gh api, tylko odczyt)

> Adnotacja (runda 2, obrona): ten K1 rundy 1 jest ZASTĄPIONY przez K1 rundy 2 (`14-operator-r2.md`). Wskazanie joba „Typecheck i harness:mapa-duza” jako najwolniejszego jest nieaktualne: na gałęzi najwolniejszy job rust-engine to `windows` (65 min w runie 53102623723), a pomiar rundy 1 nie objął wszystkich workflow.

Najwolniejszy job na gałęzi rust-port-wip/civ3-claude-20261220: „Typecheck i harness:mapa-duza" (workflow frontend-v2.yml), run 53102623804: 1014 s wall. Rozbicie na kroki (s):

| krok | s |
|---|---|
| Harnesy repin (ui2c, ui3b, ui3c, ui3d; Chromium), sekwencyjnie | 307 |
| Testy frontend-v2 (node --test, wszystkie *.test.mjs) | 228 |
| Mutacje harnessu i18n | 92 |
| Harness nowej gry (newgame, Chromium) | 96 |
| K-series harnesses B (jsdom) | 42 |
| Fetch web pin objects | 64 |
| Generatory danych testow gpu3d | 30 |
| Instalacja Playwright | 21 |
| pozostałe kroki (łącznie) | ~34 |

Inne joby z tego samego przebiegu są krótsze (najdłuższy kolejny: „civ-client tests", 507 s).

## K2: zmiana i dowody, że nic nie zniknęło

- Zmiana: cztery harnessy repin uruchamiane w tle (`&`), PID każdego zapisany w `declare -A repin_pid`, potem `wait` po każdym; krok kończy się kodem 1, jeśli którykolwiek harness się nie powiódł (komunikat `::error::<harness> exited with code N`). Limit czasu kroku 12 min i limit joba 25 min bez zmian.
- Polecenia testowe: te same cztery polecenia, te same argumenty (`--web-dir`, `--playwright`, `--png-dir "$RUNNER_TEMP/repin-pix/$h"`, `--pix-report-only "$pix_reason"`), ten sam pin `repin-ui3-9b019a7d`, ten sam `run-logged.sh` z tą samą nazwą logu. Progi, pokrycie (DOM, VEC, ERR, COVER) i bramka PNG (report-only) bez zmian.
- Izolacja harnessów sprawdzona w kodzie: każdy ma własny katalog `mkdtemp` (TMP), serwer na porcie efemerycznym (`listen(0, '127.0.0.1')`), osobny `--png-dir`; wspólny jest tylko read-only eksport pinu. Brak stałych ścieżek zapisu.
- Grupy concurrency, logi (`test-logs`), artefakty PNG, strażniki (`check-web-pins-ci`, `check-frontend-ci-paths`) — bez zmian; żaden strażnik nie zależy od sekwencyjnego kształtu pętli (`check-dom-harness-ci` rozpoznaje pętlę `for h in ...` i nadal widzi 61 plików osiągalnych z CI).
- Sprawdzenie lokalne (ta sama maszyna, 4 rdzenie, obciążenie innych tematów ~5–7):

| wariant | real s | user s | sys s | wynik |
|---|---|---|---|---|
| sekwencyjnie (PRZED) | 317.5 | 50.3 | 10.6 | rc 0 ×4 |
| równolegle (PO) | 170.2 | 46.7 | 7.4 | rc 0 ×4 |

  Podsumowania harnessów (linie `run-repin-*:` z wektorami, PNG i sha256) identyczne w obu wariantach (4/4 SAME). Jeden przebieg każdego wariantu — szum obciążenia nie jest wyeliminowany.
- Dodatkowa weryfikacja składni kroku: wyciągnięty blok `run` z workflow przeszedł `shellcheck` bez nowych uwag (jedyne uwagi SC2030/SC2031 dotyczą istniejącej linii `pin_sha`, nie zmienionej). Mini-test konstrukcji `&`/`wait`/`declare -A` zwraca 1 i komunikat, gdy jeden harness pada.

## K2 — PO w CI: NIE ZMIERZONO

Dispatch zakazuje uruchamiania CI, więc czas joba po zmianie nie jest zmierzony na runnerze. Oczekiwane skrócenie kroku: ~140 s na maszynie dev (317 → 170 s); na ubuntu-latest (2 vCPU) zysk może być mniejszy, bo CPU użytkownika (~47–50 s w sumie) rozkłada się na mniej rdzeni. Przy czasie joba ~1014 s oznacza to zysk rzędu 10–15% na runnerze. Pomiar PO należy wykonać z logu pierwszego przebiegu CI (krok „Harnesy repin"); wtedy też można skorygować limity 12 min / 25 min (komentarz w workflow to mówi).

## K2 — koszt wariantów nieprzyjętych (nie zrobione)

- Rozbicie joba na dwa równoległe joby (jsdom: fetch pinów, testy, mutacje, K-series, bramki ~500 s; Chromium: Playwright, tile-yield, gpu3d, mapa, newgame, repin ~470 s). Szacunek wall joba: ~550 s zamiast 1014 s. Koszt: nowa nazwa joba we `web-pins.tsv` (kolumna `jobs`), `check-web-pins-ci --job`, osobny probe i ostatni krok `check-frontend-ci-paths` dla każdego joba, `ci-persist-credentials.mjs` (file frontend-v2.yml), mapa `bramki-przed-push` i testy, które czytają ten plik. Zmiana wielofilowa, niezweryfikowalna bez CI — zostawiona jako osobna decyzja.
- Równoległość testów Chromium innych kroków (newgame, mapa) — niesprawdzona; wymaga analizy stanu współdzielonego, bez tego nie zmieniano.
- Testy frontend-v2 (228 s, node --test) i mutacje i18n (92 s) — bez zmian: skrócenie wymagałoby zmiany liczby/kolejności plików testowych lub rezygnacji z części mutacji (odpada, K2).

## K3: bramki

- actionlint `.github/workflows/frontend-v2.yml`: rc 0.
- `node tools/check-dom-harness-ci.mjs` (frontend-v2/tools): ok; 61 harnessów osiągalnych z CI, 20 wpisów poza CI z powodem.
- `node --test` (tools/check-dom-harness-ci.test.mjs, check-frontend-ci-paths.test.mjs, tools/ci-logi.test.mjs, tools/check-web-pins-ci.test.mjs, tools/ci-persist-credentials.test.mjs): 80/80.
- `node --test tools/*.test.mjs`: 802/802.
- `node --test src-tauri/frontend-v2/tools/*.test.mjs`: 233 pass, 0 fail (po `npm ci` w src-tauri/frontend-v2 własnego worktree; pierwszy przebieg bez node_modules dał 21 błędów ERR_MODULE_NOT_FOUND — środowiskowe, nie z tej zmiany).
- Bramka języka `tools/i18n/check-new-code-en.mjs --base 6ffc27538e`: 0 trafień; w diffie 0 liter polskich.
- `git diff --check`: czysto.
- Cargo: nie uruchamiano (zmiana tylko w YAML i dokumencie); katalog CARGO_TARGET_DIR nie powstał.
- Nie uruchamiano natywnej aplikacji Tauri. gra/ nietknięta. Żadnych `git add -A`.

## Pomiary lokalne — pliki pomocnicze

Skrypt porównawczy i logi: `/tmp/claude-0/s/978716030049/scratchpad/njob-bench/bench.sh`, wyniki: `.../njob-bench/run-seq1/`, `.../njob-bench/run-par1/`.

## BLOKADY

- Brak pomiaru PO na runnerze CI (zakaz uruchamiania CI w dispatchu).
- Pozostałe wolne kroki (Testy frontend-v2 228 s, Harness nowej gry 96 s, Mutacje i18n 92 s) nieruszone — patrz koszt wariantów.

## RUNDY

1/10. Bez FAIL, bez DECISION_REQUIRED.

## NASTĘPNY KROK

Evaluator: weryfikacja diffu `.github/workflows/frontend-v2.yml` (pętla `&`/`wait`, brak zmian w poleceniach) i powtórzenie bramek K3. Po Final Control integracja orkiestratora. Po pierwszym przebiegu CI na gałęzi tematu — odczyt czasu kroku „Harnesy repin" i korekta limitów czasu.

DEPLOY/PUSH: NIE WYKONANO
