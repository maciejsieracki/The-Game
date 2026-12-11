# 20-evaluator-claude — R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PRODUCTION-Q1 (runda 1/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PRODUCTION-Q1
GOAL: jeziora śródlądowe na końcu generowania jako kod produkcyjny, z wiarygodnym dowodem testowym i pomiarem wpływu w grze.
ZMIANY-COMMIT: oceniony kandydat 6c06f56c9 (baza 1a571aee1). Allowlista OK: lakes-end.ts, generator.ts (hook + import hexKey), map-lakes-end-test.cjs, runs/<ID>/** (raport, pomiary/*). Brak zmian poza zakresem; logika rzek nietknięta (hook po rzekach).
TESTY (własne odtworzenie na 6c06f56c9): tsc --noEmit 0 błędów; map-lakes-end 14/0; river-sea-buffer 9/0; freshwater-access 37/0; logic 213/213; combat 6/6; research 33/33; map-gen-hash-identity FAIL (17) — zgodne z raportem Operatora (nowy teren jezior; nie odświeżono wzorców). Nie uruchomiono (poza zakresem czasu Evaluatora): map-gen-regression (~45 min), world-density, dry-patch-perf, tech-tree, unit-replace, vite build.
MUTACJE własne na lakes-end.ts (test: map-lakes-end-test.cjs):
- M4 niedeterministyczny PRNG (Math.random): WYKRYTA (12/2).
- M1 LAKES_END_MIN_SEA_DIST 2→1: PRZEŻYŁA (14/0).
- M2 usunięcie bufora rzek (nearRiver): PRZEŻYŁA (14/0).
- M3 usunięcie warunku nakladka===Brak: PRZEŻYŁA (14/0).

ZARZUTY:
1. Test nie dowodzi buforu rzek: w teście jednostkowym `riverKeys = new Set()` (pusty), a „nearRiver" liczy `|q-10|<=2` bez żadnej rzeki w mapie syntetycznej — asercja pusta. W integracji sprawdzane jest tylko, że heks jeziora nie ma rzeki, nie ≥2 heksy od rzeki głównej (wymóg dispatchu pkt 2). Dowód: mutacja M2 przeżyła.
2. Test nie dowodzi buforu od morza: asercja „nie sąsiaduje z morzem" daje ≥1; zmiana progu 2→1 (M1) przeżyła. Wymóg „≥2 heksy od morza" niesprawdzony.
3. Test nie dowodzi, że jezioro nie kasuje lasu/złóż: sprawdzany jest jeden heks lasu (30,30) wybrany ad hoc; usunięcie warunku nakladka===Brak (M3) przeżyło. Odchylenie od prototypu (ochrona zasobów) nie jest chronione testem.
4. Brak w teście wymaganej dispatchem asercji „rzeki bez zmian względem bazy (liczby)" — jest tylko w pomiarach pomocniczych (measure.cjs), nie w teście; regresja w rzekach nie zostanie złapana.
5. Krok 4 dispatchu niewykonany: raport Operatora zostawia „NIE ZWERYFIKOWANO/NIE ZMIERZONO" dla portów, łodzi rybackich, statków, widoczności i AI osadnictwa, mimo zakazu odkładania zakresu. W kodzie nie znalazłem żadnego rozróżnienia jeziora od morza poza freshwater.ts (grep getLakeHexSet) — oznacza to, że reguły portów/zaokrętowania traktują jezioro jak morze; konsekwencji nie zmierzono żadnym testem (AI/city founding).
6. Bramki z dispatchu niewykonane: map-gen-regression, world-density-test, map-gen-dry-patch-perf-test, tech-tree-test, unit-replace-test, vite build --outDir poza repo (Operator: NIE ZMIERZONO). Bez nich nie ma dowodu braku regresji generatora.
7. Pomiar: tożsamość pozycyjna rzek niezmierzona (porównano tylko liczności); czas mierzony pod obciążeniem (dwa procesy równolegle), więc wniosek o koszcie czasu bezwartościowy — dispatch wymagał pomiaru czasu generowania.
8. Hash-identity FAIL (17) wymaga decyzji o odświeżeniu wzorców; dopóki niezatwierdzone, kandydat psuje bramkę referencyjną. (Operator słusznie nie osłabiał testu — to uwaga procesowa, nie wina kodu.)

UWAGI: kod modułu jest poprawny typowo, deterministyczny (M4 wykryta), bez process.env. Operator zgłasza DECISION_REQUIRED (statki/zaokrętowanie na jeziorze; wzorce hashów) — słuszne, do orkiestratora/właściciela wg ZASAD ABC.
BLOKADY: decyzje z zarzutu 5 i 8.
RUNDY: 1/5 (ocena Evaluatora, bez werdyktu końcowego).
NASTĘPNY KROK: runda 2 Operatora: wzmocnić test (bufory morza/rzek/zasoby z realną rzeką w mapie, rzeki bez zmian), dokończyć krok 4 i bramki.
DEPLOY-PUSH: NIE WYKONANO
