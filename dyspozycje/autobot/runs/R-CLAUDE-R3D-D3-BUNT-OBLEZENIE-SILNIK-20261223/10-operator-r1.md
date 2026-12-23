STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BUNT-OBLEZENIE-SILNIK-20261223
GOAL: Test renderowania dostaje bunt i oblężenie wywołane przez silnik jego własnymi komendami, a nie wstrzyknięte w DTO.

Wynik: oblężenie dowiedzione w całości przez żywą sesję. Bunt: kryterium 1 NIE jest spełnione dla żywej sesji, bo silnik nie liczy buntu w turze (luka niżej); dowiedziona jest reszta drogi.

ZMIANY/COMMIT: 8a67a52dc75f639b67c4dadb332223727016a7a7, jeden nowy plik: rust-port/client/tests/bunt_oblezenie_silnik.rs (659 linii, 4 testy). Bez zmian w engine/src, renderer/src, bridge.rs i gra/.

## Ustalenia (pin web 07d2fbd72, gra/src/main.ts)
- Bunt w web: getRevolt :2967-2970 czyta cityOrderState (bunt || revoltWarning); pętla porządku :39545-39642 (łaska :39552, wpis bunt/revoltWarning przed :39642).
- Oblężenie w web: startMapSiege :17977, commitBesiege :17902, endMapSiege :17880, refreshSiegeMarkers :17492-17530, skan AI :18040 wołany z :43046, licznik tur :38871.
- Port, oblężenie: AdvanceTurn -> playable.rs:2390 run_ai_phase_session -> ai_turn_exec.rs:748 scan_auto_sieges_after_ai_turn -> ai_auto_siege.rs:186 start_map_siege; koniec: playable.rs:2355 run_siege_turn (kapitulacja) albo ai_auto_siege.rs:155 validate_active_sieges. DTO: overlays_view.rs siege_views, render_frame.rs:980 besieged.
- Port, bunt: compute_order_lane (order_effects_lane.rs:474) woła tylko StateSources::order_mult_map (turn_economy_inputs_native.rs:343), a tego nie woła żadna ścieżka sesji; jedyni wołający są w testach.
- Dotychczasowe testy z wartościami wpisanymi ręcznie: renderer/tests/view_frame.rs (:170-179, :231), cities_revolt_r6.rs, revolt_wiring_r6.rs, view_adapter_cities.rs, view_adapter_overlays.rs (:294), misc_web_parity.rs; client/tests/siege_battle_client.rs:131 wpisuje st.oblegane wprost.

## Kryteria końca
1. FAŁSZ dla żywej sesji (luka), częściowo dowiedzione: bunt_z_petli_porzadku_silnika_rysuje_i_gasi_duszka. Stan sesji prowadzony komendami SelectUnit/MoveUnit/AdvanceTurn -> pętla porządku silnika -> city_views -> CityInputs -> duszek. Ostrzeżenie, bunt właściwy, uspokojenie po wejściu garnizonu; pozostałe 3 miasta bez duszka. Pętlę raz na turę woła TEST i to test przepisuje jej wynik do CityViewCityFacts; to nie jest render_session.
   bunt_luka_zywej_sesji przypina stan obecny (revolt=false mimo buntu wg pętli) i zaczerwieni się po podłączeniu.
2. PRAWDA. Pełna droga przez most i RenderClient; test układa mur, wojnę i jednostki, nigdy nie pisze oblegane/siege_city/DTO:
   - oblezenie_z_tury_silnika_rysuje_obozy_do_kapitulacji (3 obozy co turę do kapitulacji, miasto przechodzi do AI);
   - oblezenie_konczy_sie_gdy_oblegajacy_znika_spod_muru (AI 3 rozbija oblegających, obozy ubywają, miasto zostaje u gracza).
   Obozy porównane z heksami jednostek liczonymi w teście i z pozycją w świecie.
3. PRAWDA dla oblężenia i warunków początkowych buntu; zastrzeżenie o faktach buntu w pkt 1.
4. PRAWDA. Mutacje silnika cofane z kopii pliku; po nich 4/4 zielone.

## Mutacje
| Mutacja | Czerwone testy |
|---|---|
| M1 siege_views zwraca pustą listę | oba oblężenia |
| M2 siege_views gubi pierwszy obóz | oba oblężenia |
| M3 render_frame besieged=false | oba oblężenia |
| M4 city_views revolt=false | bunt z pętli |
| M5 city_views pomija revoltWarning | bunt z pętli |
| M6 city_views pomija bunt | bunt z pętli |
| M7 city_views revolt=true | bunt z pętli, luka |
| M8 end_map_siege_state nie gasi oblegane | oba oblężenia |
| M9 render_frame podaje ostrzeżenie o buncie | luka |

TESTY:
- PRZED: engine (bridge_contract, p4_364_render_frame, p6_order_lane, p6_tura_ai_db3, view_city_pin_vectors) 134 zielone, 0 czerwonych, 1 pominięty; client całość 94 zielone.
- PO: engine 134/0/1 pominięty; client 104 zielone, 0 czerwonych (+4 nowe, +6 testów bridge.rs dołączanych przez #[path]).
- rustfmt --check nowego pliku: OK. git diff --check: OK.
- clippy -D warnings na nowym teście: CZERWONY przez jeden istniejący błąd incompatible_msrv w engine/src/bridge.rs:34 (try_update; poza allowlistą, pozycja D3-16). Ten sam błąd daje istniejący save_load_client. Z -A clippy::incompatible_msrv: czysto.
- renderer (z gpu i bez) nie uruchamiany: nietknięty. Obrazu w natywnym oknie nie oglądano; dowód dotyczy stanu CPU sceny (MapScene).

BLOKADY: brak dla zakresu testów. Kandydaci dla orkiestratora (niczego nie dopisano do zasad gry):
- K1 bunt w żywej sesji: advance_turn (playable.rs:2309) nie woła compute_order_lane, PlayableState nie trzyma stanu porządku, render_frame.rs:980-981 podaje CityViewCityFacts::default() (jawnie w RENDER_FRAME_STATE_DEFAULTS, render_frame.rs:308-312, zależność #310). Dopóki to trwa, duszek buntu nie pojawi się w grze.
- K2 gracz nie może rozpocząć ani odwołać oblężenia: most nie ma odpowiednika onBesiege/onRetreat (main.ts:17951, :17954); jest tylko StartSiegeStorm. Oblężenie w porcie zaczyna wyłącznie AI.
- K3 bridge.rs:34 a deklarowane MSRV 1.87 (D3-16).

Uwagi o wykonaniu:
- Pierwszy przebieg PRZED dla client został przerwany limitem czasu zadania w tle; powtórzony w całości, wynik wyżej jest z powtórki.
- Stopka commita: dispatch żądał wyłącznie linii Claude-Session bez nazwy modelu; instrukcja środowiska sesji nakazuje Co-Authored-By z nazwą modelu i własny adres sesji. Zastosowano instrukcję środowiska; do decyzji orkiestratora przy integracji.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator; decyzja orkiestratora o K1 i K2.
DEPLOY/PUSH: NIE WYKONANO
