# Final Control r2: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Ocena zarzutów 1-6 i odpowiedzi obrony r2 oraz ponowny pomiar kryteriów K1-K8 i dopisku rundy 2 (A-D) na stanie 3238cbc0d688754b21cbcd7ad34ab3ab50cdd58b (gałąź claude-wip/d6-ulepszenia, pin web 07d2fbd72).
ZMIANY/COMMIT: FC nie zmienia kodu i nie commituje. Zapisany tylko ten raport (untracked, w głównym checkoutcie). Zakres 3238cbc0 względem bazy 6d6d7485: 18 plików, +2915/-14, wszystkie w allowliście (bridge.rs, domain/{improvement_build,improvements,playable,playable/first_city,render_frame,save_load}.rs, tests/{bridge_contract,p6_ulepszenia_budowa_r1,p6_ulepszenia_budowa_r2}.rs, tests/p6_ulepszenia_budowa_vectors/{clearing.json,gen.mjs}, pliki runu). Zero zmian w gra/, src-tauri, frontend-v2, renderer, mapgen, gpu3d. git diff --check (baza..HEAD): czysto.
TESTY (FC, toolchain 1.97.0, CARGO_BUILD_JOBS=2, osobny CARGO_TARGET_DIR, usunięty po bramce):
- cargo test --test bridge_contract: 34 passed, 0 failed.
- cargo test --test p6_ulepszenia_budowa_r1: 4 passed.
- cargo test --test p6_ulepszenia_budowa_r2: 31 passed.
- cargo test --lib clearing_city_tests: 3 passed (w tym k3_nieznana_trudnosc_daje_resource_cap_unknown).
- Mutacja (zarzut 2): w finalize_hex_clearing `strip_improvements_when_forest_removed(&layers)` zamienione na `layers.clone()`. Wynik: k3_wycinka_zdejmuje_tartak_zalezny_od_lasu_przy_wygasnieciu FAILED (tests/p6_ulepszenia_budowa_r2.rs:1082). Plik przywrócony przez git checkout, git status czysty.
- K7: node gen.mjs --pin 07d2fbd72 (wyjście do katalogu roboczego) daje clearing.json identyczny bit w bit (cmp) z zatwierdzonym.
- cargo +stable fmt --check: rc 0 (rustc 1.97.0; komponent rustfmt nie jest zainstalowany dla toolchaina 1.97.0, użyto +stable tej samej wersji).
- cargo +stable clippy --all-targets -- -D warnings: rc 0.
- Nie mierzone przez FC: pełny cargo test engine (--no-fail-fast), toolchain 1.100.1, front node --test. Bramka pełna należy do Operatora.
- Sonda tymczasowa (tests/fc_probe_tmp.rs, usunięta przed clippy): build_improvement na heksach lasu, równiny i wzgórza w pobliżu stolicy (6 heksów x 3 tereny x 22 klucze, plus pary kluczy na tym samym heksie). Zaobserwowane komunikaty odmowy: "To ulepszenie niedostepne dla twojej cywilizacji", "fort/posterunek/stadnina: rejestracja wezla...", "nie mozna tu postawic tego ulepszenia", "wycinka wymaga lasu na tym heksie". Ani razu nie wystąpiły: "ulepszenie niedostepne na tym terenie" (gałąź compute), "ten las jest juz w wycince", "brak danych wycinki".
BLOKADY: brak blokad technicznych. Zarzut 3 wymaga decyzji właściciela. Luki testowe z ustaleń 1-3 są w zakresie tej rundy i wymagają kolejnego przebiegu Obrony.
RUNDY: 2/5 (Final Control r2).

## 1. Ocena zarzutów (numer = numer zarzutu)

