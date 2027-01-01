STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115)
GOAL: Silnik sesji Rust zakłada kolejne miasta gracza 1:1 jak web (pin 07d2fbd72) i wystawia to komendą mostu found_city { position }. Obrona r7: numery linii luk (zarzut 1) i aktualna tabela K1 (zarzut 2).
ZMIANY/COMMIT: rodzic ebcedbbd1d, gałąź claude-wip/d6-zakladanie; SHA commita tej rundy w polu commit. Zmienione: rust-port/engine/src/domain/playable/found_city.rs (tylko komentarze) oraz raporty 35-evaluator-r7.md (dotąd niezacommitowany) i 36-obrona-r7.md. gra/ nietknięte. Logiki i testów nie zmieniano.
W nagłówku found_city.rs: wskazanie tego pliku jako tabeli K1; numery linii dla religii, odporności, fortów i transferu cudu; poprawione przy okazji: zakres tryFoundPlayerCityAt 16451-16524 (było 16451-16530), kolejki rywali main.ts:16502-16503 (było 16501-16502), "reconcileAllWorkedTiles not ported" na "port istnieje w territory.rs, niewołany przy zakładaniu".

## Tabela K1 (web @ 07d2fbd72 -> port)
Linie webu: gra/src/main.ts, o ile nie podano pliku (game/ = gra/src/game/). Linie portu: rust-port/engine/src/domain/; FC = playable/found_city.rs, FIRST = playable/first_city.rs.

| # | krok | web | port | stan |
|---|---|---|---|---|
| 1 | tryFoundPlayerCityAt | 16451-16524 | FC:119 found_city | przeniesiony |
| 2 | tekst odmowy "Nie można założyć: <powód>" + kod | 16452-16454 | FC:92 refusal_code, FC:105 refusal_hint | przeniesiony (kod maszynowy dodatkiem portu) |
| 3 | canFoundPlayerCityAt | 12923-12943 | FC:136, FC:272 check_can_found_player_city | przeniesiony |
| 4 | canFoundCity: poza mapą, morze, góry, za blisko | game/cities.ts:1262, 1283, 1289, 1292, 1307 | state.rs:3066 can_found_city (z FC:272) | przeniesiony |
| 5 | granica terytorium: foundingTerritoryOpts, obce forty | 12906-12920; cities.ts:1313 | FC:317, FC:343, FC:354 | przeniesiony; zbiór węzłów nieporównany z webem (wektory dają tylko listę within) |
| 6 | limit miast na epokę | 12930-12932; cities.ts:1327 | FC:362 | przeniesiony; luka: foundedByOwner zdobytych miast (cities.ts:1122-1124, main.ts:17721) port podaje None |
| 7 | krąg startu przed pierwszym miastem | 12934-12940; game/first-player-city.ts:36-49 | FC:146 | przeniesiony dla odmowy; wewnątrz kręgu port odmawia first_city_missing (FC:170) i odsyła do found_first_city (inny kontrakt komendy) |
| 8 | evaluateFoundCityAffordance, źródło, koszty | 16460; game/city-founding.ts:23, 31, 60, 84 | FC:191; state.rs:477, 360, 338, 343 | przeniesiony; remis miast-źródeł: port bierze pierwsze, web losuje (city-founding.ts:74) |
| 9 | nazwa miasta | 16465 (def 16430) | FC:202 pick_next_city_name | częściowo: pula cywilizacji; łańcuch zapasowy clusterPlayerStartCityName nieprzeniesiony |
| 10 | odjęcie Pracy | 16466 | FC:211 | przeniesiony (wszystkie odmowy przed mutacją) |
| 11 | odjęcie ludności źródła (min. 1) | 16469-16475 | FC:223 | przeniesiony |
| 12 | foundCityAt i cities.push | 16478-16485; cities.ts:1369 | FC:227; FIRST:255 push_city (las: FIRST:273) | przeniesiony |
| 13 | ensureCitySaveDefaults | 16484; cities.ts:722 | state.rs:2901, niewołane | LUKA |
| 14 | reconcileAllWorkedTiles | 16489 | territory.rs:416, niewołane przy zakładaniu | LUKA |
| 15 | finalizeCityFounding: wycinka | 16139-16145, hexClearingStates 16172 | FC:231 end_clearings_under_cities | przeniesiony |
| 16 | macierz B, syncHexUlepszenie | 16147-16166; game/city-hex-clear.ts:24 | FC:232, FC:255 apply_city_founding_matrix | przeniesiony (test found_city_keeps_only_matrix_b_layers); wyjątek gór nieosiągalny |
| 17 | centerWorkedTile (migawka plonów) | game/city-hex-clear.ts:90 | brak pola w PlayableCity | LUKA |
| 18 | seedCityReligionAtFounding | 16177 (def 5547) | brak | LUKA |
| 19 | seedWealthImmunityAtFounding | 16178 (def 5553) | brak | LUKA |
| 20 | applyFortTakeoverAndEvacuation | 16180 (def 16051) | terrain.rs:350 apply_fort_takeover_on_city_founded, niewołane | LUKA |
| 21 | beginWonderTransferWatch / settleWonderTransfer | 16142 / 16144 (def 4232 / 4240) | siege_wonder_wrappers.rs:45 / 107, niewołane | LUKA |
| 22 | seedCityOwnerDefaults | 16491 (def 6318) | niewołane przy zakładaniu (jest turn_economy_inputs_podzial.rs:96, inne typy wejść) | LUKA |
| 23 | applyLiveSafeRationForCity | 16495 (def 21803) | niewołane (jest siege_transfer_q5.rs:137) | LUKA; web: no-op dla ludności 1 (komentarz main.ts:16492-16494) |
| 24 | armia startowa tylko dla pierwszego miasta | 16483, 16499 (def 11227) | FIRST:329, wołane tylko z found_first_city | przeniesiony |
| 25 | kolejki spawnPendingSameTypeRivals / ForeignClusters | 16502-16503 (def 11057 / 11304) | FIRST:128-129; found_city ich nie woła | przeniesiony przez found_first_city, które opróżnia kolejki (test found_first_city_drains_rival_queues) |
| 26 | refreshFog i kontakty | 16504 (def 13475; kontakty 13479, 13516) | FC:246 refresh_start_anchor, FC:247 refresh_diplomatic_discovery | przeniesiony w modelu portu (eksploracja i przełączniki mgły zostają) |
| 27 | playerEverOwnedCityByOwner.add | 16508 | FC:228 record_ever_owned_city | przeniesiony |
| 28 | komunikat sukcesu z dopiskiem o ludności | 16517-16522 | FC:238 | przeniesiony |
| 29 | render i UI: hideDecorAtHex, spawnImprovementMesh, removeClearingMesh, syncResourceOverlayAtHex, cityRenderer.sync, exitBuildMode, panele, HUD; markCityStateDirty (cache) | 16158, 16171, 16173, 16176, 16179, 16505-16516 | brak | poza silnikiem |

