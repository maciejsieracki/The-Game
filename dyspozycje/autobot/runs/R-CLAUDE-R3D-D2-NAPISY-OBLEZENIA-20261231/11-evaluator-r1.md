STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231
GOAL: Okno map3d pokazuje nad obleganym miastem to samo co web (pin 07d2fbd72).

ZMIANY/COMMIT: oceniany `fb750c0e87fb0ca180085dfebf76db248c7172c6` (kod w `59610b06`), baza `1f6c8607ac`. Evaluator nie zmieniał kodu i nie commitował; dodał tylko ten raport (niezatwierdzony).

Zakres diffu (15 plików, przeczytany cały): mieści się w allowliście. `rust-port/renderer/src/labels` to dodatkowa funkcja `layout_r5_titled` (parametr tytułu); `layout_r5` zachowuje się jak przedtem. `engine/src`, `gra/`, `.github/`, `siege_tests.rs`, `city-attack.json` i `object_batches_with_units` nietknięte. Testy istniejące nie usunięte ani nie zmienione.

## Kryteria końca (mierzone we własnym świeżym worktree)

1. `tabela.md`: PRAWDA. Sprawdziłem w `git show 07d2fbd72` linie 17565-17628 i 44270 oraz `worldOverlayLayer.ts:8`. Dwa wiersze wymagają korekty (ustalenia 2 i 4).
2. Zrzuty web i port z bliska i z daleka: PRAWDA (obejrzane). Różnice wypisane, poza grubością znaku mieczy (ustalenie 4). Zrzuty portu powstały przy skali 1, więc „far” nie przechodzi ścieżką okna z `pixelRatio` 0.75 (ustalenie 2).
3. Pojawia się i znika ze stanem, test przez listę okna czerwienieje po cofnięciu: PRAWDA. Po usunięciu wywołania z `frame_billboards` 3 z 4 testów czerwone. Po dodaniu filtra mgły czerwony test mgły.
   Mgła: port jak web. `refreshSiegeHtmlLabels` (main.ts:17567-17568) nie sprawdza mgły, `web-mgla.png` to potwierdza. Stała dyspozycja właściciela 2026-12-24 rozstrzyga na rzecz webu. Dosłowne „nie zdradza miast ukrytych we mgle” nie jest więc spełnione, świadomie i zgodnie z webem; do wiadomości orkiestratora, nie do Obrony.
4. Testy nie osłabione, bramki zielone: PRAWDA.

Licznik poddania: BRAK, zgodnie z dispatchem (czeka na D3-64). W `SiegeViewDto` nie ma pola prognozy.

## Wady (dla Obrony)

1. Pamięć płócien napisu rośnie bez ograniczeń. `src-tauri/src/gpu3d/siege_labels.rs:82` i `:124-127`: `painted` ma klucz `(język, nazwa, scale.to_bits())` i nic go nigdy nie usuwa. `scale = szerokość celu / szerokość CSS`, a cel jest zaokrąglany w dół, więc przy `pixelRatio` różnym od skali okna prawie każda szerokość okna daje nową wartość.
   Pomiar sondą (tymczasową, usuniętą): miasto oblężone, zmiana szerokości 1200-1599 px przy `pixelRatio` 0.75 i DPI 1 daje 5 -> 305 płócien i 0.48 -> 9.2 MB; kolejne 400 szerokości przy DPI 1.5 daje 429 płócien i 12.9 MB. To jedno miasto; każde następne mnoży wynik. Każde nowe płótno to też ponowne malowanie z cieniem w wątku renderu.
2. Ścieżka DPI i `pixelRatio` nie ma testu. `src-tauri/src/gpu3d/siege_label_tests.rs:25` i `:102`: wszystkie testy mają rozmiar CSS równy rozmiarowi celu. Mutacja w `runtime.rs` (`css = (size.0, size.1)` zamiast `rig.client_rect()`): 4 z 4 zielone. Asercja `:314` `assert_eq!(sizes[0], sizes[1], "CSS size at any distance")` porównuje dwa wyniki `layout_r5` dla tej samej nazwy, nie obraz, więc nie może być czerwona. Wiersz 14 tabeli opiera się na „test near = far”.
   Sam kod pozycjonuje poprawnie: sondą przez `test_render_window` znalazłem ramkę w oczekiwanym miejscu przy DPI 1, 1.25, 1.5 i 2, z bliska i z daleka. Brakuje tylko testu.
3. `src-tauri/src/gpu3d/runtime.rs:854-856`: nową funkcję `frame_billboards` wstawiono między komentarz dokumentacyjny `set_hover` a `set_hover`. Komentarz „Sets the frame hover...” opisuje teraz `frame_billboards`, a `set_hover` został bez opisu.
4. `tabela.md` wiersz 7: znak U+2694 jest w porcie wyraźnie cieńszy i nieco węższy niż w webie (widać na `porownanie-web-port.png`, powiększenie x3; czcionka renderera). Tabela ma ZROBIONE, a różnica nie jest wypisana. Wystarczy poprawka tabeli.

## Uwagi bez działania w tej rundzie

- Język: przewód `set_language` w `mod.rs` nie ma testu (wymaga aplikacji Tauri). `EN` tylko przy zapisanym wyborze jest udokumentowane.
- Ostrość przy `pixelRatio` < DPI: RÓŻNICA uczciwie wpisana przez Operatora.

TESTY (worktree `eval-APISY-OBLEZENIA-20261231-r1` na `fb750c0e87`, Rust 1.100.1):
- `cargo test --features gpu3d --lib`: 403 passed, 0 failed, 14 ignored (zgodne z raportem Operatora).
- `cargo clippy --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --check` (src-tauri, renderer), `git diff --check`: kod 0.
- renderer: `--test labels_layout --test labels_anchors`, `--lib labels`, clippy `--features gpu`: kod 0. `rust-port/i18n` `cargo test`: kod 0.
- frontend-v2: `typecheck`, `node --test` (888: 882 pass, 6 skip, 0 fail), `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0.
- `check-new-code-en.mjs --base 1f6c8607ac --head HEAD`: 0 trafień.
- `bramki-przed-push.mjs --base 1f6c8607ac`: kod 0 (szybkie zielone; długie i „tylko CI” nie uruchomione przez narzędzie). `bridge_contract` niepotrzebny (`lib.rs` bez zmian).
- Mutacje: `css = cel` -> 4/4 zielone (ustalenie 2); bez wywołania napisu -> 3 czerwone; filtr mgły -> 1 czerwony.
- Scalenia próbne (`git merge-tree`) bez konfliktu: `245eac8372`, `a3d446a87f`, `06c5691cf9`, `c1c93a35e7`, `fc1c3a68be`, `1bc51b718c`, `d050e5928c`, `bc02bd0fe7`, `01c2b0bdea`, `c72a4907b5`, `747b807dd0`, `d85d3ad7da`, `514eb8103d`, `cff160a02d`. Konflikt tylko `1b3f2f2985` (dwa `expected-*-diffs.json`).
- Natywne okno i Windows: NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Obrona (ustalenia 1-4), potem ponowna ocena na tym samym ID i gałęzi.
DEPLOY/PUSH: NIE WYKONANO