1. NAPRAW. Teza potwierdzona. Test k3_nieznana_trudnosc_w_trakcie_wycinki_zatrzymuje_ture_w_fazie_wojny (tests/p6_ulepszenia_budowa_r2.rs:996) przechodzi. Kolejność w advance_turn: run_diplomacy_war_phase (playable.rs:2391) przed tick_hex_clearing (playable.rs:2402), więc błąd "war inputs: nieznana trudnosc gry 'Koszmar'" (turn_war_inputs.rs:143, 384-386) zatrzymuje turę pierwszy. Gałąź ResourceCapUnknown ma test jednostkowy clearing_city_tests::k3_nieznana_trudnosc_daje_resource_cap_unknown (playable.rs:4240), zielony. Ostrzeżenie w doc-komentarzu from_state jest na miejscu (playable.rs:1829-1834). Drobna nieścisłość słowna w odpowiedzi: odpowiedź mówi "usunięty pendingImprovementsTurn", a test ustawia `Value::Array(Vec::new())`. Bez wpływu na wynik, bez zmiany kodu.
2. NAPRAW. Teza potwierdzona. Test k3_wycinka_zdejmuje_tartak_zalezny_od_lasu_przy_wygasnieciu (tests/p6_ulepszenia_budowa_r2.rs:1068) używa komend build_improvement (tartak, wyrab) i advance_turn. Mutacja usuwająca strip (zob. TESTY) daje FAILED. Nagłówek tabeli r2:23 skorygowany (oboz_lowiecki wskazany jako bez testu). Scenariusz lasu jest ustawiany w stanie (game_with_forest_at), bo silnik nie ma komendy tworzącej las. Warstwa tartaku jest budowana komendą, więc ustawienie lasu nie podważa dowodu dla strip.
3. DO DECYZJI CZŁOWIEKA. Lustro RUST_COMMAND_KINDS (src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:82-107) ma 22 wpisy i nie obejmuje clear_selection ani get_new_game_catalog. Ta luka istniała przed tematem (baza ma 24 komendy). Żaden test frontu w tej rundzie nie wymaga build_improvement ani undo_improvement, a typetest jest tylko kontrolą typów. Decyzja zakresu K5 należy do właściciela.
4. NAPRAW. Teza potwierdzona. Komentarz "Web `createBuildRequest`." stoi bezpośrednio nad create_build_request (improvement_build.rs:1782-1783), a territory_block_reason zachowuje swój opis.
5. NAPRAW. Teza potwierdzona. Testy k3_cap_drewna_magazyn_podnosi_cap_o_bonus_procentowy (r2:1124) i k3_cap_drewna_latwy_i_trudny_maja_ten_sam_bazowy_cap (r2:1142) przechodzą. Wartości z econ-params.json: magazyn_baza_surowce 50000 i magazyn_bonus_surowce_proc_na_budynek 0.2. Licznik Magazynów (filtr miast gracza z magazyn w buildings_by_city) zgodny z web turn-economy.ts:1295-1298. Ograniczenie epoki startu zaakceptowane.
6. NAPRAW. Teza potwierdzona. k1_owce_na_rownine_odrzucone_przez_teren (r2:1184) przechodzi. Owce na równinie są odrzucane przez kwalifikator (improvement_build.rs:1285, is_owce_base_terrain tylko Wzgorza, improvement_build.rs:470-478), komunikat "nie mozna tu postawic tego ulepszenia". Zastrzeżenie: w commit ta odmowa pochodzi z create_build_request, a nie z compute_improvement_build_impact. Gałąź compute dla owiec pozostaje nieprzetestowana (zob. ustalenie 1).

