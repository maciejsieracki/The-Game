# RAPORT EVALUATORA — R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Gracz buduje i cofa ulepszenia terenu oraz prowadzi wieloturową wycinkę lasu komendami silnika; skutki w mapie, puli Pracy, turze i sejwie jak w webie (pin 07d2fbd72). Ocena rundy 4 na commicie b20f1ca0d10fe6c70a0bf7bcf493f6f6cd65abfa (gałąź claude-wip/d6-ulepszenia), baza 6d6d7485743d16701cb88b53fea37b710ec0b33d.

ZMIANY/COMMIT: Ewaluator nie zmienia kodu i nie commituje. Worktree ewaluatora `eval-A-BUDOWA-SILNIK-20261223-r4` (detached na b20f1ca0d), usunięty po ocenie wraz z katalogami CARGO_TARGET_DIR.
- Diff rundy 4 (149751b11..b20f1ca0d): 2 pliki, `rust-port/engine/src/domain/playable.rs` (test `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy` i jego doc) oraz `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs` (wiersz tabeli). Kod produkcyjny bez zmian.
- Diff względem bazy: 22 pliki, wszystkie w allowliście (bridge.rs; domain/improvement_build.rs, improvements.rs, playable.rs, playable/first_city.rs, render_frame.rs, save_load.rs; tests/bridge_contract.rs, p6_ulepszenia_budowa_r1.rs, r2.rs, vectors/clearing.json, vectors/gen.mjs; pliki dyspozycji tematu). Brak zmian w gra/, src-tauri/, rust-port/client/, rust-port/renderer/, mapgen, DTO render_session. W playable.rs zmienione importy i fragmenty wyłącznie tematu (usunięte tylko `StockRecord`/`SaveSnapshot, SavedPlayableSession` jako część rozszerzonych importów).
- `git diff --check` względem bazy: czysto.

TESTY (dokładne wyniki, worktree ewaluatora na b20f1ca0d, cargo 1.97.0 chyba że zaznaczono; CARGO_BUILD_JOBS=2):
- `cargo test --test p6_ulepszenia_budowa_r1 --test p6_ulepszenia_budowa_r2 --test bridge_contract`: r1 4 passed / 0 failed; r2 37 passed / 0 failed; bridge_contract 34 passed / 0 failed; EXIT=0.
- `cargo test --lib clearing_city_tests` (niezmutowany): 3 passed / 0 failed (w tym `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy` OK).
- Pełny `cargo test --no-fail-fast` engine (1.97.0): suma wyników z trzech przebiegów (pierwszy przebieg przerwany limitem czasu, binarka `p6_wire_war_stores` i reszta dogonione osobno, doc-testy osobno): lib 244 + 13 (blok binarki), integracyjne 4505 + 360 + 7, doc-testy 3. Razem passed 4875, failed 0, ignored 2. Zgodne z wynikiem Operatora i Ewaluatora r3 (4875 / 0 / 2).
- Mutacja ewaluatora (zarzut dotyczący dowodu hooka): `playable.rs:2452` `self.end_clearings_under_cities();` zakomentowane → `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy` FAILED, panic `src/domain/playable.rs:4335:9`: „faza AI nie zakonczyla wycinki pod miastem”. Plik przywrócony przez `git checkout`, worktree czysty. Kryterium z 22-operator-r4.md potwierdzone.
- K7 niezależnie: `node gen.mjs --repo /home/user/The-Game --pin 07d2fbd72` wygenerował `clearing.json` bajt w bajt identyczny z `tests/p6_ulepszenia_budowa_vectors/clearing.json` (IDENTICAL).
- `cargo +1.100.1 clippy --all-targets -- -D warnings`: EXIT=0, 0 ostrzeżeń, 0 błędów.
- `rustfmt +1.100.1 --edition 2021 --check` na `playable.rs` i `p6_ulepszenia_budowa_r2.rs`: EXIT=0.
- Nie uruchomiono: front (`frontend-v2`, nie dotknięty w tej rundzie), natywna aplikacja Tauri (poza zakresem). Mutacja M-B z rundy 3 (wejście `pending_undo_keys` kwalifikatora) nie była ponawiana w tej rundzie; kod tej części nie zmienił się od r3 (patrz ustalenie 3).

ZWERYFIKOWANE ODWOŁANIA DO WEBU (pin 07d2fbd72, `git show`):
- `finalizeCityFounding` kasuje stan wycinki w chwili założenia: `main.ts:16172` (`hexClearingStates.delete(hk)`), funkcja od `main.ts:16139`.
- Tick wycinek jest w `runWorldEndTurn` dla człowieka: `main.ts:38710-38712`; założenie miasta przez AI jest później w tej samej funkcji: `main.ts:42592` (`finalizeCityFounding`).
- Dane: `wyrab` ma `tury: 1` i `praca_per_tura: 50` (`gra/data/terrain-improvements.json:189` na pinie; engine `rust-port/engine/data/terrain-improvements.json:175`).
- Undo: `undoPendingBuildRequest` `main.ts:16548-16593` zgodny z `undo_improvement` (`playable.rs:3033-3064`): `stillExists` przed mutacją, zwrot Pracy tylko gdy istniało, brak przywracania lasu i zastąpionych warstw (jak web).

