STATUS: FAIL
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1
GOAL: liczbowo pokazać zmianę bitwy po fali (baza 1a571aee1 vs kandydat ed46bfefe), poziom maksymalny; r2: S5 zasadzka, S7 bitwa ręczna, łucznicy S3, niezmiennik S4b, K1, wniosek.
ZMIANY/COMMIT: kandydat ef0a8d413ef1ce9500a81b4fe5f006edf91640af; merge-base --is-ancestor ed46bfefe -> TAK. Diff vs ed46bfefe: 15 plików, wyłącznie dyspozycje/autobot/runs/<ID>/ (raporty, K1-harness.md, pomiary/*). Zero zmian w gra/. Allowlista zachowana.
TESTY: tsc i 5 bramek referencyjnych NIE URUCHOMIONO (brak zmian kodu; diff tylko dokumentacja/dane pomiarów). Własna weryfikacja surowych danych: cand-battles.json ma 3 wpisy violations>=1 (zgodnie z obroną); base-battles.json lockedStrikes=0 w 40/40 (artefakt shimu, nie dowód zachowania bazy).
OCENA ZARZUTÓW (bez etykiet ról):
 1 S5 zasadzka NIE ZMIERZONO, odroczenie na osobną rundę: zasadny; obrona przyznaje. NAPRAW.
 2 S7 bitwa ręczna NIE ZMIERZONO: zasadny. NAPRAW.
 3 Łucznicy bez instrumentacji: zasadny, wniosek tylko z kodu; obrona słusznie oznaczyła NIE ZMIERZONO. NAPRAW (instrumentacja strzału lub drugi skład).
 4 Niezmiennik S4b (ziarna 2, 4, 8): zasadny, nierozstrzygnięty; wymaga bazy bez shimu. NAPRAW.
 5 K1 speedMul 512 vs 8: poprawione w obronie. ODDAL (zamknięte).
 6 Wniosek w języku gry: przepisany uczciwie (S5/S6/S7 NIE ZMIERZONO, bez zdania o braku pogorszeń); nadal niekompletny z powodu 1, 2, 4.
 7 Status zawyżony: obrona zmieniła na BLOCK; zasadne. Zakres niewykonany nie jest dopuszczalnym powodem BLOCK, więc werdykt FC = FAIL z zadaniem do wykonania.
BLOKADY: S5, S7, S6, niezmiennik S4b, instrumentacja łuczników, wariant asymetrycznej trudności: NIE ZMIERZONO. Brak podstaw do decyzji o fali bitewnej.
RUNDY: 2/5 zużyte; następna runda operatora = 3/5
NASTĘPNY KROK: runda 3 (Operator, ten sam ID): odtworzyć kopie baza (1a571aee1) i kandydat (ed46bfefe) poza repo; rozszerzyć sondę o S5, S7, poprawkę liczników bazy S4b (bez shimu _liveEngagers) i instrumentację strzału łuczników; zmierzyć 8 ziaren x 2 scenariusze na poziomie maksymalnym (speedMul 8); potem Evaluator -> Obrona -> FC.
DEPLOY/PUSH: NIE WYKONANO
