STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223
GOAL: Gdy silnik rozpocznie szturm miasta, okno 3D samo otwiera bitwę, odtwarza ją do końca z akcji i klatek silnika tak jak web i zamyka się po jej zakończeniu, a klawisze bitwy działają jak w web.
ZMIANY/COMMIT: oceniany 5c42b5415f6f96d0b6b2824c105329fe255d445f (kod aa7a8fb40), baza dc2b5e70a. Evaluator nie zmieniał kodu.

## Wynik
Cel osiągnięty w testach pętli okna. Wszystkie 10 kryteriów potwierdzam, jedna drobna wada do naprawy (Ustalenia, 1). Prawdziwego okna nie uruchamiano: NIE_ZMIERZONO.

## Zakres
13 plików, wszystkie na allowliście. Dwa nowe pliki w `gpu3d/` (`siege_lead.rs`, `siege_tests.rs`), czyli dozwolone maksimum, plus dane testowe. `gra/`, silnik, renderer i `main.ts` bez zmian.

## Kryteria
1. PRAWDA. `engine_command` i test wołają tę samą `handle_request`. Mutacja na `PlaybackOpts::default()` czerwieni 7 testów.
2. PRAWDA. `StepSiegeBattle` wysyła tylko `SiegeLead` w wątku renderowania. Własna próba: przestój 60 s daje najwyżej 120 ms bitwy; po ok. 5 s przy klatkach 6,94, 16,67 i 33,3 ms zegar silnika jest 19-24 ms za zegarem ściennym, niezależnie od tempa klatek.
3. PRAWDA. Kolejka odpowiedzi jest zapełniana pod blokadą silnika. Mutacja bez `apply_snapshot` po skip: czerwony test.
4. PRAWDA, z ustaleniem 1. Mutacja `sync` bez osłony: 3 czerwone. Obejrzany obraz po bitwie pokazuje mapę.
5. PRAWDA. Web stosuje wynik po „Zakończ bitwę” (battleScene.ts:10718-10733, sprawdzone). Port: 2 s i jeden Finish. Własna próba: V po końcu walki nie psuje zamknięcia.
6. PRAWDA. Tabela zgodna z web w sprawdzonych miejscach (:10869-10949, :11715, :17406-17435). Własna próba: paski ukryte przez H nie wracają po skip.
7. PRAWDA. Osłona D2-27 (`window_keys.rs`) bez zmian, testy zielone.
8. PRAWDA, z ustaleniem 1. Mutacja bez Abort: czerwony test.
9. PRAWDA. Mój pomiar na llvmpipe (LLVM 20.1.2, 256 bits, procesor, nie karta gracza): krok silnika 0,064 ms (maks. 0,69), klatka logiki 0,08-0,10 ms (maks. 2,7), kopia stanu mapy 20 160 pól 0,83 ms, klatka bitwy mediana 3,2-4,4 s. Operator miał 7,2 s na klatkę bitwy; przyczyny różnicy nie badałem (maszyna jest współdzielona).
10. PRAWDA. Główny test wysyła tylko StartSiegeStorm, resztę robi pętla okna. Obraz: 936 (taran) i 804 (katapulta) zmienione piksele, jak w raporcie Operatora.

## Ustalenia
1. `src-tauri/src/gpu3d/siege_lead.rs:236-262` i `:316-356` (`command`, `give_up`, `close`): nowa lub wczytana gra w trakcie bitwy daje fałszywy błąd. `engine_command` zwalnia blokadę silnika, zanim okno dostanie SessionChanged. Jeśli w tej przerwie okno zrobi klatkę, wyśle krok do nowej sesji. Zmierzone: wpis „no battle in progress (back to the map)”, a potem Reload starej generacji 1 przy aktualnej 2, który silnik odrzuca („stale or foreign sessionGeneration”), czyli drugi wpis. Następny SessionChanged naprawia obraz, więc skutek to dwa fałszywe wpisy i `last_error`. Obecny test nowej sesji podaje SessionChanged przed klatką i tego nie łapie.
   Oczekiwana poprawka: gdy sesja silnika jest nowsza niż `led.generation`, zamknąć bitwę bez wpisu, bez Abort/Finish i bez SessionChanged starej generacji; test z klatką okna między CreateSession a SessionChanged.

## Uwagi bez poprawki w tym temacie
- Panele `main` nie dostają zdarzenia po Finish wysłanym przez okno (D2-30). Przy scaleniu z D2-30 trzeba to podpiąć.
- Gdy wątek 3D nie działa, bitwy nie prowadzi nikt. Dziś nie da się tego wywołać z gry; warunek dla przycisku D2-44.
- Ukryte okno prowadzi bitwę dalej, inaczej niż web. Jawnie opisane przez Operatora.
- Trwały błąd rysowania w bitwie byłby ponawiany i zapisywany przy każdej odpowiedzi silnika, bo `receive` woła `camera_changed` (z lektury kodu, nie wywołane; temat D2-18).

## TESTY (własny świeży worktree)
| Bramka | Wynik |
|---|---|
| cargo test --features gpu3d --lib | 179 zielonych, 3 pominięte |
| cargo test --lib bez cechy | 24 zielone |
| clippy --all-targets, z cechą gpu3d i bez niej, -D warnings | czyste |
| cargo fmt --check, git diff --check, tsc --noEmit | czyste |
| node --test, lista z dispatchu | 325 zielonych |
| 7 własnych mutacji | każda czerwieni co najmniej 1 test |
| 4 własne próby | 3 zielone, 1 dała ustalenie 1 |

Liczb PRZED nie mierzyłem.

Próbne scalenie: `claude-wip/d2-wyciek-resize` (0983901dca) bez konfliktu; D2-43 (35db9059f) konflikt w `runtime.rs`; `claude-wip/d2-zdarzenie-stanu` (274fbb1a4) konflikty w `mod.rs` i `runtime.rs`. Zgodne z raportem Operatora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
