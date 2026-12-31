# 21 Final Control, runda 3/10: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: most udostępnia zapytanie `GetHexTooltip(q, r)` o treść podpowiedzi heksa (teren, złoże, ulepszenie, rzeka, plony, miasto) z regułami weba (pin 07d2fbd72). Dane dla D2-12, bez UI.

## Zakres i stan repo

- Badany stan: `47c6d7830b` (gałąź claude-wip/d3-podpowiedz). Baza: `89691554c8` (merge-base z HEAD = baza).
- Świeży worktree `/tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-WIEDZ-HEKSA-DTO-20261231-r3` (detached), usunięty na końcu.
- Zmienione pliki (30), wszystkie w allowliście: `rust-port/engine/src/bridge.rs`, `rust-port/engine/src/domain/hex_tooltip_view.rs` (nowy), `rust-port/engine/src/domain/mod.rs`, `rust-port/engine/tests/bridge_contract.rs`, `rust-port/engine/tests/hex_tooltip_view.rs` (nowy), `rust-port/engine/tests/suites/{README.md,g01..g12.rs}`, `src-tauri/frontend-v2/src/controller/{bridgeTypes.ts,bridgeTypes.typetest.ts,commands.ts,hexTooltip.ts,hexTooltip.test.mjs}`, dyspozycje/.../R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231/.
- Poza allowlistą: brak. Brak zmian w `gra/`, `WERSJE.md`, `playbook.json`, `render_payload.rs`, `render_frame.rs`, `src-tauri/src/`, `tools/`.
- `tests/suites/generate.py` uruchomione ponownie na worktree: brak różnic, więc g01..g12 i README są zgodne z generatorem.
- `git diff --check 89691554c8..HEAD`: czysto.

## TESTY (pomiar Final Control na 47c6d7830b)

- `cargo test --locked --all-targets` (rust-port/engine, stable 1.97.0, CARGO_INCREMENTAL=0): 5933 passed, 0 failed, 8 ignored, EXIT 0. Obejmuje `bridge_contract` (testy GetHexTooltip) i `suite_g01` z `hex_tooltip_view::` (6 testów).
- `cargo +1.100.1 fmt --check` (rust-port/engine): rc 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (rust-port/engine): EXIT 0, 0 ostrzeżeń.
- `cargo test --locked --lib` (src-tauri): 85 passed, 0 failed, EXIT 0.
- `node --test src/controller/*.test.mjs` (src-tauri/frontend-v2, po `npm ci` w worktree): 273/273 pass.
- `node tools/bramki-przed-push.mjs --base 89691554c8`: EXIT 0. Szybkie bramki zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Długie i tylko-CI bramki NIE URUCHOMIONO (skrypt to raportuje; engine/client/src-tauri clippy i testy FC uruchomił sam, patrz wyżej).
- Mutacje (w kopii pliku, przywracane `git checkout`, worktree czysty po każdej):
  - M-mgla: w `CivEngineAdapter::hex_tooltip` (bridge.rs) `Err` gdy `!reveal_all_land`. CZERWONE: `get_hex_tooltip_answers_the_real_hex_through_the_bridge`, `get_hex_tooltip_reports_forest_river_and_deposit_through_the_bridge`, `hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state`.
  - M-dane: w `hex_tooltip_view` `features.is_none()` → `Err`. CZERWONE: 4 testy (`plain_hex_...`, `forest_river_and_improvement_...`, `hex_without_features_gets_full_data`, `dto_serializes_...`). Jest to mutacja danych, nie mgły (funkcja nie przyjmuje stanu mgły).
  - M-plony: w `hex_tooltip_view` `tileYield.total.food += 1.0`. CZERWONY: `plain_hex_is_answered_with_its_terrain_key_and_the_tile_yield` (uruchomiony filtr `hex_tooltip_view::`; testów mostu dla tej mutacji nie puszczano).

## K1: tabela pól (pomiar)

