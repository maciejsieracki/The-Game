# R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66) — Final Control, runda 5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231
GOAL: Rozstrzygnąć zarzuty 1–5 rundy 5 i zmierzyć kryteria K1–K4 na stanie 954b24561b7f26193773f35db600a275bc932a8b (gałąź claude-wip/d3-podpowiedz). Zakres względem bazy 89691554c8, pin web 07d2fbd72. Bez zmian kodu, bez commitów, bez push.

ZMIANY/COMMIT: FC nie zmieniał kodu. Audytowany stan 954b24561b (12 commitów ponad 89691554c8; 41 plików, +2122/-37). Świeży worktree FC: /tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-WIEDZ-HEKSA-DTO-20261231-r5 (usunięty na końcu).
Zakres = allowlista: `git diff --stat 89691554c8..HEAD` nie zawiera plików poza allowlistą. Brak zmian w tools/, gra/, WERSJE.md, playbook.json, render_payload.rs, render_frame.rs, src-tauri/src/. Zmiany w dyspozycje/ dotyczą wyłącznie katalogu runs/ tego tematu (18 plików). tests/suites/g01..g12.rs i README.md są regenerowane przez generator; `python3 tests/suites/generate.py --check` zwraca "OK: grupy i Cargo.toml zgodne z generatorem".

