STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: Ocena rundy 4 (Final Control) na stanie 3a1ec116e3eb746128a85dc382b07831aa7577fc: rozstrzygnięcie zarzutów 1-2, ponowny pomiar kryteriów końca K1-K4, bramka przed push.
ZMIANY/COMMIT: brak (Final Control nie zmienia kodu i nie commituje). Audyt w świeżym worktree detached na 3a1ec116e3, usunięty po pomiarach. Zakres zmian względem bazy 89691554c8: 32 pliki; allowlista zachowana (rust-port/engine/src/bridge.rs, src/domain/, tests/, tests/suites/ przez generate.py, frontend-v2/src/controller/, dyspozycje/.../R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231/). Brak zmian w gra/, WERSJE.md, playbook.json, render_payload.rs, render_frame.rs. `python3 tests/suites/generate.py --check`: OK.

TESTY (pomiary na 3a1ec116e3):
- `cargo +1.100.1 test --test suite_g01 hex_tooltip`: 8 passed, 0 failed.
- `cargo +1.100.1 test --test bridge_contract`: 70 passed, 0 failed (w tym get_hex_tooltip_answers_the_real_hex_through_the_bridge, get_hex_tooltip_rejects_off_map_hexes_through_the_bridge, get_hex_tooltip_reports_forest_river_and_deposit_through_the_bridge, hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state).
- `cargo +1.100.1 test --lib` (engine): 270 passed, 0 failed.
- Mutacja river_present=false w hex_tooltip_view.rs:204: CZERWONE river_hex_yield_carries_the_river_row_and_the_web_total i forest_river_and_improvement_come_from_the_hex_data (FAILED); plik przywrócony, git status czysty.
- `cargo +1.100.1 fmt --check` w rust-port/engine: rc 0.
- `node --test src/controller/*.test.mjs` w src-tauri/frontend-v2 po `npm ci` we własnym worktree: 273 pass, 0 fail. (Bez npm ci: 11 plików pada na braku pakietu jsdom, to środowisko, nie kod.)
- `git diff --check 89691554c8 HEAD`: rc 0.
- `node tools/bramki-przed-push.mjs --base 89691554c8`: kod 1 (WYNIK: CZERWONA). Zielone: git-diff-check, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Czerwone: i18n-kod-en (hex_tooltip_view.rs:320, nowy polski literał "Las (nakładka)"). Log: /tmp/claude-0/s/895838939024/scratchpad/kontrola/bramka-r4.log

BLOKADY: brak technicznych po stronie środowiska. Nie mierzone w tej rundzie: `cargo test` src-tauri; pełny `cargo clippy -D warnings` poza bramką engine-inputs-clippy; bridge-contract-cjs i engine-testy (bramka: nie uruchomiono, długie); pozostałe wiersze tabeli K1 i mutacja mgły K3 (patrz tabela).

## Zarzuty

1. NAPRAW (potwierdzone). Rzeka: `full_tile_yield(q, r, &build_hex, era_view)` (hex_tooltip_view.rs:205), `river_present` ustawiane w :204 (nie :202 jak w odpowiedzi), wiersz `River` gdy rzeka (:323). tile_yield_view.rs:133 nie ustawia rzeki, nietknięte. Web: fullTileYield z maRzeke (hexContextTooltip.ts:264-271), yieldParts z wierszem 'rzeka' (:282-285). Złoże: korekta odpowiedzi zasadna. Web yieldParts nie ma wiersza „produkcja złoża”, a tileYield ignoruje zloze (oreYieldFromImprovements, economy.ts:431-ff i terrain-improvements.ts:201-216; territoryResourceYieldForImprovement, terrain-improvements.ts:312, „zloze — ignorowane”). Rust ignoruje zloze tak samo (improvements.rs:935 `_zloze`, :987-990 `_zloze`). Gap usunięty konsekwentnie: GAPS `[&str; 8]` (hex_tooltip_view.rs:374), dokumentacja, tests/hex_tooltip_view.rs:103 (`gaps.len() == 8`) i :151, KNOWN_HEX_TOOLTIP_GAPS (hexTooltip.ts:29-38, 8 pozycji), hexTooltip.test.mjs:77 (length 8). Testy river_hex_yield... i deposit_hex_yield... zielone; wartości rzeki (+3 żyw., +2 praca, +3 podatek, data terrain-yields.json) zgodne z testem. Uwaga nie blokująca: test rzeki nie asertuje glina (+5 z modyfikatora Rzeka, economy.ts tileYield dodaje glinę), mimo że nazwa mówi o „web total”.

