STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-GEN-SEP1-Q1
GOAL: rzeki jako drzewa >=1:4:16 (37A), ujscia i pokrycie nie gorsze niz baza, czas <= +20%
ZMIANY/COMMIT: kandydat 803330323342b7e0bf2823dfd5ebb443a1fdaa6c; baza 11a6545fb jest przodkiem (merge-base --is-ancestor OK). diff --stat: 6 plikow, +121/-3 (gen-helpers.ts, MAPA-RZEKI-SPEC, MAPA-KANON-GENERATOR, analiza RZEKI-DRZEWO, raporty 10/30). Zmiany nad 42992edde (kod drzewa) oceniono wg raportow Operatora/Evaluatora; w tym FC kod z 803330323 vs cd78d4ac4 = tylko komentarz/doc. Allowlista zachowana.
TESTY (wlasny bieg FC, gra/, npm ci): tsc --noEmit = 0 bledow; river-tree-proportion-test --quick = 37 pass / 0 fail, mutacja (tryb drzewa OFF, 84x60 s42) main=45 medium=16 tributary=12 -> czerwona potwierdzona. Pozostale bramki referencyjne (logic 213, tech-tree 20, research 33, unit-replace, combat 6, ai-test 297, war-rules-guard 21) NIE ZMIEROZNE przeze mnie, wg Operatora zielone; zmiana dotyka tylko generatora map. river-grid-coverage, river-sea-buffer, map-continents, river-map-scale NIE ZMIERZONE (ciezkie); opieram sie na tabeli Operatora.
OCENA ZARZUTOW:
1 pokrycie siatki 5x5 (0,347/0,636/0,843 vs 0,97-1,0): ODDAL -> DECISION_REQUIRED. Konsekwencja 37A (2-9 glownych); nie da sie naprawic bez lamania >=1:4:16 lub zwiekszenia budzetu glownych. Czerwony river-grid-coverage-test koduje stary kontrakt; nie osłabiono go.
2 luka ujsc (worst 84/47/23-112 vs limit 7, baza 9-20): ODDAL -> DECISION_REQUIRED. Wartosci >15 przekraczaja granice z KOREKTY dispatchu (DECISION_REQUIRED gdy proponowany prog >15). Tryb drzewa swiadomie wylacza topUp/refill ujsc.
3 czas pangea 84x60 +40..52% (cel +20%): PRZYJETE jako nota (PASS-WITH-NOTES-level); jedna mapa, reszta -75..-85%; wymaga optymalizacji lub akceptacji.
4 dokumentacja: NAPRAWIONE przez obrone (komentarz, SPEC, KANON). Nota: odstep 1 (14C) niewdrozony - tryb drzewa uzywa RIVER_TREE_MAIN_SEP=6, tryb stary 3; musi byc jawnie zaakceptowane lub osobny temat.
5 testy kontraktu bez bazy/pomiaru (river-map-scale, map-continents, world-density): NIE ZMIERZONO, nota; maleńkie masy <60 heks. bez rzek (deadMasses 1-6).
6 test proporcji sumuje na mape a nie per rzeka: nota (test slabszy niz decyzja 37A mowi "na kazda glowna").
7 pin cluster-plan-name 38->172: akceptowalne (zmiana strumienia losowego), nota.
BLOKADY: decyzja wlasciciela w obrazie gry: (A) przyjac mala liczbe duzych rzek, rzadsze pokrycie mapy rzekami i dluzsze odcinki wybrzeza bez ujsc rzecznych (przepiecie testow pokrycia/ujsc), (B) dolozyc po drzewach osobne "rzeki-ujscia" (lepsze pokrycie i ujscia, lamie 1:4:16 dla nich), (C) zwiekszyc liczbe drzew kosztem czasu generowania. Rekomendacja FC: A z progiem ujsc ustalonym po pomiarze, o ile wlasciciel akceptuje wyglad. Bez decyzji brak PASS i brak integracji. Nie ma bledu kodu wymagajacego NAPRAWY Operatora.
RUNDY: FC seria 2; Operator/obrona 1/5 w serii.
NASTEPNY KROK: pytanie ABC do wlasciciela (orkiestrator, wg ZASAD ABC), potem integracja albo kolejna runda (poprawa pangei, 14C).
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: nie tworzono sesji ani zadan. Zalecane osobne tematy: wdrozenie odstepu 1 (14C), optymalizacja czasu pangei, test proporcji per rzeka.
