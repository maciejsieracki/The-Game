# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: Ocenić commit 435892878c6938831c33d133e5a5ccbe781da0e8 (gałąź claude-wip/d5-bramki-push) względem kryteriów K1–K9 z dispatchu, allowlisty i raportu Operatora; kryteria i tezy raportu zmierzone we własnym świeżym worktree.

## ZMIANY / COMMIT

Oceniany commit: 435892878c6938831c33d133e5a5ccbe781da0e8 (dispatch f9a81a80a, baza 73626cdcf). Diff względem bazy: 6 plików, +1327 linii, wszystkie w allowliście:
- `tools/bramki-przed-push.mjs` (nowy, 536 linii) — selektor i runner.
- `tools/bramki-przed-push.map.json` (nowy, 299 linii) — jedna mapa danych.
- `tools/bramki-przed-push.test.mjs` (nowy, 359 linii) — 25 testów.
- `.github/workflows/code-language.yml` — jeden krok `node --test tools/bramki-przed-push.test.mjs` (+5 linii).
- `runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/00-dispatch.md` i `10-operator-r1.md` (raporty tematu).

Brak zmian w `gra/`, DZIALY.md, rejestrze, innych workflow i pozostałych bramkach. Evaluator niczego nie zmienił w kodzie i nie scommitował. Ten plik leży jako niezacommitowany wpis w worktree tematu.

## TESTY (pomiary Evaluatora, worktree `eval-AMKI-PRZED-PUSH-20261224-r1` na 435892878, usunięty)

- `node --test tools/bramki-przed-push.test.mjs`: 25/25 zielone.
- `git diff --check 73626cdcf HEAD`: rc=0.
- `actionlint -no-color .github/workflows/*.yml`: rc=0 (11 workflow).
- `node tools/i18n/check-new-code-en.mjs --mode warn --base 73626cdcf`: 0 trafień; `node --test tools/i18n/check-new-code-en.test.mjs`: 60/60.
- `cargo-locked-check` (test 18/18, skrypt naruszeń=0), `cargo-lock-wersje` (test 9/9, rozjazdów=0), `rust-lint-coverage` (test 13/13, pokryte=7, wyjątki=1, brak=0): wszystkie rc=0.
- Plan `--plan` na zakresach historii wip (worktree na HEAD zakresu, narzędzie z commita kandydata):
  - R1 `7369a34ba` / baza `6f5b3c098`: 18 plików; szybkie: git-diff-check, i18n-kod-en, bridge-contract-engine (powód: `src-tauri/src/lib.rs`), frontend-v2-typecheck; długie: src-tauri-clippy NIE URUCHOMIONO. Zgodne z tabelą Operatora.
  - R2 `d4df7c63b` / baza `e03524244`: 1 plik (ZADANIA-DZIALOW.md); tylko git-diff-check. Zgodne z tabelą Operatora.
  - R3 `4ef41dfb5` / baza `992fa0757`: 28 plików; szybkie: git-diff-check, i18n-kod-en, bridge-contract-engine, frontend-v2-typecheck; długie: engine-clippy, engine-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy. Zgodne z tabelą Operatora.
- Uruchomienie realne (`node tools/bramki-przed-push.mjs --base <baza> --cel-cargo <katalog>`, zimny build, 4 rdzenie, obciążenie 0,5–2,9):
  - R1: git-diff-check ZIELONA; i18n-kod-en ZIELONA; bridge-contract-engine CZERWONA, real 179,3 s, user 371,9 s, sys 10,5 s, kod 101 (kompilacja 2m25s, sam test 33,97 s), panika `tests/bridge_contract.rs:1623` („only engine_command dispatches to the engine”); frontend-v2-typecheck NIE SPRAWDZONO (brak node_modules); wynik CZERWONA, exit 1. Zgodne z pomiarem Operatora (rc=101, 56 passed / 1 failed).
  - R3: git-diff-check, i18n-kod-en, bridge-contract-engine ZIELONE (bridge uruchomiony we wspólnym katalogu docelowym z R1, czasu nie odnotowano); frontend-v2-typecheck NIE SPRAWDZONO; WYNIK NIEPELNY, exit 2. Zgodne z tabelą Operatora.