2. DO DECYZJI CZŁOWIEKA. DTO w engine/src/domain/hex_tooltip_view.rs, a GetCityPanel/GetDiploList w view-model/src/*.rs. Dispatch dopuszcza domain dla logiki; przeniesienie wymagałoby view-model spoza allowlisty. Nie rozstrzygam; intencja właściciela (spójność z D2-12).

## K1: tabela kryteriów

| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1 tabela pól (pole → reguła weba → źródło → jest/brak) | Tabela w 22-operator-r4 §K1 i 20-obrona-r3. Ponownie zmierzone: wiersz tileYield (web fullTileYield/yieldParts vs Rust full_tile_yield), lista gaps (8, zgodna w Rust, TS i testach), reguła mgły (main.ts:6788-6820 bez filtra widoczności, potwierdzone git show 07d2fbd72). Pozostałe wiersze nie przemierzone w całości w tej rundzie. | CZĘŚCIOWO (zmierzone kluczowe wiersze; pełna tabela nie przemierzona) |
| K2 zapytanie działa przez most | cargo test --test bridge_contract: 70 passed, w tym testy get_hex_tooltip_* | SPEŁNIONE |
| K3 cztery przypadki mgły/mapy zielone | hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state: ok; get_hex_tooltip_rejects_off_map_hexes_through_the_bridge: ok; testy hex_without_features / off_map w suite_g01: ok | SPEŁNIONE |
| K3 obie mutacje czerwone | Mutacja plonów (river_present=false): czerwone, zmierzone. Mutacja danych mgły (features.is_none → Err): NIE ZMIERZONA w tej rundzie | NIESPEŁNIONE w części (mutacja mgły nie powtórzona) |
| K4 cargo test testów tematu | suite_g01 hex_tooltip 8/8; bridge_contract 70/70 | SPEŁNIONE |
| K4 cargo test lib silnika | cargo test --lib: 270 passed | SPEŁNIONE |
| K4 cargo test src-tauri | NIE ZMIERZONE (czas; poza zakresem pomiaru tej rundy) | NIEZMIERZONE (powód: czas) |
| K4 fmt --check i clippy -D warnings | fmt --check (rust-port/engine) rc 0. Clippy: tylko bramka engine-inputs-clippy zielona; pełny clippy NIE ZMIERZONY | CZĘŚCIOWO |
| K4 testy frontu dotyczące kontraktu | node --test src/controller/*.test.mjs: 273/273 (po npm ci we własnym worktree) | SPEŁNIONE |
| K4 node tools/bramki-przed-push.mjs --base <baza> kod 0 | kod 1; czerwona bramka i18n-kod-en na hex_tooltip_view.rs:320 | NIESPEŁNIONE |
| K4 git diff --check czysto | git diff --check 89691554c8 HEAD: rc 0 | SPEŁNIONE |

Kryteria nie mierzalne w tej rundzie (wymienione osobno): cargo test src-tauri; bramki długie i tylko-CI (bridge-contract-cjs, engine-testy, gpu3d, client, src-tauri-clippy, msrv, frontend-v2-testy-node pełny). Powód: czas i brak środowiska CI.

## Ustalenia do naprawy (wada blokuje K4)

1. hex_tooltip_view.rs:320 `modifier_delta(data, "Las (nakładka)")` — nowy polski literał w nowym kodzie; bramka i18n-kod-en (kod 1). Naprawa: dopuścić z powodem komentarzem `i18n-allow: klucz modyfikatora z terrain-yields.json` na tej linii (albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv) albo wyciągnąć stałą wspólną z tile_yield_view.rs:167 (wtedy ten sam literał nie jest nowy). Następnie ponowić `node tools/bramki-przed-push.mjs --base 89691554c8` aż do kodu 0.
2. Ostrzeżenia i18n "brak" (hex_tooltip_view.rs:200, :303): nie blokują; opcjonalnie to samo oznaczenie.
3. Pomiary niezrobione (src-tauri cargo test, mutacja mgły K3, pełny clippy): wykonać przy następnej rundzie albo wskazać w raporcie wykonawcy, że są wykonane.
4. Nit: test river_hex_yield... asertować glina = 5 (web tileYield, Rzeka glina +5), albo zmienić nazwę testu.
5. Nit: w odpowiedzi na zarzut 1 linia river_present to :204, nie :202.

Powód FAIL: bramka K4 kod 0 nie jest spełniona (realna wada: nowy literał po polsku blokuje bramkę). Pozostała treść rundy (rzeka, złoże, usunięcie gapu, mgła) jest zgodna z webem i zielona.

## Podsumowanie
Zarzut 1: NAPRAW. Zarzut 2: DO DECYZJI CZŁOWIEKA. Werdykt: FAIL, defenseNeeded=true. Do naprawy: pkt 1 (bramka i18n), potem ponowny pomiar bramki.

NASTĘPNY KROK: Obrona rundy 5: pkt 1 (dopuszczenie lub stała), ponowny pomiar `node tools/bramki-przed-push.mjs --base 89691554c8` (kod 0), uzupełnienie pomiarów z pkt 3, pkt 4. Potem Final Control rundy 5.
DEPLOY/PUSH: NIE WYKONANO
