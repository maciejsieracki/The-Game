# 17 Final Control, runda 2: R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74)
GOAL: Raport zdobycia miasta (miasto przejęte, łup, strata, upadek państwa) z heksem do kamery dociera z silnika przez most, jak w webie (pin 07d2fbd72). Tylko dane, bez UI. Reguł zdobycia nie zmieniano.
ZMIANY/COMMIT: Nic nie zmieniono i nic nie zacommitowano. Badany stan: d18d59f48d (gałąź claude-wip/d3-zdobycie). Zakres względem 8169b5f0f6 (merge-base z tip wip) = 13 plików, wszystkie w allowlistcie rundy: engine (city_capture_apply.rs, city_capture_report_dto.rs NOWY, mod.rs, tests/bridge_contract.rs, tests/p6_zdobycie_miasta_b.rs), src-tauri/frontend-v2/src/controller (bridgeTypes.ts, cityAttack.ts, cityCaptureReport.ts NOWY, cityCaptureReport.test.mjs NOWY), runs/ (00, 10, 14, 20). Brak zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. Merge 057bf91709 ma 8169b5f0f6 jako rodzica. Poza zakresem tematu, dziedziczone z wip (nie z tej rundy): src-tauri/src/render_payload_fog_tests.rs (commit 58bf6d455c, już w 8169b5f0f6).
TESTY: patrz tabela K1 poniżej.
BLOKADY: Bramka `engine-inputs-clippy` (cargo fmt --all -- --check) czerwona: rust-port/engine/tests/bridge_contract.rs:2745. Kryterium "bramki bez czerwonych" niespełnione. Zarzuty 1-4 nieaktualne (naprawione w d18d59f48d).
RUNDY: 2/10
NASTĘPNY KROK: Operator: uruchomić `cargo fmt` (albo przełamać listę `use civ_engine::domain::playable::{...}` w bridge_contract.rs:2745-2748 zgodnie z rustfmt), commit, potem ponowna bramka `node tools/bramki-przed-push.mjs --base 8169b5f0f6`. Po zielonym wyniku FC rundy 3 (pełna tabela K1 na nowym SHA).
DEPLOY/PUSH: NIE WYKONANO

## 1. Zarzuty i odpowiedzi

Odpowiedzi operatora nie było (zarzut liczony jak PRZYJMUJĘ, §3c pkt 2). Wszystkie cztery tezy sprawdzone na d18d59f48d. Żadna nie jest prawdziwa w stanie HEAD.

1. ODDAL (nieaktualny, naprawione). Nazwy testów w rust-port/engine/src/domain/city_capture_report_dto.rs są po angielsku: kind_regular_without_capital_or_elimination (l.160), kind_capital_for_capital_capture (l.165), kind_elimination_last_city_wins_over_capital (l.173), dto_keeps_captor_rows_and_mirrors_victim_rows (l.185), collapsible_* (l.207, 227), dto_json_is_camel_case_and_omits_absent_optionals (l.240), scenariusze w module scenarios: regular_capture_reports_hex_and_rows (l.360), last_city_of_victim_is_elimination (l.377), ai_capture_of_player_city_mirrors_victim_rows (l.388), no_capture_gives_no_report_and_keeps_city (l.408). Plik nie zawiera polskich znaków. Dispatch (nazwy po angielsku) spełniony.

2. ODDAL (nieaktualny, naprawione). Test przez most istnieje: rust-port/engine/tests/bridge_contract.rs:2833 `city_capture_without_battle_report_crosses_the_bridge`. Wywołuje bridge.handle(BridgeRequest::new("storm", EngineCommand::StartSiegeStorm { city_id: 900, unit_id: 7001 })) na mieście bez obrony z gotową maszyną, potem asercje na siegeBattle.noBattleCapture.capture (captured, new_owner_id, report, kind, hex, rows, victimRows) i na JSON (`encoded["siegeBattle"]["noBattleCapture"]["capture"]["report"]`). Test ręczny `city_capture_report_wire_shape_under_no_battle_capture_key` (l.2652) jest opisany w docstringu jako "wire shape only" i nie udaje ścieżki silnika. Drobna korekta odniesienia zarzutu: wywołanie to playable.rs:2721 (apply_capture_without_battle_on_copy), które woła city_capture_apply.rs:1519 -> :1475. Nie wpływa na werdykt.

