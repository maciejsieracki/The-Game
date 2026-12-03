# 20-evaluator-claude — R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2 (runda 1/5, Evaluator)

STATUS: FAIL (kandydat d003c0a93; zarzuty 1-4 wymagają poprawki raportu/harnessu; wniosek NIE_ODTWORZONO samego w sobie zgodny z moim pomiarem)
DOMAIN: GAME (diagnostyka na żywej grze)
TEMAT: R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2
GOAL: niezależna ocena kandydata d003c0a93 (baza 108246343613a9e4519b89226d21f4dd3304b286).
ZMIANY-COMMIT: tylko ten raport. Kandydat nie zmienia gra/src (allowlista OK).
DEPLOY-PUSH: NIE WYKONANO

## Allowlista i diff

`git diff --name-status 108246343..d003c0a93`: A 10-operator-claude.md, A live-results.json, A gra/tools/iron-commander-birth-live-measure.cjs. Brak zmian w gra/src, gra/data, civ-test-hooks.ts, WERSJE.md; brak osłabionych testów (żaden test nie zmieniony). `git diff --check` czysty.

## Bramki odtworzone SAM (worktree, checkout d003c0a93, npm ci --ignore-scripts)

- tsc --noEmit: 0 błędów (brak wyjścia, exit 0)
- logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6 pass 0 fail.
- Build: vite do /tmp/ev-iron-birth-dist OK (18,7 s). Chromium /opt/pw-browsers/chromium headless.
- Ponowny przebieg harnessu (a1,a2,b1,b2,d1,e1,g1,f1): 0 pageerror; wnioski jakościowe (zakup przyjęty, 2./3. generał rodzi się jako generał, 4. odrzucony, limit 3 alive+queued) POTWIERDZONE. Ustawienia: era 3, Praca 100 (maksimum jak Q1; trudność/koszty/rzeki NIE_ZMIERZONO, jak w raporcie).
- Mutacja własna (tymczasowa, cofnięta `git checkout src/main.ts`, bundle skasowany): `generalMaySpawnForOwner` zwraca `alive < 1 && ...` (symulacja rozjazdu limitu narodzin). Harness to WYKRYWA: a1 żywi 1 przez 6 tur zamiast 2; e1 żywi 1 zamiast 3. Test dowodowy jest czuły na stronę narodzin.

## Zarzuty

1. Wariant (a) „pełny stos 30” NIE testuje pełnego stosu, a raport tak go nazywa. Limit stosu to `BATTLE_MAX_PER_SIDE = MAX_PER_SIDE = 500` (gra/src/battle/battleScene.ts l. 742-744), bramka narodzin `recStackFree <= 0` (main.ts l. 45817-45824) nie została nigdy wywołana. Dowód: moja sonda (jednostki na heksie stolicy 48,31 przez `__frozenTestDebug.unitsAt`): 31 jednostek przed zakupem, 32 po narodzinach generała, narodziny wykonane. Tabela „a1/a2 stos 30 pełny”, „30/30 dodanych”, „rodzi się jako generał przy pełnym stosie” wprowadza w błąd; dispatch operował nieaktualnym limitem 30. Wymagana korekta raportu albo wariant z realnym zapełnieniem do 500 (lub NIE_ZMIERZONO dla bramki stosu).
2. Wariant (b) oblężenie: raport sam przyznaje, że b1 niewiarygodny (flaga zdejmowana po turze), ale tabela zapisuje wynik b1 jak pomiar. Moje powtórzenie: przy fladze oblężenia q=1 tylko w 1. turze, narodziny w 2. — brak dowodu, że oblężona stolica wstrzymuje narodziny dłużej niż 1 turę. Dispatch żądał wariantu (b); pozostaje NIE_ZMIERZONO (brak realnego oblegającego), wymaga scenariusza z wrogą jednostką.
3. Brak zrzutów ekranu: dispatch wymaga „Zrzuty OBEJRZANE”; raport przyznaje NIE_ZMIERZONO, harness nie zapisał żadnego PNG (opcja `--shot` z komentarza nagłówka NIE ISTNIEJE w kodzie harnessu: brak obsługi argv). Kryterium dispatchu (JSON + zrzuty) niespełnione w części zrzutów. Komentarz nagłówka obiecuje `--shot`, którego nie ma.
4. Niedeterminizm pomiaru niewidoczny w raporcie: między przebiegiem Operatora a moim a2 daje inne tury narodzin (Operator: gens=2 w t2; mój: w t2 „Konnica gotowa” logowana, ale gens=1, gens=2 dopiero w t3), a1 units 34/36 vs 35/36. Raport podaje tylko jeden przebieg jako deterministyczny „tura+1”. Wniosek jakościowy się utrzymuje, tabela tur narodzin jest nieodtwarzalna co do tury. Dodatkowo `live-results.json` jest nadpisywany/mergowany z poprzedniego pliku (harness czyta istniejący plik), więc przebiegi się mieszają.
5. Pętla tur w harnessie urywa się przy braku postępu tury (np. blokada „Konnica — osobno, wróciła na (48,31), ruch zwrócony”): a1/a2/d1/e1/g1 przy powtórzeniu kończą po 3-4 turach, nie 6; raport mówi o 6 turach. Skutek: obserwacja po narodzinach krótsza niż deklarowana; dla wniosku o narodzinach wystarczające, ale deklaracja liczby tur nieścisła. Sama blokada końca tury po narodzinach jednostki w stolicy to obserwacja (możliwy defekt UX), niezbadana przez Operatora.
6. Wariant (c) rozstrzygnięty tylko z kodu (`attemptGeneralPurchase` wyłącznie stolica) — zgodne z dispatchem dopuszczalne (NIE_ZMIERZONO uczciwie oznaczone); brak zarzutu, odnotowane.
7. Pole `toast` w wynikach zakupu bywa bannerem „PLAYTEST MAPA…”, nie komunikatem zakupu; dowód odmowy opiera się tylko na `accepted`/`btnDisabled`. Drobne (nit), nie wpływa na wniosek.

## Ocena celu

Wniosek „NIE_ODTWORZONO: zamówiony 2./3. generał w Żelazie rodzi się jako generał” jest potwierdzony moim niezależnym pomiarem (limit 3 alive+queued; narodziny kolejka->generał; wczytanie zachowuje kolejkę; zabity generał nie blokuje). Niespełnione: kryterium zrzutów, uczciwość wariantów a i b (zarzuty 1-2), opis tur (4-5). Zalecenie: runda 2 Operatora korygująca raport (zarzuty 1-5) i, jeśli ma domknąć (a)/(b), dodająca scenariusz 500-stosu i realnego oblegającego oraz `--shot` z obejrzanymi zrzutami.

## UWAGI-DLA-ORKIESTRATORA

- Dispatch wspominał limit stosu 30; w kodzie to 500 (stale założenie dispatchu).
- Narodziny generała w stolicy blokują koniec tury toastem „Konnica — osobno, wróciła na (48,31), ruch zwrócony” (potencjalny UX do osobnej obserwacji).
- Hak `__frozenTestDebug.unitsAt` wystarcza do liczenia stosu na heksie bez zmian w civ-test-hooks.

NASTĘPNY KROK: Obrona Operatora (zarzuty 1-5) / Final Control.
