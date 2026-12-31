# Final Control, runda 6 — R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231
GOAL: most udostępnia zapytanie o treść podpowiedzi heksa (q, r): teren, złoże, ulepszenie, rzeka, plony, zachowanie względem mgły jak web (pin 07d2fbd72); tylko dane i komenda, bez UI.
ZMIANY/COMMIT: stan oceniany 68ac11d0b3996632516cd189aba560b2f5773b2b (claude-wip/d3-podpowiedz), baza 89691554c8 (merge-base = baza). Final Control nie zmienił kodu i nie commitował.
BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.

## Orzeczenia o zarzutach

1. ODDAL (zarzut był zasadny; jest już naprawiony w 68ac11d0b3, nic nie zostaje do zrobienia).
   - `hex_tooltip_view.rs:89-90` i `hexTooltip.ts:110-111` nie twierdzą już "same answer / same value".
   - Zmierzone tymczasowym testem (cofniętym), 756 przypadków bez rzeki (3 epoki x 4 tereny x 9 ulepszeń x 7 złóż): `total`, `production`, `era` równe `tile_yield_view(..., None)` we wszystkich; `parts` różne w 189 przypadkach, wyłącznie dla lasu. Wiersz Forest: podpowiedź tax -1.0, GetTileYield tax +2.0.
   - W kodzie `ore_yield_from_improvements` i `territory_resource_yield_for_improvement` ignorują `_zloze`, więc ustawienie `zloze` w podpowiedzi nie rozsuwa liczb.
   - Stałe webu potwierdzone na pinie (`hexContextTooltip.ts:110-111`): RIVER 3/2/2, FOREST -1/3/-1.
2. ODDAL (zarzut był zasadny; jest już naprawiony, nic nie zostaje do zrobienia).
   - Komentarz `hex_tooltip_view.rs:96-100` mówi, że dziś żadnej linii nie brakuje.
   - Na pinie `NAKLADKA_LABEL` (`resource-access.ts:46-51`) ma tylko glinę, rudę i konia; `labelForHex` nie tworzy więc wiersza z nakładki lamy. `build_terrain` (`render_frame.rs:1473-1479`) daje tylko `Brak` i `Las`. `isLamaDepositVisibleForCiv` deleguje do `isIncaCiv`; `is_inca_civ` istnieje w silniku.
   - Wiersz lamaDeposit w tabeli K1 raportu 32 istnieje i zawiera "brakuje" (sprawdzone wzorcem, raportu nie czytałem). Nazwa w GAPS i kontrakt bez zmian.

## Kryteria końca

Cargo z CARGO_INCREMENTAL=0 i debug=0; target usuwany po grupach bramek (engine clippy; engine testy; src-tauri clippy; src-tauri testy; skrypt bramek), nie po każdym poleceniu osobno; na końcu nie istnieje.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 tabela pól w raporcie | liczniki `grep` bez czytania treści: 10-operator-r1.md 25 wierszy tabel, 32-obrona-r6.md 19; nagłówek `pole DTO, reguła weba, źródło w silniku, jest / brak`; 1 wiersz lamaDeposit z "brakuje" | spełnione (w zakresie istnienia i struktury) |
| K2 zapytanie działa przez most | `cargo test --locked --test bridge_contract`: 70/0, w tym 4 testy hex_tooltip | spełnione |
| K3 cztery przypadki jak w webie (brzmienie z rundy 2) | pin: `main.ts:6788-6822` i wywołania (7016, 7035, 13690, 32727-32731) bez filtra mgły, `if (!hex) return null`; testy mostu: visible = explored = unexplored, poza mapą `engine_rejected`, zielone | spełnione |
| K3 mutacja mgły czerwieni | tymczasowo w adapterze `bridge.rs`: bez `reveal_all_land` czyszczony `terrain_label_key`; `hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state` FAILED (i drugi test mostu); cofnięte z kopii | spełnione |
| K3 mutacja plonów czerwieni | tymczasowo `total` liczony bez rzeki; `river_hex_yield_carries_the_river_row_and_the_food_labor_tax_total` FAILED; cofnięte z kopii | spełnione |
| K4 testy tematu | `cargo test --locked --test suite_g01`: 537/0, w tym 8 hex_tooltip_view | spełnione |
| K4 lib silnika | `cargo test --locked --lib`: 270/0 | spełnione |
| K4 src-tauri | `cargo test --locked`: 85/0 | spełnione |
| K4 fmt | `cargo +1.100.1 fmt --all -- --check` w rust-port/engine i src-tauri: rc 0 | spełnione |
| K4 clippy | `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` w obu: rc 0 | spełnione |
| K4 testy frontu kontraktu | `npm ci`; `npm run typecheck` rc 0; `node --test src/controller/hexTooltip.test.mjs` 5/5; `node tests/bridge_contract.cjs --handlers-only` PASS | spełnione |
| K4 bramki przed pushem | `node tools/bramki-przed-push.mjs --base 89691554c8`: rc 0, 8 zielonych, 0 czerwonych, 0 niesprawdzonych | spełnione |
| K4 diff-check | `git diff --check 89691554c8 HEAD`: rc 0 | spełnione |
| Zakres = allowlista | `git diff --name-only 89691554c8 HEAD`: nic poza allowlistą; brak gra/, WERSJE.md, playbook.json, render_payload.rs, render_frame.rs | spełnione |

## Kryteria niemierzone

- K1, merytoryczna poprawność całej tabeli pól: katalogu raportów nie czytam (zakaz w zleceniu); zmierzone tylko istnienie i struktura.

## Czego nie uruchomiono

Długie i tylko-CI bramki skryptu (m.in. pełne testy silnika, client, MSRV, gpu3d, Windows) oraz próba behawioralna powłoki Tauri w `bridge_contract.cjs`. Kryteria K4 ich nie wymagają (clippy i testy src-tauri uruchomione osobno). Natywnej aplikacji nie uruchamiano.

## TESTY

Jak w tabeli; wszystkie zielone na 68ac11d0b3.
