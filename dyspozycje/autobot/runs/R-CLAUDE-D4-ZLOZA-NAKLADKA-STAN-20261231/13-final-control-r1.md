STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231
GOAL: Złoża z nakładki (glina, konie) są w stanie sesji, w sejwie i w danych mapy 3D tak jak w webie; stare sejwy nadal się wczytują.
ZMIANY/COMMIT: oceniony stan 4ae555c9a043dd64db290f55bf3681714878a7e2; baza i merge-base 0d804ae552f0b70267c679bf0096213485c95453; 6 commitów, 31 plików. Final Control nie zmieniał kodu i nie commitował.
RUNDY: 1/10
BLOKADY: brak w zakresie tematu. Dwa testy czerwone już na bazie (uwaga U1).
NASTĘPNY KROK: push -fc przez kierownika i integracja orkiestratora; U1 rozstrzygnąć przy integracji.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiar własny na 4ae555c9a0)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Najpierw web: gdzie gen zapisuje nakładkę i kto ją czyta; robić jak web | `git show/grep 07d2fbd72:gra/src`. Zapis: `map/gen-helpers.ts:12329-12346` (`applyDepositToHex`), `:12664` (przesunięte konie), reguły `:12143-12156`. Stan: `map/improvement-build.ts:768, :1068`, `game/terrain-improvements.ts:400, :415`, `game/city-hex-clear.ts:64` (złoża zostają pod miastem, góry zamknięte dla miast `game/cities.ts:1291`). Sejw: `map/mapSnapshot.ts:241`, `main.ts:37483`. Render: `main.ts:3207-3263`, `render/resources.ts:139, :147`, `render/styleResources.ts:462, :478`. Port robi to samo: pole `overlayDeposit`, `tile_overlay` w `render_frame.rs`, ukrywanie przez glinianka/stadnina w `src-tauri/src/gpu3d/scene.rs:327` | spełnione (zgodność z webem) |
| K2. Na seedach złotych zbiór heksów z gliną i końmi w stanie = web | `gen_overlay_deposits.mjs` uruchomiony na świeżym `git archive` pinu: `cmp` z `web-overlay-deposits.json` IDENTICAL (15 map; glina 69-939, konie 3-70). `overlay_deposits_match_web_on_golden_seeds_{76x52,108x74,168x120}`: ok (stan i ramka) | spełnione |
| K3. Sejw round-trip zachowuje złoża; stary sejw się wczytuje | `save_round_trip_keeps_overlay_deposits` ok, `old_save_without_overlay_deposits_loads` ok (sejw z usuniętym polem), `save_from_before_the_change_loads_with_forest_as_overlay_on_plains` ok | spełnione |
| K4. Dane renderu 3D zawierają złoża jak web; ramka w limicie (przed i po) | Zbiór w ramce = wektory weba (testy K2). `cargo test --features gpu3d --lib -- --nocapture` na bazie i na stanie: compact `render_session` 168x120 seed 13732 **339 983 -> 343 689 B**; syntetyczna szachownica 3 stanów mgły **485 350 -> 489 034 B**; limit 500 000 B bez zmian. Bez `hexOverlays` (mutacja pomiarowa) compact = 362 948 B, czyli +22 965 B; po dodaniu do szachownicy dałoby to ok. 508 kB, więc nowa forma jest uzasadniona (rachunek, nie osobny pomiar szachownicy) | spełnione |
| K5. Usunięcie odczytu nakładki czerwieni test | Mutacja 1 (`map_features_of_world` gubi nakładkę): 7 z 8 testów `p6_d4_overlay_deposits` FAILED. Mutacja 2 (`tile_overlay` nie czyta `overlay_deposit`): 5 z 8 FAILED | spełnione |
| K6. Poza zakresem: plony, ruch, AI, era złóż | Diff nie dotyka kodu plonów, ruchu, AI ani `deposit_min_era`. `tile_yield_full` (`economy_yield.rs:832-846`) reaguje tylko na las i rzekę; glina i konie nie dają niejawnych warstw. Zmienia się podświetlenie i komenda budowy (glinianka, stadnina, owce), zgodnie z webem (`r3d_podswietlenie_budowy` ok) | spełnione |

