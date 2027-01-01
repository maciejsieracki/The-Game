# Operator — runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-CLAUDE-R3D-D2-PPM-W-MARSZU-20270101

GOAL: prawy klik w trakcie marszu w oknie 3D czyści zaznaczenie jak web, a figurka dochodzi do celu i dźwięk trwa do końca animacji.

## ZMIANY/COMMIT

Commit kodu i tabeli: `23ec9e00ce9f6722a871db8bf3eac95b55b7cf33` (ten raport jest w następnym commicie). Baza: `933bf617874d3ae01c2499b5687447ad1f58a60e`.

Przyczyna: `World::click` zwracał dla prawego klika `ClickEffect::Changed`, więc `map_input` planował pełne `reload`. `reload` kasuje `move_anim`, a `march_sound_of_reload` wysyła wtedy Stop.

Pliki (`src-tauri/src/gpu3d/`):
- `runtime.rs` — prawy klik idzie tą samą drogą co Escape (`clear_selection`, tylko przerysowanie). Gałąź `Dismiss` usunięta z `World::click`.
- `runtime.rs`, `pacing.rs` (`LoopState::reload_pending`) — przy oczekującym `reload` klatka nie jest odświeżana, więc `reload` widzi jednostkę na starym heksie i startuje glide.
- `arrival.rs` (`Arrival::waits_for`) — prawy klik w trakcie marszu nie dodaje własnego zdarzenia stanu. Zdarzenie marszu i tak czyta stan po kliknięciu.
- `march_audio_tests.rs` — 2 nowe testy. Pomocnik `frame()` rozdzielony na `events()` i `frame()` (dodatkowo `send_arrived`); asercje istniejących testów bez zmian.
- `arrival.rs` (testy), `testdata/next-army.json` — nowy przypadek `the right button on the way`. Gra go prawdziwe okno, a `main.nextArmy.test.mjs` prawdziwy `main.ts`.
- `runs/.../tabela.md`.

Poza samym prawym klikiem: ten sam `clear_selection` obsługuje Escape. Escape naciśnięty po rozkazie, a przed załadowaniem klatki marszu, gubił animację i dźwięk (zmierzone przed zmianą). Web nie blokuje Escape w animacji (`main.ts:43925`), więc jest naprawiony razem z prawym klikiem. Escape w trakcie trwającej animacji działa jak przedtem.

## Web (pin 07d2fbd72, `gra/src/main.ts`)

- PPM `mouseup` (`:32352-32358`): odznacza, bez strażnika `isAnimating`; w trybie budowy tylko `exitBuildMode()`.
- `contextmenu` (`:32218-32220`): w trakcie animacji nic nie robi poza `preventDefault`.
- Escape (`:43910`, `:43925`): odznacza także w trakcie animacji. W porcie tak samo.
- LPM w pustkę (`:32373`): zablokowany w trakcie animacji. W porcie już tak było, bez zmian.

## TESTY

PRZED (nowe testy na kodzie bazy, filtr `on_the_way`): 2 passed, 2 failed.
- PPM w połowie marszu: 13 kroków zamiast 20 (glide ucięty).
- Escape przed załadowaniem klatki marszu: zero zdarzeń dźwięku marszu.

Czerwienienie po cofnięciu (filtr `on_the_way` i `a_finished_march_names`):

| Mutacja | Wynik |
| --- | --- |
| oryginalny `runtime.rs` | 3 FAILED (PPM, Escape, fixture `next-army`) |
| PPM liczy własne zdarzenie stanu w marszu | 2 FAILED (PPM, fixture) |
| odświeżenie mimo oczekującego `reload` | 2 FAILED (PPM, Escape) |

Po mutacjach plik odtworzony z kopii.

PO:
- `cargo test --locked --features gpu3d --lib` (toolchain 1.100.1), w 4 częściach: 94 + 324 + 55 + 33 = 506 passed, 0 failed, 14 ignored (razem 520).
  - Pierwszy przebieg w jednym kawałku przekroczył `timeout 900` (EXIT 124), stąd podział. Był czerwony na nowym teście PPM, bo porównywał `sessionGeneration` dwóch osobnych silników; test poprawiony.
- clippy `-D warnings`, `--all-targets`: z `gpu3d`, domyślnie i `--no-default-features` — EXIT 0.
- `cargo fmt --check`, `git diff --check`: czyste.
- frontend-v2: `tsc --noEmit`, `typecheck:harness`, `npm run check`, `harness:i18n`, `harness:i18n:mutate`: EXIT 0.
- `node --test` (115 plików): 1108 testów, 1101 pass, 0 fail, 7 skipped.
- `node tools/bramki-przed-push.mjs`: kod 0, szybkie bramki zielone. Długie i tylko-CI nie uruchomione przez to narzędzie (`gpu3d-lokalnie`, `bridge-contract-cjs`, `src-tauri-clippy`); testy gpu3d i clippy uruchomione osobno, jak wyżej.
- `check-new-code-en.mjs --base 933bf617... --head HEAD`: 0 trafień.
- `bridge_contract`: nie dotyczy (`lib.rs` bez zmian).
- Natywne okno i Windows: NIE_ZMIERZONO.

## Próbne scalenia (`git merge-tree`, bez zapisu)

| Gałąź | SHA w chwili pomiaru | Konflikty |
| --- | --- | --- |
| `claude-wip/d2-obce-miasto` (D2-72) | `4c1eff8517` | `src-tauri/src/gpu3d/state_event.rs` |
| `claude-wip/d2-mgla` (D2-85) | `5fdb373e22` | `rust-port/engine/src/bridge.rs`, `rust-port/engine/tests/bridge_contract.rs`, `bridgeTypes.typetest.ts` |

Te same konflikty daje sama baza `933bf617` (scalenie D2-96), więc ten temat żadnych nie dodaje. `runtime.rs` scala się z D2-72 automatycznie. Kompilacja po scaleniu: NIE_ZMIERZONO.

## Uwagi

- Różnica, która była przed tematem i została: w trybie budowy web po PPM tylko wychodzi z trybu, a okno 3D odznacza i w trybie zostaje (`:32355`). Poza GOAL, bo tryb budowy należy do `main`. Kandydat na osobny temat.
- Escape w marszu daje `main` 2 zdarzenia stanu przy dojściu (istniejący kontrakt i fixture), a PPM daje 1, jak marsz bez kliknięcia (kryterium 2). `main` czyta w obu przypadkach ten sam stan.
- (dopisane w Obronie r1) Różnica wobec weba: panele okna `main` (m.in. zaznaczenie na liście armii) dowiadują się o odznaczeniu w marszu dopiero po dojściu figurki, a web czyści je od razu (`:7104-7105`); kandydat na osobny temat: zdarzenie „tylko zaznaczenie” dla `main` (`tabela.md`).

BLOKADY: brak

RUNDY: 1/10

NASTĘPNY KROK: Evaluator

DEPLOY/PUSH: NIE WYKONANO