TESTY (wszystko na 954b24561b):
- cargo +1.100.1 test --test suite_g01 hex_tooltip_view:: → 8 passed, 0 failed.
- cargo +1.100.1 test --test bridge_contract → 70 passed, 0 failed (w tym get_hex_tooltip_answers_the_real_hex_through_the_bridge, get_hex_tooltip_reports_forest_river_and_deposit_through_the_bridge, get_hex_tooltip_rejects_off_map_hexes_through_the_bridge, hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state).
- cargo +1.100.1 test --lib (rust-port/engine) → 270 passed, 0 failed.
- cargo +1.100.1 test (src-tauri) → 85 passed, 0 failed.
- cargo +1.100.1 fmt --check (rust-port/engine) → exit 0.
- cargo +1.100.1 clippy --all-targets -- -D warnings (rust-port/engine) → exit 0.
- node --experimental-strip-types --test src/controller/hexTooltip.test.mjs (src-tauri/frontend-v2) → 5 pass, 0 fail.
- node --experimental-strip-types --test src/controller/*.test.mjs → 273 pass, 0 fail.
- npx tsc --noEmit (src-tauri/frontend-v2) → exit 0 (po npm ci w worktree FC, 53 pakiety).
- node tools/i18n/check-new-code-en.mjs --base 89691554c8 → 0 hit, 2 warning (hex_tooltip_view.rs:200 i :302, literał "brak"), mode=error, wynik zielony; node --test tools/i18n/check-new-code-en.test.mjs → 122 pass.
- git diff --check 89691554c8..HEAD → czysto (exit 0).
- node tools/bramki-przed-push.mjs --base 89691554c8 → exit 0 (szybkie: git-diff-check, i18n-kod-en, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy zielone). Długie bramki (engine-testy, engine-clippy, client-*, src-tauri-clippy, gpu3d-lokalnie, bridge-contract-cjs, frontend-v2-testy-node) NIE URUCHOMIONO: skrypt uruchamia je tylko z --pelne. Wynik "szybkie zielone", a nie "pełne zielone".
- Mutacje (w worktree FC, po każdej przywrócone przez git checkout; git status czyste):
  * podatek wiersza rzeki 2.0 → 3.0 (hex_tooltip_view.rs, RIVER_ROW_DELTA): hex_tooltip_view::river_hex_yield_carries_the_river_row_and_the_food_labor_tax_total CZERWONY (left 3.0, right 2.0, linia 129).
  * mgła w adapterze (bridge.rs, CivEngineAdapter::hex_tooltip: odmowa, gdy !fog.reveal_all_land): hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state CZERWONY.

KRYTERIA KOŃCA (K1–K4), pomiar na 954b24561b:

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 tabela pól w raporcie | Tabela pól zbudowana poniżej przez FC z DTO `HexTooltipDto` (hex_tooltip_view.rs:68-100) i linii pinu 07d2fbd72. Tabela tematu w raporcie nie była czytana (zakaz czytania katalogu raportów); zarzut 3 wskazuje, że tabela z 18/22 jest nieaktualna. | spełnione przez tabelę FC (poniżej); tabela tematu do aktualizacji w obronie (zarzut 3) |
| K2 zapytanie działa przez most (test kontraktu) | cargo test --test bridge_contract → 70 passed, w tym 4 testy GetHexTooltip przez CivEngineAdapter::from_game | spełnione |
| K3 cztery przypadki mgły/mapy zielone, obie mutacje czerwone | Przypadki: widoczny / odkryty niewidoczny / nieodkryty (hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state, zielony) oraz poza mapą (get_hex_tooltip_rejects_off_map_hexes_through_the_bridge, zielony). Mutacja mgły i mutacja plonów: obie czerwone (patrz wyżej). | spełnione |
| K4 cargo test testów tematu, lib silnika i src-tauri zielone | g01 hex_tooltip_view 8/8; bridge_contract 70/70; lib 270/270; src-tauri 85/85 | spełnione |
| K4 fmt --check i clippy -D warnings zielone | cargo +1.100.1 fmt --check exit 0; cargo +1.100.1 clippy --all-targets -- -D warnings exit 0 (rust-port/engine). Clippy src-tauri nie uruchomiono (długa bramka). | spełnione dla engine; src-tauri clippy NIEZMIERZONE |
| K4 testy frontu dotyczące kontraktu zielone | hexTooltip.test.mjs 5/5; src/controller/*.test.mjs 273/273; tsc --noEmit exit 0 | spełnione |
| K4 node tools/bramki-przed-push.mjs --base <baza> kod 0 | exit 0 (baza 89691554c8); długie bramki NIE URUCHOMIONO | spełnione w zakresie szybkich bramek; pełny zestaw niezmierzony |
| K4 git diff --check czysto | exit 0 | spełnione |

Niezmierzone kryteria (z powodem):
- K3 mgła w scenie 3D (czy terrainPickMeshes pomija ukryte siatki) — FC nie zbadał buildScene; ścieżka podpowiedzi w webie nie filtruje mgły (patrz zarzut 1 niżej, punkt K3).
- K4 clippy src-tauri i bramki długie (--pelne) — NIE URUCHOMIONO; wymagają osobnego czasu i CI.

BLOKADY: brak blokad technicznych dla werdyktu. Niezmierzone: src-tauri clippy, długie bramki (--pelne), pełny zestaw gpu3d.

TABELA K1 (pola podpowiedzi, stan 954b24561b; linie web = pin 07d2fbd72):

| pole DTO | reguła weba | źródło w silniku | jest / brak |
|---|---|---|---|
| hex (q,r) | hexDetailHex, nagłówek hctp-heks-q-r (hexContextTooltip.ts) | klucz_of, hex_tooltip_view.rs:179 | jest |
| terrainLabelKey | TEREN_LABEL, ui:541 | terrain_label_key, hex_tooltip_view.rs:~98 | jest |
| forest | hex.nakladka === Las, ui:363 | build_hex.overlay.web_value()=="las" | jest |
| river | hex.rzeka?.obecna, ui:364 | build_hex.river_present | jest |
| deposit | collectResourceLabels ui:331-357; brak złoża ui:560; lama ui:349 | deposit_of (label_for_hex, hex_hidden_deposit_hint) | jest; wiersz lamy dla cywilizacji inkaskich NIE powstaje (gap lamaDeposit) |
| builtImprovementKeys | builtImprovementKeys ui:248-250 | improvement_keys_for_hex | jest |
| tileYield.total | fullTileYield ui:262 (tileYield z maRzeke) | hex_tile_yield (turn_economy_territory) | jest |
| tileYield.parts (terrain/forest/river/improvement) | yieldParts ui:278-288; RIVER_BONUS ui:110, FOREST_BONUS ui:111 | full_tile_yield, RIVER_ROW_DELTA/FOREST_ROW_DELTA (hex_tooltip_view.rs ~:286-300) | jest |
| city (id, owner, name, population) | cityOn main.ts:6791-6812 | state.cities | jest |
| gaps: improvementUnlocks | labelsForImprovementUnlock (tekst) | brak | brak (nazwane w gaps) |
| gaps: possibleImprovements | listTerrainPossibleImprovements | brak jednej funkcji | brak (nazwane) |
| gaps: workedMagazyn | hexWorkedForMagazyn (wiersze "przy 👤") | brak | brak (nazwane) |
| gaps: lamaDeposit | isLamaDepositVisibleForCiv (= isIncaCiv, livestock-unlock.ts:39-41) | is_inca_civ istnieje (improvement_build.rs:773), ale nie jest użyte w deposit_of | brak (nazwane); powód w dokumentacji fałszywy — patrz zarzut 3 |
| gaps: irrigation | hexHasRiverAccess | funkcja prywatna silnika | brak (nazwane) |
| gaps: cityOwnerLabel | ownerDiploLabel (tekst dyplomacji) | brak | brak (nazwane) |
| gaps: cityStateFlag | startCityState | brak w DTO | brak (nazwane) |
| gaps: hiddenDepositEra | nazwa epoki w tekście hint | brak | brak (nazwane) |

Stała GAPS ma 8 pozycji (hex_tooltip_view.rs:373-382), dokumentacja DTO wymienia te same 8 nazw. Liczba 9 z raportów 18/22 jest nieaktualna.

ZARZUTY (rozstrzygnięcie po numerze):

1. [important] Wiersze lasu i rzeki vs web. NAPRAW (w 954b24561b, wariant a). Zweryfikowane: RIVER_ROW_DELTA = food 3, labor 2, tax 2 zgodne z RIVER_BONUS (ui:110: zywnosc 3, praca 2, handel 2); FOREST_ROW_DELTA = food -1, labor 3, tax -1 zgodne z FOREST_BONUS (ui:111). Dane terrain-yields.json: Rzeka podatek 3, Las (nakładka) podatek 2 — komentarze w kodzie i testach są zgodne z danymi. Total pochodzi z hex_tile_yield (jak web fullTileYield, ui:262, tileYield z maRzeke), nie zmieniony. Asercje tests/hex_tooltip_view.rs (river: delta 3/2/2; las: -1/3/-1) zielone; mutacja podatku rzeki czerwieni test. Uwaga: web sam ma tę rozbieżność (wiersze z stałych, total z danych); port ją odwzorowuje, zgodnie z zasadą web rozstrzyga.

2. [important] Zakres tools/i18n/kod-en-dopuszczenia.tsv. NAPRAW (w 954b24561b). Wpis z 8c5bc63bfc został usunięty; `git diff 89691554c8..HEAD -- tools/` jest puste. Checker nie ma już dopuszczenia do wykonania, a literał "Las (nakładka)" nie występuje w kodzie (grep: tylko w komentarzu hex_tooltip_view.rs:277). Bramka i18n-kod-en zielona.

3. [nit] Tabela K1 w raporcie. NAPRAW co do treści, z poprawką w obronie. Tabela aktualna jest powyżej. Zarzut trafny: lamaDeposit ma odpowiednik w silniku (is_inca_civ, improvement_build.rs:773, identyczny z web isIncaCiv; web isLamaDepositVisibleForCiv deleguje do niego). Dokumentacja HexTooltipDto.gaps w hex_tooltip_view.rs mówi "no engine counterpart", co jest nieprawdziwe. Braki wiersza lamy dla cywilizacji inkaskich pozostają prawdziwe, bo deposit_of nie używa filtra civ. Do poprawy w obronie: zmienić opis gap lamaDeposit na "helper is_inca_civ istnieje, deposit_of nie wywołuje go i nie tworzy wiersza lamy". Nie blokuje integracji przy poprawnym opisie.

4. [nit] Literał "brak" (hex_tooltip_view.rs:200, :302). ODDAL. To klucz danych ulepszenia (brak = brak ulepszenia), nie tekst UI. Checker klasyfikuje go jako ostrzeżenie (warn), nie blokuje, mode=error daje 0 hit. Dopuszczenie nie jest potrzebne.

5. [nit, process] Raporty 15, 17, 19, 21, 23, 25, 26 w worktree wt-podp. NAPRAW (w 954b24561b). Wszystkie wymienione raporty (15, 17, 19, 21, 23, 25, 26, 27, 28) są w commicie 954b24561b; status worktree FC czysty.

Uwagi (bez zarzutu):
- Fog (K3): pin web nie filtruje podpowiedzi mgłą w ścieżce FC: buildHexContextPanelMessage (main.ts:6788-6803) czyta map.hexes bez widoczności; callery main.ts:7016, :7035; dblclick main.ts:32727-32731 -> pickHexAt (main.ts:2175, pixelToHex bez argumentu mgły) -> showHexContextPanel (ui:13688, ustawia tylko hexDetailHex); hexContextTooltip.ts nie ma reguły widoczności. Nie zbadano, czy terrainPickMeshes (buildScene) pomija ukryte siatki; to nie wpływa na werdykt, bo DTO i most są zgodne z kodem ścieżki panelu.
- Komenda GetHexTooltip nie ma wpisu w src-tauri/src (zero zmian); rejestracja jest generyczna przez engine_command. tests/bridge_contract.cjs (lista komend Tauri) nie wymagała zmiany.

DEFENSE: poprawka opisu gap lamaDeposit (zarzut 3) w hex_tooltip_view.rs (komentarz HexTooltipDto.gaps); bez zmiany kodu i wyników testów. Przed integracją wymagane: dopisać w obronie aktualną tabelę K1 (jak wyżej) do raportu tematu.

WERDYKT: PASS-WITH-NOTES. defenseNeeded=true wyłącznie dla opisu gap lamaDeposit i tabeli K1 w raporcie tematu. Kod, testy i bramki są zielone.

NASTĘPNY KROK: obrona rundy 6 (poprawić komentarz gap lamaDeposit, dołączyć tabelę K1 do raportu, commit z raportem), potem FC przed integracją przez orkiestratora. Nie integrować, nie pushować bez osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