Niemierzone: część K1 dotycząca spisu plik:linia w raporcie Operatora. Powód: nie czytam katalogu raportów (poza dispatchem). Fakty o webie sprawdziłem samodzielnie.

## Bramki (TESTY)

- `git diff --check 0d804ae552 HEAD`: 0.
- Allowlista: `engine/src/domain/**` (bez nowych plików w `mapgen/`), testy, `tests/suites/**`, `src-tauri` (dane muszą przejść przez format ramki i dekoder TS), katalog runu. Zgodne.
- `generate.py --check`: 0; `test_generate.py`: 7/7.
- `cargo fmt --check` (engine, client, view-model, renderer, src-tauri): 0.
- KOD-EN: 0 trafień, 17 ostrzeżeń nieblokujących.
- Engine `cargo test --no-fail-fast`: 6008 passed, **1 failed**, 8 ignored (U1).
- Client: 293/0. View-model: 160/0.
- `clippy -D warnings`: engine, client, view-model, src-tauri `--features gpu3d`: 0.
- src-tauri `cargo test --features gpu3d --lib`: 398 passed, **1 failed**, 14 ignored (U1).
- Frontend: `node --test renderPayload.test.mjs` 6/6; `tsc --noEmit`: 0.
- Zmiany w istniejących testach: `p6_d4_terrain8_state` i `r3d_podswietlenie_budowy` mają warunki co najmniej tak ścisłe jak przed zmianą (oczekiwany jest pełny wynik weba).
- Lista rysowania 168x120: baza 593 partie, stan 610 = 593 + 17 złóż z nakładki. Odjęcie złóż w `runtime.rs` pokrywa dokładnie ten przyrost.

## Uwagi (nie wymagają poprawki w tym temacie)

U1. Dwa testy są czerwone tak samo na bazie 0d804ae552 i na ocenianym stanie, więc nie pochodzą z tego tematu. Nie ustalałem, który wcześniejszy commit je wprowadził.
- `p6_badania_gracza::research_finished_in_a_turn_unlocks_a_building_and_an_improvement_for_the_next_commands` (`rust-port/engine/tests/p6_badania_gracza.rs:436`): `ImprovementRejected("nie mozna tu postawic tego ulepszenia")`.
- `gpu3d::runtime::tests::window_list_shares_every_batch_that_did_not_change` (`src-tauri/src/gpu3d/runtime.rs`, linia 2845 na stanie, 2815 na bazie): `coast:landSand` poza dozwoloną listą po zmianie mgły.
Bramka "pełne testy zielone" nie jest przez to spełniona dla linii bazowej; orkiestrator powinien to załatwić osobnym zadaniem przed uznaniem integracji za zieloną.

U2. Limit 400..=600 partii liczy teraz złoża osobno. Bez złóż zostaje zapas 7 partii (593/600); całość to 610.

U3. `src-tauri/frontend-v2/src/ui/hexInfoPanel.ts:133` pokaże graczowi surowe `zloze_gliny` / `zloze_konia`. Tak samo panel pokazuje dziś `las` i nazwy `zloze`; kandydat do tematu i18n.

U4. Cała odpowiedź świata "Wyspy" przekraczała 500 000 B już przed tematem (578 258 B, po zmianie 583 862 B). Ten stan nie jest objęty asercją limitu.

## Porządek

Własne worktree kontrolne i katalog z kodem pinu usunięte; `CARGO_TARGET_DIR` usunięty; brak własnych procesów w tle. Logi pomiarów: `/tmp/claude-0/s/130721666475/scratchpad/wf-zloza-stan/fc-logs-r1/`.
