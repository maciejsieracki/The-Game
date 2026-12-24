# 25 Final Control, runda 4/5: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Ponowny pomiar kryteriów K1-K8 oraz dopisku r2 (A-D) na stanie aae5d1ed382dd9f4d51d536fde0e0fe76c11676a (gałąź claude-wip/d6-ulepszenia, baza 6d6d7485743d16701cb88b53fea37b710ec0b33d, pin web 07d2fbd72). Rozstrzygnięcie zarzutów 1-5 z rundy 4.
ZMIANY/COMMIT: Final Control nie zmieniał kodu i nie commitował. Stan wytworu: aae5d1ed3, 24 pliki względem bazy, wszystkie w allowliście (bridge.rs, domain/** bez mapgen, render_frame.rs, tests/**, katalog runs tematu). Brak zmian w gra/, src-tauri/, client/, renderer/, view-model/, mapgen/. Worktree FC usunięty po pomiarach.
TESTY: (szczegóły niżej)
BLOKADY: brak blokad. Ograniczenia pomiaru: nie ponowiono mutacji M-B ani mutacji hooka playable.rs:2452 (przyjęte z raportów zarzutów); nie porównano pełnego testu z bazą 6d6d748; front i natywna aplikacja Tauri poza zakresem (front nietknięty).
RUNDY: 4/5 (ostatni werdykt Final Control: runda 4, zob. niżej; decyzje właściciela wymagane: zarzut 4 i zawężenie K3, zob. punkt 3)
NASTĘPNY KROK: Orkiestrator: integracja po potwierdzeniu przez właściciela dwóch punktów (zawężenie podpunktu K3 „założenie miasta” i zarzut 4). Final Control nie wystawia READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zarzuty (numer = numer zarzutu)

1. NAPRAW (wykonane w aae5d1ed3). Zweryfikowane: test `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy` (playable.rs, ok. 4279) opisuje założenie w fazie AI. Web: tick wycinek `main.ts:38712` jest przed `AI_START` (`main.ts:40305`), a `finalizeCityFounding` przy AI-owym `foundCityAt` jest w `main.ts:42588-42592`, czyli po ticku. Plon jednej tury i brak zwrotu Pracy są zgodne z tą kolejnością i z asercjami. Fraza „zgodne z webem” nie występuje w plikach tematu (grep bez trafień w playable.rs, playable/, improvement_build.rs, render_frame.rs, p6_ulepszenia_budowa_r1/r2.rs i vectors). `cargo test --lib clearing_city_tests`: 3 passed.

2. ODDAL (decyzja FC: hook zostaje jako zgodność z webem, podpunkt K3 „założenie miasta” zawężony, zob. punkt 3). Zweryfikowane: `gra/data/terrain-improvements.json` na pinie ma `wyrab` z `tury: 1`, więc wycinka wygasa w ticku Economy przed fazą AI. `ai_turn_exec.rs` nie ma żadnej ścieżki wycinek ani ulepszeń (grep pusty). Most eksponuje założenie miasta tylko jako `found_first_city` (COMMAND_KINDS w bridge_contract.rs), więc założenie na wycince komendami nie jest osiągalne. Zapis `turns_left = 2` jest nazwany wprost w doc testu, w tabeli K3 (p6_ulepszenia_budowa_r2.rs:24) i w komentarzu kodu. Kod bez zmian.

3. ODDAL (zawężenie zaakceptowane przez FC; test zmieniający wynik ramki nie jest wymagany). Zweryfikowane: podświetlenie budowy = kwalifikowane minus cofnięcia. Filtr `filter_build_highlight_hexes` (overlays_view.rs:186-196) dostaje klucze bezpośrednio z `turn_keys` (render_frame.rs:1096-1098), więc wejście kwalifikatora (render_frame.rs:1559) nie wpływa na wynik mierzony przez `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most`. Uwaga nie blokująca: komentarz r2 (p6_ulepszenia_budowa_r2.rs ok. 936-940) mówi „nie ma skutku w ramce”, a dowód objął tylko podświetlenie. Pole `pending_undo_keys` czyta też `create_improvement_build_api` (improvement_build.rs ok. 1691), czego mutacja nie mierzyła. Zalecenie nit: zastąpić zdanie przez „nie zmienia podświetlenia, jedynego wyjścia mierzonego w tym teście”.

4. DO DECYZJI CZŁOWIEKA (decyzja właściciela). Zweryfikowane: `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:81-82` ma 22 wpisy i nie ma `build_improvement` ani `undo_improvement` (grep w src/ i tools/). Typetest nie czyta listy z Rust. K5 w brzmieniu dispatchu jest spełnione, bo `bridge_contract` nie wymaga typów frontu. Dryf: komentarz typetestu (22 warianty) jest nieaktualny względem Rust (26). Front nie może wysłać dwóch nowych komend; rozstrzygnąć przy temacie frontu/UI.

5. NAPRAW (wykonane w aae5d1ed3). Zweryfikowane `git log` po ścieżkach: 22-operator-r4.md i 24-obrona-r4.md są dodane w aae5d1ed3 i nieobecne w b20f1ca0d. Commit obejmuje cztery pliki: playable.rs, p6_ulepszenia_budowa_r2.rs oraz oba raporty r4.

## 2. Kryteria końca K1-K8 i dopisek r2 (pomiar na aae5d1ed3)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 komendy budowy i cofnięcia, walidacja jak web, odmowa nie zmienia stanu, test na przyczynę | `cargo +1.97.0 test --test p6_ulepszenia_budowa_r2`: 37/37 ok (16 testów k1_*, w tym 6 k1_impact_*); `--test p6_ulepszenia_budowa_r1`: 4/4 ok (k1_rejections_leave_state_unchanged). Na 1.100.1: 37/37 i 4/4 ok | spełnione. Wyłączenia wg dopisku r2: fort/posterunek/stadnina (pkt 3; test k1_fort_posterunek_stadnina_odroczone_bez_zmiany_stanu sprawdza brak zmiany stanu), needsConfirm (pkt 4, front) |
| K2 budowa zapisuje warstwy i pobiera Pracę; cofnięcie w turze przywraca; po końcu tury niemożliwe | k2_build_places_layer_and_takes_work_cost, k2_same_turn_undo_restores_layers_and_work, k2_undo_after_end_of_turn_is_rejected (r1), k2_cofniecie_przelicza_ulepszenie_na_ostatnia_warstwe (r2): ok | spełnione |
| K3 wycinka: koszt startu, plon co turę przez advance_turn, las znika, cofnięcie, założenie miasta kończy wcześniej, las stoi do końca | k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu (r2): koszt 2,5 Pracy pobrany; las stoi przed końcem tury; po advance_turn +50 drewna i las -1; cofnięcie po końcu odrzucone. Ok także: k3_zakonczona_wycinka_nie_plynie_ponownie, k3_wycinka_zdejmuje_tartak_zalezny_od_lasu_przy_wygasnieciu, k3_cap_* (4), k3_nieznana_trudnosc_*. Założenie miasta: zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy (playable): ok, ale zapis turns_left = 2 wprost | spełnione w zawężonym zakresie. Podpunkt „założenie miasta” spełniony tylko syntetycznie (dowód wymaga zapisu wprost, zakazanego regułą przeciw samooszukiwaniu); przy danych pinu i ekspozycji mostu nieosiągalny komendami. Plon „3 tury” zastąpiony przez 1 turę z danych pinu (dopisek r2 pkt 1): spełnione |
| K4 zapis i odczyt w środku tury i wycinki; sejw bez pól wczytuje się jako pusty | k4_zapis_w_srodku_tury_zachowuje_cofniecie_budowy, k4_zapis_w_srodku_wycinki_daje_ten_sam_dalszy_przebieg, k4_sejw_bez_pol_wczytuje_sie_jako_pusty, k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie: ok | spełnione |
| K5 kontrakt mostu: komendy i pola w bridge_contract oraz typy frontu wymagane przez test; istniejące komendy bez zmian | `--test bridge_contract`: 34/34 ok na 1.97.0 i 1.100.1; COMMAND_KINDS = 26 (z dwiema nowymi). Front nietknięty, typetest nadal 22 | spełnione w brzmieniu dispatchu; zarzut 4 do decyzji właściciela |
| K6 wejścia clearing_hex_keys i pending_undo_keys dostają dane ze stanu; bez nowego pola DTO | c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most: ok. Kod: improvement_turn_keys (playable.rs:3208) → render_frame.rs:1593, 1098, 1559. Diff bez view-model i bez pól DTO | spełnione (wejście kwalifikatora: zarzut 3) |
| K7 test przebiegu z wektorami weba; tabela asercji z liniami web | Ponowne uruchomienie `node gen.mjs --repo /home/user/The-Game --pin 07d2fbd72`: wynik identyczny z clearing.json (diff pusty). k7_wycinka_zgodna_z_wektorami_weba: ok. tick_wycinki_trzy_tury_zgodny_z_wektorem_weba: ok (white-box, jawnie opisany). Tabela r2 z liniami web w nagłówku pliku | spełnione (generator dla improvement-build.ts wyłączony dopiskiem r2 pkt 6) |
| K8 AI: brak budowy przez AI dopóki brak wejścia; kandydat zapisany | grep `wycink|clearing|ulepsz|improvement` w ai_turn_exec.rs: brak trafień. Tabela r2: „Budowa wycinki przez AI … NIEPORTOWANE: kandydat, bez kodu” | spełnione (kandydat zapisany, bez kodu) |
| Dopisek r2 A: cap drewna przy wycince, epoka i trudność jak web, nazwać brakujące wejścia | k3_cap_drewna_pelny_magazyn_nie_dodaje_plonu, k3_cap_drewna_prawie_pelny_magazyn_obcina_plon, k3_cap_drewna_magazyn_podnosi_cap_o_bonus_procentowy, k3_cap_drewna_latwy_i_trudny_maja_ten_sam_bazowy_cap: ok. Epoka z owner_era_facts (stan); doc playable.rs (ok. 3255-3259) nazywa ograniczenie: PlayableState nie śledzi awansu epoki człowieka | spełnione z nazwanym ograniczeniem |
| Dopisek r2 B: testy odmów z K1 (teren/las przez compute_improvement_build_impact, heks innego państwa) | k1_impact_* (6), k1_owce_na_rownine_odrzucone_przez_teren, k1_bydlo_na_lesie_odrzucone_przez_kwalifikacje, k1_heks_innego_panstwa_odrzucony_przed_mutacja: ok | spełnione |
| Dopisek r2 C: klucze wycinki i cofnięcia docierają do ramki przez komendę renderera | c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most: ok (przez EngineCommand::GetRenderFrame) | spełnione |
| Dopisek r2 D: raport 11-evaluator-r1.md w commicie | `git ls-tree` na aae5d1ed3: plik obecny | spełnione |

Kryteria niemierzalne: brak. Kryterium „porównanie z bazą” z bramek nie zostało wykonane (zob. niżej).

## 3. Decyzje Final Control i wymagane potwierdzenia

- K3, podpunkt „założenie miasta kończy wycinkę”: FC przyjmuje hook jako zgodność z webem (web: `finalizeCityFounding` `main.ts:16172`, AI `main.ts:42592`) i zawęża ten podpunkt do dowodu syntetycznego z nazwanym zapisem. Zmienia to brzmienie dispatchu, więc wymaga potwierdzenia właściciela przy integracji.
- Reguła przeciw samooszukiwaniu: test `zalozenie_miasta…` zmienia `turns_left` komendą zbudowanej wycinki, a `tick_wycinki_trzy_tury…` wkłada stan wprost. Oba są jawnie opisane i nie są dowodem K3 przez komendy.
- Zarzut 4 (typetest): decyzja właściciela.

## 4. Bramki

- `cargo +1.97.0 test --no-fail-fast` (engine), aae5d1ed3: 4875 passed, 0 failed, 2 ignored, 604 binarek, EXIT=0. Porównanie z bazą 6d6d748: nie wykonane.
- `cargo +1.100.1 clippy --all-targets -- -D warnings`: EXIT=0.
- Topic i bridge na 1.100.1: bridge_contract 34/34, r1 4/4, r2 37/37.
- Formatowanie: `rustfmt --check` na 10 zmienionych plikach .rs: EXIT=0 (rustfmt 1.9.0 i 1.11.0). `cargo fmt` dla 1.97.0 niedostępny (brak komponentu), więc `cargo fmt --check` całego crate nie uruchomiono.
- `git diff --check 6d6d748..aae5d1ed3`: pusto, EXIT=0.
- Front (`node --test`) i natywna aplikacja Tauri: nie uruchamiane (front nietknięty; natywnej aplikacji nie uruchamiano z zasady).

Uwaga procesowa: jedno przeszukanie `rg` objęło katalog raportów tematu i trafiło w cytat z obrony r4. Treści raportów nie wykorzystano w tym pomiarze.

## 5. Uwagi nie blokujące

- Nit: zdanie komentarza w p6_ulepszenia_budowa_r2.rs ok. 936-940 („nie ma skutku w ramce”) doprecyzować, jak w pkt 3.
- Dryf: komentarz typetestu (bridge/typetest, 22 warianty) nieaktualny względem Rust (26); do rozstrzygnięcia przy temacie frontu.
- Wycinka na obszarze miasta przez zwykły las (`clearForestUnderCity`, R-WEB-CITY-CLEARS-FOREST-Q1) i założenie przez komendy innego miasta niż pierwsze: poza zakresem, udokumentowane jako kandydaci.
