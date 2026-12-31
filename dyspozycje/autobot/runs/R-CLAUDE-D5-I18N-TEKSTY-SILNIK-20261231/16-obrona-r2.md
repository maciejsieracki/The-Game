# 16 — Obrona r2 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231
GOAL: Poz. 141 — komunikaty i błędy silnika widoczne dla gracza → klucze Fluent (Q76). Obrona r2 odpowiada na 4 zarzuty Evaluatora r2 (15-evaluator-r2.md, ustalenia 1–4). Bez zmian kodu (K1 jest pomiarem i raportem; zakres poz. 141 czeka na decyzję orkiestratora, 14-operator-r2.md pkt 7).
RUNDA: 2/10 (wg dispatchu z sesji; plik 00-dispatch.md nadal podaje „RUNDA: 1/10" i BAZA e8a3b6a290 — korekta po stronie orkiestratora)
BAZA: 8e15eae8f836880a9f0a669dedf2d5200c75e602 (HEAD gałęzi claude-wip/d5-teksty przed commitem r2)

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — K1 kanał 5 i 5b pozostaje NIEDOMKNIĘTE. Dowody poprawki w tej rundzie: (a) `12-obrona-r1.md:12` — „K1 NIE domknięte … zob. BLOKADY 2 w 16-obrona-r2.md"; (b) `12-obrona-r1.md:258` — wprost: wykaz 5b niekompletny, [TEKST] oznaczone jako kandydaci; (c) poniżej, w tabeli „K1 — widoczność kandydatów [TEKST]", każdy kandydat ma status „nieustalone" z powodem albo ustalony status z dowodem plik:linia; (d) zgodnie z opcją (c) z zarzutu: brak domknięcia bez parsera AST wpisany do BLOKADY 1–2 poniżej jako K1 niedomknięte, nie jako „częściowo wykonano". Widoczność per literał NIE została ustalona w r2 (bez zmian kodu, bez parsera); nie przenoszę tego do rundy 3 bez decyzji orkiestratora o zakresie.

2. PRZYJMUJĘ — słowo „Kompletne" usunięte z `12-obrona-r1.md:12` (nowy tekst: „K1 NIE domknięte … Listy plik:linia po kanałach (częściowe)"). Dowód: `git diff` tego pliku w commicie r2, hunk przy linii 12.

3. PRZYJMUJĘ — adnotacja korekty dodana w `10-operator-r1.md` po linii 37 (kanał 4): „Korekta (r2, zarzut 3 Evaluatora r2): … Z 39 miejsc tylko 9 niesie polski tekst: diplomacy.rs 2354, 2370, 2383, 2409, 2446, 2454, 2468 oraz diplomacy_war_peace_profile.rs 643, 661. okolica/manual.rs (12) to identyfikatory snake_case …". Dowód: `10-operator-r1.md:38` (edycja zatwierdzona narzędziem Edit, wynik zawiera nowy wiersz). Źródło klasyfikacji: `12-obrona-r1.md`, sekcja „KANAŁ 4" (nie zmienione w r2).

4. PRZYJMUJĘ — `12-obrona-r1.md:258` doprecyzowane: „Liczba 98 (…) to SUROWE trafienia filtra słów kluczowych sprzed klasyfikacji, nie liczba kandydatów i nie liczba literałów gracza; nie była ponownie odtworzona w r2." Liczba kandydatów: w sekcji 5b jest 22 wpisy z tagiem [TEKST], ale po przeglądzie: wpis `siege_battle_apply.rs:1449` zdublowany (linie 9 i 28, właściwa klasa [DEV]); `diplomacy.rs:1915` i `brake_power_army.rs:34` [DANE]; `rivers_d/checks.rs:161` [DEV]; `turn_economy_tick.rs:149` [DANE]; `civ_names.rs:267` [DEV]. Po odjęciu tych pozycji zostaje 16 wpisów [TEKST] (w tym 3 pozycje z kanału 3/4/2 jako grupy, zob. tabelę). Liczba plik:linia wewnątrz wpisów jest większa, bo jeden wpis zawiera kilka linii.

## K1 — widoczność kandydatów [TEKST] (stan r2, bez zmian kodu)

Legenda: „ustalone" = dowód plik:linia w r2 lub r1 (zarzut 2); „nieustalone" = konsument w bridge/viewmodel/UI nie został prześledzony.

