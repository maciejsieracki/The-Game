# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.
ZMIANY/COMMIT: oceniony stan 8f62cabf9e06cadb169bc858a59021d935376570; merge-base = 479f0269ed53dcb9c0ff6982f484d4dee7889569 (baza z dispatchu). 13 plików, wszystkie na allowliście; gra/, rust-port/ i pliki z listy NIE bez zmian. Kodu nie zmieniałem.

## Zarzuty
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca
Pomiar w świeżym worktree na 8f62cabf9. „Fixture” = `src-tauri/src/gpu3d/testdata/next-army.json` (11 marszów), używany przez test Rust `arrival.rs` `march_tests` i test frontu `main.nextArmy.test.mjs`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela sytuacji | Odczyt `tabela-kamera-armia.md`: wszystkie sytuacje z dispatchu mają wiersz z webem (plik:linia), portem przed i po oraz wynikiem. Odnośniki porównane przez `git show 07d2fbd72:gra/src/main.ts` (6733-6748, 7107-7112, 7300-7324, 14979-15020, 31541, 44197-44204): zgodne. | spełnione |
| 2. Dojście bez ruchu i planu | `cargo test --features gpu3d --lib`, test `a_finished_march_names_its_unit_once` ok: jedno `map3d://unit-arrived` z ostatnią klatką przejazdu, potem kamera na następnej armii, odległość bez zmian. Front, test 2 ok: `select 101` i `focusHex` bez `dist`; bez następnej armii `clear_selection` bez ruchu kamery; powtórzone zdarzenie nic nie robi. | spełnione |
| 3. Kiedy skoku nie ma | Te same testy: samo odświeżenie, wczytanie gry, nowa gra, Escape, inna zaznaczona jednostka, koniec tury i bitwa w drodze: brak rozkazu. Front, testy 4, 5, 8 ok (panel miasta, okno wyboru, widok 2D, nowa gra). | spełnione |
| 4. Nowa jednostka po turze | Front, test 7 ok: sama na heksie = zaznaczenie i kamera; stos, obca, brak = nic; kilka = tylko ostatnia. Silnik: `player_production.rs:495` odmawia jednostek (`ProductionUnitNotBuildable`), więc źródła nie ma. Braki (`followGeneral`, plan z `generalTargetId`, ukończona rekrutacja gracza) są zapisane dla D6. | spełnione w części, dla której jest źródło; reszta BRAK ŹRÓDŁA, jak dopuszcza kryterium |
| 5. Front nie liczy reguł | Przegląd diffu: `marchUsedUpMoves` czyta `movement`, `selectedUnitId`, `plannedMarches` z `get_state`; następna armia pochodzi z `nextArmy(…, 'moves')`, tej samej funkcji co Spacja (Spacja używa kolejki `active`, jak web). Warunek ruchu stosu był już w `nextArmy`, teraz jest wspólną funkcją. | spełnione |
| 6. Test na prawdziwej grze, czerwony po cofnięciu | Fixture ma 3-4 armie, w tym jedną bez ruchu; Rust: klik, rozkaz w silniku, animacja, zdarzenie; front: prawdziwy `main.ts`. Własne mutacje niżej: 8 z 8 czerwone. `git diff` bez usuniętych testów. | spełnione |
| 7. Bramki zielone | Patrz TESTY. | spełnione |
| D2-24 (część tematu) | `the_camera_follows_the_number_of_the_march` ok; `runtime.rs` `reload_world` skacze tylko przy nowym `last_player_move.seq` w tej samej sesji. `seq` rośnie tylko w rozkazie marszu (`playable.rs:2327`). | spełnione |

Nie da się zmierzyć tutaj: zachowanie w natywnym oknie Tauri (zakaz uruchamiania, NIE_ZMIERZONO) i nowa jednostka z prawdziwego silnika (silnik jej nie tworzy; test używa jednostki podanej przez atrapę).

## Mutacje (cofnięte przez kopię pliku)
| Zmiana | Wynik |
|---|---|
| front: bez `marchFinished` | 4 testy czerwone |
| front: bez `showNewUnit` | test 7 czerwony |
| front: bez sprawdzenia wyczerpania ruchu | test 2 czerwony |
| front: bez sprawdzenia dalszego planu | test 2 czerwony |
| front: bez sprawdzenia otwartego panelu | test 4 czerwony |
| front: bez wyjątku stosu | test 7 czerwony |
| Rust: `Arrival` nie zgłasza dojścia | `a_finished_march_names_its_unit_once` czerwony (brak `unit-arrived`) |
| Rust: skok także bez nowego `seq` | `the_camera_follows_the_number_of_the_march` czerwony |

Obie mutacje Rust były w jednej kompilacji; przypisanie wynika z treści błędów (`arrival.rs:486` i `:546`).

TESTY:
- `cargo test --features gpu3d --lib` (1.100.1): 310 ok, 0 błędów, 10 pominiętych (`ignored`).
- clippy `--all-targets -D warnings` z cechą gpu3d i bez niej: kod 0. `cargo fmt --check`: kod 0.
- `node --test` (wszystkie pliki): 773 testy, 772 ok, 0 błędów, 1 pominięty.
- `npx tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0.
- `check-new-code-en.mjs --base 479f0269e --head HEAD`: kod 0, 2 ostrzeżenia (oba to ID tematu w komentarzu).
- `git diff --check`: kod 0.
- `tools/bramki-przed-push.mjs --base 479f0269e`: kod 0, szybkie bramki zielone. NIE URUCHOMIONO: `bridge-contract-cjs` i kroki tylko-CI (Playwright, Windows, MSRV).

## Uwagi (nie wymagają poprawki przed integracją)
1. Scalenie z D2-35+56 (`origin/rust-port-wip/claude-d2-mapa-ui-fc`, 9eef965b3d) ma konflikt tekstowy w `main.ts` i `runtime.rs`, w obu tylko w liniach importów. Orkiestrator bierze oba zestawy, bez `MarchPoint` w `runtime.rs`, i powtarza bramki po scaleniu. Scalenie z D2-65+66 (`claude-d2-panel-esc-fc`): bez konfliktu.
2. `CameraRig::focus_march_start`, `MarchPoint` (`camera.rs:315`, `:577`) i `SiegeLead::take_applied` (`siege_lead.rs:415`) nie mają już wywołań poza testami. Oba pliki są poza allowlistą, więc usunięcie to osobne zadanie.
3. Zapisana w tabeli RÓŻNICA (wybór tej samej jednostki z listy w drodze przerywa przejazd) istniała przed tematem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-nastepna-armia-fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
