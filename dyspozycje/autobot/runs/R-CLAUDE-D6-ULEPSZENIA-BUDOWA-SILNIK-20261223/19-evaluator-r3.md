# RAPORT EVALUATORA — R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Gracz buduje i cofa ulepszenia terenu oraz prowadzi wieloturową wycinkę lasu komendami silnika; skutki w mapie, puli Pracy, turze i sejwie jak w webie (pin 07d2fbd72). Ocena rundy 3 na commicie 1c7990346df93be1674207b784b90e9c1201f290.

ZMIANY/COMMIT: Ewaluator nie zmienia kodu i nie commituje. Oceniany commit 1c7990346df93be1674207b784b90e9c1201f290 (gałąź claude-wip/d6-ulepszenia, HEAD 1c799034). Baza z dispatchu 6d6d7485743d16701cb88b53fea37b710ec0b33d; diff względem bazy: 19 plików, wszystkie w allowliście (bridge.rs; domain/improvement_build.rs, improvements.rs, playable.rs, playable/first_city.rs, render_frame.rs (tylko wejścia K6 i widoczność `pub(crate)`), save_load.rs; tests/bridge_contract.rs (tylko dwie nowe komendy); tests/p6_ulepszenia_budowa_r1.rs, r2.rs, vectors/clearing.json, vectors/gen.mjs; pliki dyspozycji tematu). Brak zmian w gra/, src-tauri/, rust-port/client/, rust-port/renderer/, mapgen, DTO render_session. Ewaluator sprawdził całość diffu produkcyjnego i testowego.

TESTY (dokładne wyniki, worktree ewaluatora na 1c799034, cargo 1.97.0 chyba że zaznaczono):
- `cargo test --test p6_ulepszenia_budowa_r1 --test p6_ulepszenia_budowa_r2 --test bridge_contract`: bridge_contract 34 passed / 0 failed; r1 4 passed / 0 failed; r2 37 passed / 0 failed.
- Pełny `cargo test --no-fail-fast` (engine, 1.97.0): 604 pozycje wyników, passed 4875, failed 0, ignored 2, bez błędów kompilacji. Zgodne z raportem operatora.
- `cargo +1.100.1 clippy --all-targets -- -D warnings`: czysto (Finished, zero ostrzeżeń).
- `rustfmt +1.100.1 --edition 2021 --check` na wszystkich zmienionych plikach .rs: czysto. (Na 1.97.0 rustfmt nie jest zainstalowany.)
- `git diff --check` względem bazy: czysto.
- K7 niezależnie: `node gen.mjs --pin 07d2fbd72` (z użyciem gra/ z pinu przez `git show`) wygenerował plik bajt w bajt identyczny z `tests/p6_ulepszenia_budowa_vectors/clearing.json` (IDENTICAL).
- Mutacje ewaluatora (w worktree ewaluatora, po każdej przywrócono `git checkout`, worktree czysty):
  (a) `render_frame.rs:1558` `clearing_hex_keys = Some(BTreeSet::new())` → `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` FAILED (panic tests/p6_ulepszenia_budowa_r2.rs:919). Wejście klucza wycinki jest zweryfikowane.
  (b) `render_frame.rs:1559` `pending_undo_keys = Some(Vec::new())` oraz `render_frame.rs:1098` `undo = HashSet::new()` → ten sam test PASSED. Wejście cofnięcia NIE jest zweryfikowane testem (zarzut 1 poniżej).

BLOKADY: brak blokad. Zarzut 5 (lustro `RUST_COMMAND_KINDS` w froncie, decyzja właściciela) pozostaje otwarty i nie blokuje oceny (patrz uwaga 4).

