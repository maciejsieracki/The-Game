# R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 — Obrona, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: most udostępnia zapytanie `GetHexTooltip { q, r }` z danymi podpowiedzi heksa wg weba (pin 07d2fbd72): teren, złoże, ulepszenia, rzeka, las, plony, miasto. Mgła jak web (web nie filtruje podpowiedzi po widoczności), teksty jako klucze i18n. Dane dla D2-12; bez UI.
ZMIANY/COMMIT: commit obrony na gałęzi `claude-wip/d3-podpowiedz` (baza `e4bf655b54`, SHA ostatniego commita w polu `commit` odpowiedzi strukturalnej). Allowlista: `rust-port/engine/src/domain/hex_tooltip_view.rs`, `rust-port/engine/tests/hex_tooltip_view.rs`, `src-tauri/frontend-v2/src/controller/hexTooltip.ts`, `src-tauri/frontend-v2/src/controller/hexTooltip.test.mjs`, raport `24-obrona-r4.md`. `tile_yield_view.rs` NIETKNIĘTE. Poza allowlistą: brak. `gra/`, `WERSJE.md`, `playbook.json`, `src-tauri/src/`, `tools/` nietknięte. Cudze nieśledzone raporty (`15-`, `17-`, `19-`, `21-`, `23-`) NIE dodane do commita.
TESTY: (szczegóły w sekcji TESTY niżej)
BLOKADY: brak technicznych. Zarzut 2 (nit, lokalizacja DTO) zostawiony właścicielowi (DO DECYZJI CZŁOWIEKA). Pełny `cargo test` silnika i src-tauri, bramki długie i tylko-CI nie uruchomione w tej rundzie (patrz TESTY).
RUNDY: 4/10 (obrona rundy 4 po FAIL Evaluatora, ustalenie 1 przyjęte; zarzut 2 do decyzji właściciela).
NASTĘPNY KROK: Evaluator i Final Control rundy 4 z tym samym ID, na nowym commicie. Gałąź NIE jest READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (runda 4)

1. PRZYJMUJĘ — zarzut trafny co do rzeki. Naprawione w `hex_tooltip_view.rs`, bez zmiany `tile_yield_view.rs`.
   - Dowód przyczyny: `tile_yield_view.rs:133` buduje `BuildHex::new` bez `river_present`, więc `total` i `parts` nie mają rzeki.
   - Naprawa: `hex_tooltip_view.rs:205` `let tile_yield = full_tile_yield(q, r, &build_hex, era_view)?;`. Funkcja `full_tile_yield` (`:290`) liczy `total` przez `hex_tile_yield(data, hex, Some(era))` z pełnym `BuildHex` (`river_present` ustawione w `:202`). Breakdown idzie w kolejności web: teren, las, rzeka (`:323` `if hex.river_present`, delta z modyfikatora `Rzeka`), ulepszenia. Produkcja jak w `tile_yield_view`.
   - Korekta do zarzutu, dotyczy złoża: web nie ma wiersza „produkcja złoża” w `yieldParts` (`gra/src/ui/hexContextTooltip.ts:282-300`). Web przekazuje `zloze` do `tileYield` (`hexContextTooltip.ts:264`), ale obie funkcje, z których liczy plony, ignorują `zloze`: `oreYieldFromImprovements` (`gra/src/game/terrain-improvements.ts:201-216`, parametr `zloze` nieużywany) oraz `territoryResourceYieldForImprovement` (`terrain-improvements.ts:312`, komentarz „`zloze` — ignorowane”). Rust ma to samo: `improvements.rs:935` (`_zloze`), `improvements.rs:987-990` (`_zloze`). Złoże więc nie zmienia plonów ani w webie, ani w silniku. Jedyna brakująca część to rzeka.
   - Usunięto `tileYieldRiverAndDeposit`: z `GAPS` (`hex_tooltip_view.rs:374`, teraz `[&str; 8]`), z dokumentacji pól `tile_yield` (`:76-82`) i `gaps` (`:91-98`), z `tests/hex_tooltip_view.rs` (asercja zmieniona na `assert_eq!(plain.gaps.len(), 8)`), z `KNOWN_HEX_TOOLTIP_GAPS` w `hexTooltip.ts` (`:29-38`) i z `hexTooltip.test.mjs` (`length` 9 → 8). Operatorowa zmiana rundy 4 (dopisanie gapu) jest cofnięta.
   - Dodane testy (`rust-port/engine/tests/hex_tooltip_view.rs`):
     - `river_hex_yield_carries_the_river_row_and_the_web_total` (`:110`): plains z rzeką, total food 5 / labor 4 / tax 4 (baza 2/2/1 + `Rzeka` 3/2/3 z `terrain-yields.json`), parts `[Terrain, River]`, delta rzeki 3/2/3. Dodatkowo `tile_yield_view` na tym samym stanie daje food 2 (nie czyta rzeki): różnica jest jawna.
     - `deposit_hex_yield_matches_the_web_which_ignores_the_deposit_in_yields` (`:135`): kopalnia miedzi bez złoża i ze złożem `zloto` daje identyczne `tile_yield`, a złoże jest w `deposit`.
   - Dowód mutacją: `build_hex.river_present = false` (zamiast `features...f.river`) → `river_hex_yield_carries...` FAILED, `forest_river_and_improvement...` FAILED; po przywróceniu pliku `cmp` zgodny.

