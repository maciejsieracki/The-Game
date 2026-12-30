# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-AWARIA-GPU-20261225
GOAL: Po utracie karty graficznej okno 3D samo wraca do gry w tym samym miejscu, a gdy to niemożliwe, gracz dostaje widok 2D tylko na tę sesję, bez zmiany swojego wyboru.

## Wynik

Okno 3D wraca po zniszczeniu urządzenia wgpu z tym samym obrazem, kamerą, zaznaczeniem i bitwą. Gdy karta nie wraca, po najwyżej 6 próbach (poniżej 8 s przerw) gra przechodzi na 2D, a zapisany wybór gracza zostaje. Uwagi: połączenie części w `thread_main` i `mod.rs` sprawdziłem tylko próbą poza repo (niżej), a prawdziwego resetu sterownika nikt nie zmierzył.

## ZMIANY/COMMIT

Kod i tabela: `3669f6421ad33af2cc8db3e6fbccddb46a3c1af7` (gałąź `claude-wip/d2-awaria-gpu`). Ten raport jest w następnym commicie, bez zmian kodu.

- `gpu3d/recovery.rs` (nowy, jedyny): wykrycie utraty urządzenia i innych błędów wgpu, limit prób, `recover`, zamknięcie szturmu w silniku po porażce, testy.
- `gpu3d/runtime.rs`: `thread_main` otwiera GPU jedną drogą na starcie i po awarii. Błąd albo panika wątku trafia raz do `on_failed`. Zmiany w pętli są małe, `scene.rs` i `battle.rs` nietknięte.
- `gpu3d/present.rs`: trzy klatki `Lost` z rzędu oznaczają martwą powierzchnię. Wcześniej okno konfigurowało ją w kółko bez końca.
- `gpu3d/surface.rs`: `SurfacePhase::fail`.
- `gpu3d/mod.rs`: nową powierzchnię tworzy wątek główny (wątek rysujący czeka na nią najwyżej 2 s). `switch_to_2d` dostaje powód awarii i wtedy nie zapisuje „2d”.
- `tabela-awarie.md`: 15 dróg awarii (kryterium 1).

`lib.rs`, `settings.rs`, frontend, renderer i `gra/` bez zmian.

## Stan PRZED

- Utrata urządzenia na mapie: okno stoi na ostatnim obrazie do końca programu, bez komunikatu i bez 2D. W próbie na bazie przez 10 s: 0 klatek pokazanych, 617 pominiętych, wątek dalej działa.
- Utrata urządzenia w bitwie: wgpu kończy wątek paniką (`Queue::write_buffer`: `Buffer … is invalid`). Widać to w mutacji M5. Szturm zostaje otwarty w silniku.
- Brak urządzenia na starcie wątku: puste okno, a gra zgłasza 3D jako dostępne.
- 12 nieudanych prób powierzchni (Linux): 2D i zapis „2d”.

## Kryteria

