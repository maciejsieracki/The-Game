STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: allowlista = tylko runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/ (tabela-186.tsv, 10-operator-r1.md). Brak zmian w kodzie, locales, rejestrze i gra/. Commit w worktree claude-wip/d5-linie-web (SHA w polu commit wyniku; plik nie zawiera własnego SHA).
RUNDA: 1/5
BAZA: 9a2e8b73cd03d50b38c13df4c2ea441468566e12 (dispatch). Worktree HEAD przed rundą: f87e6bb58 (dispatch r1).

## Pomiar PRZED / PO
- PRZED: git status w worktree czysty. Tabela K4 (k4-kandydaci.txt): 282 wiersze KANDYDAT-K4 = 96 unitMiniPreview.ts (wyłączone wg dispatchu) + 186 w zakresie. Brak statusów L1.
- PO: tabela-186.tsv = 186 wierszy danych. Suma statusów = 186 (PRZENIESIONE 48, ZBĘDNE 30, ODSTĘPSTWO 20, NIEUSTALONE 86, BRAK 2). `git diff --check` RC=0.

## Rozbieżność z dispatchem
- Dispatch podaje „186 linii w 17 plikach". W zakresie jest 16 plików (bez unitMiniPreview.ts, bez diplomacyAcceptanceBalance.ts): diplomacyTradeBasket, preBattle, sciencePicker, cityUxFrame, techTreeView, techDiscoveryNotice, scienceHubHud, perfReport, power-labels, techUnlockParse, civBrandDisplay, brandAssets, registry, unitAdapter, technologyAdapter, improvementAdapter. Liczba linii (186) zgadza się z dispatchem.

## Metoda (L3, L4)
- Web: każda treść sprawdzona przez `git show <pin>:gra/<plik>` (pin 9b019a7d8 lub 07d2fbd72): 186/186 zgodnie z numerem linii.
- Port: stan bieżący f87e6bb58, src-tauri/frontend-v2/src/... Roszczenia k4 „(ta sama treść)”: 14/14 potwierdzone czytaniem linii. Roszczenia „(ta sama nazwa)” (122) nie są dowodem i nie zostały przyjęte bez czytania. Wskazania „w porcie: …:L” (80) wskazują w większości nagłówki funkcji, nie równoważne linie (0/80 z identyczną treścią).
- Rust: rust-port/engine/src/domain/{diplomacy.rs, diplomacy_basket.rs, player.rs}, civilizations.rs, data/loader.rs; grep po rust-port/engine, rust-port/view-model i src-tauri/src (brak wyniku = wzorzec podany w wierszu).
- Osiągalność (L2): statyczny graf importów od src-tauri/frontend-v2/src/main.ts (90 modułów). Z 16 plików osiągalny jest tylko ui/icons/brandAssets.ts (przez ui/newGameFlow.ts). Pozostałe 15 NIE jest osiągalnych z main.ts. main.ts (ok. linii 158-160) mówi wprost: „Other panels stay unmounted”. Moduł ui/portCycles.ts, który importuje część z nich, nie jest importowany przez nic.
- Druga kontrola (L3): 15 wierszy PRZENIESIONE wylosowanych seedem 20261224 (wiersze 5, 6, 20, 23, 29, 34, 68, 78, 105, 118, 160, 162, 164, 165, 180). Treść linii zgodna w 15/15. Odesłania poprawiono w wierszach 29 (zakres Rust 2160-2173) i 34 (dowodem jest port:227 basketSumPn({items,…}), a nie komentarz port:225).

## Ustalenia ponad tabelą
- P-1 (rozbieżność danych, ważne): rust-port/engine/data/tech.json (f87e6bb58) różni się od gra/data/tech.json (9b019a7d8). Nazwy 32/32 zgodne, ale 7 technologii różni się treścią (wymagania, poziom, surowce, koszt, odblokowania): Garncarstwo, Gospodarka wodna, Koło, Brązownictwo, Hutnictwo żelaza, Obróbka żelaza, Sztuka wojenna. Kopia Rust ma też dodatkowy klucz `id`. Port czyta katalog z Rust (loader.rs:208: tech: TechFile => "tech.json"). Wiersze 42, 108, 140, 163, 164, 165, 179 mają tę samą logikę, ale inne dane. Nie zmieniano; wymaga osobnej decyzji (dział danych).
- P-2 (provider koszyka): DiplomacyQueriesProvider nie jest instalowany w kodzie produkcyjnym. installDiplomacyQueries występuje tylko w tools/dom-harness oraz w definicji (controller/diplomacyQueries.ts). Bez instalacji diplomacyQueries() rzuca wyjątek. Funkcje Rust (sum_basket_pn_with_options, diplomacy.rs:2153) nie mają komendy Tauri w drzewie. Zgodne z zapisem P5.6-Z5 (P5-6-PORT-CYKLE.md:214) i listą otwartych pozycji (P5-6-PORT-CYKLE.md:230).
- P-3 (rozbieżność wartości domyślnej): web treatySummaryHtml używa rel = ctx.relacjaTotal ?? 100 (web 1125), a port w funkcji computeAvailableTypes ma ?? 0 (port 1534). Wiersze 53-54, NIEUSTALONE.
- P-4 (identyfikatory właściciela): web przekazuje proposerOwnerId: 0 i playerOwnerId: 0 (web 200-201, 2771-2772). Port rulesCtx (port 72-80) nie przenosi tych pól. Rust basket_side_difficulty_multiplier (diplomacy.rs:2126) dla proposer = None zwraca 1.0. Wiersze 24-25, 95-96, NIEUSTALONE.
- P-5 (sprzeczność komentarza): port 225-227 twierdzi, że wycenę miasta liczy Rust. Rust nie ma wariantu miasta (diplomacy_basket.rs:69-70: NIE_ZMIERZONO; BasketItemKind bez miasta). Wiersze 30, 36: BRAK.
- P-6 (tempo): Rust ProposalPnOptions (diplomacy.rs:2104-2114) nie ma pola tempa, a web przekazuje tempoGry do wyceny. Wiersze 18, 19, 27, 33, 35: NIEUSTALONE.