| kryterium | pomiar | wynik |
|---|---|---|
| K1 tabela pól w raporcie | Nie zmierzone przez FC: katalog raportów poza zakresem tej kontroli. Kolumny pól zweryfikowano na kodzie (patrz niżej). | NIE MIERZONE (osobno, sekcja „Nie zmierzone") |

Weryfikacja pól na kodzie `hex_tooltip_view.rs` względem weba (pin 07d2fbd72):
- teren (`terrainLabelKey`, `hctp-*`, `hexContextTooltip.ts:541`): zgodne.
- las (`forest`, `:363`) i rzeka (`river`, `:364`): zgodne.
- złoże (`deposit`, `:331-357`, z flagą `visible` dla ukrytego złoża): zgodne, bez lamy (patrz `gaps`).
- ulepszenia (`builtImprovementKeys`, `:248-250`): zgodne.
- plony (`tileYield`): NIEPEŁNE dla rzeki i produkcji złoża, patrz zarzut 4.
- miasto (`city`): id, właściciel-id, nazwa, populacja. Etykieta właściciela i flaga city-state są w `gaps`.
- `gaps` (8 nazw): zgodne z kodem, bez zerowania.

## K2 do K4 (pomiar)

| kryterium | pomiar | wynik |
|---|---|---|
| K2 zapytanie działa przez most (test kontraktu) | `cargo test --all-targets`: `get_hex_tooltip_answers_the_real_hex_through_the_bridge`, `..._reports_forest_river_and_deposit_...`, `..._rejects_off_map_hexes_...`, `hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state`: wszystkie ok | SPEŁNIONE |
| K3 cztery przypadki zielone, obie mutacje czerwone | przypadki przez most na `CivEngineAdapter` z grą: widoczny, odkryty, nieodkryty (identyczna odpowiedź, asercje w `bridge_contract.rs:2421-2440`), poza mapą (`engine_rejected`, `:2405`): zielone. Mutacje: mgła (M-mgla) czerwona, plony (M-plony) czerwona | SPEŁNIONE (z zastrzeżeniem o etykiecie mutacji danych, zarzut 1) |
| K4 cargo test, fmt, clippy, front, bramki, diff check | patrz sekcja TESTY | SPEŁNIONE |

## Nie zmierzone (osobno, z powodem)

- K1 „tabela pól w raporcie": wymaga czytania katalogu raportów, którego ta kontrola nie czyta. Stąd kontrola nie potwierdza, że tabela istnieje i zawiera pole plonów z zastrzeżeniem z zarzutu 4.

## Orzeczenia per zarzut

1. NAPRAW (kod wykonany w 47c6d7830b, etykieta w raporcie do poprawy). Test przez `CivEngineAdapter` z trzema stanami mgły i przypadkiem poza mapą istnieje i przechodzi. Mutacja mgły jest czerwona. Mutacja `features.is_none()` to mutacja danych: raport musi tak ją nazwać (nie mierzone przez FC, do potwierdzenia w następnej rundzie).
2. NAPRAW (już w HEAD). `bridge_contract.rs:2367-2420` asertuje `hex_tooltip` przez prawdziwy adapter, `terrainLabelKey`, równość `tileYield` z `tile_yield_view` oraz `engine_rejected` dla poza mapą. Testy zielone.
3. NAPRAW (raport). Ścieżka weba zweryfikowana: dblclick `main.ts:32727-32731` → `pickHexAt` (`main.ts:2175`) → `pixelToHex` (`gra/src/input/picker.ts:175`, filtr `visible === false` w linii 203, fallback `visibleHit` w linii 226) → `showHexContextPanel` (`main.ts:13688`) → `buildHexContextPanelMessage` (`main.ts:6788-6820`, bez filtra mgły) → `buildHexContextTooltipHtml` (`ui/hexContextTooltip.ts:492`). W `hexContextTooltip.ts` brak `widocznosc`, `nieodkryt` i `revealAllLand` (0 trafień). Filtr z `picker.ts:203` dotyczy meshy terenu/dekoru, nie danych podpowiedzi. Raport ma to wpisać do tabeli K3. Jedyny znaleziony warunek mgły na tej ścieżce to etykieta „Nieodkryty heks” w `main.ts:15073`, a należy ona do panelu podziału armii (`showArmySplitPanel`), nie do podpowiedzi heksa; raport powinien to odnotować.
4. NAPRAW (przed integracją, nie blokuje tematu). Zarzut potwierdzony: `domain/tile_yield_view.rs:133-160` buduje `BuildHex` bez `river_present` i `zloze`, więc wiersz rzeki (`:170`) i produkcja złoża nie wchodzą do `tileYield`. Pole `tile_yield` w `hex_tooltip_view.rs` deklaruje „resource production (web tile panel)” i nie ma tego w `gaps`, więc DTO przedstawia niepełne plony jako pełne. Poprawka: dopisać nazwę gap (np. `tileYieldRiverAndDeposit`) do `GAPS` i do dokumentacji pola `tile_yield`; w raporcie K1 napisać, że plony są niepełne względem weba dla rzeki i złoża; wpis do BACKLOG albo osobny temat dla `tile_yield_view`. Nie zmieniać `tile_yield_view.rs` w tym temacie (poza allowlistą).
5. NAPRAW (nit, raport). Zdanie w raporcie: brak zmian w `src-tauri/src/` i `tools/` jest zgodny z potrzebą. Most jest jednym punktem wejścia (`engine_command`), a bramka `bridge-contract-listy-komend` jest zielona. Zweryfikowano: brak zmian w tych katalogach.
6. ODDAL. Wynik 273/273 został powtórzony przez FC na 47c6d7830b (po `npm ci` w worktree), więc nie zależy od pomiaru na 3b208e19a2. Dopisek w raporcie jest dobrowolny.

## Ustalenia do naprawy (defenseNeeded = true)

1. Raport, K3: etykieta mutacji `features.is_none()` jako mutacji danych, nie mgły (zarzut 1b).
2. Raport, K3: tabela K3 z liniami `picker.ts:175-225` (filtr w 203, fallback w 226) oraz ścieżką weba z zarzutu 3; odnotować `main.ts:15073` jako panel armii (zarzut 3).
3. Kod + raport, K1: dopisać gap dla plonów rzeki i złoża w `hex_tooltip_view.rs` (`GAPS`, doc pola `tile_yield`), zaktualizować raport K1 i dodać wpis BACKLOG lub osobny temat (zarzut 4). Po zmianie kodu ponownie uruchomić `cargo test` dla `hex_tooltip_view::` i `bridge_contract`, `fmt`, `clippy`.
4. Raport: zdanie o `src-tauri/src/` i `tools/` (zarzut 5).

## Blokady

Brak blokad technicznych. Nie zmierzone: K1 tabela w raporcie (katalog raportów poza zakresem FC).

## Rundy

3/10. Ta kontrola nie zmieniała kodu, nic nie commitowała, nie integrowała i nie pushowała.

## Następny krok

Obrona r3 (runda 4 po poprawkach z ustaleń 1–4), potem ponowna kontrola tylko zmienionych punktów; dopiero po niej integracja orkiestratora. Gałąź nie jest READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
