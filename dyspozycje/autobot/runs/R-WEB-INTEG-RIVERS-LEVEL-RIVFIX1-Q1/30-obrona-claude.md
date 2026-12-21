STATUS: BLOCK
DOMAIN: GAME (test-only; bez zmian kodu gry)
TEMAT: R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1
GOAL: obrona r2 wobec raportu Evaluatora f5f268ef1 (FAIL, 3 zarzuty dotyczące testu sierot i pinów).
ZMIANY/COMMIT: baza 6d430f32b (kandydat r2). Zmieniono tylko gra/tools/river-orphan-flags-test.cjs (nagłówek: poprawne nazwy trzech wywołań clearUnreachedRiverFlags; opis wyniku mutacji) oraz runs/.../mutation-proof.md (poprawna nazwa funkcji: enforceRiverTreeParentRatio). Kod gry (gra/src) bez zmian. Szczegóły w commicie obrony (SHA w polu sha).

ODPOWIEDZI NA ZARZUTY:
1. (mutacja sieroty nie czerwienieje) PRZYJMUJĘ. Dowód: runs/.../mutation-proof.md (sweep 18 konfiguracji po wyłączeniu wszystkich 3 wywołań: sieroty=0) oraz zarzut Evaluatora (11 pass / 0 fail po mutacji). Dowodów dwóch niezależnych przebiegów nie da się podważyć. Nie znaleziono konfiguracji, w której clearUnreachedRiverFlags zmienia stan końcowy przez publiczne generateMap (drugi mechanizm clearStrayWaterRiverMarks zdejmuje te same znaczniki). Test NIE spełnia kryterium „czerwony po mutacji”. Zmiana testu na czerwony wymagałaby albo eksportu funkcji z gen-helpers.ts (zakaz zmian kodu w tej rundzie), albo mutacji dwóch funkcji naraz (poza dispatchem). NIE ROZSTRZYGAM tego sam: decyzja orkiestratora (zostawić test jako strażnika niezmiennika z jawnym opisem, czy wyciąć kryterium mutacji z dispatchu).
2. (czas 828 s zamiast < 120 s) PRZYJMUJĘ. Nie poprawiono: 10 pełnych generowań map 168×120 to ok. 80 s każde; skrócenie bez zmiany zestawu przypadków nie jest możliwe, a zmniejszenie zestawu osłabiłoby test. Kryterium < 120 s NIESPEŁNIONE; decyzja orkiestratora (akceptacja ~14 min lub zmniejszenie zestawu).
3. (nazwy/liczba wywołań) PRZYJMUJĘ i POPRAWIONO. W kodzie są 3 wywołania (nie 2, jak w dispatchu): ensureRiverOutlets (gen-helpers.ts:9158), finalizeRiverArraysInPlace (:9179), enforceRiverTreeParentRatio (:13681). Nagłówek testu i mutation-proof.md podawały błędną nazwę („końcówka generateRivers/generateRiverTree”); poprawiono. Opis „test dowodzi zerowych sierot” usunięto: jest to strażnik stanu końcowego (patrz zarzut 1).

BRAMKI r3: nie uruchamiano ponownie (zmiana wyłącznie komentarza nagłówka testu; kod wykonywalny bez zmian). Ostatnie wyniki bramek z raportów r2 (zmierzone przez Operatora i Evaluatora, NIE ZMIERZONO w tej rundzie):
- river-orphan-flags-test: 11/0 PASS także po mutacji (mutation-proof.md), czas ok. 828 s.
- map-lakes-end-test: 25/0 po odświeżeniu pinów (pin-refresh-proof.md).
- tsc --noEmit: 13× TS7006 w newGameFlow.ts (znana czerwień na main).
Pozostałe bramki (hash-identity 20/20, level-density 231/0) zmierzone przez Evaluatora w f5f268ef1; nie powtarzano.

BLOKADY: zarzut 1 (kryterium mutacji niespełnialne bez decyzji orkiestratora), zarzut 2 (czas 828 s > 120 s). Oba wymagają decyzji orkiestratora; nie są błędem kodu.
RUNDY: 3/5 (obrona w r2; zarzut 3 naprawiony w tej rundzie)
NASTĘPNY KROK: orkiestrator decyduje o zarzutach 1 i 2 (akceptacja testu jako strażnika vs. zmiana kryterium/zakresu); po decyzji ewentualny re-merge i ponowny Evaluator.
DEPLOY/PUSH: NIE WYKONANO