KRYTERIA KOŃCA (ocena ewaluatora):
- K1 (komendy, walidacja, odmowa bez zmiany stanu): SPEŁNIONE. Odmowy: poza lasem, brak Pracy na wycinkę, ulepszenie już stoi, niedostępne dla cywilizacji, `nie mozna tu postawic`, poza terytorium, heks innego państwa, fort/posterunek/stadnina odroczone, Wymaga technologii, Za malo Pracy. Odmowy wpływem lasu i teren: testy `k1_impact_*` i `k1_bydlo_na_lesie...`, `k1_owce_na_rownine...`. Gałęzie nieosiągalne opisane dowodem z kodu (uwaga 3).
- K2 (warstwy i Praca, cofnięcie w turze, po końcu tury niemożliwe): SPEŁNIONE. Zgodność z `undoPendingBuildRequest` (main.ts:16548-16593) potwierdzona: stillExists przed mutacją, zwrot Pracy tylko gdy warstwa istniała, zastąpione warstwy nie wracają (jak web).
- K3 (wycinka: koszt startu, plon co turę przez advance_turn, koniec lasu i ulepszeń zależnych, cofnięcie, koniec przez miasto, cap drewna): SPEŁNIONE w zakresie danych pinu (wyrab: 2,5 Pracy, 1 tura, 50 drewna). Cap drewna: `human_resource_cap` z capem i trudnością jak web; testy pełny i prawie pełny magazyn, Magazyn, Łatwy/Trudny. Epoka właściciela = epoka startu (brak śledzenia awansu, D6-36): brakujące wejście nazwane w 14-operator-r2.md (BLOKADY) — spełnia punkt A dopisku. Ograniczenie w uwadze 2.
- K4 (zapis i odczyt obu stanów, sejw bez pól = pusty): SPEŁNIONE. Testy `k4_*` przechodzą przez save_json/load_json i advance_turn.
- K5 (bridge_contract, nowe komendy): SPEŁNIONE w zakresie testu (COMMAND_KINDS 26, command_index, every_command). Lustro frontu niezmienione — uwaga 4.
- K6 (klucze w silniku z danych stanu, bez nowego pola DTO): KOD SPEŁNIONY (`improvement_turn_keys`, `build_render_frame_with_keys`, `session_render_frame`; w DTO brak nowego pola). DOWÓD CZĘŚCIOWY: część wycinkowa udowodniona mutacją (a), część cofnięcia nieudowodniona mutacją (b) — zarzut 1.
- K7 (wektory z generatora z pinu, tabela asercji z liniami web): SPEŁNIONE. Generator odtwarza wektor identycznie; tabela asercji w nagłówku r2 (16 wierszy). Ograniczenie dla improvement-build.ts zapisane jako jawne (dispatch pkt 6).
- K8 (AI): zapisane jako kandydat w raporcie operatora; nic nie dodano. Zgodne.

RUNDY: 3/5
NASTĘPNY KROK: Obrona r3 — naprawić zarzut 1 (test) i zarzut 2 (komentarz); zarzuty 3-4 do decyzji Final Control. Potem Final Control r3. Zarzut 5 czeka na właściciela.
DEPLOY/PUSH: NIE WYKONANO.

## Ustalenia (numerowane, do Obrony)

1. [test-coverage, K6 / dopisek C] `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs:934-959` (część „(2) Budowa w tej turze” testu `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most`). Asercje nie rozróżniają wejścia `pending_undo_keys`: po usunięciu wiring (`render_frame.rs:1559` na `Vec::new()` i `render_frame.rs:1098` na `HashSet::new()`) test przechodzi, bo heks z farmą jest wykluczony przez własną warstwę (kwalifikator), a filtr podświetlenia i tak usuwa klucze tej tury. Oczekiwana poprawka: test, który przy braku wejścia cofnięcia daje INNY wynik ramki (np. przypadek, w którym wpis tury zmienia wynik kwalifikacji/podświetlenia), albo jawne zapisanie w raporcie, że wejście cofnięcia nie ma obserwowalnego skutku w ramce i że dowód dotyczy tylko wycinki; wtedy zdanie „klucze ... cofania docieraja do ramki” w nagłówku r2 trzeba skorygować. Część wycinkowa (linie 916-930) jest w porządku — mutacja `clearing_hex_keys` daje FAILED na linii 919.

