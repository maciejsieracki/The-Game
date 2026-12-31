STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: Obrona rundy 5: odpowiedź na zarzuty 1-5 Evaluatora (27-evaluator-r5.md) z dowodem, naprawa zarzutów przyjętych, aktualna tabela K1. Baza: 8c5bc63bfc59dbb1659c0298577e05deb0420a2c, gałąź claude-wip/d3-podpowiedz, worktree wt-podp. Pin web 07d2fbd72 (git show).
ZMIANY/COMMIT: commit tematu z tym raportem (SHA w polu commit odpowiedzi strukturalnej; raport nie podaje własnego SHA, bo jest w tym commicie). Pliki (allowlista tematu, git add konkretnych plików):
- rust-port/engine/src/domain/hex_tooltip_view.rs: usunięta funkcja modifier_delta (czytała wiersze lasu i rzeki z terrain-yields.json); dodane stałe RIVER_ROW_DELTA (food 3, labor 2, tax 2; web RIVER_BONUS, hexContextTooltip.ts:110) i FOREST_ROW_DELTA (food -1, labor 3, tax -1; web FOREST_BONUS, :111); full_tile_yield używa tych stałych dla wierszy "las" i "rzeka"; doc-komentarz full_tile_yield doprecyzowany. Total nadal z hex_tile_yield (plik danych), bez zmian.
- rust-port/engine/tests/hex_tooltip_view.rs: test rzeki asertuje tax wiersza 2.0 (web), total tax 4.0 bez zmian; komentarz wyjaśnia rozjazd wiersz/total; test lasu asertuje kolejność Terrain/Forest/River i wiersz lasu food -1, labor 3, tax -1.
- tools/i18n/kod-en-dopuszczenia.tsv: przywrócony do stanu bazy 89691554c8 (wpis z 8c5bc63bfc usunięty, bo literał, którego dotyczył, już nie istnieje). git diff --stat 89691554c8 -- tools/ jest pusty.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231/: dopisane untracked raporty 15, 17, 19, 21, 23, 25, 26, 27 oraz ten raport 28.
Brak zmian w gra/, WERSJE.md, playbook.json, render_payload.rs, render_frame.rs, bridge.rs i w kodzie mgły.

TESTY (CARGO_TARGET_DIR=/tmp/claude-0/s/895838939024/scratchpad/wt-podp/.target, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0; katalog .target usunięty po bramkach):
- cargo +1.100.1 fmt --check (rust-port/engine): rc 0.
- cargo +1.100.1 test --test suite_g01 hex_tooltip: 8 passed, 0 failed, rc 0 (w tym river_hex_yield_carries_the_river_row_and_the_food_labor_tax_total, forest_river_and_improvement_come_from_the_hex_data, hex_without_features_gets_full_data).
- cargo +1.100.1 test --test bridge_contract: 70 passed, 0 failed, rc 0.
- cargo +1.100.1 test --lib: 270 passed, 0 failed, rc 0.
- cargo +1.100.1 clippy --all-targets -- -D warnings: rc 0.
- node tools/i18n/check-new-code-en.mjs --base 89691554c8: rc 0, 0 trafień, 2 ostrzeżenia (hex_tooltip_view.rs:200 i :303, literał "brak", nieblokujące).
- git diff --check: rc 0.
- node tools/bramki-przed-push.mjs --base 89691554c8: rc 0, WYNIK szybkie bramki zielone. Zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Log: /tmp/claude-0/s/895838939024/scratchpad/bramka-r5-obrona.log.
- Mutacja mgły z r5 nie powtórzona: kod mgły (hex_tooltip_view.rs, wejście features) nie zmienił się w tej obronie. Zmiana dotyczy tylko stałych wierszy; pokrywają ją asercje testów wiersza lasu i rzeki.
- NIE WYKONANO: bridge-contract-cjs, engine-testy (pełne), gpu3d, client, src-tauri-clippy, frontend-v2-testy-node (długie, jak w r4 i r5; zrobi CI).

ODPOWIEDZI NA ZARZUTY EVALUATORA r5:

1. PRZYJMUJĘ — wariant (a): wiersze lasu i rzeki w podpowiedzi są teraz wierszami webu, nie JSON.
Dowód webu @ 07d2fbd72: gra/src/ui/hexContextTooltip.ts:110 `RIVER_BONUS = { zywnosc: 3, praca: 2, handel: 2, ... }`, :111 `FOREST_BONUS = { zywnosc: -1, praca: 3, handel: -1, drewno: 3, ... }`, :279-288 `yieldParts` bierze `{ ...FOREST_BONUS }` i `{ ...RIVER_BONUS }` jako delta wiersza. Dowód w kodzie: hex_tooltip_view.rs (stałe RIVER_ROW_DELTA, FOREST_ROW_DELTA; użycie w full_tile_yield dla Forest i River). Test: tests/hex_tooltip_view.rs river.delta.tax == 2.0 (dawniej 3.0); las: parts == [Terrain, Forest, River], delta (-1, 3, -1). Total nie zmieniony: river total tax 4.0 (1 z terenu + 3 z modyfikatora w JSON), test przechodzi. Wynik: suite_g01 hex_tooltip 8/8 zielone.
Uwaga poza zarzutem (informacyjna, nie zmieniona): GetTileYield (tile_yield_view.rs:86-88, :167, :174) nadal czyta wiersze lasu i rzeki z terrain-yields.json i jest to już udokumentowane w bridge.rs:156-157 jako pozycja R-WEB. Dla tego samego heksu DTO panelu kafelka i DTO podpowiedzi mają teraz różne wiersze lasu/rzeki. Ujednolicenie któregoś z nich jest decyzją właściciela (tu nie rozstrzygam); w tym temacie podpowiedź świadomie idzie za webem.