## 2. Pomiar kryteriów (dispatch K1-K8 oraz dopisek rundy 2 A-D)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 komendy BuildImprovement / UndoImprovement w EngineCommand | grep bridge.rs: warianty (przed AdvanceTurn), gałęzie CivEngineAdapter i MockEngineAdapter; bridge_contract 34 passed (COMMAND_KINDS [&str; 26]) | spełnione |
| K1 walidacja jak web (właściciel, terytorium, technologia, teren, warstwy, koszt) | k1_poza_terytorium_gracza, k1_heks_innego_panstwa_odrzucony_przed_mutacja, k1_owce_na_rownine_odrzucone_przez_teren, k1_bydlo_na_lesie_odrzucone_przez_kwalifikacje, k1_ulepszenie_juz_stoi_odrzucone_przed_mutacja, k1_ulepszenie_niedostepne_dla_cywilizacji, k1_wycinka_odrzucona_bez_pracy_na_koszt_startu, r1 Wymaga technologii (r1.rs:141), r1 Za malo Pracy (r1.rs:130), r1 heks poza mapa (r1.rs:143): wszystkie ok | spełnione |
| K1 odmowa nie zmienia stanu | assert_rejected_unchanged (r2.rs:200-214) w testach k1_*; r1 k1_rejections_leave_state_unchanged ok | spełnione |
| K1 test na każdą przyczynę odmowy | Pokryte: territory, tech, koszt, już stoi, cywilizacja, fort/posterunek/stadnina (odroczone), teren owiec (kwalifikator), las (kwalifikator), wycinka poza lasem, heks poza mapa. Luki: ustalenia 1, 2, 3 | niespełnione (3 luki, zachowanie poprawne) |
| K2 warstwy i Praca przy budowie; cofnięcie w turze; brak cofnięcia po końcu tury | r1 k2_build_places_layer_and_takes_work_cost, k2_same_turn_undo_restores_layers_and_work, k2_undo_after_end_of_turn_is_rejected; r2 k2_cofniecie_przelicza_ulepszenie_na_ostatnia_warstwe: ok | spełnione |
| K3 start kosztuje Pracę, Drewno przez tury, las znika z zależnymi ulepszeniami, cofnięcie, założenie miasta kończy wycinkę | r2 k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu, k3_zakonczona_wycinka_nie_plynie_ponownie, k3_wycinka_zdejmuje_tartak_zalezny_od_lasu_przy_wygasnieciu (+ mutacja FAILED); unit zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy, tick_wycinki_trzy_tury_zgodny_z_wektorem_weba: ok. Dane wyrab: praca_per_tura 50, tury 1, koszt_praca 2.5 (zgodnie z dopiskiem 1) | spełnione |
| K4 zapis i odczyt: budowa z bieżącej tury, środek wycinki, sejw bez pól | k4_zapis_w_srodku_tury_zachowuje_cofniecie_budowy, k4_zapis_w_srodku_wycinki_daje_ten_sam_dalszy_przebieg, k4_sejw_bez_pol_wczytuje_sie_jako_pusty, k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie: ok | spełnione |
| K5 kontrakt mostu: nowe komendy i pola odpowiedzi w bridge_contract, istniejące bez zmian | diff bridge_contract.rs wyłącznie addytywny (dwa warianty, indeksy 24-25); diff bridge.rs addytywny; brak nowych pól odpowiedzi; front bez zmian (zarzut 3) | spełnione w Rust; część frontowa do decyzji właściciela |
| K6 wejścia clearing_hex_keys i pending_undo_keys dostają dane ze stanu; brak nowego pola DTO | render_frame.rs: session_render_frame przekazuje game.improvement_turn_keys(); overlays_view: undo = pending_undo_keys, clearing_hex_keys z kluczy; diff bez nowego pola w render_session. Test c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most: ok | spełnione |
| K7 test przebiegu zgodny z webem (wektor z generatora .mjs lub tabela z numerami linii) | node gen.mjs --pin 07d2fbd72 daje clearing.json identyczny (cmp); k7_wycinka_zgodna_z_wektorami_weba: ok; generator dla improvement-build.ts zwolniony (dopisek 6) | spełnione |
| K8 AI: web usuwa las od razu; Rust bez AI budowy ulepszeń nie dodaje jej | grep build_improvement / commit_improvement_build / create_build_request: tylko lib.rs, bridge.rs, improvement_build.rs, improvements.rs, domain/mod.rs, playable.rs (ścieżka gracza). Diff nie dodaje ścieżki AI. Zapis kandydata w raporcie: nie mierzone | spełnione w kodzie; zapis kandydata nie mierzone |
| A cap drewna przy wycince (trudność, epoka startu, Magazyny; nieznana trudność = błąd) | tick_hex_clearing -> human_resource_cap (playable.rs:3218-3300); k3_cap_drewna_pelny_magazyn_nie_dodaje_plonu, k3_cap_drewna_prawie_pelny_magazyn_obcina_plon, k3_cap_drewna_magazyn_podnosi_cap_o_bonus_procentowy, k3_cap_drewna_latwy_i_trudny_maja_ten_sam_bazowy_cap, unit k3_nieznana_trudnosc_daje_resource_cap_unknown: ok | spełnione (epoka startu zaakceptowana) |
| B odmowy z niezmienionym stanem: teren, las, heks innego państwa; gałąź compute dla lasu i terenu albo dowód z kodu | k1_heks_innego_panstwa_odrzucony_przed_mutacja, k1_owce_na_rownine_odrzucone_przez_teren, k1_bydlo_na_lesie_odrzucone_przez_kwalifikacje: ok (odmowa w kwalifikatorze). Gałęzie compute_improvement_build_impact (improvement_build.rs:564 blokada lasu, :567 owce, :585 sektor wyłączny, :590 warstwa jedzenia) nie mają testu ani dowodu z kodu w odpowiedzi | niespełnione w części (ustalenie 1) |
| C test: klucze wycinki i cofnięcia docierają do ramki przez komendę renderera | c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most: ok | spełnione |
| D raport 11-evaluator-r1.md w commicie | nie mierzone: katalog raportów nie był czytany (instrukcja FC), commit nie był kontrolowany | nie mierzone |