## Odpowiedzi na zarzuty
1. PRZYJMUJĘ. found_city.rs, nagłówek (od linii 38): seedCityReligionAtFounding main.ts:16177, seedWealthImmunityAtFounding main.ts:16178, applyFortTakeoverAndEvacuation main.ts:16180 (def 16051), beginWonderTransferWatch / settleWonderTransfer main.ts:16142 / 16144. Linie sprawdzone na `git show 07d2fbd72:gra/src/main.ts`.
2. PRZYJMUJĘ. Aktualna tabela powyżej; nagłówek found_city.rs wskazuje 36-obrona-r7.md i mówi, że starsze raporty są nieaktualne.

TESTY (drzewo z poprawką komentarzy):
- cargo fmt --check: kod 0.
- cargo clippy --locked --all-targets -- -D warnings: kod 0.
- cargo test --locked --test suite_g10 -- d6_zaklad: 52 passed, 0 failed.
- cargo test --locked --test suite_g04 -- found_city found_first_city: 3 passed, 0 failed.
- node tools/bramki-przed-push.mjs --base 5c4de4b83b: wszystkie szybkie bramki zielone; długie i tylko-CI nieuruchomione.
- Pełnego cargo test nie powtarzano (zmiana tylko w komentarzach); ostatni pomiar Evaluatora r7: 6061 passed, 0 failed, 10 ignored.
BLOKADY: brak. Uwagi Evaluatora r7 (klucze tekstu bez wpisów w locales/, BridgeRefusal w commands.ts) są poza allowlistą i zostają do przekazania D2. Luki z tabeli pozostają jawne.
RUNDY: 7/10
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