- Sprzątanie: użyty `--cel-cargo` zachowuje katalog, więc usunięto go ręcznie; testy sprzątania tymczasowego katalogu Cargo przechodzą.

## OCENA KRYTERIÓW K1–K9

- K1 — SPEŁNIONE. Domyślna baza = merge-base z origin/rust-port-wip/civ3-claude-20261220 (potwierdzone w planie). Zmiany niezacommitowane i nowe pliki wchodzą do planu (probe: zmodyfikowany `src-tauri/src/lib.rs` i nowy `rust-port/i18n/src/zz_probe.rs` — oba w planie, probe cofnięty). `--plan` nic nie uruchamia.
- K2 — SPEŁNIONE z uwagą (pozycja 4). 11 workflow = 11 wpisów w mapie; każda ścieżka `paths` wybiera bramkę (test); workflow bez wpisu czerwieni test.
- K3 — SPEŁNIONE. Zmiana `src-tauri/src/lib.rs` wybiera `bridge-contract-engine`; realny przebieg R1 czerwony zgodnie z oczekiwaniem.
- K4 — SPEŁNIONE. Graf z Cargo.toml: engine → client, src-tauri (i pośrednio przez client); view-model → engine, client, renderer, src-tauri. Plan dla `rust-port/engine/src/bridge.rs` = client-clippy, src-tauri-clippy (+ własne bramki engine). Patrz pozycja 3 (błędne zdanie w raporcie).
- K5 — SPEŁNIONE co do długich bramek (NIE URUCHOMIONO, `--pelne` je uruchamia, podsumowanie nie pisze „wszystko zielone” przy pominięciach). Luka: patrz pozycja 1 (crate bez bramki kodowej nie jest zgłaszany).
- K6 — NIESPEŁNIONE w jednym przypadku (pozycja 2): narzędzie nie zadeklarowane w `narzedzia` daje CZERWONĄ zamiast NIE SPRAWDZONO. Pozostałe elementy spełnione: exit 1 przy czerwonej bramce, pozostałe biegną dalej; brak zadeklarowanego narzędzia = NIE SPRAWDZONO z nazwą; prywatny `CARGO_TARGET_DIR` z `CARGO_INCREMENTAL=0` i wyłączonym debug; tymczasowy katalog usuwany tylko, gdy skrypt go utworzył.
- K7 — SPEŁNIONE. Trzy zakresy (R1 z D2-8 `7369a34ba`, R2, R3) z planem i czasem; liczby zgodne z pomiarem Evaluatora (R1 bridge: real 179 s). Uwaga: czas bramki cargo to głównie zimny build (ok. 2,5 min); sam test trwa ok. 34 s. Dispatch zakłada „test trwa poniżej minuty” — to dotyczy testu, nie bramki z zimnym buildem; raport Operatora to rozdziela poprawnie.
- K8 — SPEŁNIONE. `node --test` w istniejącym kroku `code-language.yml`, bez nowych zależności npm; opis użycia na początku pliku.
- K9 — NIE DOTYCZY (CI po pushu prowadzi dział; NIE WYKONANO).

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Plany i realne wyniki Evaluatora zgadzają się z tabelami Operatora dla R1–R3 i dla bridge.rs (poza zdaniem z pozycji 3). Brak bramki kodowej dla pliku nie jest pokazywany (pozycja 1), więc plan może wyglądać na pełny, mimo że crate nie ma żadnej bramki Rust.

## BLOKADY

- `frontend-v2-typecheck`: NIE SPRAWDZONO we wszystkich zakresach (brak `src-tauri/frontend-v2/node_modules`). Evaluator nie wykonywał `npm ci` — zgodnie z dispatchem nie było to potrzebne do oceny kryteriów.
- Bramki długie (clippy, `engine-testy`, `bridge-contract-cjs`) nie były uruchamiane przez Evaluatora; tezy o nich opierają się na mapie i raporcie.
- Brak blokad infrastruktury poza powyższym.

## ZNALEZIONE DEFEKTY (do Obrony i poprawki Operatora, to samo ID i gałąź)

