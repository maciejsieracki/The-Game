# Raport Obrony, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-AWARIA-GPU-20261225
GOAL: Po utracie karty graficznej okno 3D samo wraca do gry w tym samym miejscu, a gdy to niemożliwe, gracz dostaje widok 2D tylko na tę sesję, bez zmiany swojego wyboru.

## Wynik

Przyjmuję oba zarzuty i oba są naprawione. Mutacje Evaluatora E1, E2 i E6 oraz usunięcie silnika z `LastEvents` dają teraz czerwony test. Utrata samej powierzchni daje w dzienniku jeden wiersz. Uwaga: to, że pętla okna i `mod.rs` naprawdę wołają sprawdzone funkcje, pilnuje test czytający źródło, bo uruchomienie ich wymaga okna.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Trzy decyzje są teraz w małych funkcjach, a działanie się nie zmieniło:
   - Sprawdzenie po klatce: `DeviceWatch::failure` (`recovery.rs:109`), użyte w `runtime.rs:1647`. Testy mapy i bitwy wołają je na prawdziwym zniszczonym urządzeniu, a `errors_of_the_device_do_not_panic_and_end_it` dla samej powierzchni.
   - Koniec po wyczerpaniu prób: `LastEvents::of_loop` i `give_up` (`runtime.rs:1328`, `:1339`), użyte w `:1478` i `:1517`. Sprawdza je `a_failure_closes_the_battle_and_tells_main` (`recovery.rs:695`) na szturmie w silniku.
   - 3D niedostępne: `Gpu3dHandle::fail` (`mod.rs:197`), użyte w `:344`. Sprawdza to nowy test `a_failed_render_thread_ends_the_3d_view_of_the_session` (`mod.rs:1071`).
   - Miejsca użycia czytają ze źródła `the_render_loop_uses_the_recovery` (`recovery.rs:723`) i drugi z testów wyżej.
2. PRZYJMUJĘ. Utrata powierzchni ma własny wynik `PresentOutcome::Lost` i nie pisze „present skipped” (`present.rs:84`, `:540`). Gdy ta sama powierzchnia wróci, powstaje jeden wiersz „surface lost, picture back after N lost frame(s)” (`present.rs:430`), najwyżej 5 na jedną powierzchnię. Gdy nie wróci, o awarii mówi tylko wiersz o powrocie na nowym urządzeniu albo o rezygnacji. Test: `a_lost_surface_is_told_once_when_the_picture_is_back` (`present.rs:635`).

## ZMIANY/COMMIT

Kod: `2d690edd78e6feac2373b1f5ee557bbe74f2ce79` (gałąź `claude-wip/d2-awaria-gpu`). Ten raport jest w następnym commicie, bez zmian kodu.

Pliki: `src-tauri/src/gpu3d/{mod,present,recovery,runtime}.rs` i wiersz 5 w `tabela-awarie.md`. Wszystkie są na allowliście. Żaden test nie został usunięty. Test martwej powierzchni używa teraz licznika przez jego funkcje, z tym samym oczekiwanym wynikiem.

## TESTY

Rust 1.100.1, `REQUIRE_GPU=1`, lavapipe.

| Bramka | Przed (`008d580b2f`) | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 320 zdanych, 0 błędów, 10 pominiętych (`ignored`), wg Evaluatora | 323 zdane, 0 błędów, 10 pominiętych, bez SKIPPED |
| clippy `--all-targets -D warnings` z `gpu3d` i bez | kod 0, wg Evaluatora | kod 0, bez ostrzeżeń |
| `cargo fmt --check`, `git diff --check` od bazy | zielone, wg Evaluatora | zielone |
| `check-new-code-en` od bazy | 0 trafień, wg Evaluatora | kod 0, 0 trafień |
| `bramki-przed-push.mjs --base 69c8a0421f` | kod 0, wg Evaluatora | kod 0; bramki długie i „tylko CI” nie były uruchamiane |

### Mutacje: 10 z 10 czerwone

Uruchamiałem testy `gpu3d::recovery`, `gpu3d::present` i `gpu3d::tests`. Każda mutacja dała 31 zdanych i 1 błąd.

| Mutacja | Czerwony test |
|---|---|
| E1: `failure = None` w pętli | `the_render_loop_uses_the_recovery` |
| E2: `failed` nieustawione | `a_failure_closes_the_battle_and_tells_main` |
| Pętla nie woła `give_up` | `the_render_loop_uses_the_recovery` |
| Silnik niezapamiętany w `of_loop` | `a_failure_closes_the_battle_and_tells_main` |
| Pętla bez `of_loop` | `the_render_loop_uses_the_recovery` |
| E6: faza powierzchni bez `fail` | `a_failed_render_thread_ends_the_3d_view_of_the_session` |
| `thread_failed` nie woła `fail` | ten sam |
| Utrata powierzchni pominięta w `failure` | `errors_of_the_device_do_not_panic_and_end_it` |
| `Lost` znowu jako „present skipped” | `a_lost_surface_is_told_once_when_the_picture_is_back` |
| Powrót obrazu niezapisany w dzienniku | ten sam |

### Próba na prawdziwej powierzchni X11 (Xvfb, poza repo)

Próba Operatora na nowym kodzie, z dodaną utratą samej powierzchni (zniszczone okno X11, urządzenie zostaje).

| Sytuacja | Wynik | Dziennik |
|---|---|---|
| Dwie utraty urządzenia pod rząd | powrót po 42 i 292 ms, obraz równy | po jednym wierszu |
| Utrata samej powierzchni | powrót po 547 ms w nowym oknie, obraz równy | jeden wiersz, bez „present skipped” |
| Karta nie wraca | rezygnacja po 7,0 s z powodem | bez wiersza z pętli; powód trafia do `on_failed` |

Tu wgpu zgłosiło błąd już przy ponownej konfiguracji powierzchni, więc okno poszło po nowe urządzenie od razu. Droga „trzy razy `Lost`” i powrót tej samej powierzchni są sprawdzone tylko testem licznika.

Logi i kod próby: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-AWARIA-GPU-20261225/` (`ob-lib2.txt`, `ob-mut.txt`, `ob-cl1.txt`, `ob-cl2.txt`, `ob-bramki.txt`, `ob-probe.rs`, `ob-probe.txt`).

NIE_ZMIERZONO: reset sterownika, uśpienie komputera, Windows, macOS, aplikacja Tauri.

## Próbne scalenie (`git merge-tree`)

- D2-35+56, `origin/rust-port-wip/claude-d2-mapa-ui-fc`: bez konfliktów.
- D2-24+25+87, `claude-wip/d2-nastepna-armia` (`6634ddb48a`): jeden konflikt w `runtime.rs`, ten sam co w raporcie Operatora. Rozwiązanie: zostawić `send_arrived(&mut world, &to_main);` i `clock.last_tick = now;`, usunąć `last_tick = now;`.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