3. ODDAL (nieaktualny). W city_capture_report_dto.rs, bridge_contract.rs ani cityAttack.ts nie ma markera `i18n-allow` (grep pusty). Asercje nie zawierają polskiego literału "Ludność". Bramka i18n-kod-en zielona (0.7 s).

4. ODDAL (nieaktualny, naprawione). src-tauri/frontend-v2/src/controller/cityAttack.ts:158 ma komentarz "The capture report comes from the engine (`CityCaptureResultDto.report`); ...". Polskiego słowa "bilans" w cityAttack.ts nie ma.

## 2. Ustalenie FC spoza zarzutów: realna wada (FAIL)

5. NAPRAW. `cargo fmt` nie przechodzi. Polecenie: `cd rust-port/engine && cargo +1.100.1 fmt --all -- --check`, wynik rc=1. Jedyna różnica: rust-port/engine/tests/bridge_contract.rs:2745, lista `use civ_engine::domain::playable::{ MovementPoints, PlayableCity, PlayableReplaceUnit, PlayableSiegeMachineKind, PlayableTerrain, };` w funkcji bridge_with_capturable_city (dodana w tej rundzie; na 8169b5f0f6 tej funkcji nie ma). rustfmt chce zawinąć `PlayableTerrain` do osobnej linii. Z tego samego powodu bramka engine-inputs-clippy (cargo fmt --all -- --check && cargo clippy ...) przerwała się na fmt, więc clippy dla crate engine_inputs nie zostało zmierzone. Poprawka: samo `cargo fmt` na tym pliku (zmiana mechaniczna, bez zmiany asercji), potem ponowna pełna bramka.

## 3. Pomiary kryteriów końca (K1) na d18d59f48d

Źródła kryteriów: 00-dispatch.md (K1-K4, zasady) oraz 20-dispatch-r2.md (zadania 1-4 rundy 2). Środowisko: świeży worktree d18d59f48d, usunięty na końcu. Cargo: CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, prywatny CARGO_TARGET_DIR, -j2; target usunięty.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela w raporcie operatora (pole -> reguła weba -> zapis Rust -> stan) | Odczyt 10-operator-r1.md w cb56107d: tabela obecna (kolumny Pole/Reguła weba/Rust/Stan), z listą BRAKI DLA D6. Ocena merytoryczna tabeli poza zakresem FC. | spełnione |
| K2 dane przechodzą przez most (test kontraktu) | `cargo test --locked --test bridge_contract city_capture` -> 2 passed (city_capture_report_wire_shape_under_no_battle_capture_key, city_capture_without_battle_report_crosses_the_bridge). Bramka bridge-contract-engine (cargo test --locked --test bridge_contract) -> ZIELONA, 251.5 s. | spełnione |
| K3 testy zielone | `cargo test --locked --lib` -> 297 passed, 0 failed. `cargo test --test suite_g07 p6_zdobycie` -> 57 passed, 0 failed. | spełnione |
| K3 mutacja czerwona i cofnięta | Mutacja w capture_report_kind (usunięte `eliminated_owner ||` z warunku eliminacji): kind_elimination_last_city_wins_over_capital FAILED (city_capture_report_dto.rs:174), MUT_RC=101. Po przywróceniu z kopii `git status` czysty. | spełnione |
| K4 engine testy tematu, --lib, bridge_contract | Patrz wiersze K2, K3. Pełny `cargo test --test bridge_contract` zielony w bramce bridge-contract-engine. | spełnione |
| K4 cargo +1.100.1 fmt --check | `cargo +1.100.1 fmt --all -- --check` rc=1, 1 hunk: bridge_contract.rs:2745 (pkt 5) | NIESPEŁNIONE |
| K4 cargo +1.100.1 clippy --locked --all-targets -- -D warnings (engine) | rc=0 | spełnione (tylko engine) |
| K4 cargo +1.88.0 check --locked --all-targets (engine) | rc=0 | spełnione (tylko engine; msrv.yml dla całego workspace robi CI) |
| K4 front: tsc, npm run check, testy kontrolera | Bramka frontend-v2-szybkie (npm run typecheck && typecheck:harness && check && harness:i18n && harness:i18n:mutate) -> ZIELONA, 111 s. Bramka frontend-v2-testy-node (wszystkie *.test.mjs w src/ i tools/, w tym cityCaptureReport.test.mjs) -> ZIELONA, 202 s. | spełnione |
| K4 view-model i src-tauri testy | view-model: `cargo +1.100.1 fmt --check` rc=0. Zakres tematu nie dotyka kodu Rust view-model ani src-tauri (brak zmian w diffie). Bramki view-model-testy/clippy i src-tauri-clippy NIE URUCHOMIONO (dłuższe, bez --pelne). | nie zmierzone w całości (patrz sekcja 4) |
| K4 node tools/bramki-przed-push.mjs --base 8169b5f0f6 bez czerwonych | Log: WYNIK: CZERWONA. Czerwona: engine-inputs-clippy (fmt, pkt 5). Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-repin-render3, frontend-v2-testy-node, frontend-ci-sciezki-testy, engine-grupy-testy. | NIESPEŁNIONE |
| K4 git diff --check | Bramka git-diff-check (8169b5f0f6) ZIELONA. `git diff --check 8169b5f0f6...HEAD` pusty. | spełnione (zakres tematu) |
| Zadanie 1 rundy 2: merge --no-ff 8169b5f0f6 | `git merge-base --is-ancestor 8169b5f0f6 HEAD` -> tak. Merge 057bf91709 (rodzice: wip i cb56107d). | spełnione |
| Zadanie 2: test K2 przez most | Patrz K2 i pkt 2. | spełnione |
| Zadanie 3: flaga collapsible (web gra/src/main.ts:1798-1804, "przejete", collapsible: true) | Rust: city_capture_apply.rs:2362 `r.collapsible = true` tylko dla wierszy stock (grupa "przejete"); pozostałe wiersze przez `unflagged` (l.2296-2300). DTO: city_capture_report_dto.rs:33-36, 85-116 (lustro po pozycji); test collapsible_flag_reaches_captor_and_victim_rows_by_position i collapsible_is_omitted_on_the_wire_when_false_and_present_when_true zielone. TS: bridgeTypes.ts:321-322. | spełnione |
| Zadanie 4: bramki na scalonym stanie | Patrz wiersz "bramki bez czerwonych". | niespełnione |
| Zakres = allowlista | Diff 8169b5f0f6...HEAD: 13 plików w allowlistcie, brak gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. | spełnione |