2. DO DECYZJI CZŁOWIEKA — zarzut jest faktycznie prawdziwy: `HexTooltipDto` leży w `rust-port/engine/src/domain/hex_tooltip_view.rs`, a `GetCityPanel` / `GetDiploList` trzymają DTO w `rust-port/view-model/src/*.rs`. Nie zmieniono tego w tej rundzie, bo przeniesienie wymaga `view-model` poza allowlistą tematu, a dispatch dopuszcza `domain`. To jest pytanie o intencję (czy D3-66 ma iść wzorcem view-model dla spójności z D2-12), wytwór tego nie rozstrzyga. Właściciel decyduje, czy przenieść DTO przed integracją.

## Dodatkowa uwaga (nie zarzut)

`full_tile_yield` powiela breakdown z `tile_yield_view.rs` (funkcje `values_of`, `delta_of`, `modifier_delta` oraz pętla ulepszeń). Powód: wspólna funkcja musiałaby przyjmować `BuildHex` z rzeką, a to wymaga zmiany `tile_yield_view.rs`, poza allowlistą. Ryzyko: dwie kopie mogą się rozjechać. Zabezpieczenie w testach: `plain_hex_is_answered...` pilnuje równości `dto.tile_yield == tile_yield_view(...)` dla heksu bez rzeki. Proponowany osobny temat: wyciągnąć wspólny builder do `tile_yield_view.rs` (przyjmujący `BuildHex`) i usunąć kopię. Decyzja orkiestratora.

## TESTY

Środowisko: `CARGO_TARGET_DIR=/tmp/claude-0/s/895838939024/scratchpad/wt-podp/.target`, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`. Katalog `.target` usunięty po bramkach.

- `cargo +1.100.1 fmt --all -- --check` (rust-port/engine): rc 0 (najpierw `fmt --all` poprawił formatowanie moich nowych linii testów).
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (rust-port/engine): rc 0.
- `cargo test --locked --test suite_g01 hex_tooltip_view::`: 8 passed, 0 failed (w tym 2 nowe).
- `cargo test --locked --test bridge_contract hex_tooltip`: 4 passed, 0 failed (`get_hex_tooltip_answers_the_real_hex_through_the_bridge`, `get_hex_tooltip_reports_forest_river_and_deposit_through_the_bridge`, `get_hex_tooltip_rejects_off_map_hexes_through_the_bridge`, `hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state`).
- Mutacja `river_present = false`: 2 testy czerwone (opisane wyżej), plik przywrócony.
- `node --test src/controller/hexTooltip.test.mjs` (src-tauri/frontend-v2): 5 pass, 0 fail.
- `git diff --check`: czysto.
- `python3 -I rust-port/engine/tests/suites/generate.py --check`: OK.
- NIE uruchomiono w tej rundzie: pełnego `cargo test` silnika (lib: 270 passed na e4bf655 wg Evaluatora, nie powtarzano), src-tauri, pełnego `node tools/bramki-przed-push.mjs`, bramek tylko-CI (gpu3d, frontend-v2-testy-node pełny, bridge-contract-cjs, engine-testy, client, src-tauri-clippy, workflowy CI). Zmiana jest ograniczona do modułu `hex_tooltip_view`, jego testów, jednej stałej w froncie i testu tej stałej; stąd wybór bramek.

## BLOKADY

1. Zarzut 2 (lokalizacja DTO): decyzja właściciela (patrz wyżej).
2. Bramki długie i tylko-CI nie uruchomione lokalnie (lista w TESTY); do potwierdzenia w CI.
3. Kopia breakdownu w `hex_tooltip_view.rs` (patrz uwaga dodatkowa): propozycja osobnego tematu, bez wpisu do `dyspozycje/BACKLOG-PRZYSZLOSC.md` (poza allowlistą).

## RUNDY

4/10. Werdykt rundy 4 (Evaluator): FAIL na ustaleniu 1, przyjęte i naprawione w tej obronie. Ostatni werdykt Final Control: runda 3, PASS-WITH-NOTES.

## NASTĘPNY KROK

Evaluator i Final Control rundy 4 z tym samym ID na nowym commicie. Integracja dopiero po ich werdykcie. Gałąź NIE jest READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