1. Tabela: PRAWDA.
2. Powrót po utracie urządzenia: PRAWDA na lavapipe. Testy `map_comes_back_on_a_new_device` i `battle_comes_back_on_a_new_device_where_it_was` niszczą prawdziwe urządzenie (`device.destroy`) i porównują obraz bajt w bajt oraz kamerę, zaznaczenie, najechanie, stan silnika i liczbę odpowiedzi szturmu.
3. Ograniczone próby: PRAWDA. Przerwy 0; 0,25; 0,5; 1; 2; 4 s. Licznik rusza od nowa dopiero po minucie pracy nowego urządzenia, więc karta psująca się od razu też kończy w 2D. Bitwa w tym czasie stoi.
4. 2D bez zmiany wyboru: PRAWDA w testach zapisu i fazy powierzchni. Samo ukrycie okna i zdarzenie `map-view://changed` idą tą samą funkcją co dotąd; w działającej aplikacji NIE_ZMIERZONO.
5. Zamknięcie okna przez gracza zapisuje „2d”: PRAWDA (`only_the_player_stores_2d`). Miejsca wywołania sprawdza test czytający źródło, bo wymagają działającej aplikacji.
6. Dziennik: PRAWDA. Jeden wiersz po powrocie („3D view back after … ms, attempt …”) albo jeden po rezygnacji. Przy panice domyślny wpis paniki Rusta pojawia się dodatkowo.
7. Testy czerwienieją po cofnięciu: PRAWDA (mutacje niżej).
8. Bramki: PRAWDA w zakresie podanym niżej.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib`, `REQUIRE_GPU=1` | 308 zdanych, 0 błędów, 10 pominiętych (`ignored`) | 320 zdanych, 0 błędów, 10 pominiętych |
| `node --test` frontu | 765 testów: 764 zdane, 0 błędów, 1 pominięty | nie powtarzałem, frontend bez zmian |
| clippy `--all-targets` z `gpu3d` i bez | nie mierzone | kod 0, bez ostrzeżeń |
| `cargo fmt --check`, `git diff --check`, `check-new-code-en` | nie dotyczy | zielone |
| `tools/bramki-przed-push.mjs --base 69c8a0421f` | nie dotyczy | kod 0; bramki długie i „tylko CI” nie były uruchamiane |

Clippy bez cechy `gpu3d` uruchomiłem przed ostatnią poprawką w `recovery.rs`; ten plik nie wchodzi do budowy bez cechy.

Mutacje (10 z 10 czerwone): stara pamięć GPU, brak wygładzania na nowym urządzeniu, zegar biegnący w czasie awarii, zapis „2d” przy awarii, brak obsługi błędów urządzenia, licznik prób zerowany po każdym otwarciu, bitwa zostawiona w silniku, zamknięcie okna traktowane jak awaria, niezgłoszona utrata, niezgłoszona panika. M1-M4, M6 i M7 zmierzyłem przed ostatnią poprawką (tekst powodu w jednym wierszu); tych części poprawka nie zmienia.

### Próba na prawdziwej powierzchni (nie jest w repo)

Prawdziwy `thread_main` rysował w zwykłym oknie X11 pod Xvfb, bez aplikacji Tauri. Urządzenie niszczyłem w trakcie pętli.

- Dwie utraty pod rząd: powrót po 66 ms i 298 ms, zrzut okna równy zrzutowi sprzed awarii, stan silnika bez zmian.
- Karta nie wraca: rezygnacja po 7,5 s, powód zgłoszony, wątek zakończony.

Kod próby i logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-AWARIA-GPU-20261225/` (`probe.rs`, `proba-baza.txt`, `proba-po.txt`). Próba była przed ostatnią poprawką tekstu powodu.

## Uwagi

1. Różnica wobec weba: w web bitwa i ruch liczą się dalej bez obrazu (`battleScene.ts:9245-9293`, `main.ts:44060-44070`), w porcie stoją do powrotu. Wymagają tego kryteria 2 i 3 dispatchu.
2. Limit prób i przejście na 2D: BRAK ŹRÓDŁA w web. O powrocie decyduje tam przeglądarka.
3. Gdy próby skończą się w trakcie szturmu, silnik dostaje `AbortSiegeBattle` (stan jak przed szturmem) albo, po skończonej walce, `FinishSiegeBattle`. To zasada już używana w `SiegeLead::give_up`; bez tego szturm zostałby otwarty.
4. `thread_main` i utworzenie nowej powierzchni w `mod.rs` nie mają stałego testu, bo wymagają okna. Pętlę pokrywa próba wyżej, `renew_surface` i `thread_failed` tylko kompilacja.
5. Znalezione przy okazji, poza zakresem: pierwsza klatka po wczytaniu gry rysuje się w innej rozdzielczości niż następne (480x300, potem 360x225 w oknie 480x300), bo `frame_pixel_ratio` jest liczone przed `set_zoom_lod`. Jeśli karta zniknie, zanim cokolwiek odświeży obraz, obraz po powrocie różni się o to samo, co po zwykłym odświeżeniu. Proponuję osobną pozycję.

NIE_ZMIERZONO: reset sterownika, uśpienie komputera, Windows, macOS, aplikacja Tauri.

## Próbne scalenie (`git merge-tree`)

- D2-35+56, `b1d2b1c387`: bez konfliktów. Gałąź lokalna `claude-wip/d2-mapa-ui` zniknęła w trakcie pracy, więc użyłem jej ostatniego commita.
- D2-24+25+87, `claude-wip/d2-nastepna-armia` (gałąź w toku; `b091fc8a41` przy pierwszym sprawdzeniu, wynik ten sam przy drugim): jeden konflikt w `runtime.rs`, sąsiednie wiersze po `send_to_main` w `thread_main`. Rozwiązanie: zostawić `send_arrived(&mut world, &to_main);` i `clock.last_tick = now;`, usunąć `last_tick = now;`.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