Kryteria niezmierzone osobno (z powodem):
- gpu3d-lokalnie, bridge-contract-cjs, engine-testy (pełny zestaw integracyjny silnika poza wskazanymi celami), client-testy, client-clippy, view-model-testy, view-model-clippy, src-tauri-clippy: bramki oznaczone jako długie, nieuruchomione przez skrypt bez --pelne. Zmiana nie dotyka tych crate'ów bezpośrednio, ale zależą od engine (Cargo path=).
- CI-only (bridge-contract.yml, frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml): poza zasięgiem lokalnym.
- Uruchamiana natywna aplikacja Tauri: nie wykonywano (zgodnie z dispatchem).

## 4. Werdykt per zarzut

1. ODDAL (nieaktualny: nazwy po angielsku w HEAD).
2. ODDAL (nieaktualny: test przez most istnieje i przechodzi).
3. ODDAL (nieaktualny: brak i18n-allow i polskiego literału w HEAD).
4. ODDAL (nieaktualny: komentarz po angielsku w HEAD).

Werdykt FC: FAIL. Powód: realna wada (fmt, pkt 5) przy czerwonej bramce engine-inputs-clippy, która jest wymagana przez K4. Nie jest to zarzut z listy, FC znalazł ją samodzielnie. Wada jest mechaniczna i nie dotyka logiki.

Pozostałe uwagi (nie blokują):
- Dziedziczone z wip: src-tauri/src/render_payload_fog_tests.rs (58bf6d455c) jest w zakresie 0654e2fa14...HEAD, ale nie w allowlistce tematu. Nie jest zmianą tej rundy, w diffie względem 8169b5f0f6 go nie ma. Nie wymaga działania w tej rundzie.
- Wartość kind "zwykle" / "stolica" / "eliminacja" jest zgodna z webem (gra/src/main.ts:1438). Nie jest to zarzut.

## 5. Zapis i sprzątanie

- Worktree fc-ASTA-RAPORT-DTO-20270101-r2 usunięty (git worktree remove --force, prune). Target CARGO_TARGET_DIR prywatny usunięty. Kopia pliku z mutacji usunięta.
- Logi FC: w scratchpad/kontrola (bramki-fc-r2.log, fc-r2-cargo.log, fc-r2-mut.log, fc-r2-lib-full.log).
- Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/, nie deployowano.