2. PRZYJMUJĘ — zakres: tools/i18n/kod-en-dopuszczenia.tsv przywrócony do 89691554c8. Wpis z 8c5bc63bfc dotyczył linii `delta: modifier_delta(data, "Las (nakładka)"),`, która została usunięta razem z naprawą zarzutu 1 (dowód: w hex_tooltip_view.rs nie ma już literału "Las (nakładka)" ani "Rzeka"). Dowód zakresu: `git diff --stat 89691554c8 -- tools/` jest pusty; check-new-code-en.mjs: 0 trafień blokujących. Allowlista tematu nie wymaga już zgody na żaden plik w tools/.

3. PRZYJMUJĘ — aktualna tabela K1 poniżej (w miejsce 18-operator-r3.md:52-58 i 22-operator-r4.md:54). Dwie poprawki względem starych wersji: (a) gap `tileYieldRiverAndDeposit` już nie istnieje: rzeka i złoże są liczone w tileYield (full_tile_yield), a wiersze lasu i rzeki są teraz wierszami webu; (b) gaps są 8, stała GAPS w hex_tooltip_view.rs:374-383, a uzasadnienie lamaDeposit jest poprawione: is_inca_civ istnieje (rust-port/engine/src/domain/improvement_build.rs:773, web isIncaCiv livestock-unlock.ts:42), ale DTO nie wystawia linii lamy dla żadnej cywilizacji, więc luka zostaje.

Tabela K1 (pole, reguła weba @ 07d2fbd72, źródło w silniku, stan):
| Pole | Reguła weba | Źródło w silniku | Stan |
|---|---|---|---|
| terrainLabelKey | TEREN_LABEL, hexContextTooltip.ts:541 | terrain heksu → klucz hctp-* | JEST |
| hex | main.ts:6788-6792 | q, r z zapytania | JEST |
| deposit (visible, hidden przez epokę) | hexContextTooltip.ts:331-357 | map.features.hexes[].deposit, epoka gracza | JEST |
| forest | :363 | map.features | JEST |
| river | :364 | map.features.hexes[].river | JEST |
| builtImprovementKeys | :248-250 | klucze ulepszeń heksu | JEST |
| tileYield (total, parts, production) | :264-288 (fullTileYield, yieldParts) | full_tile_yield; wiersze las/rzeka = stałe webu (zarzut 1) | JEST |
| city (cityId, ownerId, nazwa, populacja) | blok miasta w buildzie | dane miast silnika | JEST |
| improvementUnlocks | napisy PL, brak klucza | brak funkcji | BRAK → gaps |
| possibleImprovements | lista „Możliwe ulepszenia” | brak jednej funkcji | BRAK → gaps |
| workedMagazyn | hexWorkedForMagazyn | brak | BRAK → gaps |
| lamaDeposit | isLamaDepositVisibleForCiv (:349, bramka typu cywilizacji, nie mgła) | is_inca_civ istnieje, DTO nie wystawia linii lamy | BRAK → gaps |
| irrigation | hexHasRiverAccess | is_hex_near_river prywatna | BRAK → gaps |
| cityOwnerLabel | ownerDiploLabel | brak | BRAK → gaps |
| cityStateFlag | startCityState | brak | BRAK → gaps |
| hiddenDepositEra | hexHiddenDepositHint (tylko PL) | brak klucza | BRAK → gaps |
Razem: 8 gaps (GAPS, hex_tooltip_view.rs:374-383). Pola BRAK nie są zerowane, są w gaps.

4. ODRZUCAM — ostrzeżenie nie wymaga dopuszczenia. Dowód: tools/i18n/check-new-code-en.mjs:1262-1263 (komentarz w kodzie): "A warning needs no dispensation", a dispensacja (marker inline i lista) dotyczy tylko severity 'block'. Wynik bramki: 2 warning, 0 blokad, rc 0. Próbne markery `i18n-allow` dodane w tej obronie nie zmieniają ostrzeżeń, więc je usunąłem (plik wraca do stanu bez markerów). Literały "brak" w hex_tooltip_view.rs:200 i :303 to klucze danych (domyślne ulepszenie i nakładka "brak" w danych gry), nie tekst UI; ostrzeżenie zostaje jako nieblokujące.

5. PRZYJMUJĘ — dopisane do commita: raporty 15, 17, 19, 21, 23, 25, 26, 27 (untracked) razem z raportem 28. Dowód: `git status --short` przed commitem pokazywał je jako ?? ; po commicie working tree czysty.

NASTĘPNY KROK: Evaluator rundy 5 (ponowna ocena commita, zarzuty 1-5 zamknięte dowodem) albo od razu Final Control rundy 5 na SHA z pola commit. Integracja i push wyłącznie przez orkiestratora po READY_FOR_DEPLOY.

BLOKADY: brak technicznych blokad środowiska. Poza zakresem tej obrony, bez zmiany: rozjazd wierszy lasu/rzeki między GetTileYield (JSON, R-WEB w bridge.rs:156-157) a podpowiedzią (web) — decyzja właściciela, czy ujednolicić; długie bramki jak wyżej.

RUNDY: 5/10 (obrona w ramach rundy 5; kolejna ocena to runda 6/10)

DEPLOY/PUSH: NIE WYKONANO
