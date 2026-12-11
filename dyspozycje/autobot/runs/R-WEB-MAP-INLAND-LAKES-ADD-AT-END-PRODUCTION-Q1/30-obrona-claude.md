STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PRODUCTION-Q1
GOAL: jeziora śródlądowe dodawane na końcu generowania mapy jako kod produkcyjny; obrona po FC rundy 1 (kandydat 6c06f56c9, zarzuty Evaluatora 1–8). Kod src bez zmian; zmieniony tylko test jezior i ten raport.
ZMIANY/COMMIT: gra/tools/map-lakes-end-test.cjs (przepisany: sweep po wielu ziarnach, stałe bazy rzek); dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PRODUCTION-Q1/30-obrona-claude.md; pomiary/base2.jsonl, cand2.jsonl, measure2.cjs. Brak zmian w gra/src (lakes-end.ts i generator.ts jak w 6c06f56c9).

TESTY:
Odpowiedzi na zarzuty Evaluatora:
1. PRZYJĘTE i naprawione. Test wąski (12x60, rzeka w q=6, 60 ziaren) i szeroki (40x40, 40 ziaren) sprawdzają w pętli, że każdy heks jeziora ma odległość ≥3 od rzeki (bufor 2). Mutacja M2 (usunięty nearRiver w lakes-end.ts) teraz wykryta: 7 FAIL, naruszeń 198/73/10.
2. PRZYJĘTE i naprawione. Asercja: żaden heks jeziora nie styka się z wodą spoza jeziora (bufor 2 od morza). Mutacja M1 (LAKES_END_MIN_SEA_DIST 2→1) wykryta: 6 FAIL, naruszeń 161 i 37.
3. PRZYJĘTE i naprawione. Scenariusz szeroki z losowym lasem (30%), złożami (5%) i wioskami (2%) na 40 ziarnach: jezioro nie kasuje lasu, złóż ani wiosek (nakładka==Brak i brak wioski przed jeziorem). Mutacja M3 (usunięty warunek nakladka) wykryta: 6 FAIL, naruszeń 30 i 160. Dodatkowo asercja: poza heksami jeziora mapa się nie zmienia (0 zmian).
4. PRZYJĘTE i naprawione. Stałe BASE_RIVER z pomiaru bazy 1a571aee1 (seed 42, Kontynenty, gęstość wysoka): riverHexes 2844, riverPaths 704, riverKeysHash 2cefeb92 (hash pozycji heksów rzecznych). Kandydat daje te same wartości; test PASS.
5. PRZYJĘTE częściowo. Krok 4 (dostęp do wody) został wykonany jako przegląd kodu z cytatami (poniżej) i pomiar istniejącego freshwater-access-test (37/0). Zachowania w grze (statki, łodzie, AI) NIE ZMIERZONO. Decyzja: DECISION_REQUIRED (patrz niżej).
6. PRZYJĘTE. Wszystkie bramki z dispatchu uruchomione (tabela niżej). Jedna wykonana dwukrotnie: map-gen-regression-test za pierwszym razem przekroczył 900 s przy obciążeniu maszyny (rc 124); powtórzony z limitem 3000 s, rc 0, zero FAIL.
7. PRZYJĘTE częściowo. Tożsamość pozycyjna rzek zmierzona: riverKeysHash identyczny z bazą w 12/12 mapach (Kontynenty 42/7/123/777/1/2024, Pangea 42/123/777, Małe 42/123/777), riverHexes i riverPaths też identyczne. Czasy: pomiar bazy i kandydata był wykonany na maszynie współdzielonej (load avg 5–7 na 4 rdzeniach, inne procesy) i kandydat mierzony był równolegle z bramkami od ok. 04:12, więc czasy są NIEWIARYGODNE. Zmiana czasu w tym pomiarze: od −20% do +65% (mediana ok. −5%), bez wiarygodnego znaku. Czysty pomiar kosztu czasu NIE ZMIERZONO.
8. PRZYJĘTE jako znany stan. map-gen-hash-identity-test daje FAIL (17), identycznie jak w raporcie Evaluatora. Wzorców hashów nie odświeżano (plik poza allowlistą, test nie osłabiony). Wymaga decyzji właściciela (odświeżenie wzorców vs. utrzymanie). Patrz DECISION.

Wynik nowego testu: node gra/tools/map-lakes-end-test.cjs → 25 PASS / 0 FAIL (rc 0).
- wąski: jezioro w 60/60 ziaren, bufor rzeki 0 naruszeń, bufor morza 0, zero zmian poza jeziorem, las/złoża/wioski nietknięte;
- szeroki: jezioro w 40/40 ziaren (120 jezior łącznie), rzeka 0, morze 0, las/złoża/wioski 0, start 0, zero zmian poza jeziorem;
- determinizm 3× (hash 198bbf12) i integracja (25 jezior heksów poza oceanem, 0 naruszeń buforów, udział lądu 0,41%, determinizm 3×, rzeki = baza).

