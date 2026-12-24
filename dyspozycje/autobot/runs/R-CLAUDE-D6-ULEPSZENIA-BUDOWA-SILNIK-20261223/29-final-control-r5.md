# FINAL CONTROL r5 — R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (pozycja 21 D6)
GOAL: Ocena stanu 94ef6fd8f0657ae21ad62f687623159c8b48a5e8 (gałąź claude-wip/d6-ulepszenia): zarzuty 1-3 rundy 5, kryteria K1-K8 z dispatchu i dopisków rund 2 i 5.
ZMIANY/COMMIT: Stan oceniany: 94ef6fd8f (merge 826b1c77b do ad468f90b). Baza 6d6d7485743d. Worktree FC: /tmp/claude-0/s/681008379446/scratchpad/fc-A-BUDOWA-SILNIK-20261223-r5 (detached, usunięty po ocenie). Ocena nie zmienia kodu, nie commituje.
RUNDY: 5/5 (ostatnia runda tematu, limit nie przekroczony). Werdykt FC dla rundy 5: PASS-WITH-NOTES.
NASTĘPNY KROK: Orkiestrator może zintegrować gałąź po zebraniu uwag poniżej. READY_FOR_DEPLOY wystawia orkiestrator po integracji. Uwagi nie blokują integracji.
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów (numer = numer zarzutu)

1. NAPRAW. Merge 826b1c77b jest scalony z obiema stronami. Sprawdzenie: `git diff` od wip do merga usuwa 26 linii, a multizbiór linii dodanych przez wip, których brakuje w wyniku, ma 15 pozycji. Linii dodanych przez temat, których brakuje, jest 5. Razem 20, zgodnie z odpowiedzią. Każda z 20 linii ma wyjaśnienie w kodzie: `use super::turn_war_inputs::{web_owner_id, HUMAN_OWNER_ID}` (scalone importy), `use super::save_load::{...}` i `StockRecord` w grupowanych importach (playable.rs:22, 41, 54-57), zastąpione zdania doc w render_frame.rs, COMMAND_KINDS 28 i 26 → 30 z renumeracją (build/undo na 24-25, cztery komendy wip na 26-29, bridge_contract.rs), trzy linie generowanego README i przeniesione `#[path]` z g11 do g12 (`p6_wire_war_view`, `p6_wojna_hamulec` są w g12.rs:10-13), oraz dwie linie komentarza r2 zmienione zgodnie z pkt 4. Generator tests/suites/generate.py --check: zielony. test_generate.py: 7/7 OK. Poza `tests/suites/**` merge nie dotyka plików spoza allowlisty: diff wip→merge obejmuje tylko engine (playable.rs, render_frame.rs, bridge_contract.rs), tests/suites i raport 28-obrona-r5.md. Diff tematu względem bazy (28 plików) mieści się w allowliście.

2. NAPRAW. MSRV 1.88.0 zweryfikowany zgodnie z msrv.yml (wszystkie EXIT 0): engine lib (`cargo +1.88.0 check --locked`), engine `--test bridge_contract`, client, view-model, i18n, renderer/tools/web_compare/engine_inputs (ten crate jest w macierzy CI, a odpowiedź go nie wymieniała), src-tauri domyślnie i `--features gpu3d`. Uwaga środowiskowa: src-tauri wymaga katalogu frontendDist; użyto zastępczego `src-tauri/frontend-v2/dist/index.html` (bez npm build). Dotyczy tylko kompilacji Rusta, nie zawartości assetów.

3. NAPRAW. Zdanie „nie ma skutku w ramce” zostało zastąpione w tests/p6_ulepszenia_budowa_r2.rs (ok. 938-939). Frazy starej wersji nie ma w pliku (grep: 0), nowa jest obecna. Uwaga nieblokująca: kotwica `render_frame.rs:1559` i `Some(Vec::new())` w tym komentarzu nie odpowiadają już kodowi (w render_frame.rs nie ma `Some(Vec::new())`, linia 1559 to pętla placed_keys). Do poprawy przy następnej zmianie tego pliku.

