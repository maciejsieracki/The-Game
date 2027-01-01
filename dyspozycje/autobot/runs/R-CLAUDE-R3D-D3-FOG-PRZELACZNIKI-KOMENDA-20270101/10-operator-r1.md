# R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101 - raport Operatora, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101 (D3-83)
GOAL: Komenda mostu przełącza `fog_on` i `reveal_all_land` w `PlayableFogSession` 1:1 jak web `toggleDevFogFull` (`main.ts:13577`) i `toggleDevRevealAllLand` (`main.ts:13592`), pin `07d2fbd72`. Klawisze F/M zostają dla D2.

## ZMIANY/COMMIT

Gałąź `claude-wip/d3-fog`, worktree `/tmp/claude-0/s/895838939024/scratchpad/wt-fog`, commit `13d81fdad7` (baza `9c2d76c09e`, dispatch). Nie pushowano.

Allowlista: `rust-port/engine/src/bridge.rs`, `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/tests/bridge_contract.rs`, `src-tauri/frontend-v2/src/controller/` (bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, fogToggle.ts, fogToggle.test.mjs). Brak zmian w `gra/`, `WERSJE.md`, `playbook.json`, w kluczach (D2) i w `src-tauri/src/`, które nie wymagały zmian (kompiluje się bez modyfikacji).

## Tabela zachowań weba (K1)

Źródło: `git show 07d2fbd72:gra/src/main.ts`, funkcje `toggleDevFogFull` (13577-13588) i `toggleDevRevealAllLand` (13592-13603), stan `fogOn`/`revealAllLand` (12801-12803), `seedStartingFog` (12868-12873), `refreshFog` (13475-13513).

| Przełącznik | Stan przed | Zmiana stanu (web) | Efekt odświeżenia | Rust (`PlayableFogSession`) |
|---|---|---|---|---|
| F (`toggleDevFogFull`) | fogOn=T, reveal=F | fogOn=F | refreshFog, updateHud, toast | fog_on=F, reveal=F |
| F | fogOn=T, reveal=T | fogOn=F, reveal=F (`if (!fogOn) revealAllLand = false`) | j.w. | fog_on=F, reveal=F |
| F | fogOn=F | fogOn=T (reveal bez zmian) | j.w. | fog_on=T, reveal bez zmian |
| M (`toggleDevRevealAllLand`) | reveal=F, fogOn=F | reveal=T, fogOn=T (`if (revealAllLand) fogOn = true`) | refreshFog, toast | reveal=T, fog_on=T |
| M | reveal=T | reveal=F, fogOn bez zmian | j.w. | reveal=F, fog_on bez zmian |
| Zapis | - | `fogOn`/`revealAllLand` nie są zapisywane (tylko reset przy wczytaniu, `:46412`) | - | nie wchodzą do zapisu ani `EngineState` |

Pominięte celowo: `if (galleryOn) return;` w obu funkcjach i `refreshFog`, `updateHud`, toast, `minimapPlaytestFogHooks`. Galeria i toast są stanem UI, którego silnik nie modeluje; zostają po stronie D2. Ta luka jest jawnie nienapisana w kodzie silnika.

## Co dodano

- `domain/playable.rs`: `PlayableFogSession::toggle_dev_fog_full` i `toggle_dev_reveal_all_land` (reguły jak wyżej) oraz cienkie metody `PlayableGame::toggle_dev_*`.
- `bridge.rs`: `EngineCommand::ToggleDevFogFull` (wire `toggle_dev_fog_full`) i `ToggleDevRevealAllLand` (`toggle_dev_reveal_all_land`). Obsługa wczesną gałęzią w `handle` jak `GetDiploList`: wymaga `sessionGeneration` (`require_session_generation`), stan bez zmian, **bez** `StateChanged` (stan mgły jest sesyjny, tak jak w istniejących komentarzach o eksploracji). Odpowiedź niesie nowe pole `BridgeResponse.fog_toggle: Option<FogToggleDto>` (`fogOn`, `revealAllLand`, camelCase, `skip_serializing_if`). Trait `EnginePort::toggle_dev_fog` z domyślnym odrzuceniem; `CivEngineAdapter` implementuje, `MockEngineAdapter` odrzuca jawnie. Brak sesji = `engine_rejected`.
- Kolejne `GetRenderLayers` czyta te same flagi (`fog_active = fog_on || reveal`, `reveal.revealAllLand`), więc następna ramka i zapytania widzą zmianę.
- `tests/bridge_contract.rs`: `COMMAND_KINDS` rozszerzone do 44 (dwa nowe indeksy 42, 43), `command_index` zaktualizowane, przykładowa lista `every_command`, test `fog_switches_flip_through_the_bridge_and_answer_the_flags` (sekwencja 8 przełączeń, odpowiedź `fogToggle`, brak zdarzeń, `GetRenderLayers` po każdym kroku, odrzucenie bez sesji i bez `sessionGeneration`).
- Front: `bridgeTypes.ts` (dwa warianty `EngineCommand`, typ `FogToggleDto`, pole `fogToggle?`), `commands.ts` (pole odpowiedzi), `bridgeTypes.typetest.ts` (lista komend, fikstury, `fogToggle` w typach odpowiedzi; `_ThirtyOneKinds`), `controller/fogToggle.ts` (`sendFogToggle`, wysyła komendę i czyta `fogToggle`; brak pola = błąd kontraktu), `fogToggle.test.mjs` (3 testy).

