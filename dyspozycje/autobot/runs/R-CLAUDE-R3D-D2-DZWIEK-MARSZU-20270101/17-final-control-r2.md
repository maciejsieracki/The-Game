# FINAL CONTROL, runda 2/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101
GOAL: marsz w oknie 3D brzmi i zachowuje się jak w web (pin 07d2fbd72).

## Zarzuty

Brak zarzutów i brak odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA. Ocena dotyczy stanu repo i wytworu.

## ZMIANY/COMMIT

- Stan oceniany: `9d5ccd994e535972a4d05e30f792c56444248fac` (gałąź `claude-wip/d2-marsz-r2`). Niczego nie poprawiałem i nie commitowałem.
- Merge-base z `origin/rust-port-wip/civ3-claude-20261220`: `319f33ba49f52a31af138185f2f14578f3c0d6e0`. Origin wip jest dziś na `9d26067210` (4 commity dalej, bez zmian w `src-tauri`). Próbne scalenie (`git merge-tree --write-tree`) zwraca 0, bez konfliktów.
- Zakres `319f33ba49...HEAD`: 20 plików, +1950/-8. Wszystkie w allowliście (`src-tauri/src/gpu3d/**`, `src-tauri/frontend-v2/src/**`, katalog runu). Bez zmian w `lib.rs`, `Cargo.*`, `siege_tests.rs`, `rust-port/`, `.github/`, `gra/`.
- Scalenie `c4f4e17b00` (rodzice `e309780f53` i `319f33ba49`) różni się od automatycznego scalenia tylko rozwiązaniem importu `map_click` w `runtime.rs` (suma: `hex_visible`, `map_cursor_at`, `MapCursor`). `1648002572` (partia 20) jest przodkiem HEAD.
- W worktree tematu leżą niezatwierdzone pliki raportów tej rundy (w tym ten).
- Z katalogu runu czytałem tylko dispatch i `tabela.md` (wytwór z kryterium 1). Raportów ról nie czytałem.

## Kryteria końca (K1), zmierzone na 9d5ccd994e

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. `tabela.md`: wywołanie i parametr web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA / BRAK | Plik istnieje. `git show 07d2fbd72:gra/src/main.ts` i `muzyka-antyczna.ts`, `grep` po `startMarch\|stopMarch\|setMarchVolume\|playMarchAccent`: każde wywołanie z web ma wiersz (931, 9699, 14087, 26238, 26346, 26351, 31422, 42545, 43354, 43372, 43665, 43712, 44114). Parametry sprawdzone w kodzie web. Trzy wiersze BRAK: `grep` w `rust-port/engine/src` nie znajduje wołających `decide_barbarian_moves` ani `run_scouts_auto_explore` | spełnione |
| 2a. Testy idą prawdziwą trasą ruchu okna (rozkaz, tick, koniec, przerwanie); start i stop z właściwą liczbą jednostek | `march_audio_tests.rs` używa `handle_cmd`, `tick_frame`, zaplanowanego przeładowania i `send_to_main`; w `cargo test` 6/6 testów marszu zielonych (głosy 1 i 2; przerwania: koniec tury, wczytanie, inne zaznaczenie; koniec pętli okna) | spełnione |
| 2b. Akcent AI tylko dla widocznego ruchu | test `only_a_seen_march_of_another_owner_is_accented` zielony; mutacja filtra `hex_visible` daje FAILED | spełnione |
| 2c. Wyłączone sfx jednostek = cisza | `node --test marchAudio.test.mjs marchSfx.test.mjs main.marchAudio.test.mjs`: 13/13; mutacje `!enabled` i `if (!on) sfx.stop()` czerwienieją | spełnione |
| 2d. Testy czerwienieją po cofnięciu | 8 mutacji Rust i 8 frontu, wszystkie wykryte (lista niżej). Wyjątek poza treścią kryterium: uwaga U1 | spełnione |
| 3. Synteza porównana z web liczbowo, różnice wypisane | `marchSfx.test.mjs` czyta kod web z pinu i porównuje węzły, zdarzenia parametrów, starty i próbki buforów; zielony. Mutacja `MARCH_BEAT_S` 0,46→0,47: 4 testy czerwone; zdjęcie limitu 4 impulsów akcentu: 1 czerwony. Przejrzałem też `marchSfx.ts` obok `audio:2140-2430`: zgodne. Różnice R1-R5 wypisane w `tabela.md` | spełnione |
| 4a. Istniejące testy nie usunięte ani nie osłabione | `git diff 319f33ba49...HEAD`: w istniejących testach tylko filtr `test_to_main` i jeden test `map_click` pomijają nowe zdarzenie `MarchAudio` (wcześniej nie istniało). Żaden test nie usunięty | spełnione |
| 4b. Bramki src-tauri | Rust 1.100.1: `cargo test --features gpu3d --lib` 504 passed, 0 failed, 14 ignored; `cargo clippy --locked --all-targets -- -D warnings` z cechą i bez: rc 0; `cargo fmt --check`: rc 0 | spełnione |
| 4c. `git diff --check` | `319f33ba49...HEAD` rc 0; od bazy `88f2424bc3` po `src-tauri` rc 0 | spełnione |
| 4d. Bramki frontu i `bramki-przed-push` | `node tools/bramki-przed-push.mjs --base 319f33ba49`: rc 0; zielone m.in. `frontend-v2-szybkie` (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), `frontend-v2-testy-node`, `newgame-rust-path`, `i18n-kod-en`, `git-diff-check`; `tsc --noEmit` rc 0 | spełnione |
| 4e. KOD-EN | `check-new-code-en.mjs` z `--base 88f2424bc3` i `--base 319f33ba49`: 0 hits, 1 ostrzeżenie nieblokujące (`marchSfx.test.mjs:137`, wartość nastroju web z `i18n-allow`) | spełnione |
| 5. Dopisek R2: merge `--no-ff`, obie funkcje i testy obu stron, pełne bramki na scalonym drzewie, bez nowych funkcji | jak w ZMIANY/COMMIT; bramki wyżej uruchomione na scalonym drzewie; commit po scaleniu zmienia tylko dokumenty runu | spełnione |

