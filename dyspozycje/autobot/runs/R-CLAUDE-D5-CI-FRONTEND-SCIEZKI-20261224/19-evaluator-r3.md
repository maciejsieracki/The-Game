# 19-evaluator-r3 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku czytanego przez kroki frontend-v2.yml uruchamia ten workflow, a test pilnuje tego na przyszłość (ocena commita 923b262f23123d8b6a303abc6d334e797825e249, runda 3).
ZMIANY/COMMIT: ocena bez zmian w kodzie i bez commita. Oceniany commit 923b262f2 (gałąź claude-wip/d5-frontend-sciezki), baza 290eb9f81. Diff: 15 plików, +5079/−23: `.github/workflows/frontend-v2.yml`, `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.test.mjs`, `src-tauri/frontend-v2/tools/check-frontend-ci-paths{.mjs,.test.mjs,.exceptions.json,.probe.mjs,.probe-hooks.mjs}`, raporty w `runs/`. Allowlista zachowana poza jednym odstępstwem (patrz BLOKADY, pkt 2). `gra/` bez zmian; pozostałe workflow bez zmian. Worktree oceny (`eval-RONTEND-SCIEZKI-20261224-r3`) usunięty; `.target` nie powstał (bez cargo).

## Wynik po kryteriach dispatchu (pomiar własny, świeży worktree)

- F1: PASS. `paths` push i pull_request identyczne (27 unikalnych globów, liczenie per `^      - "`). Katalog `src-tauri/src/gpu3d/testdata/**` w całości. Odczyty z probe'a (test step, 153 istniejące pliki poza frontend-v2) są w całości pokryte: 0 niepokrytych. Liczba uruchomień na 100 commitach first-parent od 711e49bd: stare paths 23/100, finalne 37/100 (delta +14) — zweryfikowane niezależnie. Cała delta pochodzi z 12 globów `.github/workflows/*.yml` (wszystkie 12 plików z katalogu; czyta je `tools/check-dom-harness-ci.mjs:139-142`, readdirSync po wszystkich `*.yml`). `gra/**` i `cargo-locked-check.mjs` dokładają 0.
- F2: PASS. Skaner: `files scanned: 452; reads outside frontend-v2: 153; unresolved calls (with exceptions): 565` → ok. Zero odczytów = błąd (check-frontend-ci-paths.mjs:746). Własny przypadek poza fixturami: `path.join(import.meta.dirname, '../../../rust-port/Cargo.toml')` → czerwień „path not resolved” (fail-closed); `path.join(ROOT, 'README.md')` i `new URL('../../../README.md', import.meta.url)` wykryte jako odczyty.
- F3: PASS. Mutacje na kopii workflow, cofnięte przez `cp`/`cmp`:
  - M1: usunięcie `src-tauri/src/gpu3d/testdata/**` z obu list → skaner czerwony (49 naruszeń), test strażnika 2 czerwone.
  - M2: nowy test w `src/` czytający `README.md` (spoza paths) → skaner czerwony (`violations: 1`) i dynamiczny `--dynamic` czerwony (`not covered by paths: 1`).
  - M3: usunięcie `locales/**` tylko z `push` → test strażnika 3 czerwone (push ≠ pull_request).
- F4: PASS. Strażnik i jego wyjątki są w `src-tauri/frontend-v2/**` (wchodzi w paths). Test działa w kroku „Testy frontend-v2” (`find src tools`), bez dodatkowych pobrań; test strażnika przeszedł 49/49 także przed `npm ci`.
- F5: PASS. `tools/bramki-przed-push.test.mjs` 46/46 (w katalogu głównym). Reguła mapy dla `frontend-v2.yml` ma 27 wzorców = 27 wpisów paths (zbiory równe). Bramka `frontend-ci-sciezki-testy` w `lokalne` i wybierana dla workflow i każdej ścieżki.
- F6: NIE WYKONANO (po pushu przez dział). Nie jest powodem DECISION_REQUIRED.

