# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: Jedno polecenie `node tools/bramki-przed-push.mjs --base <ref>`, które z listy zmienionych plików (także niezacommitowanych i nowych) wybiera szybkie bramki, uruchamia je i mówi wprost, co przeszło, co padło, co nie zostało sprawdzone i co nie zostało uruchomione. Dowodem doboru jest wynik `--plan`, nie opis.

## ZMIANY / COMMIT

Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-bramki-push`, gałąź `claude-wip/d5-bramki-push`, baza `73626cdcf`, dispatch `f9a81a80a`. Commit: patrz pole `commit` w wyniku (pełny SHA końcowego commita na tej gałęzi). Nie pushowano.

Allowlista (tylko te pliki, `git add` konkretnych ścieżek, bez `git add -A`):
- `tools/bramki-przed-push.mjs` (nowy): selektor i runner bramek. Plan z powodami (plik i reguła/crate), tryby `--plan`, `--pelne`, `--base`, `--cel-cargo`.
- `tools/bramki-przed-push.map.json` (nowy): jedna mapa danych: bramki (szybka/długa, polecenia, narzędzia, katalog), reguły plik→bramki, mapa crate'ów, mapa workflow (lokalne bramki albo `tylkoCI` z powodem), `pozaCrate`.
- `tools/bramki-przed-push.test.mjs` (nowy): 25 testów: funkcje (glob, Cargo, graf, plan, podsumowanie, argumenty), mechanizm uruchamiania i sprzątania Cargo, zgodność mapy z realnymi workflow i Cargo.toml (K2, K3, K4) oraz dwa testy CLI.
- `.github/workflows/code-language.yml`: jeden krok `node --test tools/bramki-przed-push.test.mjs` (po istniejącym kroku self-testu lintu; workflow ma już wyzwalacze `tools/**` i `.github/**`).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/10-operator-r1.md` (ten raport).

Bez zmian: kod bramek, `gra/`, DZIALY.md, rejestr, inne workflow.

Jak działa wybór bramek (K1–K4):
- Zmienione pliki: `git diff --name-only -z <merge-base(HEAD, ref)>` (stan roboczy: staged i unstaged) plus `git ls-files --others --exclude-standard`. Domyślna baza: `merge-base(HEAD, origin/rust-port-wip/civ3-claude-20261220)`.
- Reguły plik→bramki (`reguly`), np. `src-tauri/src/lib.rs` → `bridge-contract-engine` (K3; test `include_str!` tego pliku w `rust-port/engine/tests/bridge_contract.rs`).
- Graf crate'ów: czytany z `path = "..."` w Cargo.toml (`[dependencies]`, `[dev-dependencies]`, `[build-dependencies]`, tabele `[dependencies.NAZWA]`), nie z ręcznej listy. Zmiana crate'a wybiera jego bramki oraz bramki wszystkich crate'ów zależnych przechodnio (K4). Dla `rust-port/engine/src/bridge.rs` plan dobiera m.in. `client-clippy` i `src-tauri-clippy` (client i src-tauri zależą od engine), zgodnie z Cargo.toml; `renderer-clippy` pojawia się dopiero przy zmianach w view-model.
- Bramki szybkie domyślnie: `bramki-testy`, `git-diff-check`, `i18n-kod-en`, `i18n-kod-en-testy`, `actionlint` (wymaga actionlint i shellcheck), `cargo-locked`, `cargo-lock-wersje`, `rust-lint-coverage`, `bridge-contract-engine`, `frontend-v2-typecheck` (wymaga node_modules). Długie (`szybka: false`, domyślnie NIE URUCHOMIONO, `--pelne` je uruchamia): clippy/fmt crate'ów, `engine-testy` (cały zestaw testów silnika, w tym parity_suite), `renderer-testy`, `i18n-testy`, `bridge-contract-cjs` (probe Tauri, ok. 20 min).
- Każdy workflow z `.github/workflows` ma wpis: `lokalne` (bramki) i/lub `tylkoCI` z powodem (K2).
- Wykonanie: brak narzędzia lub wejścia → `NIE SPRAWDZONO` z nazwą (nie zielone). Czerwona bramka → exit 1, pozostałe biegną dalej. Cargo: `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, prywatny `CARGO_TARGET_DIR` (tymczasowy w `os.tmpdir()`, usuwany na końcu tylko gdy skrypt go utworzył; `--cel-cargo <dir>` zachowuje katalog).
- Kody wyjścia: 0 wszystkie uruchomione bramki zielone; 1 co najmniej jedna czerwona; 2 co najmniej jedna nie sprawdzona (albo błąd użycia/git).
- Podsumowanie nigdy nie pisze „wszystko zielone”, gdy coś nie zostało sprawdzone albo uruchomione (K5). Test to sprawdza.
- Wiadomości dla ludzi po polsku (bez znaków diakrytycznych, żeby nowy kod przeszedł `i18n-kod-en`); kod i komentarze po angielsku.

## TESTY

Przed zmianami (pomiar PRZED, `cargo test --locked --test bridge_contract` w `rust-port/engine`, prywatny CARGO_TARGET_DIR, zimny build, 4 rdzenie, obciążenie 1 min ok. 3):
- `6f5b3c098` (rodzic scalenia D2-8): rc=0, zielony. real 179,93 s, user 378,34 s, sys 10,76 s.
- `7369a34ba` (scalenie D2-8 BITWA-F): rc=101, CZERWONY. Test `tauri_shell_wires_the_same_command_and_event_contract` (tests/bridge_contract.rs:1623): „only engine_command dispatches to the engine”. 56 passed, 1 failed. real 201,95 s, user 387,33 s, sys 10,47 s.
- To jest defekt, którego ma złapać bramka przed pushem (K3).

Po zmianach:
- `node --test tools/bramki-przed-push.test.mjs`: 25/25 zielone (przed zapisem test cleanup został dodany i przeszedł).
- `actionlint -no-color .github/workflows/*.yml`: czysto (actionlint 1.7.12, shellcheck 0.9.0 obecne).
- `git diff --check`: czysto.
- `node tools/i18n/check-new-code-en.mjs --mode warn --base <baza>` (i pełny przebieg po commicie): 0 trafień w dodanych liniach.
- `node tools/bramki-przed-push.mjs --plan --base HEAD`: exit 0, plan drukowany, nic nie uruchomiono.

Pomiar PO (narzędzie uruchomione z worktree tematu na trzech zakresach historii wip; każdy zakres w tymczasowym worktree wskazanym przez `git worktree add --detach`, potem usunięty; rdzenie 4, obciążenie ok. 1,5–3,3):

| Zakres (head / baza) | Wybrane szybkie bramki | Wynik | Czas (real / user) | exit |
|---|---|---|---|---|
| R1: `7369a34ba` / `6f5b3c098` (D2-8 BITWA-F, dotyka `src-tauri/src/lib.rs`) | git-diff-check ZIELONA; i18n-kod-en ZIELONA; bridge-contract-engine CZERWONA; frontend-v2-typecheck NIE SPRAWDZONO (brak node_modules) | czerwona bridge | 171 s wall; bridge 169,5 s / 380,4 s | 1 |
| R2: `d4df7c63b` / `e03524244` (tylko ZADANIA-DZIALOW.md) | git-diff-check ZIELONA | zielona | 2 s wall | 0 |
| R3: `4ef41dfb5` / `992fa0757` (D3-26 PANEL-MIASTA-DTO; dotyka `rust-port/engine/src` i `tests/bridge_contract.rs`) | git-diff-check, i18n-kod-en, bridge-contract-engine ZIELONE; frontend-v2-typecheck NIE SPRAWDZONO | niepełna (brak node_modules) | 178 s wall; bridge 177,4 s / 378,1 s | 2 |

Dla R3 plan wybrał przez graf Cargo także długie: engine-clippy, engine-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy (powody: „crate client zależy od engine”, „crate renderer zależy od view-model”, „crate src-tauri zależy od engine”). W raporcie wyniku są jako NIE URUCHOMIONO. Zgodne z K4/K5.

Uwaga do pomiaru: pierwszy przebieg pomiaru PO miał błąd w sprzątaniu (`ReferenceError` w bloku `finally`, usunięty) i zostawił 2 katalogi tymczasowe w `/tmp` (usunięte ręcznie, rozpoznane po czasie utworzenia z tego przebiegu). Dodano `cargoTargetProvider` z testem sprzątania; przebieg powtórzony w całości. Wyniki w tabeli pochodzą z przebiegu po poprawce; w `/tmp` nie zostały żadne `bramki-cargo-*`.

### K7 po Obronie r2 (finalne narzedzie; zastepuje tabele powyzej)

Tabela powyzej mierzona byla poprzednia mapa (commit 435892878). Ponizej: plan i czas tymi samymi trzema zakresami, narzedziem z commita tematu po Obronie r2 (`node tools/bramki-przed-push.mjs --base <baza>`, uruchomione z katalogu historycznego worktree `git worktree add --detach`, bez kopiowania plikow do zakresu, wiec `git diff` zakresu jest czysty). Cargo: `--cel-cargo` w katalogu zimnym, usuwanym po kazdym zakresie. Maszyna: 4 rdzenie, wspoldzielona z innymi tematami, obciazenie 1 min 2,98-5,72.

| Zakres (head / baza) | Plan: szybkie bramki | Plan: dlugie (NIE URUCHOMIONO) | Plan: tylko CI (NIE URUCHOMIONO) | Wynik | Czas real / user (s) | exit |
|---|---|---|---|---|---|---|
| R1: `7369a34ba` / `6f5b3c098` (D2-8 BITWA-F, dotyka `src-tauri/src/lib.rs`) | git-diff-check ZIELONA 0,8; i18n-kod-en ZIELONA 0,1; bridge-contract-engine CZERWONA 259,0 / 509,6; frontend-v2-typecheck NIE SPRAWDZONO (brak node_modules) | bridge-contract-cjs, src-tauri-clippy | frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, tauri-windows-check.yml | CZERWONA (bridge_contract) | 260,9 wall (cala komenda) | 1 |
| R2: `d4df7c63b` / `e03524244` (tylko ZADANIA-DZIALOW.md) | git-diff-check ZIELONA 0,2 | - | - | ZIELONA | 0,6 wall | 0 |
| R3: `4ef41dfb5` / `992fa0757` (D3-26, dotyka `rust-port/engine/src`) | git-diff-check ZIELONA 0,6; i18n-kod-en ZIELONA 0,1; bridge-contract-engine ZIELONA 193,7 / 427,7; engine-inputs-clippy ZIELONA 44,9 / 48,5 (nowa bramka); frontend-v2-typecheck NIE SPRAWDZONO | bridge-contract-cjs, engine-clippy, engine-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy | frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, tauri-windows-check.yml | NIEPELNY (frontend-v2-typecheck nie sprawdzono) | 240,2 wall; user 477,7 | 2 |

Uwagi: engine-inputs-clippy zmierzone na zimnym katalogu (fmt + clippy, 44,9 s real) - dlatego jest szybka. Zakres R1 jest czerwony na tym samym tescie, ktory w R3 jest zielony: to jest dokladnie defekt z tematu (K3). Plany pelne: `/tmp/claude-0/s/978716030049/scratchpad/k7r2-R1-plan.txt`, `k7r2-R2-plan.txt`, `k7r2-R3-plan.txt`; wyniki: `k7r2-R1-run.txt`, `k7r2-R2-run.txt`, `k7r2-R3-run.txt`.

## K1–K9

- K1 OK: `--base` (domyślnie merge-base z origin/rust-port-wip/civ3-claude-20261220), pliki z `git diff --name-only` i nowe pliki, plan z bramką, powodem, poleceniem i katalogiem; `--plan` nic nie uruchamia.
- K2 OK: mapa workflow pokrywa wszystkie 11 plików `.github/workflows`; test `map: every path of every workflow selects at least one gate` sprawdza każdą ścieżkę `paths` (próbka z globa); test zgodności wykrywa workflow bez wpisu.
- K3 OK: `src-tauri/src/lib.rs` → `bridge-contract-engine` (test `K3:` i pomiar R1).
- K4 OK: graf z Cargo.toml; test `K4:` oraz plan R3.
- K5 OK: długie bramki w planie jako NIE URUCHOMIONO, `--pelne` je uruchamia; podsumowanie bez „wszystko zielone” przy pominięciach.
- K6 OK: exit 1 przy czerwonej bramce, pozostałe biegną; brak narzędzia / wejścia = NIE SPRAWDZONO z nazwą; prywatny CARGO_TARGET_DIR, sprzątany tylko gdy utworzony przez skrypt.
- K7 OK: trzy zakresy (R1 z D2-8 7369a34ba, R2, R3) z planem i czasem; pomiar PRZED i PO powyżej.
- K8 OK: `node --test` w istniejącym workflow `code-language.yml`; bez nowych zależności npm; opis użycia na początku `tools/bramki-przed-push.mjs`.
- K9: przebieg CI po pushu prowadzi dział. NIE WYKONANO (nie uruchamiano rerunów, nie pushowano).

## BLOKADY / OGRANICZENIA

- `frontend-v2-typecheck` NIE SPRAWDZONO we wszystkich trzech zakresach: brak `src-tauri/frontend-v2/node_modules`. Nie wykonano `npm ci` (nie było potrzeby do dowodu K1–K9). Bramka zgłasza to jawnie i nie daje zielonego wyniku.
- Bramki długie (clippy, `engine-testy`, `bridge-contract-cjs` z probe Tauri) nie były uruchamiane w pomiarach; mają czasy z mapy/CI, nie z pomiaru.
- `i18n-kod-en` sprawdza zacommitowane linie do HEAD (tak jak CI), nie niezacommitowane. Pozostaje to ograniczeniem opisanym w `opis` bramki.
- Dopasowanie `paths` workflow jest heurystyczne (próbka z globa): wystarcza do wykrycia pustej ścieżki, nie do dowodu pełnej zgodności glob-semantyki GitHub.
- Katalog `CARGO_TARGET_DIR` tematu jest w `/tmp/claude-0/s/978716030049/scratchpad/` (nie w `wt-bramki-push/.target`), żeby nie pojawił się jako niezignorowany wpis w `git status`. Odchylenie od dispatchu w lokalizacji, nie w zasadzie izolacji.
- Poza tematem, zaobserwowane: w `git worktree list` zniknęły worktree `wt-cudzyslowy`, `wt-nazwy-z-kodu` i `fc-ORT-CI-ZBIORCZY-20261224-r1`, a `wt-raport-ci` ma inny HEAD. Nie są to skutki działań tego tematu (usuwałem wyłącznie własne `wt-m-*` i `wt-po-*`).
- Nie mierzono stanu wip na `73626cdcf` (baza tematu) bramką bridge; wynik dotyczy zakresów R1–R3.

## NASTĘPNY KROK

Evaluator (11-evaluator-r1.md): weryfikacja K1–K9 na commicie tematu, zwłaszcza: test zgodności mapy (K2) i zapis `--plan` dla R1–R3; ponowne uruchomienie `node --test tools/bramki-przed-push.test.mjs`. Ewentualna poprawka po FAIL: ten sam TEMAT i gałąź.

RUNDY: 1/5

DEPLOY/PUSH: NIE WYKONANO
