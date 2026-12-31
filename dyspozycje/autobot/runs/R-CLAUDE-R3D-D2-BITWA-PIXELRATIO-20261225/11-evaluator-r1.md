# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225 (D2-92 i D2-23)
GOAL: Bitwa w oknie 3D jest rysowana w rozdzielczości wynikającej ze skali ekranu, takiej samej niezależnie od oddalenia mapy, jak w web.

Cel osiągnięty: bitwa ma rozmiar okna przy mapie blisko i daleko. Wszystkie kryteria spełnione, z jedną niewymaganą uwagą do testu (niżej). Obrona nie jest potrzebna.

ZMIANY/COMMIT: oceniany df47c49bce (kod: a710d97918), baza 91b2673e4. Evaluator nie zmieniał kodu. Diff przeczytany w całości: 5 plików w `src-tauri/src` i 3 w `runs/<ID>/`, wszystko z allowlisty. W `lib.rs` zmienił się tylko komentarz.

## Zgodność z web (pin 07d2fbd72, sprawdzone samodzielnie)

- `battleScene.ts:3414`: `setPixelRatio(window.devicePixelRatio)` raz, bez limitu. `_syncRendererSize` (`:9296-9307`) i `_onResize` (`:12386`) wołają tylko `setSize`. Port robi to samo.
- `main.ts:44285-44289`: `setZoomLod` działa co klatkę, także pod bitwą. Uzasadnia to liczenie zoomu mapy przed rozmiarem klatki.
- `zoomLod.ts:117-120`: 0,75 przy najdalszej mapie i jakości „średnia”. Zgadza się z tabelą.

## Kryteria końca

1. PRAWDA. Tabela zgadza się z moim przebiegiem PO, wiersz po wierszu. Kolumnę „przed” porównałem z logiem Operatora i z dwiema moimi mutacjami (pixel ratio mapy w bitwie; zoom mapy sprzed ruchu kamery), które razem dają te same liczby; pełnego przebiegu na kodzie bazy nie powtarzałem.
2. PRAWDA. Zmierzony rozmiar tekstury oddanej do okna: bitwa 240x144 w oknie 240x144 dla skali 1, 1,5 i 2, mapa blisko i daleko; pierwsze klatki po obu przejściach poprawne. Po zmianie skali w trakcie bitwy obraz różni się od okna (337x270 przy 450x360), tak samo jak w web.
3. PRAWDA na podstawie testów. Kamera i mysz liczą się z rozmiaru CSS okna, którego diff nie dotyka; ich testy są zielone. Wygląd w działającej aplikacji: NIE_ZMIERZONO.
4. PRAWDA. Test 6 przejść mapa-bitwa zielony; diff nie dodaje przydziałów GPU.
5. PRAWDA. Mój pomiar niżej, rząd wielkości ten sam co u Operatora.
6. PRAWDA. Komentarze porównałem z `parse_input`, `accept_input`, `world_input_allowed`, `handle_cmd` i `map_input`.
7. PRAWDA. Cztery mutacje czerwone. Testy idą przez `World::draw_window`, tę samą drogę co `thread_main`, i czytają rozmiar prawdziwej tekstury.

Zmieniony istniejący test `battle_window_changes_free_gpu_resources`: nie jest osłabiony. Asercje są te same, a otwarcie bitwy przy skali 1 zachowuje ścieżkę rozciągania obrazu.

## TESTY (własny worktree, Rust 1.100.1)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 324 zielone, 0 czerwonych, 12 pominiętych |
| clippy `--all-targets -D warnings`, z gpu3d i bez | kod 0, kod 0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| `bridge_contract` | 66 zielonych |
| `check-new-code-en.mjs` | 0 trafień |
| `bramki-przed-push.mjs` | kod 0; długich i tylko-CI nie uruchamia |

Mutacje (3 testy: dwa rozmiaru i wyciek bitwy):

| Mutacja | Wynik |
|---|---|
| bitwa bierze pixel ratio mapy | czerwone oba testy rozmiaru |
| bitwa idzie za bieżącą skalą | czerwone: szturm, wyciek |
| mapa z zoomem sprzed ruchu kamery | czerwone oba testy rozmiaru |
| skala nie zapamiętana przy otwarciu | czerwony szturm |
| dodany limit 2,0 dla bitwy | **zielone, mutacja niewykryta** |

Próba przy skali 3, której testy nie obejmują: bitwa 240x144 w oknie 240x144, więc kod limitu nie ma. (Test w tej próbie jest czerwony, bo jego oczekiwania dla mapy nie znają limitu mapy 2; to nie jest wada kodu.)

Koszt klatki bitwy, okno 1920x1080, mapa najdalej, llvmpipe (LLVM 20.1.2) na procesorze kontenera, optymalizacja 3, mediana z 15:

| Skala | Przed | Po |
|---|---|---|
| 1 | 496,0 ms (1440x810) | 542,8 ms |
| 1,5 | 539,8 ms (960x540) | 596,2 ms |
| 2 | 601,7 ms (720x405) | 596,5 ms |

U mnie od -1% do +10%, u Operatora od +6% do +27%. Różnica mieści się w szumie, który Operator opisał. Prawdziwa karta graficzna: NIE_ZMIERZONO.

## Ustalenia

1. `src-tauri/src/gpu3d/resize_leak_tests.rs`, test `a_battle_has_the_pixel_ratio_of_the_screen_and_the_map_its_own`, pętla `for scale in [1.0, 1.5, 2.0]` (drobne, nie blokuje). Brak limitu w bitwie to część reguły web, ale żaden test tego nie pilnuje: limit 2,0 (tyle wynosi limit mapy dla jakości „średnia”) przechodzi na zielono. Na jakości „niska” limit mapy to 1,0 (`mapRenderStyle.ts:134`), więc taki błąd byłby tam widoczny już przy skali 1,5. Oczekiwana poprawka: dodać skalę 3 i dla mapy blisko oczekiwać `scale.min(2.0)`, w bitwie `scale`. Można to dołożyć przy najbliższej zmianie tego pliku.

## Próbne scalenie (git merge-tree, stan z tej rundy)

| Gałąź | Wynik |
|---|---|
| wip `2f253ff38f` | konflikt tylko w `siege_tests.rs`, lista importów: zostawić `publish_guards` i `test_render_window` |
| D2-52B+41 `37bb6c453a` | konflikt w `siege_tests.rs` |
| D2-24+25+87 `98ca233b01` | konflikt w `runtime.rs` |
| D2-18+86 `52a9a2a1c2` (nowszy niż w raporcie Operatora) | konflikt w `runtime.rs` |

Kompilacji po scaleniu nie sprawdzałem; po rozwiązaniu konfliktu z wip trzeba powtórzyć `cargo test --features gpu3d --lib`.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
