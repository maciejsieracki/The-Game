# Final Control r1: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231
GOAL: Okno map3d pokazuje nad obleganym miastem to samo co web.
ZMIANY/COMMIT: oceniany stan `a540cddb6a455c88a48fa9a634e25c36c29e17bb` (gałąź `claude-wip/d2-napisy-oblezenia`). Merge-base z bazą `1f6c8607acf3ac274b21bc2d1b99e5f8a58ad072` to ta baza. Zmienionych plików 17, wszystkie w allowliście (`src-tauri/src/gpu3d/**`, `rust-port/renderer/src/labels/**`, `locales/**`, katalog runu). `00-dispatch.md` od `f34f904e96` bez zmian. Final Control nic nie poprawiał i nie commitował.
RUNDY: 1/10
BLOKADY: brak przed push na gałąź `-fc`. Do integracji: konflikty scalenia z wip (uwaga 1).
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

| # | Zarzut | Sprawdzenie na `a540cddb` | Orzeczenie |
|---|---|---|---|
| 1 | Płótna w `painted` rosną przy zmianie rozmiaru | `siege_labels.rs:117` i `:129-135`: zostają tylko płótna z bieżącej klatki. `:157-160`: po zniknięciu napisu zwalniane są quady. Test `resizing_the_window_keeps_one_canvas_per_besieged_city` zielony. Mutacja „trzymaj wszystkie”: czerwony, left 122, right 2. Mutacja bez zwalniania quadów: czerwony, left 2, right 1. Po stronie GPU siatki spoza klatki są usuwane (`draw.rs:2301`), a `with_frame` wyjmuje quady klatki z listy. | **ODDAL**: zarzut był trafny, poprawka potwierdzona, nic nie zostaje do naprawy |
| 2 | Brak testu ścieżki DPI i `pixelRatio`; asercja, która nie może być czerwona | `window_redraw_places_the_label_by_css_pixels_at_any_pixel_ratio` (`siege_label_tests.rs:349`) idzie przez `World::draw_window`. Bufory: 960x600 (DPI 1, daleko), 2560x1600 (DPI 2, blisko), 960x600 (DPI 2, daleko). Mutacja `css = (size.0, size.1)`: czerwony, „far-dpi1: no label at (440.19, 260.77, 79.62, 37.73)”. `assert_eq!(sizes[0], sizes[1])` usunięte; stały rozmiar CSS sprawdza teraz nowy test. Wiersz 14 `tabela.md` wskazuje ten test. | **ODDAL**: jak wyżej |
| 3 | Komentarz `set_hover` opisywał `frame_billboards` | `runtime.rs:854-874` to `frame_billboards` z własnym komentarzem, `:875-877` komentarz `set_hover`, `:878` `fn set_hover`. Diff `59610b0651..HEAD` w tym pliku to samo przeniesienie 3 linii. | **ODDAL**: jak wyżej |
| 4 | Znak U+2694 cieńszy, a tabela miała ZROBIONE | Na `porownanie-web-port.png` (x3) znak w porcie jest cieńszy i węższy. Wiersz 7 ma „RÓŻNICA (czcionka renderera)”, różnica jest też w „Uwagach”. Kod renderera bez zmian od `59610b0651`. | **ODDAL**: jak wyżej |

Żadnego `NAPRAW` ani `DO DECYZJI CZŁOWIEKA`.

