# Raport Obrony, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-AWARIA-GPU-20261225
GOAL: Po utracie karty graficznej okno 3D samo wraca do gry w tym samym miejscu, a gdy to niemożliwe, gracz dostaje widok 2D tylko na tę sesję, bez zmiany swojego wyboru.

## Wynik

Scaliłem D2-24+25+87 i wip. Obie strony są zachowane, testy i bramki wymienione w dopisku rundy 2 są zielone. Uwaga: próby na prawdziwej powierzchni X11 z rundy 1 nie powtórzyłem na scalonym drzewie.

## Odpowiedź na zarzut

1. PRZYJMUJĘ. Dwa scalenia `--no-ff`, bez przebazowania:
   - `deeaa6bd93`: `c598ba6e6a`. Jedyny konflikt to `src-tauri/src/gpu3d/runtime.rs`, dwa miejsca.
   - `9a3bbc6781`: lokalny `origin/rust-port-wip/civ3-claude-20261220` w stanie `5f18d6efd7`, bez konfliktu.

## Rozwiązanie konfliktu

- `LastEvents::drop` (`runtime.rs:1379-1391`): najpierw zdarzenie stanu marszu (`arrival.end`), potem zamknięcie szturmu po awarii (`end_failed_battle`, ten temat), potem zamknięcie paneli bitwy w nowej postaci z D2-24+25+87 (`MainEvent::BattlePanels(None)`).
- Pętla okna (`runtime.rs:1583-1585`): `send_to_main`, potem `send_arrived` (D2-24+25+87), potem `clock.last_tick = now` (ten temat, w miejsce `last_tick = now`).

## Po scaleniu

- `testdata-gen` był czerwony tylko przez `next-army.json` (14 testów, 1 błąd). Dopisałem wpis w sekcji `manual` rejestru, identyczny z commitem `3a85a53c97` rundy 4 tamtego tematu (`6121c0b677`).
- Do testu `the_render_loop_uses_the_recovery` dodałem kolejność `send_to_main`, `send_arrived`, zegar (`286e1cd580`). Test czyta źródło, bo `thread_main` wymaga okna. Przed tym żaden test nie pilnował wywołania `send_arrived` w samej pętli.
- Jeden test obecny w wip nie ma go już na scalonym drzewie: `only_a_march_of_the_same_unit_and_turn_focuses` (`camera.rs`). Usunął go D2-24+25+87 w rundzie 2 (`75fbf96e43`) razem z mechanizmem `MarchPoint`. Żaden test z `c598ba6e6a` nie zginął. Kilka testów frontu ma inne nazwy niż w rundzie 1, bo wip zmienił w nich liczby (52 na 55).
- Po moim scaleniu lokalny wip przesunął się na `6c6a2c26c2` (jeden commit, tylko `ZADANIA-DZIALOW.md`). Nie scalałem go. `git merge-tree` z nim i z `origin/rust-port-wip/claude-d2-nastepna-armia-fc` (`f12f0f55ab`) jest bez konfliktu.

## ZMIANY/COMMIT

Kod: `286e1cd580e0155eb1be0e2ce1d62ee98c76af2f` (gałąź `claude-wip/d2-awaria-gpu`). Ten raport jest w następnym commicie, bez zmian kodu. Istniejące commity nie są przepisane.

Własne zmiany rundy poza treścią scaleń: rozwiązanie konfliktu w `runtime.rs`, 3 wiersze w `recovery.rs`, 1 wiersz w `testdata-gen.registry.json` (rejestr dopisany do allowlisty w dopisku rundy 2).

## TESTY

Rust 1.100.1, `REQUIRE_GPU=1`, scalone drzewo.

| Bramka | Przed (runda 1) | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 323 zdane, 0 błędów, 10 pominiętych (`ignored`) | 381 zdanych, 0 błędów, 11 pominiętych (`ignored`), bez SKIPPED |
| clippy `--all-targets -D warnings` z `gpu3d` i bez | kod 0 | kod 0 |
| `cargo fmt --check`, `git diff --check` | zielone | zielone |
| `node --test` (wszystkie `*.test.mjs` z `src` i `tools`) | 765 testów, 0 błędów (przed tematem) | 818 testów: 813 zdanych, 0 błędów, 5 pominiętych |
| `tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | nie dotyczy | kod 0 |
| `check-new-code-en` od `69c8a0421f` i od `5f18d6efd7` | 0 trafień | 0 trafień (skrypt nie sprawdza linii pisanych ręcznie w scaleniu) |
| `bramki-przed-push.mjs --base 5f18d6efd7` | kod 0 | kod 0; bramki długie i „tylko CI” nie były w nim uruchamiane |

Clippy i testy frontu z listy długich bramek uruchomiłem osobno (wiersze wyżej).

### Mutacje na scalonym drzewie: 3 z 3 czerwone

| Mutacja w `runtime.rs` | Czerwony test |
|---|---|
| Pętla bez `send_arrived` | `the_render_loop_uses_the_recovery` |
| `drop` bez `BattlePanels(None)` | `a_failure_closes_the_battle_and_tells_main` |
| `drop` bez `end_failed_battle` | `a_failure_closes_the_battle_and_tells_main` |

Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-AWARIA-GPU-20261225/r2-*`.

## Uwagi

1. Panele bitwy (nowe po scaleniu) w czasie odtwarzania karty zostają na ekranie, a kliknięcia w nie czekają w kolejce (`battle_panels.rs:232-245`) i działają w pierwszej klatce po powrocie. To wynik czytania kodu, nie pomiaru.
2. Uruchomiłem `node tests/bridge_contract.cjs` bez blokady cargo, choć ten skrypt kompiluje Rust. Przerwał go mój limit 10 minut (kod 124), więc wyniku nie ma. Jego katalogi tymczasowe w `/tmp` usunąłem. Nie należy do bramek tego tematu; uruchamia go CI. NIE_ZMIERZONO.

NIE_ZMIERZONO: reset sterownika, uśpienie komputera, Windows, macOS, aplikacja Tauri, próba na powierzchni X11 na scalonym drzewie.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
