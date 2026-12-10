STATUS: PASS-WITH-NOTES
DOMAIN: GAME (zmiana tylko testu)
TEMAT: R-WEB-TEST-BATTLE-DEFEAT-SURVIVOR-SEED1-ASSERTION-UPDATE-Q1
GOAL: test battle-defeat-survivor-retreat jest zielony na d12fdc95e i nadal wykrywa regresje (mutacja)
ZMIANY/COMMIT: kandydat efa1e235f81d1f2a32510dcd1252fd79c7b2eb1e; merge-base --is-ancestor d12fdc95e -> TAK. git diff --stat: 3 pliki, +74/-3 (gra/tools/battle-defeat-survivor-retreat-browser-test.cjs +13/-3; runs/<ID>/10-operator-claude.md; runs/<ID>/30-obrona-claude.md). Zero zmian w gra/src. Mieści się w allowliście.

TESTY (własne, surowe, na efa1e235f):
- npx tsc --noEmit: 1 błąd, znany przedistniejący src/ui/eventViewport.ts(38,24) TS2488 (zgodnie z dispatchem, bez naprawy).
- battle-defeat-survivor-retreat-browser-test.cjs (CHROMIUM_PATH=/usr/bin/google-chrome): BROWSER PASS, 14 przypadków, 0 błędów/timeoutów; ziarno 1: loserSurvivorsExported 0, loserOnMap 0, deadStillOnMap 0; DIAG 4/10 bitew z ocalałym przegranego.
- Mutacja (zakomentowane applyManualSurvivors, post-battle-map.ts:648, przywrócone przez cp, git status czysty): BROWSER FAIL 12, w tym ziarno 1 (zeroSurvOk) oraz ziarna 2..10, siege, instant. Asercja nadal wykrywa regresję.
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6 (wszystkie zgodne z wartościami referencyjnymi z R-PROC-AUTOBOT §6).
- Poziom maksymalny: test używa składu 28v28 (maks. w teście), ziarna 1..10; brak suwaków do ustawienia.

OCENA ZARZUTÓW:
1. Nieaktualne komentarze: ODDANE/naprawione w efa1e235f; nagłówek spójny z nową asercją.
2. Krucha asercja ===0: ODDANE/naprawione; zeroSurvOk = spójność (loserOnMap===exported, brak martwych na mapie, odległości odwrotu=2). Zero ocalałych przechodzi, ocalały też, zombie na mapie czerwieni (potwierdzone mutacją). Uwaga: asercja ziarna 1 jest przez to identyczna z survAgg (mniej restrykcyjna niż propozycja DIAGSURV, ale uzasadniona i nie osłabia innych ziaren).
3. Mutacja w post-battle-map.ts zamiast battleScene.ts: informacyjne, poprawne (tam leży logika).

BLOKADY: brak
RUNDY: 2/5 (FC)
NASTĘPNY KROK: integracja orkiestratora efa1e235f do main (test-only, bez deployu gry)
UWAGI-DLA-ORKIESTRATORA: PASS-WITH-NOTES tylko z powodu uwagi o łagodniejszej asercji ziarna 1 (równoważnej survAgg); przy integracji kopiować tylko plik testu, nie runs/ operatora.
DEPLOY/PUSH: NIE WYKONANO
