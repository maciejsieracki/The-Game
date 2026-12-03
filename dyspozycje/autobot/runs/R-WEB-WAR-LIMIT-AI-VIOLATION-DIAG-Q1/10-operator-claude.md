STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1
GOAL: Odtworzyc na bazie origin/main 108246343 (FALA 952) naruszenie limitu wojen AI z pomiaru R-WEB-MEASURE-LIMITS-FLEE-FORTRING-Q1 (AI 28, tury 60-67, dwie wojny naturalne) i ustalic: blad gry / dozwolony wyjatek / NIE_ODTWORZONO.

ZMIANY/COMMIT: Tylko dane diagnostyczne w dyspozycje/autobot/runs/R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1/ (evidence/ + ten raport). Zero zmian w gra/src i gra/data. Bundle vite zbudowany poza repo (/tmp/wf-wl-diag/dist). SHA commita: czubek brancha (podany w polu sha).

TESTY (surowe wyniki; runner diplomacy-harder-measure-run.cjs, Chromium headless, --all-flags 1, --turns 67):
- seed 4242: 66 wierszy (tury 2-67). limits-measure: maxWojnEpokiAI=1, maxWojnNaturalnychAI=1, naruszeniaWojenAI=0, turyNaruszenWojen=[], maxSojuszyAI=2, naruszeniaSojuszyAI=0, rozbieznosciStatusPokoj=0.
- seed 7: 66 wierszy (tury 2-67), kilka segmentow (wznowienia). limits-measure: maxWojnEpokiAI=0, maxWojnNaturalnychAI=1, naruszeniaWojenAI=0, turyNaruszenWojen=[], maxSojuszyAI=2, naruszeniaSojuszyAI=0.
- Flagi (summary): limitWojen=true, sojuszTor=true, harder=true.
- Dane: evidence/seed4242-all1.jsonl.gz, evidence/seed7-all1.jsonl.gz, evidence/analiza-seed4242-all1.json, evidence/analiza-seed7-all1.json, *.summary.json, evidence/SHA256-nieskompresowane.txt (seed 4242: 85391f410c86b46cddc32969e4efc91f97345899f448d5640ba833dabece8eeb; seed 7: 1e0b2597c55b63017f32f83faddf5d0d10441964f471f18f9fbb0c93a8f80bab).

TABELA WOJEN AI (naruszenie limitu 1 epoki + 1 naturalna per cywilizacja):
- Tury naruszenia: NIE_ODTWORZONO w 2 przebiegach (seed 4242, seed 7) na obecnej bazie. Wojna AI 28 z poprzedniego pomiaru (1<->28 i 22<->28 w t60) nie wystapila. W biegu 4242 na tej bazie wojny naturalne AI w t60-67 to m.in. 1-7, 13-34, 4-31, 19-34 (po jednej na AI).
- Liczba przebiegow: 2 (seed 4242, seed 7). Wymagane min. 4242 i 7 spelnione.
- Uwaga: poprzedni pomiar byl na innej bazie (35f601ae / 8415aae57). Nie wiadomo, czy naruszenie zostalo naprawione, czy jest niedeterministyczne.
- Zrodlo deklaracji pary 22<->28 z poprzedniego pomiaru: NIE_USTALONE (nie odtworzono). Kandydat z poprzedniej analizy (przejecie miasta buntowniczego, ownerDeclareWarOn z force=true, gra/src/main.ts ok. linii 14386) pozostaje ZALOZENIEM, niepotwierdzonym.

(a2) LIMIT WOJEN Z GRACZEM:
- seed 4242: wojny naturalne gracza (owner 0, autopilot) z AI 22, 25, 37 jednoczesnie (maxWojnNaturalnychGracz=3). Kazda z tych AI ma tylko jedna wojne z graczem, wiec limit po stronie AI nie jest naruszony. Limit po stronie gracza nie jest egzekwowany wg komentarza diplomacy-war-limit.ts (gracz jako DEKLARUJACY nie jest ograniczany; egzekwuje wywolujacy w main.ts). Nie ustalono, kto deklarowal te wojny (wiersze nie zawieraja deklaranta). Ocena: ZAMIERZONY WYJATEK wg komentarza kodu, do potwierdzenia; NIE_ZMIERZONO, czy UI/wiki to opisuje.
- seed 7: gracz max 1 wojna naturalna.

KLASYFIKACJA: NIE_ODTWORZONO (AI, 2 przebiegi, obecna baza). Zadnego bledu gry nie potwierdzono.

BLOKADY:
- Maksymalne ustawienia (Trudny, dyplomacja trudna, barbarzyncy Trudny, koszty jednostek x4, civTypesCount=14) NIE zastosowane: runner nie ma flag tych ustawien poza --diplo-level i --harder; nie wprowadzono hakow formularza. NIE_ZMIERZONO na poziomie maksymalnym; pomiar na domyslnych ustawieniach runnera.
- Seed 7 wymagal wielu wznowien: wznowienie ze slotu (tura 48-60) konczylo sie bledem Chromium "Target page, context or browser has been closed" (znany problem SIGSEGV, #90). Dojscie do tury 67 po kilku probach.
- Minimalna sciezka deklaracji (instrumentacja zdarzen wojny) NIE wykonana: brak hakow w grze, a zmiany gra/src sa zakazane.
- Seedy inne niz 4242 i 7, dluzsze biegi: NIE_ZMIERZONO.

NASTEPNY KROK: Orkiestrator decyduje: (1) potwierdzic, czy para 22<->28 wystepuje na biegu z poprzedniej bazy (35f601ae) lub na serii seedow na obecnej bazie; (2) jesli tak, osobny temat z hakiem logujacym deklaracje wojen (ownerDeclareWarOn, zdarzenia przejecia miasta) w gra/tools/war-limit-diag-*.cjs; (3) wlasciciel: czy gracz jako deklarujacy moze miec wiele wojen naturalnych (obecny komentarz kodu mowi tak).

UWAGI-DLA-ORKIESTRATORA: Wznowienia Chromium ze slotu (SIGSEGV, #90) nadal blokuja dlugie biegi; kandydat na osobny temat harnessu. node_modules w gra/ zainstalowane (npm ci --ignore-scripts) i do usuniecia po integracji.
DEPLOY/PUSH: NIE WYKONANO