Bramki (własny worktree, finalny commit):
- `node --test` pełnego kroku „Testy” (find src tools, *.test.mjs): tests 702, pass 701, fail 0, skipped 1 (zgodnie z operatorem). Z probe'em (NODE_OPTIONS) ten sam wynik.
- `node tools/check-frontend-ci-paths.mjs --dynamic <log testów>`: 153 odczyty, 0 niepokrytych → ok.
- `node --test tools/check-frontend-ci-paths.test.mjs`: 49/49.
- `actionlint -no-color .github/workflows/*.yml`: exit 0.
- `node tools/cargo-locked-check.mjs`: naruszeń 0 (workflow=12, komend-cargo=49, Cargo.lock=8).
- `git diff --check 290eb9f81 HEAD`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode warn --base 290eb9f81`: 0 trafień.
- `npm run typecheck`: exit 0. `npm run check`: exit 0.
- Dodatkowo: probe na kroku testów + 5 innych kroków (`npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`, `typecheck`): 160 odczytów spoza frontend-v2 (katalogi rozwinięte), 0 niepokrytych.

## Ustalenia do naprawy

1. (ważne w zakresie tematu, mała skala) Wpis `tools/cargo-locked-check.mjs` nie jest odczytywany przez żaden krok i nie jest w pomiarze. Wpisy: `.github/workflows/frontend-v2.yml:15` (pull_request) i `:44` (push), `tools/bramki-przed-push.map.json:274` (wzorce reguły frontend-v2.yml). Pomiar: skaner 0 odczytów, probe 0, operator strace 0; jedyne wystąpienia to stringi w fixturach `src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs:492-493, 508, 561, 618, 687-688`. Dispatch wymaga, by lista paths pochodziła z pomiaru. Oczekiwana poprawka: usunąć te trzy wpisy; zostawić fixtury; zaktualizować komentarz `frontend-v2.yml` linie 3-4 („every file ... that a step ... reads”), by nie obiecywał więcej niż zmierzono. Wpływ na uruchomienia: 0 (37/100 z wpisem i bez niego — sprawdzone). Po poprawce: `node --test tools/check-frontend-ci-paths.test.mjs` 49/49 i `node --test tools/bramki-przed-push.test.mjs` 46/46 muszą pozostać zielone.
2. (nit, opcjonalnie) Log probe'a ma ok. 94 MB na pełny krok testów (jeden wpis na każde wywołanie fs, bez deduplikacji). Narzut czasu zmierzony jednorazowo, na tej maszynie (4 rdzenie, inne tematy działały równolegle, bez izolacji): test step bez probe 1m31s real / 2m04s user; z probe 1m51s real / 2m31s user (ok. +22%). Oczekiwana poprawka (nieobowiązkowa): deduplikacja ścieżek w procesie (Set) zamiast appendFileSync przy każdym wywołaniu.

## BLOKADY

1. Brak. Nie odtwarzano wyłącznie harnessów Playwright/Chromium (`harness:mapa-duza`, `harness:newgame`) — poza bramkami dispatchu i bez przeglądarki; ich odczyty są pokryte statycznie (skaner traktuje skrypty `run:` jako korzenie).
2. Odstępstwo od allowlisty (zgłoszone przez operatora; do akceptacji przez FC): `env` (`CI_PATHS_PROBE_LOG`, `NODE_OPTIONS`) dodano do istniejącego kroku „Testy frontend-v2” (`frontend-v2.yml:121-126`). Dispatch dopuszczał tylko `paths` i krok uruchamiający nowy test. Zmiana jest konieczna do pomiaru w CI (NODE_OPTIONS musi być w kroku, który uruchamia `node --test`); ocena: uzasadnione, wymaga jawnego wpisu w allowliście przez FC.
3. Luki pomiaru dynamicznego (notatka, nie wada commita): probe obejmuje tylko krok testów; reguły dla pozostałych kroków są statyczne (zweryfikowane dodatkowo jak wyżej). Probe nie widzi `fs/promises` ani asynchronicznego `readFile` — w testach frontendu obecnie nie występują (grep pusty). Wyjątki w `src-tauri/frontend-v2/tools/check-frontend-ci-paths.exceptions.json`: 443 wpisy w 80 plikach, cele `none` (45), `tmp` (60), `pin` (73) nie są sprawdzane dynamicznie — dopasowanie jest po tekście wywołania. Każdy wpis ma powód ≥40 znaków (zweryfikowano programowo); wyjątki bez powodu i wyjątki zbędne są czerwone.
4. Komentarz w `.github/workflows/frontend-v2.yml` mówi „same set the static scan counts” dla kontroli dynamicznej; liczby zgadzają się (153/153), zbiorów nie porównywałem element po elemencie.
5. Trailer commita: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast `Claude <noreply@anthropic.com>` z dispatchu — zgodne z atrybucją sesji; nie jest wadą.

## RUNDY

3/5 (ewaluacja r3). Brak LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Obrona r3: usunąć wpis `tools/cargo-locked-check.mjs` (pkt 1), dopisać odstępstwo z pkt BLOKADY 2 do allowlisty, ewentualnie pkt 2. Potem Final Control r3 (ta sama gałąź, ten sam ID). Integracja i ewentualny push CI tylko po READY_FOR_DEPLOY i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
