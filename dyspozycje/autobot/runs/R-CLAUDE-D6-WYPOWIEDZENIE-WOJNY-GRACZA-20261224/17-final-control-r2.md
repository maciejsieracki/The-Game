STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (runda 2, Final Control)
GOAL: komenda declare_war gracza zmienia stan sesji jak playerDeclareWarOnOwner (pin web 07d2fbd72, gra/src/main.ts:13152-13186), z tymi samymi odmowami i kolejnością kroków.
ZMIANY/COMMIT: brak zmian przez FC (nie poprawiano kodu, nie commitowano). Pin 66169827f78c763fc12638831512268b7f7ab2d4. Zakres: 22 commity i 40 plików względem wspólnego wip 0af8922ab; wszystkie 40 w allowliście (bridge.rs, domain/**, tests/**, bridgeTypes.typetest.ts, commands.ts, tools/i18n/kod-en-dopuszczenia.tsv, dyspozycje/.../R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224/**). Uwaga: origin/rust-port-wip/civ3-claude-20261220 przesunął się w trakcie sesji (05d11581d, inne tematy współdzielą .git), więc zakres liczony względem 0af8922ab (baza scalona przez gałąź, zgodna z dispatchem). Worktree FC usunięty po pomiarach; worktree był czysty przed usunięciem.
RUNDY: 2/5 (ostatni werdykt FC: FAIL)
NASTĘPNY KROK: Obrona rundy 3 (Operator) poprawia punkty 1-6 z listy ustaleń, na tym samym ID i gałęzi; potem Evaluator i Final Control. Punkt 2 wymaga decyzji orkiestratora o rozszerzeniu allowlisty o rust-port/client/tests.
DEPLOY/PUSH: NIE WYKONANO

## 1. Werdykt i rozstrzygnięcia zarzutów

Werdykt: FAIL. Realne wady: (a) powtórne declare_war w kolejnej turze zmienia stan wbrew K5 i zasadzie B; (b) brak asercji skutku obowiązków sojuszników w grze (wymóg rundy 3, pkt 3); (c) czerwony test klienta; (d) odpowiedź 1 jest częściowo fałszywa.

Rozstrzygnięcia (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA):
- Zarzut 1 (i18n): NAPRAW. Gate blokująca zielona (0 hit na 66169827f, 99 hit na 248bc3dad, potwierdzone), ale 123 ostrzeżenia w nowych liniach (79 w p6_wojna_gracza.rs, 10 nazw testów, polskie identyfikatory). Teza „Przetłumaczone” jest częściowo fałszywa.
- Zarzut 2 (p4 save/load): NAPRAW, wykonane. p4_save_load_bridge.rs:724-735 oczekuje pełnego stanu wojny z jednym dopisanym kluczem diplomaticallyDiscoveredOwners = [[0,[100]]]; test zielony.
- Zarzut 3 (K8/A4):
  - (a) NAPRAW, wykonane: pomiar tury 1 (test pomiar_tury_ai_wobec_gracza_z_kontaktem_i_bez, p6_wojna_gracza.rs:1664; wynik z uruchomienia: bez kontaktu 1 komenda wobec gracza / 13 komend AI, z kontaktem 1 / 13, różnica zero).
  - (b) NAPRAW, wykonane: mutacja producenta (usunięcie merge_established w refresh_discovered) czerwieni 4 testy: formalny_kontakt_powstaje_przy_odkryciu_w_turze, kontakt_trwa_po_utracie_widzenia, eliminacja_usuwa_kontakt_i_odmawia_wojny, zapis_i_odczyt_w_trakcie_wojny_daje_te_same_kolejne_tury. Test funkcji nakładki handel_z_czlowiekiem_wymaga_formalnego_kontaktu (overlays.rs:470) pozostaje zielony, bo nie korzysta z producenta.
  - (c) ODDAL: rozstrzygnięte w dispatchu (rozstrzygnięcia po obronie r2, pkt A); w porcie na ścieżce tury nie ma handlu AI z graczem (ai.rs:3555-3598 web używa aiHasContactWith tylko w nakładkach).
  - (d) NAPRAW, wykonane: opis z liniami webu w p6_tura_ai_db2.rs:117-130 i p6_tura_ai_db3.rs:199-210.
- Zarzut 4 (K2):
  - (a) NAPRAW, wykonane: wypowiedzenie_zrywa_umowy_pary_i_stawia_wojne (p6_wojna_gracza.rs:1234) sprawdza karę BrokenPromiseByPlayer na zaufaniu pary wobec wartości z apply_diplomatic_event i wobec kontroli bez umowy; deals po wypowiedzeniu = 0; relacja War.
  - (b) NIESPEŁNIONE: odpowiedź dotyczy tylko kolejności (hak_b_prim_przed_relacja_c, p6_wojna_gracza.rs:531). Brak testu w grze na skutek obowiązków sojuszników, który dispatch rundy 3 pkt 3 wymagał. Patrz ustalenie 3.
- Zarzut 5 (K3-K5, lista refreshFog): NAPRAW częściowo. Wykonane: testy pole_explored (:1418), kontakt_trwa (:1453), dwa_fotele (:1486), cel_bedacy_fotelem (:1550), traktat_pokoju_ma_kod (:1572), lista refreshFog (16a-refreshfog-r2.md, zweryfikowana). Brak: test barbarzyńcy (ustalenie 5) i zachowania przy „para już w wojnie” (ustalenie 1).
- Zarzut 6 (mock): NAPRAW, wykonane. Mock podpięty pod DeclareWar (bridge.rs, arm MockEngineAdapter); test p6_cred_hak_bridge.rs mock_adapter_z_sesja_zwraca_ten_sam_kod_odmowy_co_produkcja zielony.
- Zarzut 7 (odświeżanie przy odczycie i przed odmową): NAPRAW, wykonane. render_layers i render_frame (bridge.rs) nie wołają odświeżenia; grep: wywołania refresh_diplomatic_discovery / refresh_discovered są tylko w move_unit_with_attack (playable.rs:2351), finish_siege_battle (:2452), advance_turn (:2978), from_save_snapshot (:3648), init (:1970) i first_city.rs:152. declare_war (playable.rs:3002-3046) nie odświeża przed odmową.
- Zarzut 8 (pole war w odpowiedzi ruchu): ODDAL. Zmiana addytywna, zgodna z webem; front nie czyta pola; tsc zielone. Nota: bridgeTypes.ts nie typuje pola (ustalenie 8).
- Zarzut 9 (diplo_list_view): ODDAL zgodnie z dispatchem (pkt 9 rundy 3). Nie jest regresją (przed tematem port nie zapisywał klucza). Zgłoszenie do D3-55 musi trafić do orkiestratora (ustalenie 7).
- Zarzut 10 (sprostowanie raportu rundy 2): NAPRAW, wykonane i zweryfikowane: 99 trafień na 248bc3dad; p6_wojna_gracza w suite_g11 (tests/suites/g11.rs:100); 56 wywołań refreshFog bez komentarzy na pinie (16 P + 23 K + 8 B + 9 D = 56).

## 2. K1 (kryteria końca, pomiar na 66169827f)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: declare_war przez most na produkcyjnej ścieżce (PlayableGame::new + found_first_city(None)) ustawia relację wojny | cargo +1.100.1 test --locked --no-fail-fast (pełny silnik): most_declare_war_na_kontakcie_z_tury ok; 5805 passed, 0 failed, EXIT 0. Kontakt z advance_turn (p6_wojna_gracza.rs:280-300); AI-jednostka wstawiona jako artefakt scenariusza (wyjątek rundy 2, A) | spełnione (z zastrzeżeniem wyjątku) |
| K1: test czerwony na bazie | Mutacja M2 (bridge.rs: arm DeclareWar z odrzuceniem jak na bazie), cargo test --test suite_g11 most_: most_declare_war_na_kontakcie_z_tury FAILED, most_odmowa_bez_kontaktu FAILED. Samej bazy 30b9e64 nie uruchomiono (plik testu tam nie istnieje) | spełnione jako dowód zastępczy |
| K2 kara wiarygodności i odwet | zlamanie_paktu_sojuszu_karze_wartoscia_n2_sojusz (:952), krok_a_b_d_skutki_w_stanie_gry (:369), odwet_pomija_kare_n2 (:1178), nap_bez_odwetu (:1213): ok | spełnione |
| K2 zerwanie rozejmu | zerwanie_rozejmu_karze_nap_i_zaznacza_przyczyne (:984): ok (truceUntilTurn wyczyszczone) | spełnione |
| K2 zerwanie umów z karą | wypowiedzenie_zrywa_umowy_pary_i_stawia_wojne (:1234): ok (BrokenPromiseByPlayer na zaufaniu, deals = 0) | spełnione |
| K2 obowiązki sojuszników | brak asercji skutku w grze; hak_b (:531) sprawdza kolejność na module | NIESPEŁNIONE (ustalenie 3) |
| K2 flaga agresora i przyczyna | casus_belli_daje_przyczyne (:1023), zerwanie_rozejmu (:984): ok | spełnione |
| K2 licznik bez wojny obu stron | krok_a_b_d (:369), asercja last_war_turn dla obu stron: ok | spełnione |
| K2 karta wydarzenia | kontakt_z_widzenia_pozwala_wypowiedziec_wojne (:202), war_event_log niepusty: ok | spełnione |
| K2 kolejność kroków jak web | hak_b_prim_przed_relacja_c (:531): ok, na poziomie modułu (rozstrzygnięcie B) | spełnione zgodnie z rozstrzygnięciem |
| K3 odmowa pokoju bez zmiany stanu, kod maszynowy | traktat_pokoju_odmawia_bez_zmiany_stanu (:131), traktat_pokoju_ma_kod_maszynowy_w_moscie_i_adapterze (:1572): ok; JSON "peace_locked" | spełnione |
| K3 odmowa braku kontaktu bez zmiany stanu, kod maszynowy | bez_kontaktu_odmowa_bez_zmiany_stanu (:118), odmowa_braku_kontaktu_ma_kod_maszynowy_w_moscie (:160), JSON "no_contact", most_odmowa (:323): ok | spełnione |
| K4 kontakty z pola widzenia (nie explored), trwałe, per fotel | pole_explored_nie_tworzy_kontaktu (:1418), kontakt_trwa_po_utracie_widzenia (:1453), dwa_fotele_maja_osobne_kontakty (:1486): ok | spełnione |
| K4 zapis/odczyt w kształcie webu, stary sejw | zapis_i_odczyt_kontaktow_w_ksztalcie_webu (:247), plaski_zapis_kontaktow_to_fotel_glowny (:1122), stary_sejw_bez_odkrytych (:907): ok | spełnione |
| K4 te same chwile co web | Odświeżenia w 6 miejscach (playable.rs:1970, 2351, 2452, 2978, 3648; first_city.rs:152). Lista 16a zweryfikowana: 56 wywołań bez komentarzy, P/K/B/D = 16/23/8/9 | spełnione (B = funkcje nieobecne w porcie, poza zakresem) |
| K4 bez barbarzyńców | brak testu; warunek pusty (turn_war_pipeline.rs:231 is_barbarian = false) | NIESPEŁNIONE w zakresie testu (ustalenie 5) |
| K4 bez wyeliminowanych | eliminacja_usuwa_kontakt (:784), trwaly_zbior_wyeliminowanych_przezywa_zapis (:831): ok | spełnione |
| K4 migawka (odkrycie przed migawką bez formalnego kontaktu) | odkrycie_przed_migawka_nie_daje_formalnego_kontaktu (:1087): ok | spełnione |
| K5 cel = gracz | cel_bedacy_fotelem_czlowieka (:1550): ok | spełnione |
| K5 declarer inny niż aktywny fotel | deklarujacy_inny_niz_aktywny_fotel (:179): ok | spełnione |
| K5 nieistniejący właściciel | nieznany_wlasciciel_jest_odrzucony_jawnie (:192): ok | spełnione |
| K5 barbarzyńca | brak osobnego testu; port nie ma barbarzyńców; odrzucenie jako nieznany właściciel | NIESPEŁNIONE w zakresie testu (ustalenie 5) |
| K5 para już w wojnie: odrzucenie jawne lub brak zmiany stanu | Sonda FC (tymczasowy test, cofnięty): ta sama tura: stan identyczny; kolejna tura: war_event_log 1 -> 2, aggressorFlagUntilByOwner 22 -> 23, kary i zaufanie bez zmian | NIESPEŁNIONE (ustalenie 1) |
| K6 atak/szturm dozwolony po wypowiedzeniu | szturm_na_miasto_wlasciciela_po_wypowiedzeniu (:599): przed wojną NotAtWar, po wojnie bramka przechodzi: ok | spełnione |
| K6 zapis i odczyt w trakcie wojny: identyczne kolejne 5 tur | zapis_i_odczyt_w_trakcie_wojny_daje_te_same_kolejne_tury (:414): ok (pola_roznice puste; wyłączone captureEvents, patrz ograniczenia) | spełnione |
| K7 bridgeTypes / typetest / tsc / testy frontu | npm run typecheck rc0; npm run typecheck:harness rc0; npm run check rc0; npm run harness:i18n PASS; npm run test:i18n ok; 82 pliki *.test.mjs (src i tools) rc0 każdy. bridgeTypes.typetest.ts w zakresie tsc (include: src); pole war w odpowiedzi ruchu nietypowane (nota) | spełnione (z notą) |
| K8 zmiany testów tylko przy odmowie lub braku kontaktów, z listą i uzasadnieniem | Lista w dispatchu i w odpowiedziach; zmiany sygnatur (p6_eliminacja, p6_zdobycie_miasta_b, p6_tura_ai_db3:987, p6_cred_hak_kolejnosc) nie mają pozycji z uzasadnieniem | CZĘŚCIOWO (ustalenie 6) |
| K8 pomiar wpływu kontaktów na turę AI | POMIAR: tura 1, bez kontaktu 1/13, z kontaktem 1/13; różnica zero | spełnione (zgodnie z rozstrzygnięciem A) |

Kryteria nieobjęte pomiarem (z powodem):
- MSRV 1.88.0 (msrv.yml): tylko CI wg planu bramek, nie uruchomiono lokalnie.
- Testy client-clippy i src-tauri-clippy (długie bramki): nie uruchomiono.
- bridge-contract-cjs (długa bramka): nie uruchomiono; bridge_contract zielony w pełnym teście silnika.
- Kolejność (b') przed (c) w grze: nie da się zmierzyć w grze (rozstrzygnięcie B: test modułowy).
- Windows parity, GPU/Tauri e2e, Playwright (harness newgame): tylko CI.
- Toolchain 1.97.0 (domyślny): nie uruchomiono.

## 3. Bramki i pomiary (66169827f, +1.100.1 jawnie, CARGO_BUILD_JOBS=2, prywatny target usunięty po pracy)

- git diff --check 0af8922ab..HEAD: rc0.
- cargo fmt --check (rust-port/engine): rc0.
- cargo clippy --locked --all-targets -- -D warnings (rust-port/engine): rc0, 0 ostrzeżeń.
- cargo test --locked --no-fail-fast (rust-port/engine): 53 bloki wyników, 5805 passed, 0 failed, EXIT 0. suite_guard i parity_suite ok.
- cargo test --locked --no-fail-fast (rust-port/client): 292 passed, 1 failed: siege_battle_client::odczyt_w_trakcie_bitwy (siege_battle_client.rs:2250, assert „state of the save”), rc 101.
- cargo check --locked --lib (src-tauri): rc0.
- i18n-kod-en (check-new-code-en.mjs, --mode error, base 0af8922ab, head 66169827f): 0 hit, 123 warnings. Ten sam skrypt na 248bc3dad: 99 hit.
- node tools/bramki-przed-push.mjs --cel-cargo <prywatny target> (baza 0af8922ab, 40 plików): EXIT 0. Zielone: git-diff-check, i18n-kod-en, i18n-kod-en-testy, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Nieuruchomione (długie / tylko CI): frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, client-clippy, src-tauri-clippy, frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Wynik: „to nie jest zielony zestaw pełny”.
- Front: tsc, typecheck:harness, npm run check, harness:i18n, test:i18n zielone; 82 pliki testów zielone (rc0 każdy).

Lista sprawdzonych tez i wyniki sond:
- Sonda B (powtórne declare_war, test tymczasowy, cofnięty): ta sama tura bez zmian stanu; kolejna tura: war_event_log 1 -> 2, aggressorFlagUntilByOwner 22 -> 23; kary i zaufanie 20.0 bez zmian.
- M1 (usunięcie merge_established w refresh_discovered, cofnięte): lib: handel_z_czlowiekiem zielony; p6_wojna_gracza: 4 czerwone (patrz K4/A4 wyżej).
- M2 (bridge z odrzuceniem jak na bazie, cofnięte): most_declare_war_na_kontakcie_z_tury FAILED, most_odmowa_bez_kontaktu_nie_zmienia_stanu_przez_adapter FAILED.
- M3 (wyłączenie odświeżenia kontaktów po wczytaniu w playable.rs:3648, cofnięte): odczyt_w_trakcie_bitwy (client) ok. Przyczyna czerwieni klienta potwierdzona. Web ma to samo odświeżenie po wczytaniu (main.ts:46152-46153 + 22528-22533), więc zmiana jest zgodna z webem, a test klienta wymaga aktualizacji.

## 4. Ustalenia do naprawy (plik:linia, oczekiwana poprawka)

1. [ważne, zarzut 5 / K5 / zasada B] Powtórne declare_war, gdy para już jest w wojnie, zmienia stan w kolejnej turze (karta war_event_log 1 -> 2, flaga agresora 22 -> 23). Web nie dopuszcza tej ścieżki: main.ts:13266-13270 (withPlayerWarConsent pomija wypowiedzenie, gdy playerIsAtWarWith). K5 wymaga jawnego odrzucenia przez most bez zmiany stanu. Poprawka: w PlayableGame::declare_war (playable.rs:3002), przed snapshotem, odrzucić parę już w wojnie (PlayerWarError::Rejected, kod w moście bez zmiany stanu). Test powtorne_wypowiedzenie_wojny_jak_web_bez_straznika (p6_wojna_gracza.rs:344-367) sprawdza tylko status relacji; przepisać na pełną równość stanu po wywołaniu w tej samej i następnej turze.
2. [ważne, bramka client-testy] Czerwony test rust-port/client/tests/siege_battle_client.rs:2250 (odczyt_w_trakcie_bitwy). Przyczyna: odświeżenie kontaktów po wczytaniu (playable.rs:3648), zgodne z webem (main.ts:46152-46153, 22528-22533), potwierdzone M3. Poprawka: zaktualizować oczekiwany stan (jak p4_save_load_bridge.rs:724-735). Plik poza allowlistą D6 (tylko rust-port/engine/tests/**): wymaga decyzji orkiestratora o rozszerzeniu allowlisty. Dispatch rundy 2 (B, pkt 13-14) kazał wskazać taki test; nie został wskazany, a client nie był uruchamiany.
3. [ważne, K2 / dispatch rundy 3 pkt 3] Brak asercji skutku obowiązków sojuszników (krok b') w grze przez declare_war. hak_b_prim_przed_relacja_c (p6_wojna_gracza.rs:531) sprawdza tylko kolejność na poziomie declare_war_by_player. Poprawka: test w grze (ofiara z FullAlliance, trzecie AI, PlayableGame::declare_war), asercja dołączenia sojusznika lub jego relacji z deklarującym oraz karty.
4. [ważne, zarzut 1: teza częściowo fałszywa] Odpowiedź „Przetłumaczone”: bramka blokująca zielona (0 hit), ale 123 ostrzeżenia w nowych liniach: 79 w p6_wojna_gracza.rs, 10 nazw testów po polsku (np. :118 bez_kontaktu_odmowa_bez_zmiany_stanu, :131 traktat_pokoju_odmawia_bez_zmiany_stanu, :1613 plan_ai_wobec_jednostki_gracza_przy_miescie, :1664 pomiar_tury_ai_wobec_gracza_z_kontaktem_i_bez), identyfikatory (np. :1648 wobec_gracza, :1652 jednostka_gracza), oraz w bridge.rs, overlays.rs, playable.rs, player_war_session.rs, p6_cred_hak_*, p6_tura_ai_db2/db3, bridgeTypes.typetest.ts, commands.ts. Dispatch rundy 2 wymaga angielskich identyfikatorów i nazw testów bez polskich słów. Poprawka: przemianować bez zmiany działania; dane gry zostają z wpisami w tools/i18n/kod-en-dopuszczenia.tsv.
5. [drobne, A5 / K4 / K5] Brak testu na barbarzyńcę. Warunek w porcie jest pusty: from_playable ustawia is_barbarian: false (turn_war_pipeline.rs:231), a PlayableState nie niesie właścicieli < 0. Odmowa dla celu-barbarzyńcy działa jako nieznany właściciel (playable.rs:3019), ale test używa id 9999 (p6_wojna_gracza.rs:192). Poprawka: dodać test z opisem albo udokumentować w raporcie.
6. [drobne, K8] Zmiany istniejących testów bez pozycji z uzasadnieniem: p6_eliminacja.rs:203, 351, 367; p6_zdobycie_miasta_b.rs:365; p6_tura_ai_db3.rs:987 (.expect po zmianie eliminate_owner na Result); p6_cred_hak_kolejnosc.rs:87, 335 (nowy argument domknięcia). Nie dotyczą odmowy ani braku kontaktów. Poprawka: dopisać do listy K8 jako zmiany sygnatur.
7. [nota, zarzut 9: ODDAL] diplo_list_view.rs:88-98 (contacts_of) czyta klucz płaską tablicą (as_i64) i nie czyta kształtu webu, który port teraz zapisuje. Nagłówek GAP (diplo_list_view.rs:6-13) jest nieaktualny. Nie regresja. Zgłoszenie dla D3-55 musi trafić do orkiestratora.
8. [nota, zarzut 8: ODDAL] Pole war w result.state odpowiedzi ruchu (r3d_ruch_sciezka_kontrakt.rs ok. 537-560) pojawia się przy nowym kontakcie. Addytywne, zgodne z webem; bridgeTypes.ts go nie typuje; front nie czyta; tsc zielone. Uzupełnić przy D3.
9. [nit] p6_wojna_gracza.rs:1674-1677: komentarz „decision for the human (defence r2, objection 3c)” do usunięcia (rozstrzygnięte w dispatchu, pkt A). Komentarz przy game_with_contact_from_turn (ok. :275-280) jest sprzeczny z asercją.

## 5. Ograniczenia pomiaru

- Test „czerwony na bazie” zmierzono mutacją M2 (przywrócenie odrzucenia z bazy), nie uruchomieniem na 30b9e64 (plik testu nie istnieje na bazie).
- Pole captureEvents jest wyłączone z porównania round-trip (pola_roznice, p6_wojna_gracza.rs ok. :577-595). Twierdzenia „web nie zapisuje dziennika” nie weryfikowano niezależnie.
- Pomiar A4/K8 jest na scenie bez nakładki obrony domowej (zgodnie z rozstrzygnięciem A); funkcję nakładki sprawdza handel_z_czlowiekiem_wymaga_formalnego_kontaktu (overlays.rs:470).
- Front: uruchomiono wszystkie 82 pliki *.test.mjs (rc0), nie tylko kontrolery.

## 6. Dane wejściowe przeczytane przez FC

- Dispatch (00-dispatch.md z gałęzi claude-wip/d6-wojna-gracza), web na pinie 07d2fbd72: main.ts:13152-13186, 13266-13270, 22528-22533, 22597-22609, 46152-46153, 13475-13479, 10049, diplacy-layers.ts:253-300.
- Lista operatora 16a-refreshfog-r2.md (sprawdzona grepem na pinie).
- Kod: bridge.rs, domain/player_war_session.rs, playable.rs (declare_war, advance_turn, refresh sites), diplomacy_player_war.rs, eliminacja.rs, overlays.rs, turn_war_pipeline.rs, turn_war_inputs.rs, brake_war_effects.rs, testy p6_wojna_gracza.rs i pozostałe zmienione testy.
