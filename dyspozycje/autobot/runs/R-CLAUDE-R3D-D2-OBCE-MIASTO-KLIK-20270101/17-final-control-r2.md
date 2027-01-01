# FINAL CONTROL, runda 2/10: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 (D2-72)
GOAL: Klik widocznego obcego miasta bez zaznaczonej jednostki otwiera w main to samo okno wyboru co web, a oba przyciski działają jak w web (Informacja: panel heksu miasta; Dyplomacja: BRAK, D6-98).
ZMIANY/COMMIT: Zbadany stan 79a3d17fc1706ba77fb9f6af7bcb97e2b1aaca72 (gałąź claude-wip/d2-obce-miasto, baza 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b jest przodkiem; 5 commitów własnych). Allowlista: OK. Zmienione pliki: src-tauri/src/gpu3d/{foreign_city_pick.rs (A), map_click.rs, mod.rs, runtime.rs, state_event.rs, testdata/map-press.json}; src-tauri/frontend-v2/src/{controller/foreignCityPick.ts (A), main.ts, main.mapState.test.mjs}; dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/{00-dispatch.md, 10-operator-r1.md, tabela.md}. Brak zmian w lib.rs, locales/, gra/, rust-port/, .github/, package.json i lock. `git diff --check` rc=0. Żadnych zmian kodu przez Final Control, brak commitów.
TESTY: (zob. tabela K1 niżej)
BLOKADY: Brak blokad technicznych. Niezmierzone lokalnie: natywne okno Tauri i Windows (NIE_ZMIERZONO, zgodnie z dispatchem); bramki długie i CI-only (zob. niżej); Rust-owa mutacja cofnięcia (zob. K1.2).
RUNDY: 2/10
NASTĘPNY KROK: Integracja przez orkiestratora po decyzji o notach (punkty 2 i 3 niżej są nieblokujące). Zalecane: dopisać asercję na wiersz miasta albo zawęzić zdanie „Zgodne” w tabela.md (nota 2).
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcia zarzutów

1. NAPRAW (wykonane w 79a3d17). Komentarz w src-tauri/frontend-v2/src/main.mapState.test.mjs:703 brzmi już „round 2 addendum, point 1”. Grep `DOPISEK` w kodzie nie daje trafień w nowych liniach. `tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b --head HEAD`: 0 trafień, rc=0. Ostrzeżenia „MIAST” (ID tematu w komentarzach, m.in. main.mapState.test.mjs:703, foreignCityPick.ts:3, foreign_city_pick.rs:2) nie blokują zgodnie z samym narzędziem.

2. NAPRAW (nieblokujące, nota). Zarzut jest zasadny. Test „information at a foreign city…” (main.mapState.test.mjs) sprawdza obrys heksu, `[data-hex-selection] [data-role="hex-info"]`, zamknięcie okna i `cityPickClosed`, ale nie sprawdza wiersza `hex-city`. Fixture ma w klatce tylko miasta gracza, więc wiersz miasta nie jest w tym teście pokryty. Tabela.md (wiersz 6 i sekcja „Zgodne”) opisuje wiersz miasta jako zgodny, ale warunkowo („tylko wtedy, gdy miasto jest w klatce mapy”) i przyznaje brak asercji. Teza nie jest fałszywa: `hexInfoPanel.ts:146-152` buduje wiersz z `frame.cities`, a `scene.rs:2232` wskazuje, że klatka niesie także miasta ukryte mgłą, więc dla widocznego obcego miasta wiersz najpewniej się pojawia. Nie zweryfikowałem tego testem. Nie blokuje zgodnie z dispatchem.

3. ODDAL (zarzut spełniony pomiarem). Bramki zostały uruchomione na 79a3d17 przez Final Control. Wyniki w tabeli K1 i w sekcji TESTY. Pozostałe nie-uruchomione bramki są CI-only albo wymagają `--pelne` (zob. niżej).

