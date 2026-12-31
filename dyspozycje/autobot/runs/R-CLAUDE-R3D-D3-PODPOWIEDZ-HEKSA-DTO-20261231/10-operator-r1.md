STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: Most udostępnia zapytanie o treść podpowiedzi heksa (q, r) dla okna 3D (teren, złoże, ulepszenie, rzeka, plony, reguły mgły jak web, pin 07d2fbd72). Ta runda: krok 1 dispatchu (tabela pól), wynik krok 2 i 3 zablokowany rozbieżnością z pinem web opisaną niżej.
ZMIANY/COMMIT: allowlista: tylko ten raport (dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231/10-operator-r1.md). Brak zmian w kodzie Rust, TS i tools/. Commit: patrz sekcja NASTĘPNY KROK / commit w odpowiedzi orkiestratora. gra/ nietknięte.
TESTY: NIE URUCHOMIONO. Brak zmian kodu, więc bramki cargo (fmt 1.100.1, clippy -D warnings, cargo test, bramki-przed-push) nie były wymagane w tej rundzie i nie zostały uruchomione. Katalog CARGO_TARGET_DIR nie został utworzony.
BLOKADY:
1. Reguła mgły w K3 nie ma odpowiednika w pinie web 07d2fbd72. Ustalenia z kodu (git show 07d2fbd72):
   - gra/src/main.ts:6788-6820 buildHexContextPanelMessage() bierze hex z map.hexes[keyOf(q,r)] i buduje tooltip bez żadnego sprawdzenia widoczności, odkrycia ani fogOn (fogOn to zmienna main.ts:12801, nieużywana w tej funkcji).
   - gra/src/main.ts:32716-32727 (dblclick) wywołuje showHexContextPanel(hit.q, hit.r) dla dowolnego trafienia pickHexAt, bez bramki mgły. Ścieżka z obcym miastem (main.ts:13285) też jej nie ma.
   - gra/src/ui/hexContextTooltip.ts nie zawiera żadnego warunku widoczności/odkrycia (grep: brak fog/visible/explored w buildHexContextTooltipHtml, linie 536-611).
   Dispatch zakłada „nieodkryty: nic nie zdradza” jako regułę weba. Web tego nie robi. Wymagana jest decyzja właściciela: (A) port zachowuje zachowanie weba (pełne dane dla każdego heksu, bez mgły), albo (B) nowa reguła mgły w DTO, świadomie odchodząca od weba. Przy (B) trzeba też zdecydować, co dokładnie pokazywać dla heksu odkrytego-niewidocznego i nieodkrytego. Nie zgaduję tego; K3 bez decyzji nie da się sensownie zaliczyć.
2. Etykiety tekstów dla gracza: web wpisuje polskie napisy na stałe w hexContextTooltip.ts (np. „Surowce / zasoby”, „brak złoża”, „goły teren”). Dispatch wymaga kluczy zamiast polskich napisów. Brak w repo ustalonego schematu kluczy dla tego okna (do potwierdzenia, czy istnieje katalog i18n dla DTO mostu). Wymaga potwierdzenia przed krokiem 2.
3. Krok 2 dispatchu prosi o wzorzec GetCityPanel w bridge.rs, bridge_contract.rs, tools/bridge_contract.cjs i controller/bridgeTypes.ts. Ten zakres jest znany i wykonalny. Nie został zrobiony w tej rundzie, bo zależy od pkt 1 i 2.
RUNDY: 1/10 (po tej rundzie: 1 zużyta, ostatni werdykt DECISION_REQUIRED, decyzja wymagana: pkt 1 i 2 wyżej).
NASTĘPNY KROK: decyzja właściciela w sprawie mgły (A albo B) i schematu kluczy tekstów. Po niej kolejna runda wykonuje kroki 2 i 3 dispatchu. Krok 1 jest wykonany w tabeli poniżej.
DEPLOY/PUSH: NIE WYKONANO

## Krok 1. Tabela pól: podpowiedź heksa (web @ 07d2fbd72 → silnik)

Linie: ui/hexContextTooltip.ts (hct) i gra/src/main.ts (main). Stan silnika sprawdzony w rust-port/engine/src (wip d3-podpowiedz, baza 89691554c8).

