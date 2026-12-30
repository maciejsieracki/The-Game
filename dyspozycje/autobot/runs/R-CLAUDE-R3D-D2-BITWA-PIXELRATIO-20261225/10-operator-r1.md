# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225 (D2-92 i D2-23)
GOAL: Bitwa w oknie 3D jest rysowana w rozdzielczości wynikającej ze skali ekranu, takiej samej niezależnie od oddalenia mapy, jak w web.

Bitwa ma teraz rozdzielczość okna przy każdym oddaleniu mapy. Przed zmianą, przy mapie najdalej, miała 75% szerokości okna przy skali 1, 50% przy 1,5 i 37,5% przy 2.

## Ustalenia z web (pin 07d2fbd72)

- Bitwa: `setPixelRatio(window.devicePixelRatio)` raz, w konstruktorze (`battleScene.ts:3414`). Górnego limitu nie ma.
- Zmiana rozmiaru w bitwie wywołuje tylko `setSize` (`:9296-9307`, `:12386`). Po przejściu na monitor o innej skali bitwa zostaje przy skali z chwili otwarcia, następna bitwa bierze nową.
- Mapa: `setZoomLod` działa przed rysowaniem klatki, także po ruchu kamery pod bitwą (`main.ts:44285-44289`).

## ZMIANY/COMMIT

Commit kodu: a710d97918; tabela i raport w następnym commicie. Baza: 91b2673e4.

- `battle.rs`: `BattleOverlay::pixel_ratio` zapamiętuje skalę ekranu z chwili otwarcia bitwy.
- `runtime.rs`: `World::frame_size` wybiera regułę bitwy albo mapy. `World::draw_window` łączy to z rysowaniem i jest wspólną drogą `thread_main` i testów, więc testy mierzą rozmiar liczony tym samym kodem co w oknie.
- `runtime.rs`, błąd znaleziony przy pomiarze: po skoku kamery mapa rysowała pierwszą klatkę w rozmiarze sprzed skoku i taka klatka zostawała do następnej zmiany. Dotyczyło to też pierwszej klatki po bitwie. Naprawione, bo wymaga tego kryterium 2.
- D2-23: komentarze przy `route_cmd` w `runtime.rs` i przy `gpu3d_input` w `lib.rs`. W `lib.rs` zmienił się tylko komentarz.
- Testy: dwa nowe na rozmiar, jeden nowy na wyciek, jeden ręczny pomiar kosztu.

Zmieniony istniejący test, do sprawdzenia przez Evaluatora: `battle_window_changes_free_gpu_resources`. Bitwa otwiera się w nim teraz przy skali 1, a potem okno dostaje skalę z danego kroku. Bez tego każda klatka miałaby rozmiar okna i test nie przechodziłby już przez ścieżkę rozciągania (blit). Porównania i asercje są te same.

## KRYTERIA KOŃCA

1. PRAWDA: `tabela-pixelratio.md`. Ekran końca i zmiana skali w bitwie zmierzone przy mapie daleko, nie w całej matrycy.
2. PRAWDA dla bitwy o niezmienionej skali ekranu, dla mapy po bitwie i dla pierwszych klatek po obu przejściach. Gdy skala zmieni się w trakcie bitwy, obraz nie jest równy oknu w pikselach fizycznych, bo web też zostaje przy starej skali. Zrobione jak w web, według stałej dyspozycji właściciela.
3. PRAWDA na podstawie istniejących testów: kamera, kliknięcia i kółko liczą się z rozmiaru CSS okna, którego temat nie zmienia; testy myszy z danymi dla skali 1, 1,5 i 2 oraz testy paneli przechodzą. Wyglądu paneli nad bitwą w działającej aplikacji NIE_ZMIERZONO.
4. PRAWDA dla wycieku: 6 przejść mapa-bitwa, liczniki obiektów i bajtów równe od drugiego przejścia. Temat nie dodaje przydziałów. Renderer już wcześniej tworzył teksturę celu dla każdej rysowanej klatki, a dla bitwy także wszystkie bufory siatek; to `rust-port/renderer`, poza allowlistą.
5. PRAWDA: tabela kosztu niżej.
6. PRAWDA.
7. PRAWDA: oba testy rozmiaru są czerwone na kodzie sprzed zmiany i po mutacjach.