Pomiar (pomiary/base2.jsonl vs cand2.jsonl, measure2.cjs, 12 map):
- Kontynenty 42/7/123/777/1/2024: jeziora 25/24/20/23/25/10 (baza 0); ląd 6047→6022, 6048→6024, 6047→6027, 6048→6025, 6048→6023, 6045→6035; min odległość jezioro–rzeka 3 (we wszystkich), jezioro–morze ≥5.
- Pangea 42/123/777: jeziora 26/20/24; ląd 11927→11901, 11996→11976, 11912→11888; min rzeka 3–5, morze 9–16.
- Małe 42/123/777: jeziora 7/9/8; ląd 1186→1179, 1184→1175, 1185→1177 (największy ubytek 0,76%).
- Zakres ubytku lądu 0,17–0,76%. Lakes z nakładką (las/złoże) w jeziorze: 0 we wszystkich 12 mapach.
- Rzeki: riverHexes, riverPaths i riverKeysHash identyczne z bazą 12/12.

Dostęp do wody — przegląd kodu (NIE ZMIERZONO w grze):
- src/map/freshwater.ts: getLakeHexSet traktuje zamkniętą wodę (nieosiągalną od krawędzi) jako jezioro. Heksy jeziora z hooka są takie → jezioro daje dostęp do słodkiej wody (cityHasWaterAccess, src/game/turn-economy.ts:503). Test freshwater-access-test 37/0.
- src/game/barbarians.ts:2650 isCoastalCity i src/main.ts:6411 (isCoastalCity || cityHasWaterAccess): miasto przy jeziorze staje się „nadmorskie” (wszystkie heksy wodne = isWaterTerrain). Konsekwencja: cele rajdów morskich i warunki portu zależą od jeziora.
- src/units/setup.ts:409–412, 695: heksy Morze mają koszt ruchu wody (Infinity lądowo, EMBARKED_WATER_MOVE_COST dla zaokrętowanych). Statki i zaokrętowanie wejdą na jezioro, bo nie ma rozróżnienia jezioro/morze.
- src/main.ts:19209–19210: Morze nie daje zasobu lodzie_rybackie, PlytkieMorze tak. Jezioro (Morze) nie daje łodzi rybackich.
- src/game/okolica.ts:129, src/game/playtestMiastoEkonomia.ts:47: Morze wyłączone z okolicy miasta; jezioro zmniejsza pole miasta.
- src/map/villages.ts:168–170 i src/map/clusters.ts:3534: jezioro liczy się jako nie-ląd.
- src/game/visibility.ts:216, 229: Morze i wodę wyłącza się z części reguł widoczności (do sprawdzenia w grze).

DECISION_REQUIRED (jeden konflikt na wariant, bez rozstrzygania):
- Wariant A (jezioro = Morze, stan obecny): statki wpływają na jezioro i jezioro uruchamia reguły nadmorskie (rajdy morskie, port) — jezioro działa jak morze dla statków i portu.
- Wariant B (jezioro = PlytkieMorze): łodzie rybackie działają na jeziorze, ale wiąże się to z regułami płytkiej wody dla statków i okolicy (wymaga przeglądu).
Pytanie właściciela: czy jezioro ma być dla statków i portów wodą morską (A), czy osobnym typem wody bez żeglugi morskiej (wymaga nowego terenu — poza zakresem).

Bramki (kandydat 6c06f56c9 + poprawki testu):
- tsc --noEmit: rc 0, 0 błędów.
- map-lakes-end-test: 25/0 (rc 0).
- logic-test: LOGIC OK 213/213.
- tech-tree-test: 20 pass / 0 fail.
- research-test: 33/0.
- unit-replace-test: 21/21 zielone.
- combat-test: 6/0.
- freshwater-access-test: 37/0.
- map-gen-regression-test: rc 0 (przebieg 2, limit 3000 s), zero FAIL (trasy 15061/15061, główne rzeki 144/144).
- map-gen-hash-identity-test: FAIL (17) — oczekiwany wynik zmiany mapy; wzorce nie odświeżone (DECISION).
- river-sea-buffer-test: 9/0.
- river-mouth-gap-enforce-test: 4/0.
- world-density-test: FAIL 1 („rzeki sum (≥5%) low=1492 med=1740 high=1757”) — IDENTYCZNIE jak na bazie 1a571aee1 (ten sam wynik), więc przedistniejące, nie wina jezior.
- map-gen-dry-patch-perf-test: rc 0.
- vite build --outDir /home/user/vb-lakes4-build (poza repo i /tmp): rc 0, built in 17 s.
- Zero process.env w lakes-end.ts i generator.ts (test statyczny PASS).

BLOKADY:
- Decyzja właściciela: konsekwencje jeziora dla statków i portów (A/B wyżej).
- Decyzja właściciela: wzorce hash map (map-gen-hash-identity 17 FAIL) — odświeżyć czy nie.
- Pomiary w grze (statki, łodzie, AI osadnictwa, widoczność) i czysty pomiar czasu: NIE ZMIERZONO.
- Dyspozycja nie zabrania zmian w src; nie ruszałem kodu gry, bo żadne zarzuty nie wymagały zmiany src.

RUNDY: 1/5 (obrona). Zużyta runda 1; zarzuty przyjęte lub odrzucone z dowodem, bez odkładania zakresu.
NASTĘPNY KROK: właściciel decyduje A/B (woda dla statków i portów) oraz wzorce hash map. Po decyzji: Operator wykonuje wybrany wariant (A: bez zmian; B: zmiana terenu jeziora i testy łodzi), potem FC.
DEPLOY/PUSH: NIE WYKONANO