1. `tools/bramki-przed-push.mjs:230` (wyświetlenie: `:490–492`) — lista „Bez bramki (sprawdz recznie, jesli to kod)” jest zawsze pusta przy realnej mapie. Powód: reguła `**` → `git-diff-check` (`tools/bramki-przed-push.map.json:169–171`) dodaje powód dla każdego pliku, więc filtr `bezBramki` nigdy nie zwraca pliku. Skutek: plik w `rust-port/renderer/tools/web_compare/engine_inputs/` (crate z `bramki: []`, mapa `:246–249`) daje plan bez żadnej bramki Rust i bez ostrzeżenia; podsumowanie może brzmieć „wszystkie wybrane bramki zielone”. Test `tools/bramki-przed-push.test.mjs:159–163` używa pustej mapy `emptyMap`, więc tego nie łapie. Poprawka: przy wyliczaniu „bez bramki” ignorować powody z reguł ogólnych (`**`), a crate z pustą listą bramek i powodem wypisać w planie (pole `powod` z mapy jest dziś nieużyte). Dodać test na realnej mapie: `planGates(['rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs'], map, realGraph)` ma zgłosić plik jako bez bramki kodowej.
2. `tools/bramki-przed-push.mjs:364–370` i `:388–400`, `tools/bramki-przed-push.map.json:71–77` — narzędzie spoza `narzedzia` daje status CZERWONA. Zmierzone: `runGate({polecenia:[["bramki-no-such-tool-xyz","--version"]]})` → `status: CZERWONA, kod: 127`. Dla realnej mapy: `frontend-v2-typecheck` (`npm run typecheck`) nie ma `npm` w `narzedzia`, więc na maszynie bez npm plan kończy się exit 1 („nie pushować”) zamiast exit 2 (NIE SPRAWDZONO). Narusza K6. Poprawka: dodać `"narzedzia": ["npm"]` do `frontend-v2-typecheck` w mapie; w `runGate` traktować kod 127 (i `run.error` z ENOENT) jako `NIE SPRAWDZONO` z nazwą polecenia; dodać test w `tools/bramki-przed-push.test.mjs` (przykład: polecenie nieistniejącego programu → status NIE SPRAWDZONO, nie CZERWONA).
3. `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/10-operator-r1.md:24` — zdanie „Dla `rust-port/engine/src/bridge.rs` plan dobiera m.in. `client-clippy`, `src-tauri-clippy`, `renderer-clippy` (przez view-model)” jest nieprawdziwe. Zmierzone: plan dla `rust-port/engine/src/bridge.rs` = git-diff-check, i18n-kod-en, bridge-contract-engine, engine-clippy, engine-testy, client-clippy, src-tauri-clippy. `renderer-clippy` pojawia się dopiero dla zmian w view-model (renderer zależy od view-model, nie od engine). Narzędzie zachowuje się poprawnie; poprawka dotyczy tylko raportu: usunąć `renderer-clippy` z tego zdania.
4. `tools/bramki-przed-push.map.json:268–270` — wpis `code-language.yml` ma `lokalne: ["i18n-kod-en", "i18n-kod-en-testy"]`, a workflow po zmianie uruchamia też `node --test tools/bramki-przed-push.test.mjs` (`.github/workflows/code-language.yml`, krok „Self-test of the pre-push gate selector”). Poprawka: dodać `"bramki-testy"` do `lokalne` tego wpisu (K2 wymaga, by workflow miał lokalny odpowiednik wszystkich swoich kroków).

## RUNDY

1/5. Werdykt FAIL; pozycje 1 i 2 dotyczą kryteriów (K5/K6) i wymagają poprawki w kodzie i teście; pozycje 3 i 4 to poprawki raportu i mapy.

## NASTĘPNY KROK

Obrona (`12-obrona-r1.md`) według pozycji 1–4; następnie Operator r2 z tym samym ID i tą samą gałęzią, z testami dla pozycji 1 i 2 na realnej mapie i na pustym narzędziu; potem Evaluator r2 i Final Control.

DEPLOY/PUSH: NIE WYKONANO