## Bramki na 94ef6fd8f (wszystkie uruchomione w worktree FC)

| Bramka | Polecenie | Wynik |
|---|---|---|
| fmt | `cargo fmt --check` (rust-port/engine) | EXIT 0 |
| generator | `python3 tests/suites/generate.py --check` | EXIT 0, "grupy i Cargo.toml zgodne" |
| test generatora | `python3 tests/suites/test_generate.py` | 7/7 OK |
| guard MSRV | `node --test tools/msrv-spojnosc.test.mjs`; `node tools/msrv-spojnosc.mjs` | 11/11 pass; OK, 8 crates |
| diff-check | `git diff --check` wip→merge oraz baza→temat | pusto, EXIT 0 |
| MSRV 1.88.0 | zestaw z pkt 2 | 8/8 EXIT 0 |
| test pełny 1.97.0 | `cargo +1.97.0 test --locked --no-fail-fast` (rust-port/engine) | 5650 passed, 0 failed (zgodnie z komunikatem merga), suite_guard 7/7, suite_g11 509/509, bridge_contract 66/66, r3d_podswietlenie_budowy 41 passed, 2 ignored |
| clippy | `cargo clippy --locked --all-targets -- -D warnings` (clippy 0.1.97) | EXIT 0, 0 ostrzeżeń |
| test 1.100.1 | `cargo +1.100.1 test --locked --no-fail-fast --test bridge_contract --test suite_g11` | 66/66 i 509/509, EXIT 0 |

Środowisko: na początku sesji komponent clippy nie był zainstalowany dla nazwanego toolchainu 1.97.0 (pierwszy przebieg zwrócił błąd instalacji, nie błąd kodu). Doinstalowano `rustup component add clippy --toolchain 1.97.0`. Target: CARGO_TARGET_DIR z dispatchu, usuwany po każdej bramce. Pierwsza próba bramki 1.100.1 była błędna (podałem nieistniejący target `p6_ulepszenia_budowa_r1`; pliki r1/r2 są modułami suite_g11). Powtórzono poprawnie. Front (src-tauri/frontend-v2) nie jest dotknięty przez temat (diff baza→temat bez tego katalogu), więc bramka frontu nie była wymagana. Komunikat merga o 45 błędach zastanych na wip nie został przeze mnie zweryfikowany.

