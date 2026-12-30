# Raport Evaluatora, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-AWARIA-GPU-20261225
GOAL: Po utracie karty graficznej okno 3D samo wraca do gry w tym samym miejscu, a gdy to niemożliwe, gracz dostaje widok 2D tylko na tę sesję, bez zmiany swojego wyboru.

## Wynik

Kod działa: w mojej próbie na prawdziwej powierzchni X11 okno wróciło po każdej z czterech utrat urządzenia z tym samym obrazem. Nie spełnia kryterium 7. Można wyłączyć całe wykrywanie awarii w pętli okna, zamykanie szturmu po rezygnacji albo oznaczenie 3D jako niedostępnego, a wszystkie testy `gpu3d` zostają zielone. Poprawka to testy i ewentualnie małe wydzielenie funkcji, bez zmiany działania.

## Ustalenia do naprawy

1. `src-tauri/src/gpu3d/runtime.rs:1632-1634`, `:1462`, `:1502` i `src-tauri/src/gpu3d/mod.rs:332`: połączenie części nie ma testu, który czerwienieje po cofnięciu (kryterium 7). Każda z trzech mutacji dała 268 zdanych, 0 błędów:
   - E1: `failure = None;` zamiast odczytu `watch.lost` i `presenter.lost`. Okno znowu staje na zawsze, czyli wraca wada z wyzwalacza (18).
   - E2: usunięte `world.failed = true;`. Po wyczerpaniu prób szturm zostaje otwarty w silniku.
   - E6: usunięte `slot.phase.fail(...)`. `is_available` dalej zwraca prawdę, więc `main` pokazuje 3D jako dostępne i pozwala zacząć szturm, którego nikt nie prowadzi.

   Oczekiwana poprawka: stałe testy, które czerwienieją po E1, E2 i E6 oraz po usunięciu `world.engine = Some(...)`. Decyzję po klatce i zakończenie po `GaveUp` można wydzielić do małych funkcji i sprawdzić na prawdziwym zniszczonym urządzeniu. Dla miejsc wymagających działającej aplikacji wystarczy test czytający źródło, jak już istniejący `failures_are_not_reported_as_a_choice_of_the_player`.
2. `src-tauri/src/gpu3d/present.rs:499-503` z `runtime.rs:1625` (drobne, kryterium 6): sama utrata powierzchni (tabela, wiersz 5) wypisuje do trzech wierszy „present skipped: surface lost (reconfigured)”, a dopiero potem wiersz o powrocie. To wynik czytania kodu, nie pomiaru. Oczekiwana poprawka: przy `Lost` nie pisać „present skipped”, a o awarii powiedzieć raz, po powrocie albo po rezygnacji.

## Zakres

Baza `69c8a0421f`, oceniany commit `008d580b2f`. Osiem plików: `gpu3d/{mod,present,runtime,surface}.rs`, jeden nowy `gpu3d/recovery.rs` i trzy pliki w `runs/<ID>/`. Wszystkie są na allowliście. Przeczytałem cały diff. Żaden istniejący test nie został usunięty ani osłabiony.

## Kryteria

1. Tabela awarii: PRAWDA. Sprawdziłem odnośniki `main.ts:15995-16010`, `battleScene.ts:9245` i `:9500-9515` oraz `WebGLRenderer.js:661-675` i `:1142` w three 0.169.0. Opis w wierszach 8 i 9 zgadza się z kodem. Zatrzymanie bitwy na czas awarii różni się od weba, ale wymaga go kryterium 2 dispatchu.
2. Powrót po utracie urządzenia: PRAWDA na lavapipe. Testy mapy i bitwy niszczą prawdziwe urządzenie i porównują obraz bajt w bajt. Moja próba potwierdza to na prawdziwej pętli `thread_main`.
3. Ograniczone próby: PRAWDA. Najwyżej 6 prób, suma przerw 7,75 s, czeka wątek rysujący. Wątek główny tylko tworzy powierzchnię. Przy zamykaniu gry czeka najwyżej ok. 2 s na trwającą próbę (z kodu).
4. 2D bez zmiany wyboru: PRAWDA w kodzie i w teście zapisu. Oznaczenie 3D jako niedostępnego nie jest chronione testem (ustalenie 1). W działającej aplikacji NIE_ZMIERZONO.
5. Zamknięcie okna przez gracza zapisuje „2d”: PRAWDA.
6. Dziennik: PRAWDA dla utraty urządzenia (jeden wiersz na awarię w próbie). Dla samej utraty powierzchni zostaje ustalenie 2.
7. Testy czerwienieją po cofnięciu: FAŁSZ (ustalenie 1). Mutacji M1-M10 Operatora nie powtarzałem.
8. Bramki: PRAWDA w zakresie niżej.

## TESTY

Własny świeży worktree, Rust 1.100.1, `REQUIRE_GPU=1`.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 320 zdanych, 0 błędów, 10 pominiętych (`ignored`), bez SKIPPED |
| clippy `--all-targets -D warnings` z `gpu3d` i bez | kod 0, bez ostrzeżeń |
| `cargo fmt --check`, `git diff --check` | zielone |
| `check-new-code-en` od bazy | kod 0, 0 trafień |
| `bramki-przed-push.mjs --base 69c8a0421f` | kod 0; bramki długie i „tylko CI” nie były uruchamiane |
| Mutacje E1, E2, E6 (filtr `gpu3d`) | wszystkie zielone, czyli niewykryte |

### Próba na powierzchni X11 (Xvfb, poza repo)

Użyłem próby Operatora i dodałem ukryte okno oraz rozmiar 0x0.

| Sytuacja | Wynik |
|---|---|
| Dwie utraty pod rząd | powrót po 62 i 309 ms, obraz równy |
| Okno ukryte przez 6 s, bez awarii | żadnej zbędnej próby odtworzenia |
| Utrata przy ukrytym oknie | powrót po 546 ms, po pokazaniu obraz równy |
| Utrata przy rozmiarze 0x0 | powrót po 1059 ms, po przywróceniu obraz równy |
| Karta nie wraca | rezygnacja po 6,0 s z powodem |

W ostatnim wierszu zostały tylko 2 próby, bo cztery wcześniejsze utraty zdarzyły się w tej samej minucie. Tak działa limit opisany w raporcie Operatora.

Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-eval-d2-18/`.

## Porównanie z raportem Operatora

Liczby testów, bramki i wynik próby się zgadzają. Operator napisał w uwadze 4, że `thread_main` i `mod.rs` nie mają stałego testu, a mimo to ocenił kryterium 7 jako PRAWDA. Nie zgadzam się z tą oceną. Rozbieżność pierwszej klatki po wczytaniu (480x300, potem 360x225) widzę tak samo; jest poza zakresem tematu.

## Próbne scalenie (`git merge-tree`)

- D2-35+56, `origin/rust-port-wip/claude-d2-mapa-ui-fc` (`9eef965b3d`) i `b1d2b1c387`: bez konfliktów.
- D2-24+25+87, `claude-wip/d2-nastepna-armia`: jeden plik w konflikcie, `runtime.rs`, jak w raporcie Operatora.

NIE_ZMIERZONO: reset sterownika, uśpienie komputera, Windows, macOS, aplikacja Tauri, sama utrata powierzchni bez utraty urządzenia.

ZMIANY/COMMIT: brak zmian w kodzie; oceniany `008d580b2fd380cab26cf590f5b4f5f66810e62c`
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem ponowna ocena
DEPLOY/PUSH: NIE WYKONANO