| # | Plik:linia (tekst dla gracza) | Widoczność | Uwagi / powód |
|---|---|---|---|
| 1 | domain/production_units.rs:214, 2092 | nieustalone | nie prześledzono konsumenta |
| 2 | domain/turn_economy.rs:1822 (`UNIT_RECRUIT_STOCK_ONLY_HINT`), zwrot :1900 | nieustalone | hint zwracany; konsument hint nieustalony |
| 3 | domain/siege_sortie.rs:136, 139, 171, 174, 198, 221 | nieustalone | zależy od `none()` i konsumenta `SortieDecision` |
| 4 | domain/pathfinding.rs:2460 | nieustalone | nie prześledzono |
| 5 | domain/improvement_build.rs:1216, 1219, 1800 | nieustalone | `Option<&str>` powodu blokady; konsument nieustalony |
| 6 | domain/playable_movement.rs:398 | nieustalone | nie prześledzono |
| 7 | domain/playable_movement.rs:750 (wpis state.status, kanał 1) | ustalone częściowo | pole `status` nie jest czytane jako tekst w TS (`src-tauri/frontend-v2/src`), jedyny odczyt Rust `gpu3d/map_click.rs:290` → `Hint::of_march_stop` (12-obrona-r1 zarzut 2); tekst nie dochodzi jako tekst |
| 8 | domain/playable_movement.rs:394 (`MARCH_NO_MOVEMENT_HINT`) | ustalone częściowo | jak wyżej; tekst stałej jest też tokenem prefiksu `STOPPED_PREFIX` (`gpu3d/hint.rs:26`), zmiana wymaga allowlisty gpu3d (14-operator-r2 pkt 7) |
| 9 | domain/start_reveal.rs:36 i domain/player.rs:91 (`FIRST_CITY_START_REVEAL_DENIED`, duplikat) | nieustalone | `player.rs:135` → `Err`; dalsza ścieżka nieprześledzona |
| 10 | domain/negotiation_prune.rs:139 | nieustalone | `Ok(Some(...))`; konsument nieustalony |
| 11 | domain/siege_capture_events.rs:176, 238 | nieustalone | komunikaty zdarzeń; kanał zdarzeń nieprześledzony |
| 12 | domain/auto_improvements/auto_build_gate.rs:20 (`AUTO_BUILD_DISABLED_HINT`) | nieustalone | w engine/src tylko definicja; użycie w testach `p6_repin_autoimpr_terrain.rs:294-295` jako wartość JSON `constants`; konsument UI nieustalony |
| 13 | domain/diplomacy_war_weariness_tick.rs:406 | nieustalone | zdarzenie/log; nieprześledzone |
| 14 | domain/city_capture_apply.rs:2308, 2313, 2320, 2339 | nieustalone | wiersze raportu zdobycia; nieprześledzone |
| 15 | domain/trade.rs:1572, 1582, 1586 | nieustalone | `Some(format!(…))` powód trasy; konsument nieustalony |
| 16 | domain/diplomacy_locks.rs:260, 263, 297, 317, 323 | nieustalone | `locked("…")`; konsument `locked()` w UI nieustalony |
| 17 | domain/playable.rs:486 (`map_detail_quality_label`) | nieustalone | wartość w DTO; konsument nieustalony |
| 18 | domain/playable/first_city.rs:47–49 (`REASON_OUT_OF_MAP`, `REASON_SEA`, `REASON_MOUNTAINS`) i playable.rs:1971 | nieustalone | `Err` → `Nie można założyć pierwszego miasta: {reason}`; ścieżka `BridgeError.message` ogólnie potwierdzona (`src-tauri/frontend-v2/src/controller/cityAttack.ts:70`, `hintToast.ts:20`), per literał nie |
| 19 | domain/resource_access.rs:47 (`ZLOTO_LABEL`) | nieustalone | komentarz wskazuje `building-resource-gate.ts`; nie zweryfikowano |
| 20 | Kanał 3: domain/diplomacy.rs, 66 wywołań `ProposalEvaluation::reject/accept` | ustalone (r1, zarzut 2) | jedyny producent `evaluate_proposal` wołany z `diplomacy_truce_flow.rs:167`; hak `previewNegotiation` nieprzypisany w `frontend-v2/src`; do gracza nie dochodzi w obecnym buildzie |
| 21 | Kanał 4: diplomacy.rs 2354, 2370, 2383, 2409, 2446, 2454, 2468; diplomacy_war_peace_profile.rs 643, 661 (miejsca `reason:`; literał tekstowy w 644, 662; korekta r3) | ustalone (r1, zarzut 2) | brak konsumenta `reason` w view-model, `src-tauri/src`, `frontend-v2/src` (0 trafień po nazwach typów); nie re-weryfikowano w r2 |
| 22 | domain/general_quick_follow.rs:138, 146 (kanał 2) | ustalone (r2, 14-operator-r2 pkt 2) | brak produkcyjnej implementacji `GeneralQuickFollowEffects` i wywołania `issue_general_quick_follow`; tylko `MockEffects` w testach — martwy kod |