## Grupy (L2) i wiersze
G-A BRAK, wycena miasta w koszyku (wiersze 30, 36)
- Gracz w webie: pozycja „miasto” w koszyku z ceną PW i „(pokój)”. W porcie renderowanie pozycji miasta istnieje (port 235-239), wyceny nie ma.
- Pliki: web gra/src/ui/diplomacyTradeBasket.ts:191-229; port src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:217-227; Rust rust-port/engine/src/domain/diplomacy_basket.rs:69-70.
- Dane z silnika: wycena miasta (cityPn, cityWeight, akcja basketActionId); w Rust brak wariantu BasketItemKind.
- Panel nieosiągalny z main.ts. Dział: propozycja D3 (dyplomacja/handel), do potwierdzenia przez orkiestratora. Rozmiar: średni.

G-B ODSTĘPSTWO, zapytania providera koszyka (wiersze 89, 90, 100; argumenty 91-98, 101-104 NIEUSTALONE)
- Gracz: balans do minimum sprawiedliwości i szybki koszyk. Port deleguje do DiplomacyQueriesProvider (P5.6-Z5). Brak funkcji Rust: grep balance_to_fair, quick_deal, turns_multiplier( bez definicji.
- Pliki: web gra/src/game/diplomacy-ai-offer-balance.ts:677, gra/src/game/diplomacy-pn-engine.ts:397; port diplomacyTradeBasket.ts:2755-2757, 3049.
- Panel nieosiągalny z main.ts. Dział: propozycja D3. Rozmiar: duży.

G-C ODSTĘPSTWO, bonusy cywilizacji w oknie bitwy (wiersze 120-136)
- Gracz: chipy bonusów cywilizacji w oknie przedbitewnym. Port czyta gotowe PreBattleSide.bonusChips z DTO (preBattle.ts:89, 716). Producent w Rust nie istnieje (grep bonus_chip, bonusChip, chip_text w rust-port/engine, view-model, src-tauri/src: 0; renderer ma tylko stat_chips dla miast). Odstępstwo zapisane jako otwarta pozycja: P5-6-PORT-CYKLE.md:230.
- Pliki: web gra/src/ui/preBattle.ts:609-616, 716-727, 907, 925-926; gra/src/game/civ-bonuses.ts; port src-tauri/frontend-v2/src/ui/preBattle.ts:706-730, 890-926.
- Dane z silnika: CivBonusLite, efekty bonusów, teren, skład armii do bonusów. preBattle nieosiągalny z main.ts. Dział: do ustalenia przez orkiestratora. Rozmiar: średni.

G-D NIEUSTALONE, podsumowanie traktatu i stron (wiersze 55-67, 69-79, 84-87)
- Gracz: podgląd PW traktatu i podsumowanie koszyka. Port liczy przez basketSummary/treatyBasketSummary (provider bez producenta w Rust). Część linii ma odpowiedniki Rust: fair_give_pn (diplomacy.rs:1252), trade_trust_from_deal (1285), gift_trust_from_pn (1299) — te wiersze są PRZENIESIONE (77, 78, 88). Brak Rust dla computePlayerAcceptanceSides, bilateralTreatyDisplayPw, sideDisplayOfferPw, validateTradeBasketSides, diplomacyDobraWolaFromSurplus (typ Goodwill w diplomacy.rs:1308 istnieje, funkcji nie znaleziono).
- Dział: D3. Rozmiar: średni.

G-E NIEUSTALONE, nauka i koszty na drzewku (wiersze 137, 139, 141-159, 166-169)
- Gracz: koszt nauki z tempem i trudnością, epoka na drzewku, lista badań. Port czyta ResearchViewDto (treeEpoch, effectiveCost, hubEntries). Producent żadnego z pól nie istnieje w drzewie (grep tree_epoch|treeEpoch|effective_cost|effectiveCost|hub_entries|hubEntries w rust-port i src-tauri/src: 0). Rust ma scaled_research_cost (player.rs:559), ale nie jest podłączony do DTO. Tempo i trudność nie są czytane w techTreeView.readState (port 249-256).
- Dział: do ustalenia. Rozmiar: średni do duży.

G-F NIEUSTALONE, panel miasta (wiersze 170-175)
- Typ City zmieniony na CityRefDto, parametr map usunięty (cityUxFrame.ts:219-222). Czy sekcje wymagające mapy mają odpowiednik, nieustalone. Rozmiar: mały do średni.

G-G NIEUSTALONE, kategoria jednostki (wiersze 112-116, 182)
- categoryOf (web gra/src/units/setup.ts:244, cztery argumenty) zastąpione unitCategoryFromCatalog(name, withDef) (controller/staticCatalog.ts:43). Inna sygnatura, logika nieporównana. Rozmiar: mały.

G-H NIEUSTALONE, pojedyncze wartości i funkcje (wiersze 49-50, 53-54, 106, 137, 139, 166, 184)
- Klucze surowców (diplomacyHandelSurowceCatalog, gra/src/game/diplomacy-value-catalog.ts:425 vs handelSurowceKeys), scaleTerrainImprovementWorkCost, terrainUnlockLabelsForTech, PLAN_MAX (= RESEARCH_QUEUE_MAX = 4 w gra/src/game/playerState.ts:82 vs constants.researchQueueMax), CIV_BUILD_STAMP vs perfDiagnostics().buildStamp. Rozmiar: mały.

G-I PRZENIESIONE z zastrzeżeniem P-1, katalog danych zamiast importu JSON (wiersze 42, 105-111, 140, 160-165, 176-181, 183, 185-186)
- Ta sama konstrukcja, źródło staticCatalog(). Wiersze z tech.json (42, 108, 140, 163, 164, 165, 179) mają rozbieżność danych (P-1). Parzystość units, buildings, counters, civs, wonders, terrainImprovements nie była sprawdzona.

G-J ZBĘDNE (wiersze 1-4, 9-15, 17, 21, 38-41, 43-48, 52, 83, 93, 99, 117, 119, 138)
- Linie składniowe (puste, nawiasy, `);`, `});`) oraz martwy kod na pinie: defaultUnitOptions, defaultZlozeOptions, defaultResourceOptions nie mają wywołań w 9b019a7d8 (grep). Port usunął je (diplomacyTradeBasket.ts:444-445, komentarz P5.6). Rzutowanie `as ProposalActionId` (wiersz 52) nie ma skutku w runtime.

## Statusy (ID wierszy z tabela-186.tsv)
- PRZENIESIONE (48): 5,6,7,8,16,20,22,23,26,28,29,31,32,34,37,42,51,68,72,77,78,80,81,82,88,105,107,108,109,110,111,118,140,160,161,162,163,164,165,176,177,178,179,180,181,183,185,186
- ODSTĘPSTWO (20): 89,90,100,120-136
- BRAK (2): 30,36
- ZBĘDNE (30): 1,2,3,4,9-15,17,21,38-41,43-48,52,83,93,99,117,119,138
- NIEUSTALONE (86): 18,19,24,25,27,33,35,49,50,53-67,69-71,73-76,79,84-87,91,92,94-98,101-104,106,112-116,137,139,141-159,166-175,182,184

## Podsumowanie dla orkiestratora (L5)
- Liczby: PRZENIESIONE 48, ZBĘDNE 30, ODSTĘPSTWO 20, NIEUSTALONE 86, BRAK 2. Suma 186.
- Grupy BRAK, od najważniejszej dla gracza: G-A wycena miasta w koszyku (wiersze 30, 36). Grupy ODSTĘPSTWO: G-B i G-C (bonusy bitewne, zapytania koszyka). Wszystkie panele są nieosiągalne z main.ts.
- Najwięcej NIEUSTALONE koncentruje się w G-D i G-E. Rozstrzygnięcie wymaga zakończenia łańcucha DTO z Rust (P-2) i decyzji o parzystości danych (P-1).

## Limity i bramki
- Brak zmian w kodzie: nie uruchomiono testów, npm ani cargo. Nie tworzono CARGO_TARGET_DIR, więc nie było czego usuwać.
- Bramka: git diff --check RC=0; liczba wierszy 186 i suma statusów 186 zweryfikowane poleceniem z sekcji PO.

NASTĘPNY KROK: Evaluator (11-evaluator-r1.md) sprawdza tabela-186.tsv, P-1..P-6 i grupy G-A..G-J względem kryteriów L1-L5.
DEPLOY/PUSH: NIE WYKONANO
