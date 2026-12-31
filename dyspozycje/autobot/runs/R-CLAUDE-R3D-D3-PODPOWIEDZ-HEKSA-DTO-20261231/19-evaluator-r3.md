# R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 — Evaluator, runda 3

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: Ocena rundy 3 na commicie 404adcd919ffdc6aa9c198c3fe6ee2a781d4b84f (gałąź claude-wip/d3-podpowiedz): zakres diffu względem bazy 89691554c8, kryteria K1-K4 z 00-dispatch.md zmierzone w świeżym worktree, zgodność z raportami Operatora rundy 3 (18-operator-r3.md) i Obrony rundy 3 (16-obrona-r2.md).
ZMIANY/COMMIT: ocenione 404adcd919 (zmiany kodu od 3b208e19a2 nie ma; 404adcd919 dotyczy tylko dyspozycji). Diff od bazy 89691554c8: 23 pliki poza dyspozycjami, 818 wstawień, 37 usunięć. Wszystkie pliki kodu mieszczą się w allowliście (bridge.rs, domain/hex_tooltip_view.rs + mod.rs, tests/bridge_contract.rs, tests/hex_tooltip_view.rs, tests/suites/* tylko przez generator, src-tauri/frontend-v2/src/controller/{bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, hexTooltip.ts, hexTooltip.test.mjs}). `gra/` nietknięte, `WERSJE.md`, `playbook.json`, `render_payload.rs`, `render_frame.rs` nietknięte. Brak zmian w src-tauri/src/ i tools/ jest zgodny z rzeczywistością: most jest ogólny (jeden punkt wejścia), a listy komend w tools/ nie wymieniają rodzajów komend.
TESTY (pomiar Evaluatora, świeży worktree `kontrola/eval-WIEDZ-HEKSA-DTO-20261231-r3`, usunięty po pomiarze; CARGO_TARGET_DIR poza worktree, katalog usunięty):
- `git diff --check 89691554c8 404adcd919`: czysto (kod 0).
- `python3 tests/suites/generate.py --check` w rust-port/engine: „OK: grupy i Cargo.toml zgodne z generatorem”, kod 0.
- `cargo test --locked -p civ-engine --test suite_g01 hex_tooltip`: 6 passed, 0 failed.
- `cargo test --locked -p civ-engine --test bridge_contract`: 66 passed, 0 failed.
- Mutacja plonów (+1 food w `hexTooltip.total`, w kopii pliku, cofnięta, `cmp` zgodny): 1 test czerwony (`plain_hex_is_answered_with_its_terrain_key_and_the_tile_yield`), reszta zielona.
- Mutacji mgły Evaluator nie wykonał jako osobnej: DTO nie ma wejścia mgły (patrz ustalenie 1), więc nie ma czego mutować w sensie mgły. Mutacja z raportu Operatora (`features.is_none() → Err`) to mutacja pola stanu, nie mgły.
- Testy frontu (`node --test src/controller/*.test.mjs`, 273/273 wg Operatora) NIE powtórzone: brak node_modules w świeżym worktree. Ustalenie oparte na raporcie Operatora.
- Bramki długie (engine-testy pełne, clippy, frontend-v2, pliki CI) NIE uruchamiane przez Evaluatora; stan wg Operatora: nie uruchomione lokalnie.
BLOKADY: brak blokady technicznej. Ustalenia 1 i 2 to braki wobec kryteriów końca (K3, K2), nie blokady środowiska.
RUNDY: 3/10 (runda 3 = ta ocena; ostatni werdykt Evaluatora rundy 2: FAIL).
NASTĘPNY KROK: Operator (runda 4) domyka ustalenia 1-2 i 4; potem Evaluator i Final Control, z tym samym ID. Decyzja właściciela wymagana tylko w ustaleniu 1, jeśli Operator uzna, że K3 nie da się spełnić bez wejścia mgły (wtedy K3 do przeformułowania przez właściciela, nie przez Operatora).
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja kryteriów końca

K1 (tabela pól): spełnione. Tabela w 18-operator-r3.md, sekcja K1, zgodna z liniami weba: `main.ts:6788-6792` (`buildHexContextPanelMessage`, `map.hexes[keyOf]`, `if (!hex) return null`), `main.ts:32727-32731` (dblclick), `hexContextTooltip.ts:248-250, 331-357, 363-364, 541-544`. Sprawdzono przez `git show 07d2fbd72`. Pola „brak” są w `gaps` (8 nazw, zgodnie z `GAPS` w `hex_tooltip_view.rs` i `KNOWN_HEX_TOOLTIP_GAPS` w `hexTooltip.ts`).

K2 (zapytanie przez most): częściowo. Wariant `GetHexTooltip`, pole `hexTooltip`, adapter realny, mock i trait są w `bridge.rs`. Test kontraktu sprawdza liczbę wariantów i round-trip, nie treść odpowiedzi (patrz ustalenie 2).

K3 (cztery przypadki mgły/mapy zielone, obie mutacje czerwone): NIE spełnione dosłownie (patrz ustalenie 1).

K4 (bramki): cargo testy tematu i kontraktu zielone (pomiar Evaluatora). Pozostałe bramki wg Operatora; `bramki-przed-push --base 89691554c8` kod 0 wg Operatora na 3b208e19a2 (kod zgodny z 404adcd919).

## Ustalenia

1. [K3, rust-port/engine/tests/hex_tooltip_view.rs:1-12 i nazwy testów] Kryterium K3 wymaga czterech zielonych przypadków (widoczny, odkryty, nieodkryty, poza mapą) i dwóch czerwonych mutacji (mgły i plonów). Testy wprost przyznają, że cztery przypadki mgły nie są rozdzielone (nagłówek modułu, pkt „Fog cases ... NOT separated”). Jedyny rozdzielony przypadek to poza mapą (`off_map_hex_is_rejected`). Mutacja „mgły” z raportu Operatora (`features.is_none() → Err`) nie jest mutacją mgły, tylko warunku na danych heksa, a `hex_tooltip_view` nie przyjmuje stanu mgły, więc żadna mutacja mgły nie jest możliwa w obecnym kodzie. Oczekiwana poprawka: (a) test kontraktowy przez `CivEngineAdapter` (`EngineCommand::GetHexTooltip`) na grze z sesją mgły w trzech stanach (widoczny, odkryty-niewidoczny, nieodkryty) z asercją identycznej odpowiedzi `hexTooltip` we wszystkich trzech, plus przypadek poza mapą przez most; (b) w raporcie jawnie oznaczyć mutację z `features.is_none()` jako mutację danych, nie mgły; (c) jeśli Operator uzna, że K3 nie da się zrealizować bez wejścia mgły, zgłosić to do właściciela jako zmianę kryterium, a nie zamykać go pokryciem pośrednim.

2. [K2, rust-port/engine/tests/bridge_contract.rs:31-70, 226-229] Test kontraktu sprawdza tylko kształt i round-trip `GetHexTooltip { q: 0, r: 0 }`. Nie ma testu, że odpowiedź mostu zawiera `hexTooltip` z poprawnymi danymi dla realnego heksu (pole `hexTooltip` jest `Some`, `terrainLabelKey` i `tileYield` zgodne z `hex_tooltip_view`). Oczekiwana poprawka: dodać test mostu na `CivEngineAdapter` z grą (np. heks rownina `hctp-rownina`) i asercją `response.hex_tooltip.is_some()` oraz pól; uzupełnić o przypadek poza mapą (`engine_rejected`). Operator sam zgłasza tę lukę w BLOKADY pkt 2.

3. [Pokrycie ścieżki web, 18-operator-r3.md, sekcja K3] Raport Operatora twierdzi, że ścieżka kliknięcia (`pickHexAt`) nie filtruje heksów po widoczności, ale opiera się na `buildHexContextPanelMessage` i dblclick. Dispatch (krok 1, runda 2) wymagał sprawdzenia całej ścieżki, łącznie z `pickHexAt`. Evaluator sprawdził `gra/src/input/picker.ts:175-225` (`pixelToHex`): raycast pomija obiekty z `visible === false` (`picker.ts:~209`), ale nie znalazł w pinie 07d2fbd72 wyłączania terenu heksów nieodkrytych przez matrix-hide (matrix-hide dotyczy dekoracji). Wniosek: twierdzenie „bez filtra” jest zgodne z dostępnymi dowodami, ale raport powinien wskazać `picker.ts:175-225` w tabeli K3, bo to jedyna część ścieżki, która filtruje po `visible`. Oczekiwana poprawka: dopisek do K3 w raporcie (bez zmiany kodu).

4. [Pre-existing, poza allowlistą, do osobnego tematu] `rust-port/engine/src/domain/tile_yield_view.rs` nie ustawia `river_present` ani `zloze` w `BuildHex`, więc `tileYield` w podpowiedzi (i `GetTileYield`) nie zawiera wiersza rzeki ani produkcji złoża, które web daje (`hexContextTooltip.ts:264-279`). Błąd istnieje przed tematem; podpowiedź bierze rzekę i złoże poprawnie z `map.features`, ale pole `tileYield` dziedziczy błąd. Nie blokuje tego tematu (plik poza allowlistą), ale K1 w raporcie powinien mówić wprost, że pole „plony” jest niepełne względem weba w tych dwóch przypadkach. Oczekiwana poprawka: wpis do BACKLOG-u lub osobny temat; w raporcie dopisek.

5. [Martwa gałąź hodowli, pkt 5 raportu Operatora] Potwierdzono odczytem pinu: `builtImprovementKeys` (`hexContextTooltip.ts:248-250`) zwraca całe `improvementKeysForHex(hex)`, więc gałąź `implicitKeys` (`:543-544`) jest pusta. Brak w DTO jest poprawny. Bez poprawki; odnotowane.

6. [Zgodność z dispatchem, nieblokujące] Dispatch wymienia `src-tauri/src/` (rejestracja komendy) i `tools/` (listy komend) w allowliście. Evaluator sprawdził: most jest jednym punktem wejścia dla komend, a `tools/` nie wymienia rodzajów komend na HEAD. Brak zmian w tych katalogach jest zgodny z potrzebą. Odnotowane w raporcie operatora? Nie, warto dopisać jedno zdanie.

## Zakres diffu (zweryfikowane)

Diff od 89691554c8 do 404adcd919, poza `dyspozycje/`: 23 pliki. Wszystkie w allowliście. `rust-port/engine/tests/suites/g01.rs`, `g02.rs`, `g12.rs` i README zmieniły przypisanie modułów (`p4_1i5a_move_shot` z g01 do g02, `p6_wire_war_stores` z g11 do g12, dodany `hex_tooltip_view`). Zmiany są wynikiem generatora: `generate.py --check` daje zgodność, więc nie są ręczną edycją treści testów. To nie jest naruszenie zakresu.

Pliki `15-evaluator-r2.md` i `17-final-control-r2.md` są nieśledzone w worktree (cudze raporty), nie są w commicie. Zgodnie z raportem Operatora.

## Czego Evaluator nie zrobił

- Nie uruchomił testów frontu (brak node_modules w świeżym worktree).
- Nie uruchomił bramek długich i tylko-CI.
- Nie wykonał mutacji mgły jako takiej (brak wejścia mgły w DTO).

## Sprawdzone w pinie 07d2fbd72

- `main.ts:6788-6792` `buildHexContextPanelMessage`: `if (!hex) return null`, bez filtra widoczności.
- `main.ts:7016`, `:7035` (wywołania bez filtra).
- `main.ts:32727-32731` dblclick: `pickHexAt` → `showHexContextPanel`, bez filtra.
- `main.ts:13688-13692` `showHexContextPanel`: tylko `hexDetailHex` i `refreshD1bHud`, bez filtra.
- `input/picker.ts:175-225` `pixelToHex`: raycast z pominięciem `visible === false` (patrz ustalenie 3).
- `hexContextTooltip.ts`: brak sprawdzeń fog/visible/explored (jedyne `visible` to bramka Lamy po typie cywilizacji, `:349`).