## Kryteria końca (pomiar na `a540cddb`)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: `tabela.md` element, web plik:linia, port przed i po, ZROBIONE / RÓŻNICA / BRAK | Plik istnieje, 22 wiersze w tym układzie. `git show 07d2fbd72:gra/src/main.ts`: pętla `:17567-17568`, kotwica `:17569-17571`, styl `:17582-17588`, rzut i `z > 1` `:17616-17626`; `units.ts:6515-6518` i `worldOverlayLayer.ts` zgodne. | spełnione |
| K2: zrzuty port i web tej samej sytuacji obok siebie, z bliska i z daleka, różnice wypisane | Obejrzany `porownanie-web-port.png`: near, far i oba x3. Stan ten sam (oblężone „Testpolis”), mapy różne, co tabela podaje. Zrzut portu odtworzony na tym SHA (`CIV_GPU3D_SIEGE_LABEL_DIR`), `near.png` zgodny z kompozycją. Wypisane różnice: znak, licznik, ostrość, język, mapy, wysokość ramki. Zrzutu web nie renderowałem ponownie (pin bez zmian). | spełnione |
| K3a: napis pojawia się i znika ze stanem oblężenia; test przez listę okna czerwienieje po cofnięciu | `cargo test --locked --features gpu3d --lib siege_label -- --nocapture --test-threads=1`: 6/6, bez `SKIPPED`. Mutacja usuwająca wywołanie `siege_label_batches` z `frame_billboards`: 5 z 6 czerwonych, m.in. test listy (left 0, right 1). | spełnione |
| K3b: nie zdradza miast ukrytych we mgle (jak web) | Web nie filtruje mgły (`main.ts:17567-17568`, `cities` to pełna lista z `:2243`), a `web-mgla.png` pokazuje napis nad nieodkrytym heksem. Port robi tak samo: test mgły zielony; mutacja z filtrem `fog_visible` czerwona (left 0, right 1). | spełnione w brzmieniu „jak web” (uwaga 2) |
| K4a: istniejące testy nie usunięte ani nie osłabione | Względem bazy jedyny zmieniony plik testów to nowy `siege_label_tests.rs`. Usunięta w rundzie asercja porównywała dwa wyniki `layout_r5` i nie mogła być czerwona. | spełnione |
| K4b: src-tauri `cargo test --features gpu3d --lib` | 405 passed, 0 failed, 14 ignored, bez `SKIPPED` | spełnione |
| K4c: src-tauri clippy z cechą i bez, `-D warnings` | oba kod 0 | spełnione |
| K4d: `cargo fmt --check` (src-tauri, renderer), `git diff --check` od bazy | kod 0 | spełnione |
| K4e: frontend-v2 `tsc`, `node --test` (jawna lista), `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | wszystkie kod 0; `node --test`: 888, pass 882, fail 0, skipped 6 | spełnione |
| K4f: KOD-EN `check-new-code-en.mjs --base 1f6c8607a --head HEAD` | 0 trafień, kod 0 | spełnione |
| K4g: `node tools/bramki-przed-push.mjs --base 1f6c8607a` | kod 0, „szybkie bramki zielone; dlugie i tylko-CI bramki NIE URUCHOMIONO” | spełnione (zakres szybki) |
| K4h: `bridge_contract` po zmianie `lib.rs` | `lib.rs` niezmieniony | nie dotyczy |

Dodatkowo (poza bramkami dispatchu): renderer `--lib`, `labels_anchors`, `labels_layout`, `labels_scenes`: 125 + 8 + 7 + 4, wszystkie zielone; clippy renderera kod 0; testy `rust-port/i18n` 6/6.

Nie zmierzone:
- natywne okno Tauri i Windows: zakaz uruchamiania w dispatchu (NIE_ZMIERZONO);
- długie i tylko-CI bramki: pełne testy renderera i `web_compare`, `client-testy`, `bridge-contract-cjs`, MSRV, `harness:mapa-duza`, `harness:newgame`, nie uruchamiane.

## Uwagi (nie wymagają poprawki przed push)

1. Integracja: próbne `git merge-tree` z lokalnym `origin/rust-port-wip/civ3-claude-20261220` (`99b3709d27`, bez fetch) daje konflikty w `locales/pl/common.ftl`, `locales/en/common.ftl` i `src-tauri/src/gpu3d/mod.rs`. W `.ftl` zostawić oba bloki kluczy. W `mod.rs` zachować `siege_labels::set_language(...)` razem z nowym `set_map_window_language(...)` z wip. Po rozwiązaniu uruchomić bramki na drzewie scalonym. Scalenia z `017eafde09`, `d2-podpowiedzi-r5` (`dcee7a62a4`), `d2-bitwa-r5` (`9dff480385`), `d2-ladowanie` (`b1acb1bf91`) i `d2-adapter-r3` (`ae9da8ee9b`) są bez konfliktów.
2. Kryterium 3 dispatchu („nie zdradza miast ukrytych we mgle (jak web)”) ma przesłankę sprzeczną z webem. Rozstrzyga stała dyspozycja właściciela: robić jak web. Pytania do właściciela nie ma.
3. Licznik poddania i jego podpowiedź: BRAK, czekają na D3-64 (tabela, wiersze 10-12). Po D3-64 potrzebny dalszy temat.
4. `REJESTR-PROSB-I-ZADAN.md` nie ma wpisu o tym temacie; plik jest poza allowlistą, wpis należy do orkiestratora.

NASTĘPNY KROK: push na `rust-port-wip/claude-d2-napisy-oblezenia-fc`, potem integracja orkiestratora z rozwiązaniem konfliktów z uwagi 1.