| Pole podpowiedzi | Reguła weba (linia) | Źródło w silniku | Jest / brak |
|---|---|---|---|
| Nazwa terenu | `TEREN_LABEL[hex.terenBazowy]`, hct:541 | etykiety terenu: domain/economy_yield.rs:547 (np. „laka”→„Łąka”), domain/render_frame.rs:395 terrain_labels | jest (do potwierdzenia pełnej mapy etykiet przy portowaniu) |
| Nagłówek „heks (q, r)” | hct:551 | współrzędne z żądania | jest |
| Surowce / zasoby (złoże) | collectResourceLabels, hct:331-357: hexDepositDisplayLabel, hexHiddenDepositHint | domain/resource_access/active_access.rs:112 hex_deposit_display_label, :117 hex_hidden_deposit_hint | jest |
| Bramka lamy (tylko Inkowie/Aztekowie) | hct:349 isLamaDepositVisibleForCiv | brak funkcji o tej nazwie w grep (domain/); do sprawdzenia przed portem | brak (nie znaleziono) |
| Odblokowania ulepszenia („odblok.”) | labelsForImprovementUnlock, hct:360 i unlockLabelsBeyondProduction hct:172-179 | domain/resource_access/active_access.rs:169 labels_for_improvement_unlock | jest (deduplikacja z produkcją do przeniesienia) |
| Las (drewno) | hct:363 | nakładka Las z danych heksu | jest |
| Rzeka | hct:364 | rzeka na heksie | jest |
| Ulepszenia postawione (nazwa, tag „postawione”) | builtImprovementKeys hct:250, formatImprovementDesc hct:181-202 | domain/improvements.rs improvement_keys_for_hex, :1096 improvement_display_name | jest |
| Plony miasta ulepszenia (bonus) | improvementBonusForKey, formatCityBonusParts hct:212-227 | domain/improvements.rs improvement_bonus_for_key_era (użyte w tile_yield_view) | jest |
| Produkcja surowca ulepszenia („+N Kamień/t”) | formatTerritoryMagazynPart hct:135-141 | improvements.rs territory_resource_yield_for_improvement; HexYieldDto.production | jest |
| Hodowla / złoże aktywne („naturalne”) | hct:566-575 (improvementKeysForHex minus built) | improvement_keys_for_hex; rozdział postawione/naturalne wg hex.ulepszenie do potwierdzenia | częściowo |
| Surowce z terenu przy 👤 (drewno/kamień/glina) | formatTerrainMagazynWorkedNotes hct:155-165, flaga hexWorkedForMagazyn (main.ts:6794-6800) | stan obsadzonych heksów (collectWorkedHexOwnerMap w web); w DTO GetTileYield brak pola | brak w DTO (silnik ma dane obsady, brak flagi) |
| Rozbicie plonów miasta (Żywność/Praca/Podatek, baza + modyfikatory, przy 👤) | yieldParts hct:279-299, formatCityYieldBreakdownHtml hct:302-329 | GetTileYield: HexYieldDto.total i parts (domain/tile_yield_view.rs:111) | jest |
| „Razem (miasto)” | hct:591 | HexYieldDto.total | jest |
| „Plony: 0 — nieużyteczne” | hct:326 | pochodna total | jest |
| Możliwe ulepszenia (teren, max 10) | listTerrainPossibleImprovements hct:402-487, limit hct:487 | reguły w domain/improvement_build.rs: gallery_terrain_eligible:1433, is_farm_base_terrain:448, is_livestock_allowed:809; brak jednej funkcji listującej | częściowo (trzeba złożyć listę z reguł; reguły hex-property) |
| Irygacja: rzeka na heksie lub sąsiedzie | hexHasRiverAccess hct:396-400 | is_hex_near_river w domain/player_production.rs:261 (prywatna) | jest, wymaga udostępnienia |
| Nazwa miasta / miasto-państwo | hct:603, formatEntityDisplayName | domain/state.rs:1508 format_entity_display_name | jest |
| Właściciel miasta (etykieta) | hct:605, ownerDiploLabel (main) | nazwy cywilizacji: domain/civ_names.rs | jest (częściowo: etykieta dyplomatyczna do potwierdzenia) |
| Ludność miasta | hct:608 | stan miasta | jest |
| Etykieta podatku „Podatek” | daninaLabel, main.ts hexDaninaLabelAt (zawsze 'Podatek') | stała | jest jako stała |
| Mgła / odkrycie / widoczność | BRAK w hct i w main.ts (patrz BLOKADA 1) | silnik ma mgłę (fog_session, units_visible_on_map) | nie ma reguły w webie: decyzja |
| Moc pola | poza tą podpowiedzią (jednostka) | GetFieldPower | poza zakresem (zgodnie z opisem GetTileYield) |

Uwaga do rozbieżności: GetTileYield (bridge.rs:151-158) już podaje plony heksu. Tooltip-DTO ma go nie duplikować, tylko dołączyć do niego pola z tabeli.

## Sprawdzone bez zmian

Nie zmieniano gra/, WERSJE.md, playbook.json, render_payload.rs, render_frame.rs. Nie uruchomiono cargo, npm ani bramek. Worktree /tmp/claude-0/s/895838939024/scratchpad/wt-podp nie został usunięty.
