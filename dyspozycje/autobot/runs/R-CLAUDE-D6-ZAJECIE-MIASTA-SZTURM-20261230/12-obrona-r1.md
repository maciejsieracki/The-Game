STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru" ma własny kod odmowy w `SiegeBattleErrorDto`.
ZMIANY/COMMIT: 4fc8861e28e01d3e60c02ddb538e5e5228f6ba39 (baza commit 7b8ce732b7, gałąź claude-wip/d6-zajecie-miasta, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-zajecie). Pliki: rust-port/engine/src/domain/siege_battle_apply.rs (scalenie dwóch sekcji `# Errors` przy `prepare_storm_with_eras`; „Jak" → „As" w czterech miejscach; komentarz o właścicielu spoza players po angielsku, z odwołaniem do luki D6-30), src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts (wcięcie linii `city_without_wall`). Oba pliki w allowlistcie tematu. Nie zmieniano: cityAttack.ts, locales/, gra/. Plik 11-evaluator-r1.md pozostaje niezacommitowany (nie mój).

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 1):

1. PRZYJMUJĘ — tabela K1 uzupełniona i sprawdzona na pinie 07d2fbd72 (poniżej). Dodano wiersze: hideSiegeMapPanel/hideCityAttackChoice (main.ts:36368-36372), refreshMapAfterCityCapture (main.ts:36270), showCityCaptureNoticeDeferred (main.ts:12760 def., wywołanie main.ts:36376-36379), applyPostCaptureLawOnCapture (post-battle-map.ts:573, wcześniej pominięty), onCityCapturedCulture (w applyCityCaptureAfterBattle). Numery pozycji zastąpiono numerami odczytanymi z dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md (sekcja D6, linie 419-525; sekcja D2, linie 88-183). Różnica ruchu jednostek: rozstrzygnięta częściowo, reszta wypisana jako luka z numerem (wiersz „ruch" poniżej). Religia i playerEverOwnedCityByOwner: nie porównano linia po linii, wypisane jako luki weryfikacyjne. Pozycje, których nie ma w rejestrze D6, oznaczono wprost.

2. DO DECYZJI CZŁOWIEKA — zarzut trafny co do faktu: src-tauri/frontend-v2/src/controller/cityAttack.ts:147-158 po `startSiegeStorm` zakłada scenę bitwy (`focus3d`, `runsBattles(shown)` → `return` bez komunikatu). Zdobycie bez bitwy jest więc dla gracza ciche. locales/pl/city-attack.ftl:3 i locales/en/city-attack.ftl:3 (`storm-no-defenders`) nadal mówią „Zajęcia miasta bez bitwy jeszcze nie ma w tej wersji gry" (PL) / „Taking a city without a battle is not in this version of the game yet" (EN). Naprawa wymaga zmiany cityAttack.ts, cityAttack.test.mjs i locales/{pl,en}/city-attack.ftl, a te pliki nie są w allowliście tematu (dispatch: wyłącznie bridgeTypes*). Nie zmieniam ich poza allowlistą. Decyzja orkiestratora: (a) poszerzyć allowlistę tej rundy o te cztery pliki (obsługa fazy `applied` z `noBattleCapture`, komunikat o zajęciu przez showCityCaptureNoticeDeferred zgodnie z D2-53, zmiana tekstu ftl), albo (b) wydzielić osobny temat UI i zamknąć 53/54 z tą luką jawnie opisaną.

3. PRZYJMUJĘ jako lukę z numerem — guard `if !state.players.iter().any(|p| p.id == city.owner_id)` (siege_battle_apply.rs:1143) odmawia zdobycia miasta, którego właściciel nie jest graczem stanu. Web (captureCityWithoutBattle, main.ts:36368) takiego warunku nie ma. Przykład, w którym to ma znaczenie: miasto buntu dostaje ownerId -99 (order_effects_lane.rs:828, `cities[idx].owner_id = REBEL_FACTION_OWNER_ID`), a -99 to frakcja (ids.rs:81 `LEGACY_REBEL_OWNER_ID` → `Rebel`), nie gracz. Usunięcie guardu zmieniłoby też test tests/p4_1i6_dlugi.rs `def_civ_none_nieosiagalne_przez_most` (asercja odmowy przez most), więc zawężenie zostaje jako jawna luka: pozycja D6-30 (BUNT-MIASTA). Komentarz w kodzie to teraz mówi (siege_battle_apply.rs:1140-1142).

4. PRZYJMUJĘ — zdublowana sekcja `# Errors` przy prepare_storm_with_eras scalona w jedną (siege_battle_apply.rs:974-978 przed zmianą). Dowód: `grep -n "# Errors" siege_battle_apply.rs` w bloku 972-980 pokazuje jedną sekcję; commit 4fc8861e28.

5. PRZYJMUJĘ — komentarz z polskim odwołaniem do nazwy testu przepisany po angielsku (siege_battle_apply.rs:1140-1142: „owner-outside-players test in tests/p4_1i6_dlugi.rs"). Przy okazji wyszły dwa dalsze polskie słowa w nowych liniach, które Operator przeoczył (checker diakrytyków ich nie łapie): „Jak [`prepare_storm`]" w trzech docstringach (zamienione na „As"). Wynik `node tools/i18n/check-new-code-en.mjs --base 3b5257c767`: 0 hit(s), 0 warning(s), 367 in-scope added lines. Ostrzeżenie „MIAST" z pierwszej wersji komentarza (BUNT-MIASTA) usunięte, zostało „city rebellion".

6. PRZYJMUJĘ — wcięcie linii `| { code: 'city_without_wall'; cityId: number }` w bridgeTypes.typetest.ts:580 wyrównane do 4 spacji (jak reszta bloku `_SiegeError`, linie 574-583). Dowód: `cat -A` przed zmianą pokazało 2 spacje, po zmianie 4 (`    | { code: 'city_without_wall'; cityId: number }`).

TABELA K1 (pin 07d2fbd72; port = PIN_STEPS / NOT_APPLIED_ALWAYS w rust-port/engine/src/domain/city_capture_apply.rs:100-240):

| Skutek webu (linia pinu) | Port | Status |
|---|---|---|
| hideSiegeMapPanel, hideCityAttackChoice (main.ts:36369-36370) | front: cityAttack.ts (poza allowlistą) | luka frontowa, zob. zarzut 2; numer D2-53 |
| consumeReadyMachines (main.ts:36831) | apply_capture_without_battle, remove z siege_machines_ready | zrobione, test K2 |
| noteCityCapture / civChronicleByOwner (main.ts:36047) | apply_note_city_capture | zrobione wg PIN_STEPS |
| applyCityCaptureAfterBattle: applyCapturePopulationLoss | apply_capture_population_loss | zrobione wg PIN_STEPS |
| applyCityCaptureAfterBattle: ruch kotwicy i współ-ustawionych niecywilnych na heks miasta (post-battle-map.ts:493-576) | enter_city_hex_after_atk_win (siege_battle_apply.rs:2202-2290) | ROZSTRZYGNIĘTE CZĘŚCIOWO, LUKA: port dodatkowo wykonuje syncStackRuchLeft (min ruchu całego stosu, siege_battle_apply.rs:2280-2287). Web tego kroku w ścieżce bez bitwy nie wykonuje (jest w moveAtkRosterOntoBattleHex wołanym tylko z applyPostBattleMap, którego captureCityWithoutBattle nie woła). Zakres ruchu też inny: port bierze roster, web wszystkich niecywilnych na heksie kotwicy. Luka otwarta, numer D6-53 (ten temat); nie zamknięta w rundzie 2. Pozostałe składowe (ruchLeft-1, delete inGarnizon/oblegaCityId) w porcie nie zweryfikowane w tej rundzie. |
| applyPostCaptureLawOnCapture (post-battle-map.ts:573) | apply_capture_law (city_capture_apply.rs:1296-1311) | zrobione wg PIN_STEPS; wiersz pominięty w tabeli Operatora; pełna zgodność D6-94 |
| city.ownerId = atkOwner, foundedByOwner=false (chyba że wasIndependentCityState) | NOT_APPLIED: foundedByOwner | luka, numer D6-47 (pola miasta w PlayableCity i sejwie) |
| oblegane=false, endMapSiege (main.ts) | end_map_siege | zrobione wg PIN_STEPS (oblegane zweryfikowane mapowaniem, nie linia po linii) |
| rebelState=false, rebelPreviousOwnerId, triggerRebelProtectionWarConsequence | NOT_APPLIED (rebelState, triggerRebel...) | luka, numer D6-30 (BUNT-MIASTA) |
| seedCityOwnerDefaults, applyLiveSafeRationForCity (onOwnerChanged) | NOT_APPLIED | luka, numer D6-47 (wartości startowe i poziomRacji, cities.ts:1348-1400) |
| clearCityStateFlagOnCapture | NOT_APPLIED | luka, numer D6-61 (flaga startCityState gaszona po zdobyciu miasta) |
| onCityCapturedReligion (main.ts:~36200) | on_city_captured_religion (city_capture_apply.rs:1143) | wykonane wg PIN_STEPS; porównanie wartości linia po linii NIE wykonane; luka weryfikacyjna, numer D6-48 |
| onCityCapturedCulture | NOT_APPLIED | luka, numer D6-48 (kultura miasta) |
| playerEverOwnedCityByOwner.add (main.ts:36185) | PlayableState::record_ever_owned_city (PIN_STEPS) | wykonane wg mapowania; wartości nie porównane w tej rundzie (zapis nie zmieniono) |
| inGarnizon/oblegaCityId, syncCityGarnizon | NOT_APPLIED | luka, numer D6-74 (FLAGI-FORTYFIKACJA-GARNIZON) |
| maybeResolveRegularWarOnCityCapture (AI↔AI) | nieportowane (D-ZMA-7) | luka istniejąca; w rejestrze D6 nie znaleziono pozycji dla tego wywołania, numer do wskazania przez orkiestratora |
| recordWarCityLossForPair | record_war_city_loss_for_pair | zrobione wg PIN_STEPS |
| sanitizeBuildQueue / sanitizeProductionQueue / filterQueue / forfeit stolicy | apply_capture_production, filter_queue | zrobione wg PIN_STEPS; wonderGateOk bez portu = not_applied (istniejąca luka) |
| ownerPracaPool / setOwnerPracaPool | add_praca | zrobione wg PIN_STEPS |
| runCapitalCapturePlunder | run_capital_capture_plunder | zrobione wg PIN_STEPS |
| eliminateOwner | eliminacja::eliminate_owner | zrobione wg PIN_STEPS |
| settleWonderTransfer | wonders_transferred | zrobione wg PIN_STEPS |
| buildCityCaptureReportRows, recordCityCaptureEvent | build_city_capture_report_rows, apply_record_city_capture_event | zrobione wg PIN_STEPS |
| refreshMapAfterCityCapture (main.ts:36270) | front | luka frontowa, zob. zarzut 2; numer D2-53 |
| showCityCaptureNoticeDeferred (main.ts:12760, wywołanie main.ts:36376-36379) | front | luka frontowa, zob. zarzut 2; numer D2-53 (SZTURM-PODSUMOWANIE-MAPA: komunikat o wyniku na mapie po szturmie) |
| markCityStateDirty | NOT_APPLIED: UI | n/d (UI) |

Uwagi do tabeli: pozycje „naukaPool" i „spichlerz" z tabeli Operatora usunięte, bo nie występują w ciele applyCityCaptureToMap (main.ts:36034-36264). Numery z rundy 1 („D6-83, D6-93" dla seedCityOwnerDefaults i foundedByOwner) były błędne: D6-83 to AUTO-ZARZADZANIE-MIASTA, D6-93 to WCHLANIANIE-MIAST-PANSTW; poprawione na D6-47 i D6-61 powyżej.

K1 przy tym stanie: nie w pełni zamknięte. Każdy skutek ma wiersz, a luki mają numer z rejestru, z wyjątkiem jednego wywołania bez pozycji w rejestrze (maybeResolveRegularWarOnCityCapture) oraz jednej rozbieżności (ruch: syncStackRuchLeft) wypisanej jako luka z numerem D6-53.

ZAŁOŻENIE O PORÓWNANIU: web applyCityCaptureAfterBattle (post-battle-map.ts:493-576) przenosi kotwicę i jednostki niecywilne na heks miasta przez live.q = city.q. Port robi to samo w enter_city_hex_after_atk_win, z dodatkowym min-sync ruchu. Tę różnicę wypisano jako lukę, a nie zamknięto.

2. DO DECYZJI CZŁOWIEKA — patrz wyżej (cityAttack.ts i locales poza allowlistą).

BLOKADY:
- Zarzut 2: allowlista. Bez poszerzenia allowlisty ani osobnego tematu UI nie da się naprawić ani zamknąć zajęcia bez bitwy od strony gracza (komunikat i tekst ftl są teraz fałszywe).
- Luka ruchu (syncStackRuchLeft) w ścieżce bez bitwy: otwarta, numer D6-53.

TESTY (po zmianach; testy uruchomione przed poprawką komentarza w commicie 4fc8861e28, zmiana komentarza nie zmienia kodu):
- cargo +1.100.1 fmt --check (rust-port/engine): EXIT 0.
- cargo +1.100.1 test --locked -p civ-engine --test suite_g02 --test suite_g06 --test bridge_contract: bridge_contract 66 passed / 0 failed; suite_g02 508 passed / 0 failed; suite_g06 389 passed / 0 failed; EXIT 0. Testy p6_k5loop_wiring_b i p4_1i6_dlugi działają przez suite_g02 i suite_g06 (zgodnie z raportem Evaluatora).
- git diff --check (rust-port, src-tauri): EXIT 0.
- node tools/i18n/check-new-code-en.mjs --base 3b5257c767: 0 hit(s), 0 warning(s), 367 in-scope added lines.
- NIE SPRAWDZONO: typecheck frontu (zmiana to wcięcie w pliku typetest, bez wpływu na typy), clippy, pełny cargo test silnika, testy klienta, bramki-przed-push. Target cargo usunięty po bramkach (/tmp/claude-0/s/681008379446/scratchpad/d6-zajecie/.target).

RUNDY: 2/10 (runda obrony; poprzedni werdykt Evaluatora: FAIL, runda 1).
NASTĘPNY KROK: orkiestrator decyduje o zarzucie 2 (allowlista cityAttack.ts + locales/{pl,en}/city-attack.ftl + cityAttack.test.mjs albo osobny temat UI). Po decyzji: Evaluator i Final Control na commicie 4fc8861e28. Luka ruchu syncStackRuchLeft (D6-53) do rozstrzygnięcia w kolejnej rundzie albo jawnie zaakceptowana.
DEPLOY/PUSH: NIE WYKONANO