## Tabela kryteriów końca (K1-K8 z dispatchu oraz zadania dopisków r2 i r5)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 komendy budowy i cofnięcia w EngineCommand; walidacja jak web; odmowa bez zmiany stanu; test na każdą przyczynę | `BuildImprovement`/`UndoImprovement` w bridge.rs (diff, dodane warianty). Testy: 17 × `k1_*` (r1 i r2), wszystkie ok w 1.97.0. Pokryte: brak Pracy ("Za malo Pracy"), brak technologii, heks poza mapą, cofnięcie bez wpisu, kwalifikacja, teren (owce), las, już stoi, poza terytorium, cudzy heks, fort/posterunek/stadnina odroczone. Warstwy zastępowane: test na poziomie `compute_improvement_build_impact` (k1_impact_warstwa_zywnosci…); komenda mapuje None na ImprovementRejected (playable.rs:3544). | spełnione (uwaga: odmowa przez warstwy bez testu komendy) |
| K2 budowa zapisuje warstwy i pobiera Pracę; cofnięcie w turze przywraca; po końcu tury niemożliwe | r1: `k2_build_places_layer_and_takes_work_cost`, `k2_same_turn_undo_restores_layers_and_work`, `k2_undo_after_end_of_turn_is_rejected`; r2: `k2_cofniecie_przelicza_ulepszenie_na_ostatnia_warstwe`. Wszystkie ok. | spełnione |
| K3 wycinka: koszt startu, drewno co turę wg danych pinu (1 tura, 50 Drewna), las znika na końcu wraz z ulepszeniami zależnymi, cofnięcie, założenie miasta i wyrąb pod miastem kończą wcześniej | Testy `k3_*` (r2) i jednostkowe w playable: `tick_wycinki_trzy_tury_zgodny_z_wektorem_weba`, `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy`, `k3_nieznana_trudnosc_daje_resource_cap_unknown` — wszystkie ok. Dane: `las.zaleznosc` = [oboz_lowiecki, tartak] (rust-port/engine/data/derived/ulepszenia-budowa.json), zgodne z FOREST_DEPENDENT_IMPROVEMENT_KEYS pinu (gra/src/map/improvement-build.ts:213-216). | spełnione z zawężeniami: (a) założenie miasta mierzone testem z zapisem turns_left = 2 (zawężenie przyjęte dopiskiem r5); (b) oboz_lowiecki bez osobnego testu (ta sama ścieżka co tartak); (c) zwykły wyrąb pod miastem (web clearForestUnderCity) nie zrealizowany, zgłoszony jako kandydat (playable.rs:3747-3750) |
| K4 zapis i odczyt w środku tury i wycinki; sejw bez pól = pusty | `k4_zapis_w_srodku_tury_zachowuje_cofniecie_budowy`, `k4_zapis_w_srodku_wycinki_daje_ten_sam_dalszy_przebieg`, `k4_sejw_bez_pol_wczytuje_sie_jako_pusty`, `k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie` — wszystkie ok. | spełnione |
| K5 kontrakt mostu: komendy i pola w bridge_contract; istniejące komendy bez zmian | bridge_contract 66/66 (1.97.0 i 1.100.1). COMMAND_KINDS ma 30 wpisów; diff bridge.rs tylko dodaje warianty (0 usunięć). Lustro frontowe `bridgeTypes.typetest.ts` (26 pozycji) nietknięte; żadna bramka go nie uruchamia, a test Rust nie wymaga typów frontu. | spełnione dla Rust. Część frontowa poza zakresem wg dopisku r5 (zgłoszone orkiestratorowi) |
| K6 clearing_hex_keys i pending_undo_keys z danych stanu; bez nowego pola DTO | render_frame.rs:1604-1605 bierze klucze z `turn_keys` (ImprovementTurnKeys, pub(crate)), linia 1135 dla undo. Diff tematu nie dodaje publicznych pól w render_frame.rs; view-model i client nietknięte. Test `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` ok. | spełnione |
| K7 test przebiegu zgodny z webem: wektor z generatora z pinu, tabela asercji z liniami web | `node gen.mjs --repo <worktree> --pin 07d2fbd72` regeneruje clearing.json bajt w bajt (cmp: IDENTICAL). `k7_wycinka_zgodna_z_wektorami_weba` ok. Tabela asercji w nagłówku r2 z liniami web. | spełnione (generator dla improvement-build.ts nie był wymagany: dopisek r2 pkt 6) |
| K8 AI: web usuwa las AI od razu; jeśli brak budowy AI w Ruście, zapisać kandydata, nie dodawać | Diff tematu nie zawiera plików AI (28 plików, brak ai_*). Tabela r2: "Budowa wycinki przez AI … NIEPORTOWANE: kandydat, bez kodu". | spełnione w części kodowej. Samo zapisanie kandydata w raporcie nie zostało zmierzone (patrz niżej) |
| R2-A limit magazynu drewna (drewnoCap) | `k3_cap_drewna_pelny_magazyn_nie_dodaje_plonu`, `k3_cap_drewna_prawie_pelny_magazyn_obcina_plon`, `k3_cap_drewna_magazyn_podnosi_cap_o_bonus_procentowy`, `k3_cap_drewna_latwy_i_trudny_maja_ten_sam_bazowy_cap` — ok | spełnione |
| R2-B odmowy: teren lub las (impact) i heks innego państwa | `k1_owce_na_rownine_odrzucone_przez_teren`, `k1_bydlo_na_lesie_odrzucone_przez_kwalifikacje`, `k1_heks_innego_panstwa_odrzucony_przed_mutacja` — ok | spełnione |
| R2-C klucze wycinki i cofnięcia docierają do ramki przez komendę renderera | `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` ok | spełnione |
| R2-D raport 11-evaluator-r1.md w commicie | plik w drzewie tematu (ścieżka w diffie baza→temat) | spełnione |
| R5-1 merge 826b1c77b z obiema stronami; bez utraty | patrz zarzut 1 (20 linii, każda wyjaśniona kodem) | spełnione |
| R5-2 generator; zatwierdzenie wyniku; konflikty suites nie ręcznie | generate --check zielony; test_generate 7/7 | spełnione |
| R5-3 MSRV 1.88.0 (lib, bridge_contract, src-tauri, client, view-model, i18n) | 8/8 EXIT 0, w tym engine_inputs | spełnione |
| R5-4 zdanie w r2 zamienione | patrz zarzut 3 | spełnione |
| R5-5 pełne bramki po scaleniu; czerwony test na wip | 5650/0; clippy 0; brak czerwonych testów | spełnione |
| R5-6 raport etapu w runs i w commicie | 28-obrona-r5.md obecny w merge (plik nie był przeze mnie czytany) | spełnione (tylko obecność) |