`tests/bridge_contract.cjs` (root) nie ma listy komend, więc bez zmian.

## TESTY

Przed/po: przed zmianą brak testów przełączników. Po zmianie:

- Mutacja: usunięcie reguły „F-off gasi reveal” w `toggle_dev_fog_full` → `fog_switches_flip_through_the_bridge_and_answer_the_flags` CZERWONY (panic w `tests/bridge_contract.rs`). Kod przywrócony z kopii, test zielony.
- `cargo test --test bridge_contract` (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): 71 passed, 0 failed.
- `cargo test --lib` (engine): 281 passed, 0 failed.
- `cargo +1.100.1 fmt --check` (engine): czysto.
- `cargo +1.100.1 clippy --all-targets -j2 -- -D warnings` (engine): czysto.
- `cargo +1.88.0 check --locked` (engine): OK.
- `cargo check --lib` (src-tauri): OK (kompiluje się bez zmian w src-tauri).
- Front: `npx tsc --noEmit`: OK. `npm run check`: OK (wszystkie weryfikatory). `node --test src/controller/fogToggle.test.mjs`: 3/3.
- Front pełny zestaw `node --test` (1018 testów): 1010 pass, 7 skipped, 1 fail. Fail to `src/i18n/perf-report-pl-en.test.mjs` „PL: header, pl-PL date and build stamp”: data `1.01.2027` bez wiodącego zera. Dispatch wskazuje ten test jako czerwony już na czystej bazie, nie jest to wada tematu; plik nie jest dotknięty w tym commicie.
- `node tools/bramki-przed-push.mjs --base 844e34b2b8`: WYNIK CZERWONA wyłącznie przez `frontend-v2-testy-node` (ten sam perf-report-pl-en). Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, engine-inputs-clippy. Pierwsza próba czerwona przez polskie komentarze w nowym kodzie TS (12 błędów `new-code-en`); naprawiono, przepisano na angielski, druga bramka: tylko perf-report.
- `git diff --check`: czysto.

Nie uruchomiono lokalnie (długie, CI): gpu3d-lokalnie, bridge-contract-cjs, engine-clippy (pełny), engine-testy (pełne), client-testy, client-clippy, src-tauri-clippy. Uruchomiono subset wymieniony wyżej.

Odnośnie `cargo test` całego silnika: nie uruchomiono w pełni, tylko `--lib` i `bridge_contract`.

## BLOKADY

- Brak twardej blokady tematu.
- Czerwona bramka `frontend-v2-testy-node` (perf-report-pl-en, data jednocyfrowa) jest poza tematem, według dispatchu. Final Control musi to potwierdzić przeciw bazie `844e34b2b8`; nie sprawdziłem tego osobno na czystej bazie.
- Luka świadoma: guard `galleryOn` nie jest modelowany (silnik nie ma stanu galerii); to decyzja D2/UI.

## Uwagi do obiegu

1. Trailer commita: dispatch i zlecenie Final Control wymagały `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu. Attribution z instrukcji systemowej dla commitów tej sesji wymaga `Co-Authored-By: Claude <model> <noreply@anthropic.com>` oraz linii `Claude-Session`. Użyłem wersji systemowej i `Claude-Session`. Jeśli orkiestrator wymaga wersji z dispatchu, trzeba ją poprawić przed integracją (`git commit --amend`).
2. Raport zapisany w worktree jako plik nieśledzony (`dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101/10-operator-r1.md`), nie wszedł do commita, żeby nie zmieniać SHA po bramce.
3. `.target/` usunięty po bramkach. `node_modules` w `src-tauri/frontend-v2` zainstalowane przez `npm ci` w tym worktree (gitignore).

## NASTĘPNY KROK

Evaluator: weryfikacja commita `13d81fdad7` i tabeli K1 względem `07d2fbd72`; potwierdzenie, że `frontend-v2-testy-node` jest czerwony także na `844e34b2b8`. Potem Final Control. D2 (klawisze F/M, toast, podpięcie `sendFogToggle`) jest odblokowane po integracji.

DEPLOY/PUSH: NIE WYKONANO
