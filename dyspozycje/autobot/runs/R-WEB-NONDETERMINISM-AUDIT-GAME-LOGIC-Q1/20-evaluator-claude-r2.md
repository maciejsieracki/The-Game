STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: niezależna ocena kandydata r2 4307ed02f (baza 711f8bf5a) wg kryterium binarnego dispatchu r2 (a)-(e).
ZMIANY-COMMIT: git diff --name-only 711f8bf5a..4307ed02f = tylko dyspozycje/autobot/runs/R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1/10-operator-claude.md. Allowlista OK, zero zmian gra/ (git diff -- gra: 0 plików), brak osłabionych testów, brak zmian logiki gry. Commit niepodpisany lokalnie w sensie weryfikacji (brak allowedSignersFile w tym worktree; podpisu nie zmieniano).
TESTY: bramki tsc/logic/tech-tree/... NIE URUCHAMIANE przeze mnie: kod gry identyczny z 711f8bf5a (diff pusty), więc wynik bramek nie może się różnić od bazy; brak testu dowodowego do mutacji (nic nie dodano). Sprawdziłem ręcznie cytaty kodu z raportu: main.ts:44125-44155 (healStuck...), 43804-43811 (stuckMs>8000), 50056 i 50305 (wywołania), preBattle.ts:373-375 — zgodne ze stanem pliku.
BLOKADY: brak (INFRA: brak weryfikacji podpisu lokalnie, nieistotne dla werdyktu).
RUNDY: ocena r2/5
NASTĘPNY KROK: Final Control / orkiestrator; r3 z harnessem live (pomiar #4/#5, #18) albo decyzja o zamknięciu jako ryzyko A.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
1. Kryterium (a) niespełnione: brak liczb z >=6 przebiegów (ziarna 4242, 1337) dla zegara #4/#5. Raport sam pisze NIE ZMIERZONO. Dowód: sekcja 1 raportu "Częstość ... NIE ZMIERZONO".
2. Kryterium (c) niespełnione: brak tabeli #18 (Worker vs wątek główny, ziarna 123 i 42, 3x). Dowód: sekcja 3 "NIE ZMIERZONO"; raport zawiera tylko analizę kodu.
3. Uzasadnienie "nie ma harnessu" jest nietrafione: dispatch r2 pozwalał na "istniejące harnessy"; w gra/tools istnieje wiele harnessów live (np. ai-army-live-measure.cjs, ai-city-live-measure.cjs, _live-ready.cjs, ai-*-live-*.cjs). Operator nie wykonał próby użycia żadnego (poza npm ci), więc "NIE ZMIERZONO po próbie" nie zachodzi — próby nie było. Brakuje seed-world-probe.cjs (prawda), ale Worker vs wątek główny można było zbudować w nondet-*.cjs (w allowliście).
4. Kryterium (b) i bramki (d): brak naprawy i brak testu czerwony->zielony dla #4; bramki nieuruchomione (zasadne przy braku zmian kodu, ale kryterium wymaga ich zielonych po zmianie kodu — tej zmiany nie ma, więc cel nie osiągnięty).
5. Nieścisłość w rozumowaniu #4: raport twierdzi, że gałąź z zegarem jest osiągalna "praktycznie WYŁĄCZNIE" przy endTurnInProgress===true. Kod (44142) przy endTurnInProgress===false wywołuje flush, który może nie otworzyć ekranu (np. zablokowany warunkiem wewnątrz flushDeferredPreBattleSafely), a wtedy `if (isPreBattleOpen()) return;` nie zatrzymuje i zegar 8000 ms jest sprawdzany także przy !endTurnInProgress. Teza wymaga dowodu (nie zbadano wnętrza flushDeferredPreBattleSafely/flushDeferredAutoPreBattle pod kątem wszystkich wczesnych powrotów).
6. Propozycja naprawy (`if (endTurnInProgress) return;`) nie rozstrzyga #5 i zmienia też zachowanie w razie zablokowanego endTurnInProgress; sama przyznaje ryzyko, że kolejka zostanie niewyczyszczona — nieprzetestowana, więc nie nadaje się do przyjęcia bez harnessu.

Pozytywy: uczciwe oznaczenie NIE ZMIERZONO, brak zmian poza allowlistą, trafne cytaty kodu, sensowny mechanizm #4 (klasa A) i #5 (bezpiecznik), reklasyfikacja #11 na B uzasadniona.