Niemierzalne (wymienione osobno):
- Zapisanie kandydata AI oraz kandydatów (fort/posterunek/stadnina, wyrąb pod miastem, lustro frontowe) w raporcie etapu: wymaga czytania katalogu raportów, którego nie czytam.
- Uzasadnienie odmów w commicie "20 linii w raporcie": zweryfikowane przeze mnie na kodzie, nie przez czytanie raportu.
- Ostatni krok tekstu odpowiedzi w sprawie front: "45 błędów zastanych na wip" nie został przeze mnie zmierzony (bramka frontu nie była wymagana).

## Uwagi (nie blokują integracji)

1. Test K3 nie obejmuje oboz_lowiecki (w r2 jest to jawnie opisane). Zachowanie wynika ze wspólnej funkcji i danych zgodnych z webem.
2. K3: wyrąb pod miastem poza wycinką (web clearForestUnderCity, game/city-hex-clear.ts) nie jest zrealizowany. Zgłoszony jako kandydat, nie jest w zakresie kryteriów.
3. K1: odmowa przez warstwy zastępowane testowana tylko na poziomie funkcji impact.
4. Komentarz r2 (ok. 936-940): kotwica `render_frame.rs:1559` i `Some(Vec::new())` są nieaktualne. Poprawić przy następnej zmianie pliku.
5. K5: lustro frontowe RUST_COMMAND_KINDS (26) rozjechane z Rustem (30) i już było rozjechane przed tematem (baza 24). Zgodnie z dopiskiem r5 zgłoszone orkiestratorowi.
6. Wycinka: ścieżka zakończenia przez założenie miasta jest osiągalna tylko przy danych innych niż pin (1 tura), co dział przyjął w r5.

## Granice

- Nie pushowano, nie mergowano do wip, nie tworzono PR, gra/ nie zmieniona (diff tematu i merga nie dotyka gra/), NIE uruchamiano natywnej aplikacji Tauri.
- Diff baza→temat: 28 plików, wszystkie w allowliście (bridge.rs; domain/improvement_build.rs, improvements.rs, playable.rs, playable/first_city.rs, render_frame.rs tylko K6, save_load.rs; tests/bridge_contract.rs tylko nowe komendy; tests/p6_ulepszenia_budowa_r1.rs, r2.rs, vectors/*; dyspozycje/…/R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223/**).
- Diff wip→merge: tylko pliki scalenia i tests/suites/** (dozwolone dopiskiem r5). Brak zmian w gra/, src-tauri/, client, renderer, mapgen, WERSJE.md.

## Uwaga procesowa

Przypadkowo grep po diffie tematu wypisał fragmenty plików w katalogu raportów tego tematu (dopasowanie do słowa render_session). Nie czytałem tych raportów celowo i nie oparłem na nich żadnego wniosku.