KRYTERIA KOŃCA (ocena ewaluatora, runda 4):
- K1 (komendy, walidacja, odmowa bez zmiany stanu): SPEŁNIONE. Testy odmów `k1_*` (r2) przechodzą; odchylenie kolejności „ulepszenie już stoi” przed Pracą (`playable.rs:~3176`) jawne i zgodne z K1 (zaakceptowane w r3).
- K2 (warstwy i Praca, cofnięcie w turze, po końcu tury niemożliwe): SPEŁNIONE. `commit_turn` w `advance_turn` (`playable.rs:2501`) przed kolejną turą; po nim `undo` odrzucany (brak wpisu). Zgodne z `main.ts:16548-16593`.
- K3 (wycinka: koszt startu, plon co turę przez advance_turn, koniec lasu i ulepszeń zależnych, cofnięcie, cap drewna): SPEŁNIONE w zakresie danych pinu (1 tura, 50 drewna, koszt 2.5 Pracy wg dopisku rundy 2). Cap drewna (`human_resource_cap`, `credit_wood`) z testami pełny/prawie pełny magazyn, łatwy/trudny i nieznana trudność. Zastrzeżenia: ustalenia 1 i 2.
- K4 (zapis i odczyt obu stanów, sejw bez pól = pusty): SPEŁNIONE (`k4_*` r2, `#[serde(default)]` w `save_load.rs`).
- K5 (kontrakt mostu): SPEŁNIONE w zakresie testu: `COMMAND_KINDS` 26, `build_improvement`/`undo_improvement`, warianty `EngineCommand`, zmiany wyłącznie addytywne. Lustro typów frontu nieaktualizowane (ustalenie 4).
- K6 (klucze w silniku z danych stanu, bez nowego pola DTO): SPEŁNIONE w kodzie (`improvement_turn_keys`, `build_render_frame_with_keys`, `ImprovementTurnKeys` pub(crate), brak nowego pola w DTO). Dowód: wejście wycinki mutacją r3 (FAILED); wejście cofnięcia ustalenie 3.
- K7 (wektory z generatora z pinu, tabela asercji z liniami web): SPEŁNIONE (IDENTICAL, ponownie zmierzone). Ograniczenie dla `improvement-build.ts` jawne (dispatch pkt 6).
- K8 (AI): nie dodano; kandydat zapisany (zgodne).
- Dopisek A (cap drewna): SPEŁNIONE; brakujące wejście (epoka właściciela = epoka startu, D6-36) nazwane w 14-operator-r2.md i w kodzie.
- Dopisek B (odmowy terenu/lasu, heks innego państwa): SPEŁNIONE testami `k1_impact_*`, `k1_bydlo_na_lesie_*`, `k1_owce_na_rownine_*`, `k1_heks_innego_panstwa_*`.
- Dopisek C (klucze w ramce przez komendę renderera): CZĘŚCIOWO, ustalenie 3.
- Dopisek D (raport 11-evaluator-r1.md w commicie): SPEŁNIONE (plik w diffie względem bazy).

USTALENIA (numerowane, do Obrony):

1. [important, K3/K7 parity; test-coverage] `rust-port/engine/src/domain/playable.rs:4318-4354` (test `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy`). Miasto jest dokładane do stanu (`push`, linia 4331) PRZED `advance_turn` (linia 4333). Tick Economy (`playable.rs:2402`) przed fazą AI przyznaje plon jednej tury (50 drewna przy danych pinu, wygaśnięcie w `tick_hex_clearing` 3246-3248), a dopiero hook AI (`playable.rs:2452`) kasuje wycinkę. Asercja w liniach 4352-4355 wymaga tego plonu („w tej turze wplynal tylko plon jednej tury”). Web w tym czasowaniu daje 0 drewna: `finalizeCityFounding` kasuje stan w chwili założenia (`main.ts:16172`), a tick (`main.ts:38710`) iteruje tylko istniejące stany. Doc testu (4259-4262) cytuje `main.ts:16172-16173` z „bez zwrotu”, więc doc i asercja są ze sobą sprzeczne. Ekspozycja w grze: obecnie LATENTNA. Most eksponuje tylko `FoundFirstCity` (`bridge.rs`), pozostałe `push_city` w `first_city.rs` (~404, ~496, ~575) to spawn na starcie gry, a założenie przez AI jest w fazie AI po ticku człowieka, tak jak w webie (`main.ts:38712` przed `main.ts:42592`). Oczekiwana poprawka, jedna z dwóch:
   (a) zakończenie wycinki przenieść do samej rutyny zakładania miasta (wywołanie `end_clearings_under_cities` z jednego punktu założenia, jak `finalizeCityFounding`), test założenia przed tickiem asertuje 0 drewna, a hook AI zostaje dla założeń w fazie AI; albo
   (b) test modelować jako założenie w fazie AI (plon jednej tury jest wtedy zgodny z webem) i w doc napisać wprost, że asercja dotyczy kolejności AI, nie założenia przed tickiem.
   W obu wariantach poprawić doc i zdanie „zgodne z webem” w raportach obrony/operatora.