Decyzje z dopisku rundy 2 (1-6) zweryfikowane: 1 zgodne z danymi (wyrab 50 Drewna, 1 tura); 2 odmowa przed mutacją (zgodne z testami); 3 fort/posterunek/stadnina odroczone i odrzucane jawnie (k1_fort_posterunek_stadnina_odroczone_bez_zmiany_stanu, ok); 4 needsConfirm nie w silniku (zgodne); 5 pub(crate) improvement_build_state i ImprovementTurnKeys (zgodne z kodem); 6 generator .mjs dla improvement-build.ts nie wymagany (zaakceptowane).

## 3. Ustalenia dla Obrony (realne luki, w zakresie tematu)

1. [K1, dopisek B, kategoria test-coverage] Gałęzie `compute_improvement_build_impact` zwracające None nie mają testu ani dowodu z kodu. Dotyczy: blokada lasu (improvement_build.rs:564, hint z get_improvement_forest_block_hint w playable.rs), owce na nie-wzgórzu (:567), sektor wyłączny (:585), warstwa jedzenia (:590), komunikat "ulepszenie niedostepne na tym terenie" (playable.rs:3169). Sonda nie wykazała żadnej z tych odmów komendą. Dla lasu i owiec (oraz farma, irygacja, bydło, tarasy na lesie) kwalifikator odrzuca wcześniej (improvement_build.rs:429-433 is_farm_base_terrain zwraca false dla Las; reguła OWCE/TARASY w qualifies). Oczekiwane: (a) test jednostkowy na czystej funkcji compute_improvement_build_impact (np. farma i owce na Las -> None, owce na Równinie -> None), albo (b) jawny dowód z kodu w tabeli r2 wskazujący, że kwalifikator blokuje te przypadki przed compute; dla sektora wyłącznego i warstwy jedzenia albo test z parą kluczy, która przechodzi kwalifikator, albo zapis "nieosiągalne" z uzasadnieniem. Po zmianie: ponowny pomiar K1.
2. [K1, asercja komunikatu] tests/p6_ulepszenia_budowa_r2.rs:646 (k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie) używa samego `expect_err("druga wycinka na tym samym lesie")` i nie sprawdza komunikatu "ten las jest juz w wycince" (playable.rs:3102). Oczekiwane: `error.to_string().contains("ten las jest juz w wycince")`.
3. [K1, gałąź martwa] Komunikat "brak danych wycinki dla tego ulepszenia" (playable.rs:3115) nie ma testu. Jedyny wpis typu wycinka w danych to wyrab (data/terrain-improvements.json, data/derived/ulepszenia-reguly.json typ_wycinka), więc gałąź jest nieosiągalna przy obecnych danych. Oczekiwane: dowód z kodu w komentarzu testu albo w tabeli nagłówka r2 (nie obowiązkowy test).
4. Nit (nie wymaga zmiany kodu): w odpowiedzi na zarzut 1 słowo "usunięty pendingImprovementsTurn" należy zamienić na "ustawiony na pusty".

## 4. Nie mierzone i ograniczenia

- Pełny cargo test engine (--no-fail-fast) i toolchain 1.100.1: poza pomiarem FC. Bramka po stronie Operatora.
- Dopisek D (raport 11-evaluator-r1.md w commicie) i zapis kandydata AI w raporcie: katalog raportów nie był czytany.
- Test strip tartaku ustawia las w stanie (brak komendy tworzącej las w silniku). Warstwa tartaku jest komendą. Akceptowalne.
- Sonda tymczasowa była jednorazowym pomiarem (6 heksów przy stolicy, pary kluczy). Nie dowodzi nieosiągalności, tylko brak obserwacji.

## 5. Porządki

- Worktree 3238cbc0 usunięty (git worktree remove --force, git worktree prune). Katalog CARGO_TARGET_DIR usunięty. Sonda usunięta.
- Logi w /tmp/claude-0/s/681008379446/scratchpad/fc-A-logs/ (integ-197.log, clippy-stable.log, probe.log, clearing-regen.json).
- Procesy cargo innego tematu (d6-prod) widoczne w systemie; nie były ruszane.

NASTĘPNY KROK: Obrona r3 na gałęzi claude-wip/d6-ulepszenia: ustalenia 1 i 2 (ustalenie 3 jako dowód w komentarzu lub nagłówku tabeli, ustalenie 4 jako poprawka słowa w odpowiedzi). Po zmianie ponowny FC pomiar K1 i pełny zestaw testów tematu. Zarzut 3 do decyzji właściciela.
DEPLOY/PUSH: NIE WYKONANO
