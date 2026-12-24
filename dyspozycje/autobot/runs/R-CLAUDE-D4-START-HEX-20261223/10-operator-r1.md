STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-HEX-20261223
GOAL: Dla tych samych map i ustawień port wybiera ten sam heks startowy gracza co web, zarówno przez findBestPlayerStartHex, jak i przez plan klastra używany w nowej grze, a dowodzi tego test na ustalonych seedach.
ZMIANY/COMMIT: a7dafd71aa0e78c7265d7575a01a5db7cda9d9eb
- mapgen/cluster_compute.rs, wywołanie place_cluster_centers_across_landmasses: argument ladowe_player dostawał &ladowe (pula bez Polarny), web daje ladowePlayer (clusters.ts, computeClusters). Poprawiony jeden argument.
- tests/p6_d4_start_hex.rs i tests/p6_d4_start_hex_vectors/ (generator + wektory z pinu, 11 map).
TESTY:
- PRZED: Malenki/kontynenty/1234 (relief low), mapa identyczna, plan portu (60,39), web (61,37): test czerwony. PO: zielony.
- p6_d4_start_hex 3/3, 110,4 s (maszyna obciążona): 5 Malenki, 4 Mały, 2 Standardowy; 11 map, 4 typy świata. Test sprawdza najpierw hash mapy (teren, las, rzeka), potem best, wynik punktowy, stolicę klastra, start planu i sloty obcych.
- Mutacja punktacji (s - dev_bonus): czerwony; cofnięta kopią pliku. Mutacją wyboru klastra jest sam błąd sprzed naprawy: czerwony.
- p6_m10_* (5 plików), p6_1c_start_cluster, p6_m12_* (4), p6_sesja_ai_a, p6_sesja_ai_b, playable_map_generation: zielone. fmt, clippy -D warnings, diff --check: OK.
- NIE_ZMIERZONO: pełny zestaw testów silnika; mapy większe niż Standardowa.
KRYTERIUM 4 (brak planu klastra), ustalone na pinie: OSIĄGALNE w nowej grze. Wyspy, 20% lądu, Standardowy, miasta-państwa "Wyłączone": 4 z 4 seedów (1, 7920, 15839, 23758) dają (0,0). Z domyślną liczbą miast-państw 0 z 4. Przyczyna: od krótszego boku 80 stolica musi leżeć co najmniej 10 heksów od morza. W webie gracz widzi krąg wokół (0,0) na morzu; najbliższy ląd pod miasto jest 62 i 57 heksów dalej (seedy 1 i 7920), krąg ma najwyżej 10, więc z kodu wynika, że nie założy pierwszego miasta. UI webu nie uruchamiano.
RESZTA DO POZYCJI 13 (plik bez zmian): playable_map_gen.rs:391-401 zwraca None przy braku klastra, a :557-565 wybiera heks z punktacji, bez AI. Ścisła zgodność: plan z (0,0) i pustymi slotami. Do decyzji właściciela: (A) skopiować blokadę webu, (B) zostawić heks z punktacji jako świadome odstępstwo.
UWAGI:
- Dwa przypadki zamieniono, bo mapa portu różni się od webu (to generator, nie start): Malenki/wyspy/555001/40%/relief high (2 heksy) i Standardowy/wyspy/1/20%/relief medium (6 heksów). Test ich nie pokrywa.
- Przegląd Malenki przerwano po 80 mapach (kontynenty, pangea, 20% wysp; domyślne miasta-państwa): 0 braków; wariant "Wyłączone", wyspy 30% i ziemia NIE_ZMIERZONO. Standardowy sprawdzono tylko dla wysp 20%.
- Raz użyto pkill z szerokim wzorcem "vec.json"; jeśli równoległy temat stracił wtedy (ok. 08:30 UTC) proces o takiej nazwie, to możliwa przyczyna.
KANDYDATY: (1) generator: relief high różni się na 3 z 7 sprawdzonych seedów, medium w 1 z 11 konfiguracji (przesunięte pojedyncze Góry/Wzgórza); dla wyspy/42 stan po wybrzeżu jest zgodny, więc różnica powstaje w rzekach, reliefie lub złożach. (2) web: blokada startu opisana wyżej.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