2. [komentarz / K3, nit] `rust-port/engine/src/domain/playable.rs:3368-3370` (doc `end_clearings_under_cities`): komentarz mówi, że heks z miastem „traci las pod miastem” jak web `enforceNoForestUnderCities`. W Rust las znika tylko na heksach z aktywną wycinką (przez `finalize_hex_clearing`). Web wg `game/city-hex-clear.ts` (`clearForestFromHex`, R-WEB-CITY-CLEARS-FOREST-Q1) usuwa las pod KAŻDYM zakładanym miastem oraz stosuje macierz B (wyrąb, tartak, irygacja, tarasy, fort znikają). Brak tego w Rust jest poza zakresem K3 (zwykły las pod miastem to osobna reguła), ale komentarz nie może sugerować, że reguła jest zrealizowana. Oczekiwana poprawka: zawęzić komentarz do tego, co jest zaimplementowane („heks z aktywną wycinką”), a brak R-WEB-CITY-CLEARS-FOREST-Q1 zapisać jako kandydata na osobną pozycję.

3. [martwy kod, decyzja Final Control, nit] Gałęzie nieosiągalne: `playable.rs:3102` („ten las jest juz w wycince”), `playable.rs:3115` („brak danych wycinki dla tego ulepszenia”), `playable.rs:3169` („ulepszenie niedostepne na tym terenie”). Ewaluator potwierdził dowód operatora dla 3102: gałąź WYRAB kwalifikatora odrzuca heks z `clearing_hex_keys` (`improvement_build.rs:1347-1351`), a `qualifies` kończy się `compute_improvement_build_impact(...).is_some()` (`improvement_build.rs:1403`), więc `create_build_request` zwraca None wcześniej. Decyzja: usunąć albo zostawić jako obronę (operator oznaczył to jako decyzję Final Control). Nie jest to wada.

4. [front, K5, uwaga] `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:82` (`RUST_COMMAND_KINDS`, 22 wpisy, asercja `_TwentyTwoKinds` na linii 107) nie zawiera `build_improvement` ani `undo_improvement`; Rust ma 26 kind (`bridge_contract.rs:34`). Lustro było już rozjechane w bazie (bez `clear_selection` i `get_new_game_catalog`). Test w zakresie tematu (`bridge_contract`) nie wymaga lustra frontu, więc K5 jest spełnione jak sformułowano; zarzut 5 zostaje do decyzji właściciela. Nie blokuje.

5. [epoka właściciela, uwaga] Cap magazynu i `player_era` budowy liczą epokę startu (`owner_era_facts`, `EpochSource::DerivedFromStartEra`), bo `PlayableState` nie śledzi awansu epoki człowieka (D6-36). Web używa `empireEpochForOwner` na żywej epoce. Brakujące wejście jest nazwane w 14-operator-r2.md (sekcja punkt A) i w kodzie; dla epoki 1 wynik jest zgodny z webem. Nie jest to ukryty fallback; trzeba tylko pamiętać, że po wdrożeniu awansu epoki cap i epoka budowy wymagają aktualizacji.

6. [odchylenie od webu, uwaga] Kolejność Pracy przy budowie na już stojącym ulepszeniu: web pobiera Pracę przed `if (prev.includes(req.key)) return;` (main.ts:16785-16797), Rust odrzuca przed mutacją. Odchylenie jest jawne w komentarzu i w raporcie operatora i zgodne z K1 („odmowa nie zmienia stanu”). Akceptuję.

## Zgodność z allowlistą i granicami
- Diff tylko w allowliście (lista w sekcji ZMIANY/COMMIT). Brak zmian w gra/, `npm run build`/`dev` nie dotyczy, brak `git add -A` w raportach, brak zmian WERSJE.md, brak push/PR/merge. Front nie dotknięty, więc bramki frontu nie były wymagane.
- Cargo: użyto CARGO_TARGET_DIR w katalogu scratchpad ewaluatora; po ocenie worktree ewaluatora i katalog target zostaną usunięte.

## Podsumowanie dla Final Control
Kod K1-K4, K6 (wejście wycinki) i K7 jest poprawny i zweryfikowany niezależnie (testy, pełny zestaw, clippy 1.100.1, fmt, generator). Otwarte są: test wejścia cofnięcia w ramce (zarzut 1, do naprawy w Obronie), komentarz o lesie pod miastem (zarzut 2), decyzja o martwych gałęziach (zarzut 3) i lustro frontu (zarzut 5 właściciela).
