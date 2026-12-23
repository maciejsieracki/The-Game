STATUS: FAIL
DOMAIN: GAME (tylko odczyt)
TEMAT: R-CLAUDE-D4-STAN-MAPGEN-20261223
GOAL: Istnieje aktualny na bazie 5aa0efdb94417e67f092d17a29505f7cdf74b92e dokument STAN-MAPGEN.md, z którego wynika, które funkcje generatora webu są wiernie przeniesione, które faktycznie wykonuje sesja, i jaka jest pełna lista luk z liniami web i port, przypisana do pozycji D4 2-20.
ZMIANY/COMMIT: oceniany 98574d0174be9ede86d427c398687cadb1079c59; Evaluator nic nie zmienił ani nie commitował.

## Zarzuty
1. STAN-MAPGEN.md:392 (oraz 394, 501, 646, 700, 768, 773, 808, 811, 813, 816, 817, 833, 849, 851), kryterium 2 („nie dotyczy" z powodem). 15 wierszy Dodatku A podaje powód „bez wołających w gra/src", a wołający istnieją w pinie: landRiverRenderPath render/scene.ts:1318; mediumRiverRenderPath :1317; trimMediumRenderPathAtMain :1314; startRevealRadiusForDifficulty main.ts:3033,44381; clusterCityStateRadius main.ts:41219,41242,41255; buildSameTypeRivalCandidateHexes main.ts:11080; displayLabelForSlot game/cluster-start.ts:233; typSwiataFromMenuLabel main.ts:9809,44364, ui/newGameFlow.ts:470; qualityTierToLabel ui/newGameFlow.ts:2110; bundledMapQualityFromLabel :2111; densityTierToLabel game/playtestMapaSwiata.ts:70; worldGenerationPresetFromLabels :2120; defaultLandFractionPercentForTyp main.ts:44756,44839, ui/newGameFlow.ts:470; miastaPanstwaMenuForMapLabel :759; civTypesMenuForMapLabel :777. Poprawka: wpisać faktycznych wołających, a uwagę „bez wołających" wyznaczyć skryptem po całym gra/src (także main.ts, ui, render, game).
2. STAN-MAPGEN.md:78 i 881-893, kryterium 2 (funkcje wywoływane w ścieżce generateMap). Brak wierszy funkcji wołanych przy inicjalizacji modułów, których wyniki czyta generateMap: mapGenAllDepositRarities (loader :245, użycie gen-helpers.ts:12203 -> DEPOSIT_RULES), mapGenResourceBaselineRarity (:101, newGameMapDefaults.ts:419, czyli mnożnik 1,35 z luki L1), mapGenRiverScale (:113, newGameMapDefaults.ts:256-260), mapGenRozmiarDims (:211, generator.ts:786). „34 funkcje, do których sięga generateMap" jest więc niepełne. Poprawka: dodać wiersze z portem (np. deposits.rs:263 data_rarity), poprawić liczby 34/682 i opis metody (graf obejmuje inicjalizatory stałych).
3. STAN-MAPGEN.md:124, kryterium 3 (konkretna reszta z liniami), pozycja 7. Lista konsumentów PlayableTerrain pomija: D/playable.rs:2531-2534 (rzutowanie na TerrainDto), D/ai_turn_core.rs:1069 (plon heksu dla AI: tylko Wzgórza/Równina) i :1121, D/ai_turn_attack.rs:286-288, D/siege_battle_apply.rs:1585 (komentarz „teren stanu nie ma gór"), D/barbarians.rs:165-172, D/save_migrations.rs:238. Poprawka: uzupełnić listę wynikiem grep po PlayableTerrain:: w engine/src.
4. STAN-MAPGEN.md:125-126, kryterium 3, pozycje 8 i 9. Pominięta decyzja AI o zakładaniu miast: port hex_city_score D/ai_turn_core.rs:1066 („bez rzek, zloz i polarnych") wobec webu game/ai.ts:1445 (punkty za rzekę i złoża). Pominięty zwiad AI: scout_step D/ai_turn_core.rs:1271 („bez wiosek") wobec webu game/ai.ts:5523. To używana w sesji ścieżka (ai_turn_exec.rs:52), a dokument wymienia dla AI tylko mapę ai_turn_exec.rs:193-200. Poprawka: dopisać oba miejsca do reszty pozycji 8 i 9 oraz do L6/L7.
5. STAN-MAPGEN.md:109, kryterium 3/GOAL, L8. „11-80 złóż na mapę bez zlozeMinEra" bez podanego zbioru map; własny pomiar dla mapy z sekcji 4 (Standardowy, Kontynenty, seed 42, opcje portu) daje 86. Poprawka: podać zbiór map i poprawiony zakres.

## TESTY (własne pomiary)
- git diff --check: czysty. Diff od bazy: 00-dispatch.md i STAN-MAPGEN.md, oba w allowliście. Kod bez zmian. Granice §9: bez naruszeń.
- Kompletność 11 plików: 646 funkcji w pinie = 646 wierszy, bez duplikatów; linie początku/końca i eksport zgodne; plus yieldMain i self.onmessage.
- Linie portu Dodatku A: wskazują właściwe definicje; wyjątki to wiersze opisane jako wchłonięte lub „-".
- Własny przybliżony graf z ciał funkcji: 443 na ścieżce, wszystkie mają w dokumencie G (dokument: 460). Inicjalizatorów stałych nie obejmuje, stąd zarzut 2 z ręcznego sprawdzenia.
- Piny wektorów: 678 par funkcja-pin, znaczniki W i W-STARY zgodne z porównaniem treści; pliki testów istnieją.
- SHA integracji: wszystkie są przodkami bazy (07d2fbd72 to pin webu, nie integracja).
- Łańcuch PlayableGame::new -> generate, L1-L8, seed 0, legacy i lista starej ścieżki: przeczytane w kodzie, zgodne poza zarzutami.
- Web z pinu uruchomiony w node: Malenki Kontynenty 1234, Wyspy 1234, Pangea 42, Ziemia 42, Standardowy Kontynenty 42. Wartości tabeli sekcji 4 odtworzone (Standardowy: 1758/2242 złóż, teren 16, nazwy 1835, nakładki 754, wioski 134); po dodaniu worldDensity zero różnic. difficulty=hard i civTypesCount=3 na Malenkiej: 15 wiosek zamiast 30 (potwierdza L2).
NIE_ZMIERZONO: testy Rust (zakaz cargo); osiągalność „sesja T" dla każdego wiersza (tylko łańcuchy główne i wiersze N/T*); 4 z 9 map sekcji 4.

UWAGI (nie zarzuty): tabela modułów (sekcja 3) w wielu wierszach podaje port samą nazwą pliku; linie są w Dodatku A.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona
DEPLOY/PUSH: NIE WYKONANO
