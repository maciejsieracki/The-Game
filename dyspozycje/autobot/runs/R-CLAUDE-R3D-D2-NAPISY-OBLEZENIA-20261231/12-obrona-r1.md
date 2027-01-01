STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231
GOAL: Okno map3d pokazuje nad obleganym miastem to samo co web (pin 07d2fbd72).

ZMIANY/COMMIT: `b472b9fb0e78aaa4623250e09d36578918478bcd` (kod, testy, tabela; baza rundy `fb750c0e87`), ten raport i raport Evaluatora w kolejnym commicie. Gałąź `claude-wip/d2-napisy-oblezenia`.
- `src-tauri/src/gpu3d/siege_labels.rs`
- `src-tauri/src/gpu3d/siege_label_tests.rs`
- `src-tauri/src/gpu3d/runtime.rs` (tylko przeniesienie komentarza)
- `runs/<ID>/tabela.md`

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — `siege_labels.rs:117` i `:129-135`: płótna z poprzedniej klatki są zabierane (`std::mem::take`), w `painted` zostają tylko te użyte w bieżącej. `:156-160`: gdy któryś napis zniknął, zwalniany jest też `BillboardCache`, bo jego quad trzyma płótno (także przy nieruchomej kamerze). Nowy test `resizing_the_window_keeps_one_canvas_per_besieged_city` (`siege_label_tests.rs:290`): 120 rozmiarów okna, DPI 1 i 1.5, `pixelRatio` 0.75, dwa miasta, liczone są płótna faktycznie żywe w pamięci (`Weak`). Po poprawce 2, po zdjęciu jednego oblężenia 1, po zdjęciu obu 0. Mutacja przywracająca trzymanie wszystkich: czerwony, `left: 122, right: 2`. Mutacja bez zwalniania quadów: czerwony, `left: 2, right: 1`.
2. PRZYJMUJĘ — nowy test `window_redraw_places_the_label_by_css_pixels_at_any_pixel_ratio` (`siege_label_tests.rs:349`) idzie przez `test_render_window` (`World::draw_window`) i sprawdza na obrazie ramkę w `web_box * (cel/CSS)`: DPI 1 daleko (cel 960x600, `pixelRatio` 0.75), DPI 2 blisko (cel 2560x1600, CSS 1280x800), DPI 2 daleko (cel 960x600). Mutacja `css = (size.0, size.1)` w `runtime.rs`: czerwony, `far-dpi1: no label at (440.19, 260.77, 79.62, 37.73)`. Asercja `assert_eq!(sizes[0], sizes[1])` usunięta razem z `sizes`. Wiersz 14 w `tabela.md` wskazuje nowy test.
3. PRZYJMUJĘ — `runtime.rs`: `frame_billboards` z komentarzem (od `:854`) stoi teraz przed komentarzem `set_hover` (`:875-877`), który jest bezpośrednio nad `fn set_hover` (`:878`). Diff to tylko przeniesienie 3 linii.
4. PRZYJMUJĘ — obejrzałem `porownanie-web-port.png` (x3): znak w porcie jest cieńszy i węższy. `tabela.md` wiersz 7: „RÓŻNICA (czcionka renderera)”, dopisane też w „Uwagach” jako różnica. Kod bez zmian.

## TESTY (Rust 1.100.1)

- `cargo test --features gpu3d --lib`: 405 passed, 0 failed, 14 ignored (403 + 2 nowe). Po tym przebiegu clippy wskazał w pomocniku testu zbędne domknięcie (`sort_by_key`); po poprawce tej jednej linii ponownie `--lib siege_label`: 6 passed, 0 failed. Pełnego zestawu po tej linii nie powtarzałem.
- `cargo clippy --all-targets -- -D warnings` z cechą `gpu3d` (po poprawce) i bez: kod 0. `cargo fmt --check`: kod 0. `git diff --check`: kod 0.
- frontend-v2: `typecheck`, `node --test` (888: 882 pass, 6 skip, 0 fail), `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0.
- `check-new-code-en.mjs --base 1f6c8607ac --head HEAD`: 0 trafień (na `b472b9fb0e`).
- `bramki-przed-push.mjs --base 1f6c8607ac`: kod 0, szybkie bramki zielone. Długie i „tylko CI” NIE URUCHOMIONE przez narzędzie.
- Renderer (`rust-port/renderer`) w tej rundzie bez zmian; jego testów nie powtarzałem. `bridge_contract` niepotrzebny (`lib.rs` bez zmian).
- Scalenia próbne (`git merge-tree`) bez konfliktu: `245eac8372`, `a3d446a87f`, `06c5691cf9`, `c1c93a35e7`, `fc1c3a68be`, `1bc51b718c`, `d050e5928c`, `bc02bd0fe7`, `01c2b0bdea`, `c72a4907b5`, `747b807dd0`, `d85d3ad7da`, `514eb8103d`, `cff160a02d`. Konflikt tylko `1b3f2f2985` (dwa `expected-*-diffs.json`), jak w ocenie.

## Uwagi

- Licznik poddania z podpowiedzią i odświeżaniem: BRAK, czeka na D3-64.
- Mgła: bez zmian, jak w webie (`main.ts:17567-17568`).
- Natywne okno i Windows: NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: ponowna ocena / Final Control na tym samym ID i gałęzi.
DEPLOY/PUSH: NIE WYKONANO