Warunkowe, nie dotyczą: `bridge_contract` (brak zmian w `lib.rs`), `testdata-gen` (brak nowych danych testowych), `web-pins.tsv` (pin 07d2fbd72 jest już wpisany dla frontend-v2).

Kryteria niemierzalne tutaj: odsłuch w natywnym oknie, Windows (WebView2), zachowanie `AudioContext` w oknie `main` przy graniu tylko w oknie 3D. Powód: zakaz uruchamiania natywnej aplikacji. `tabela.md` oznacza je jako NIE_ZMIERZONO.

Bramki nieuruchomione: długie i tylko-CI z planu `bramki-przed-push` (`tauri-gpu3d.yml` na lavapipe z REQUIRE_GPU, `tauri-windows*`, MSRV 1.88, `bridge-contract-cjs`).

## Mutacje

Rust (przełącznik przez zmienną środowiskową, jedna kompilacja; bez mutacji 7/7 zielonych, w tym mój tymczasowy test). Każda z poniższych dała FAILED: brak `march_sound_of_reload`; brak `silence_march` w `tick_frame`; brak filtra mgły; brak `silence_march` w `LastEvents::drop`; `voices` zawsze 1; akcent także dla własnych jednostek; brak warunku `stood_there`; `Stop` wysyłany za każdym razem.

Front (każda czerwona): brak `attachMarchAudio` w `main.ts`; brak bramki `!enabled`; brak `stop` przy wyłączeniu; brak obsługi `stop`; brak wyciszenia w bitwie; rytm 0,47; akcent bez limitu 4; `newGame` nie włącza przełącznika.

Pliki przywrócone z kopii; worktree FC i `d2-96/.target` usunięte.

## Uwagi (nie wymagają poprawki przed integracją)

- U1. Oba wywołania `marchAudio.newGame()` w `main.ts` (wczytanie i nowa gra) można usunąć pojedynczo i trzy pliki testów marszu zostają zielone. Dziś nie ma to skutku dla gracza: przełącznika nie da się wyłączyć z interfejsu, a okno i tak wysyła `Stop`. Test montażu warto dopisać razem z menu.
- U2. Gdy obsługa `stop` jest zepsuta, `main.marchAudio.test.mjs` nie kończy się sam (prawdziwy `setInterval`); przy mutacji musiałem zabić własny proces testowy. Regresja byłaby w CI widoczna jako przekroczenie czasu, nie jako czytelny błąd.
- U3. R4: port nie ma przełącznika ani suwaka odgłosów jednostek (jest tylko API), więc gracz nie może wyłączyć marszu w grze. Do osobnej pozycji (menu pauzy).
- U4. R5 potwierdzone tymczasowym testem: prawy klik w trakcie marszu czyści zaznaczenie, ucina animację i daje jedno `Stop`. Web nie woła tu `stopMarch()` (`main.ts:32354-32359`, `:7137-7139`). Przyczyną jest ucinanie animacji przy każdym przeładowaniu okna, nie dźwięk. Do osobnej pozycji w D2 (animacja), web rozstrzyga, bez decyzji właściciela.
- U5. R1-R3: jeden akcent na koniec tury i ruch AI wyliczany z różnicy pozycji, bo silnik nie podaje listy ruchów (`rust-port/engine` poza allowlistą).

## TESTY

Jak w tabeli K1 i sekcji Mutacje.

## BLOKADY

Brak.

## RUNDY

2/10.

## NASTĘPNY KROK

Integracja przez orkiestratora (scalenie z bieżącym wip bez konfliktów); pozycje następcze z U3 i U4.

## DEPLOY/PUSH: NIE WYKONANO
