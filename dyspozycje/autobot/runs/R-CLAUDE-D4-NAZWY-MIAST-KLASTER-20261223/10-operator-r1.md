STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-NAZWY-MIAST-KLASTER-20261223
GOAL: Nazwy miast startowych (stolica gracza, stolice obcych cywilizacji, miasta-państwa) w sesji portu są takie same jak w nowej grze webu dla tych samych map i ustawień, a dowodzi tego test na seedach.

WYNIK
- Nazwy w sesji były zgodne z webem już przed zmianą: 10 map, 0 różnic. Ścieżki sesji nie zmieniałem.
- Nazwy w planie klastra się różniły: 13 slotów na 4 z 10 map. Naprawione, teraz 0 różnic.
- Blokada: po naprawie czerwienią się 4 testy w p6_m12_spawn. Ich wektory pochodzą ze starszego webu i leżą poza allowlistą.

ZMIANY/COMMIT: 34dd2720746f24ded3ae10056259bb8ec3798c6b
- mapgen/cluster_compute.rs, build_cluster_spawn_plan: jeden zbiór użytych nazw zasiany nazwą stolicy gracza, jak w webie (cluster-spawn.ts:408-430), zamiast zbioru per cywilizacja.
- tests/p6_d4_start_city_names.rs i tests/p6_d4_start_city_names_vectors/ (generator + wektory z pinu).
- W katalogu runu: 10-operator-r1-propozycja-m12-names.mjs (propozycja do blokady).

POMIAR PRZED (kryterium 1)
10 map, 9 seedów, 4 typy świata. Kolumna „nakładanie" to nazwy, które zbiór per cywilizacja daje dwa razy.

| mapa | gracz, epoka, trudność | opcje (reszta gęstości medium) | nakładanie | różnice planu | różnice sesji |
|---|---|---|---|---|---|
| Malenki/kontynenty/1234/30% | grecy, kamień, normalny | relief low | - | 0 | 0 |
| Malenki/pangea/987654/50% | rzymianie, żelazo, trudny | relief high; wybrane sumer, babilonia | Ur, Nippur | 4 | 0 |
| Malenki/wyspy/42/30% | grecy, brąz, normalny | desert low; wybrany egipt | - | 0 | 0 |
| Malenki/ziemia/77/30% | sumer, żelazo, łatwy | forest high; wybrana babilonia | - | 0 | 0 |
| Malenki/wyspy/555001/40% | egipt, żelazo, normalny | rivers high, desert low | - | 0 | 0 |
| Mały/kontynenty/31337/40% | egipt, żelazo, normalny | desert high, forest low; wybrane asyria, fenicjanie | - | 0 | 0 |
| Mały/pangea/2024/30% | grecy, żelazo, trudny | desert high; wybrane babilonia, sumer, asyria | Ur, Nippur | 5 | 0 |
| Mały/wyspy/808/30% | rzymianie, żelazo, normalny | desert low | - | 0 | 0 |
| Mały/ziemia/4242/30% | grecy, brąz, trudny | forest low; wybrane hetyci, asyria, celtowie | Karkemisz | 3 | 0 |
| Standardowy/kontynenty/1234/30% | sumer, żelazo, normalny | forest low; wybrana babilonia | Uruk (stolica gracza) | 1 | 0 |

Liczba cywilizacji i miast-państw: domyślna dla rozmiaru mapy. Przykład różnicy, Mały/ziemia/4242, slot 21: port „Karkemisz", web „Aleppo".
Dlaczego sesja była zgodna: nazwę z planu liczy od nowa StartCityNamePicker, a przy zakładaniu miast jeszcze raz first_city.rs, oba na wspólnym zbiorze.

SKĄD WEKTORY SESJI
Zakładanie miast jest w webie domknięciem w main.ts. Generator wycina te funkcje z pinu bez zmian i uruchamia je z prawdziwymi modułami: applyClusterStartPlan, tryFoundPlayerCityAt, spawnPendingSameTypeRivals, spawnPendingForeignClusters, grantDifficultyStartBonusesForMajorCapital. Podstawiony jest stan gry oraz jawna lista pustych funkcji (render, HUD, mgła, jednostki, domyślne ustawienia ekonomii). Kolekcje, które te funkcje tylko czyszczą lub wypełniają, generator tworzy puste. Każda inna nieznana nazwa przerywa generator. Interfejsu webu w przeglądarce nie uruchamiałem.