2. [note, K3 zasięg dowodu; decyzja Final Control, nie blokuje] Hook `playable.rs:2452` jest przy danych pinu nieosiągalny: `wyrab` ma `tury: 1`, więc każda wycinka wygasa w ticku Economy następnego `advance_turn` (`playable.rs:2402`), przed fazą AI. Test dochodzi do hooka tylko przez bezpośredni zapis `turns_left = 2` (linie ~4305-4312). Operator to ujawnił (22-operator-r4.md, odstępstwo od polecenia). Do decyzji FC: zostawić hook jako zgodność z webem z adnotacją w K3, albo zawęzić K3 do stanów syntetycznych. Ten bezpośredni zapis jest ustawieniem wewnętrznym, nie efektem komendy; w dowodzie K3 trzeba to nazwać wprost (reguła z dispatchu o samooszukiwaniu).

3. [note, dopisek C; decyzja FC, nie blokuje] Wejście cofnięcia w ramce (`render_frame.rs:1559`, `pending_undo_keys` jako wejście kwalifikatora) nie ma obserwowalnego skutku w wyniku ramki: kwalifikator zwraca `true` dla heksu z wpisem cofnięcia (`improvement_build.rs:1242`), a `filter_build_highlight_hexes` i tak go usuwa. Mutacja M-B z rundy 3 (`19-evaluator-r3.md`, nie ponawiana) dawała PASSED. Obrona r3 zawęziła zdanie w komentarzu (`p6_ulepszenia_budowa_r2.rs:936-940`) zamiast dodać test, co jest uczciwe, ale dopisek C wymagał „testu, że klucze cofania docierają do ramki”. FC powinna jawnie zaakceptować zawężenie albo zażądać testu zmieniającego wynik ramki.

4. [nit, K5 carry-over; decyzja właściciela, nie blokuje] `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:81-82` (`RUST_COMMAND_KINDS`, 22 wpisy) nie ma `build_improvement` ani `undo_improvement`; Rust ma 26 (`bridge_contract.rs:34`). Lustro było rozjechane już w bazie. K5 jest spełnione w brzmieniu dispatchu (test nie czyta frontu); zmiana lustra to decyzja właściciela (zarzut 5 r3).

5. [nit, dokumentacja] `22-operator-r4.md` jest nieścieżkowany w worktree tematu (nie wszedł do commita b20f1ca0d). Raport operatora mówi, że zapis poza commitem jest celowy; FC może zdecydować, czy dołączyć go do następnego commita (dispatch wymaga raportów rund w commicie).

ZGODNOŚĆ Z ALLOWLISTĄ I GRANICAMI:
- Diff tylko w allowliście (lista wyżej). Brak zmian w gra/, src-tauri/, rust-port/client/, renderer, mapgen, DTO render_session, WERSJE.md.
- Brak push, PR, merge, deployu. Brak `git add -A`. Brak `npm run build`/`dev` w gra/. Nie uruchamiano natywnej aplikacji Tauri.
- Katalogi `.target` ewaluatora usunięte po bramkach; worktree ewaluatora usunięty.

PODSUMOWANIE DLA FINAL CONTROL:
Commit b20f1ca0d spełnia zarzut 1 Final Control r3 w sensie dowodowym: hook fazy AI jest teraz wykrywany przez test przechodzący przez komendy i `advance_turn` (mutacja zweryfikowana niezależnie). Kod K1-K8 i pełny zestaw testów (4875 / 0 / 2) są zgodne z raportami. Przy tym nowa asercja testu (ustalenie 1) utrwala plon drewna dla założenia przed tickiem, którego web nie daje. Obecnie nie ma ścieżki produkcyjnej, która to uruchamia, więc status PASS-WITH-NOTES z defenseNeeded=true; poprawka to jedna z dwóch opcji z ustalenia 1, mała i w allowliście. Ustalenia 2-3 są decyzjami FC, ustalenia 4-5 nie blokują.

RUNDY: 4/5
NASTĘPNY KROK: Obrona r4 na tym samym ID i commicie: naprawić ustalenie 1 (wariant a lub b) i zaktualizować doc; zdecydować o ustaleniach 2-3 (FC); po zmianie ponowny pomiar testu `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy`, mutacji `playable.rs:2452` i pełnego zestawu. Następnie Final Control r4.
DEPLOY/PUSH: NIE WYKONANO