## Koszt klatki bitwy przy mapie najdalej, okno 1920x1080

Maszyna: kontener, Intel Xeon 2,30 GHz, 4 rdzenie, llvmpipe (LLVM 20.1.2), czyli rysowanie na procesorze. Kod z optymalizacją 3, mediana z 15 klatek, oba rozmiary na zmianę w jednym przebiegu, po jednej jednostce na stronę.

| Skala | Rozmiar przed | Czas przed | Rozmiar po | Czas po |
|---|---|---|---|---|
| 1 | 1440x810 | 506,6 ms | 1920x1080 | 543,2 ms |
| 1,5 | 960x540 | 495,7 ms | 1920x1080 | 628,2 ms |
| 2 | 720x405 | 576,9 ms | 1920x1080 | 610,8 ms |

Koszt rośnie o 6-27%. Czas przed nie maleje z rozmiarem, więc pomiar ma szum rzędu kilkunastu procent. Większość czasu nie zależy od liczby pikseli. Na prawdziwej karcie graficznej NIE_ZMIERZONO.

## TESTY

Rust 1.100.1.

- PRZED (kod bazy z nowymi testami), `cargo test --features gpu3d --lib`: 322 zielone, 2 czerwone (oba nowe testy rozmiaru), 12 pominiętych. Wszystkie testy sprzed tematu zielone.
- PO, ta sama komenda: 324 zielone, 0 czerwonych, 12 pominiętych.
- clippy `--all-targets -D warnings` z cechą gpu3d i bez niej: kod 0.
- `cargo fmt --check`, `git diff --check`: czyste.
- `bridge_contract`: 66 zielonych.
- `check-new-code-en.mjs`: 0 trafień, kod 0.
- `bramki-przed-push.mjs`: kod 0, wszystkie szybkie bramki zielone. Długie i tylko-CI nie były uruchomione tym narzędziem (`frontend-v2-testy-node`, `bridge-contract-cjs`, `src-tauri-clippy` oraz workflow CI); clippy uruchomiłem osobno.

Mutacje, każda czerwona (uruchamiane 3 testy: dwa nowe i test wycieku bitwy):

| Mutacja | Czerwone testy |
|---|---|
| bitwa bierze pixel ratio mapy | oba testy rozmiaru |
| bitwa idzie za bieżącą skalą ekranu | szturm, wyciek bitwy |
| mapa bierze rozmiar sprzed ruchu kamery | oba testy rozmiaru |
| skala zapamiętana dopiero przy rysowaniu, nie przy otwarciu | szturm |

## Próbne scalenie (git merge-tree)

| Gałąź | Wynik |
|---|---|
| wip `b6648fa82d` | konflikt w `siege_tests.rs`: lista importów, zostawić obie strony |
| D2-52B+41 `37bb6c453a` (-fc) | konflikt w `siege_tests.rs` |
| D2-24+25+87 `98ca233b01` (-fc) | konflikt w `runtime.rs`, `tick_frame`: dwie niezależne linie, zostawić obie |
| D2-18+86 `008d580b2f` | konflikt w `runtime.rs`, `thread_main`: wziąć `draw_window(ctx, window, …)` i `Ok(target)`; `ctx` bez `&` |

Kompilacji po scaleniu nie sprawdzałem.

## UWAGI

- Mapa po zmianie skali ekranu od razu bierze nową skalę, web dopiero po zmianie poziomu oddalenia. Różnica sprzed tematu, nieruszana.
- Web zawsze wygładza krawędzie w bitwie (`battleScene.ts:3413`), port robi to według jakości mapy. Poza zakresem, kandydat na osobną pozycję.
- NIE_ZMIERZONO: prawdziwy ekran o skali 2, przenoszenie okna między monitorami, natywna aplikacja.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