TESTY
- p6_d4_start_city_names: PRZED 2 zielone, 1 czerwony (plan); PO 3/3, 262,5 s na obciążonej maszynie. Test najpierw sprawdza hash mapy i sloty, w sesji także mapę oraz właścicieli i pozycje miast.
- Mutacja (cofnięta kopią pliku, cmp zgodne): zbiór per cywilizacja w cluster_compute.rs czerwieni test planu (te same 13 slotów), a taki sam błąd w first_city.rs czerwieni test sesji (powtórzona nazwa miasta).
- p6_m12_spawn: na bazie 8/8, po naprawie 4 zielone, 4 CZERWONE (build_cluster_spawn_plan_matches_web_maps_*).
- Zielone po naprawie: p6_m12_compute, p6_m12_integration, p6_m12_tables, p6_1c_start_cluster, p6_d4_start_hex, p6_sesja_ai_a, p6_sesja_ai_b, p6_sesja_ai_c_players, playable_map_generation (10, 1 pominięty już wcześniej), p6_1d_city_names, p6_1d_tables, p6_1e_civ_names, p6_1e_tables, p6_m09_rivals, p6_pm_displayname_a, p6_6b_cities_found, p6_6b_display.
- cargo fmt --check, clippy --all-targets -D warnings, git diff --check: czyste. Po clippy zmieniłem w nowym teście jedną asercję na wpis do listy błędów; ten test przeszedł clippy ponownie.
- Pełny zestaw testów silnika: NIE_ZMIERZONO.

KRYTERIUM 5 (nazwy po planie klastra, przed pierwszą turą)
Web nadaje nazwy ponownie przy zakładaniu pierwszego miasta: gracz (main.ts:16433), miasta-państwa jego typu (:11125), obce miasta (:11338), bonusowe miasto AI (:11279). Za każdym razem bierze pierwszą nazwę, której nie ma żadne istniejące miasto. Port robi to samo w playable/first_city.rs. Później żaden kod w gra/src nie przypisuje miastu nowej nazwy. Rozjazdu nie znalazłem.
Bonusowe miasto AI (poziom trudny) nie powstało na żadnej z 3 trudnych map, ani w webie, ani w porcie. Jego nazwa jest porównana tylko w kodzie, nie wektorem.

BLOKADY
1. Kryterium 6 niespełnione: p6_m12_spawn wymaga nowych wektorów, a tests/p6_m12_vectors/web-vectors.json jest poza allowlistą.
   - Dowód, że stara wartość odbiega od webu: wektory są z webu 23dd158e9, który miał jeszcze zbiór per cywilizacja; pin ma jeden zbiór.
   - Propozycja: skrypt 10-operator-r1-propozycja-m12-names.mjs uruchamia kod pinu na 385 zapisanych przypadkach i zmienia wyłącznie nazwy. Każda inna różnica w slotach, starcie lub identyfikatorach przerywa go. Wynik: 211 nazw w 56 przypadkach, sha256 c16b909720c2b9b65ec8804d7a055751eeec38bf608eb9e3ea1e3bb7658392d5.
   - Z tym plikiem wszystkie 4 zestawy p6_m12_* są zielone (8, 12, 4 i 5 testów). Plik po próbie przywróciłem, commit go nie zawiera.
   - Potrzebne: dopisanie rust-port/engine/tests/p6_m12_vectors/web-vectors.json do allowlisty.

UWAGI
- Przy wszystkich gęstościach medium sesja nie przekazuje worldDensity i jej mapa różni się od webu na 4 sprawdzonych mapach: Malenki/wyspy/42 (5 heksów), Mały/wyspy/808 (3), Mały/ziemia/4242 (10), Standardowy/kontynenty/1234 (2), wszystkie 30% lądu. To zakres pozycji 6 (GENOPTS). W teście każda mapa ma więc co najmniej jedną gęstość inną niż medium.
- Malenki/wyspy/42 z lądem 20% i gęstościami medium odrzucona z tego samego powodu: hash mapy sesji był inny niż w webie.
- KANDYDATY: brak nowych.

RUNDY: 1/5
NASTĘPNY KROK: decyzja kierownika o allowliście, potem podmiana wektorów p6_m12 skryptem i Evaluator
DEPLOY/PUSH: NIE WYKONANO