Kandydaty NIE w powyższej tabeli, pominięte w wykazie 5b lub wymienione tylko jako przykłady kanału 5 (r1), zostają NIESKLASYFIKOWANE w r2: `playable.rs:4242, 4599, 5873`; `unit_replace_wiring.rs:23` (`UNKNOWN_NEW_TYPE_DETAIL`); `mapgen/deposits.rs:175` (`Brak reguły złoża`, [DEV/nieustalone]); `production_units.rs:152, 208, 211, 216`; `siege_tactics_atk_b.rs:136`; `society_breakdown/breakdown.rs:125–141`; `playable.rs:1971` (jako Display, zob. wiersz 18). Wykaz 5b oparty na filtrze słów kluczowych nie pokrywa literałów wieloliniowych, w których słowo kluczowe i polski znak są w różnych liniach (np. `diplomacy.rs:3327–3340`), ani literałów bez słowa kluczowego.

## BLOKADY

1. K1 (kanał 5 i 5b) NIEDOMKNIĘTE: brak pełnej listy literałów błędów/hintów/message z widocznością per literał (wiersze 1–19 tabeli, plus niesklasyfikowane powyżej). Domknięcie wymaga parsera AST albo ręcznego przeglądu per pod-temat 141a (decyzja zakresu orkiestratora, 14-operator-r2 pkt 7).
2. K1 widoczność: 17 z 19 pozycji tabeli, dla których nie ma dowodu „ustalone", ma status „nieustalone" (wiersze 1–6, 9–19). Bez prześledzenia bridge → viewmodel → UI nie wiadomo, które z nich gracz widzi.
3. Decyzja zakresu (bez zmian): rozszerzenie allowlisty o `src-tauri/src/gpu3d/` dla pod-tematu 141b (`hint.rs`, `map_click.rs`), patrz 14-operator-r2 pkt 7.
4. F1/F2 z D5-43 (`armyListHud`, wykluczenia) nadal otwarte; poz. 141 ich nie zamyka.
5. Rozbieżność w `00-dispatch.md`: RUNDA 1/10 i BAZA e8a3b6a290 nie odpowiadają rundzie 2 ani bazie 8e15eae8. Korekta po stronie orkiestratora; Obrona nie zmienia dispatchu.

## TESTY

- Zmiany kodu: brak (`rust-port/**`, `src-tauri/**`, `locales/**`, `gra/` nietknięte). K2 i K3 (cargo check/clippy/fmt 1.100.1, testy node, check-new-code-en) nie dotyczą; nie uruchamiano cargo, nie utworzono prywatnego `CARGO_TARGET_DIR`, nic do usunięcia.
- Bramki dokumentacyjne: `git diff --check` przed commitem (wynik w sekcji poniżej po commicie); `git status` przed `git add`: tylko katalog runu.
- Pomiary: `rg`, `git show` w trybie tylko do odczytu; nowe liczby nie były odtwarzane poza tym, co wpisano wprost.

## POMIAR PRZED/PO

Przed: 0 tekstów przeniesionych do kluczy Fluent. Po: 0 tekstów przeniesionych (r2 nie zmienia kodu). Zmieniono wyłącznie dokumentację runu (12-obrona-r1.md, 10-operator-r1.md, 16-obrona-r2.md).

## RUNDY

2/10 (limit nie wyczerpany).

## NASTĘPNY KROK

Evaluator r3 weryfikuje odpowiedzi 1–4 i tabelę K1. Orkiestrator: (a) decyzja o zakresie i podziale 141a–d oraz allowlistcie `src-tauri/src/gpu3d/` dla 141b (BLOKADY 3); (b) decyzja, czy K1 ma być domykane parserem AST, czy ręcznym przeglądem per pod-temat (BLOKADY 1); (c) korekta `00-dispatch.md` (BLOKADY 5).

## DEPLOY/PUSH: NIE WYKONANO