## Tabela K1: kryteria końca (dispatch i dopiski rund), pomiar na 79a3d17

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 tabela.md: element web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA / BRAK | `runs/.../tabela.md`: 12 wierszy z elementem web `plik:linia @07d2fbd72`, stanem PRZED (baza) i PO. Wiersze 1–5, 8–12 ZROBIONE (8–12 „bez zmian” lub z uzasadnieniem). Wiersz 6 „ZROBIONE z RÓŻNICAMI” (sekcja runda 2 wymienia różnice: magazyn, miasto-państwo, konny, danina, HUD). Wiersz 7 BRAK, D6-98. Zgodne z dopiskiem rundy 2, pkt 1–2. | spełnione |
| K1.2a Test przez prawdziwą trasę: klik okna 3D → zdarzenie → okno w main → przyciski | Rust: `click_on_a_visible_foreign_city_without_selection_offers_the_choice` (map_click.rs) przechodzi przez `run_click` i `FOREIGN_CITY_PICK_EVENT`; cargo test --features gpu3d --lib: 487 passed, 0 failed. JS: test „\"information\" at a foreign city…” klika prawdziwy `.civ-cfp [data-act="info"]`; pełny plik `main.mapState.test.mjs`: 24 pass, 0 fail. | spełnione |
| K1.2b Miasto we mgle nic nie zdradza (brak okna) | Kolejność `ClickOrder::Hint` przed `ForeignCity` w map_click.rs; test „city in the fog” (map_click.rs) przechodzi w 487/0. Tabela wiersz 10 z poprawnym odniesieniem do web :32543 (podpowiedź); :32631 w tabeli jest nieprecyzyjne (nota 4). | spełnione |
| K1.2c Z zaznaczoną jednostką zachowanie jak dziś | `click_on_a_foreign_city_marches_next_to_it` i asercja `reloaded(w.click(OSTIA))` w testach map_click przechodzą w 487/0; `map-press.json` wpis „a foreign city” bez `select` dostał nowe zdarzenie (nie ten sam przypadek co „z zaznaczeniem”). | spełnione |
| K1.2d Czerwienieje po cofnięciu | JS: usunięcie wywołania `deps.showHex` w `controller/foreignCityPick.ts` → `node --test src/main.mapState.test.mjs`: „not ok 22 - \"information\" at a foreign city…”, fail 1 (log: log-R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101-fc2/mut-showhex-full.log). Plik przywrócony z kopii, cmp OK, ponowny przebieg 24/0. Rust: cofnięcie `ClickOrder::ForeignCity` nie zostało zmutowane; przez analizę test wymaga `close_foreign_pick().is_some()` i `refuses`, więc musi paść. | spełnione (JS zmierzone; Rust przez analizę) |
| K1.3 Teksty z locales PL i EN | Dispatch pozwala na brak nowych tekstów (wiersz 12). Diff nie dotyka locales/. Klucze `cfp-*` używane w `ui/cityForeignPick.ts` istnieją w `locales/pl/ui-notices.ftl` i `locales/en/ui-notices.ftl`. `npm run harness:i18n`: WYNIK PASS rc=0; `harness:i18n:mutate`: rc=0 (czerwień oczekiwana w mutancie). | spełnione |
| K1.4a Istniejące testy nie usunięte ani nie osłabione | Liczba testów #[test] w map_click.rs: 42 → 43. Usunięte linie w testach: tylko `reads` (rozszerzony o `openForeignCity`) i doc-komentarz; zmiana expectation w `map-press.json` „a foreign city”: `["press"]` → `["press","openForeignCity"]` (zamierzona zmiana zachowania: klik bez zaznaczenia otwiera wybór; wzmacnia test, nie osłabia). Żadna asercja nie została usunięta. | spełnione (z notą o zmianie expectation) |
| K1.4b Bramki zielone: cargo test --features gpu3d --lib | `RUSTUP_TOOLCHAIN=1.100.1`, pod flock i timeout: 487 passed, 0 failed, 14 ignored, rc=0. | spełnione |
| K1.4c cargo clippy z cechą | `cargo clippy --features gpu3d --all-targets -- -D warnings`: rc=0. | spełnione |
| K1.4d cargo clippy bez cechy | `cargo clippy --all-targets -- -D warnings`: rc=0. | spełnione |
| K1.4e cargo fmt --check | rc=0. | spełnione |
| K1.4f git diff --check (baza..HEAD) | rc=0, bez wyjścia. | spełnione |
| K1.4g frontend tsc (npm run typecheck) | rc=0. | spełnione |
| K1.4h npm run check | `WYNIK` wszystkich skryptów, rc=0 (check-no-logic-imports, verify-pin-copies, verify-repin-*, verify-port-completeness: wyjątków=1, bez wpisu=0). | spełnione |
| K1.4i node --test całego zestawu | 109 plików `*.test.mjs` z src/ i tools/ (jawna lista): tests 1069, pass 1062, fail 0, skipped 7, rc=0. | spełnione |
| K1.4j harness:i18n, harness:i18n:mutate, typecheck:harness | rc=0, rc=0, rc=0. | spełnione |
| K1.4k Kod po angielsku: check-new-code-en.mjs --base 92c0d6b7c6 --head HEAD | 0 trafień (blokujących), 3 ostrzeżenia z ID tematu, rc=0. | spełnione |
| K1.4l Bramki przed push: node tools/bramki-przed-push.mjs --base 92c0d6b7c6 | Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-repin-render3, frontend-v2-testy-node, frontend-ci-sciezki-testy, testdata-gen-testy. Czerwone: 0. Nie uruchomiono (bez `--pelne`): gpu3d-lokalnie, bridge-contract-cjs, src-tauri-clippy (zastąpione moim clippy). CI-only: bridge-contract.yml, frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. | spełnione w zakresie szybkim; długie niezmierzone (nota 5) |
| K1.4m bridge_contract | Dispatch wymaga go tylko po zmianie lib.rs. Diff nie zawiera lib.rs. | nie dotyczy |
| Allowlista i izolacja | Zmiany tylko w allowlistcie (gpu3d/**, frontend-v2/** bez package.json i lock, runs/R-CLAUDE-…/**). Merge-base z bazą = baza. Brak gra/, rust-port/, .github/. | spełnione |

Niemierzalne / poza zakresem Final Control:
- Natywne okno Tauri i Windows: NIE_ZMIERZONO (zgodnie z dispatchem).
- Mutacja Rust (cofnięcie ClickOrder::ForeignCity) nie została wykonana; wynik podany przez analizę testu.

## Pozostałe uwagi (nieblokujące)

3. `tabela.md` wiersz 6 i sekcja „Zgodne”: teza o wierszu miasta nie ma asercji w teście (zarzut 2). Dodać asercję `hex-city` z fixture zawierającym miasto obce w `frame.cities` albo zawęzić zdanie do warunku.
4. `tabela.md` wiersz 10: „klik `:32631`” wskazuje na blok `showCityUnitPick`, a nie na podpowiedź mgły. Podpowiedź to `gra/src/main.ts:32543`. Nie wpływa na wynik.
5. Bramka `gpu3d-lokalnie` wymaga `--pelne` (nie uruchomiona). Zalecane uruchomienie przez integrację albo CI, bo zmienia się `gpu3d/map_click.rs`, `runtime.rs` i `state_event.rs`.
6. `foreignCityPick.ts` `onInfo` wywołuje `close(true)` (focusMap), a web nie przekazuje fokusu. Różnica drobna i udokumentowana w kodzie przez `focusMap` wiersz `cityPickClosed`. Nie blokuje.
7. `showForeignCityHex` w main.ts jest ustawiane dopiero po renderze mapy (`showForeignCityHex?.(hex)`). Wywołanie przed renderem jest cichym no-op. Praktycznie nieosiągalne w obecnym przepływie, bo okno pojawia się po kliknięciu na mapę, ale warto odnotować.

## Werdykt

PASS-WITH-NOTES. Wszystkie kryteria K1 mierzalne na 79a3d17 są spełnione. Zarzut 1 jest już naprawiony. Zarzut 2 jest zasadny, ale nieblokujący. Zarzut 3 jest zamknięty pomiarem. Nie ma wady wymagającej kolejnej rundy.

Pliki pomocnicze (logi): /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101-fc2/
Worktree tymczasowy fc-BCE-MIASTO-KLIK-20270101-r2 i katalog .target zostały usunięte po zakończeniu.
