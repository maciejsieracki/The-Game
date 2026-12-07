STATUS: BLOCK
DOMAIN: GAME (logika bitwy: zwarcie/zblokowanie, wyjątek rzymski, jednostki dystansowe)
TEMAT: R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1
GOAL: model zblokowania w gra/src/battle/battleScene.ts wg USTALEN-WLASCICIELA Z1–Z5, D1–D4 (zwarcie wzajemne do śmierci/rozbicia, brak odskoku po ciosie poza wyjątkiem rzymskim Hastati/Evocati/Triari, jednostki dystansowe strzelają do ataku wręcz, po ataku wręcz walczą wręcz bez pocisków, zatrzask zwarcia także dla składów z samymi jednostkami z zasięgiem).
ZMIANY/COMMIT: kandydat kodu 3afdb2413 (WIP, na bazie f3239c6ea; tylko gra/src/battle/battleScene.ts, +~90/−5). Raport: ceb0b86f6 (pierwsza wersja z błędnym STATUS: INFRA — podpis commitów DZIAŁA, błąd był mój; ten plik koryguje status).
  Zaimplementowane (tsc --noEmit: zielony):
  - Z1/Z2: pole RuntimeBattleUnit.engagedWith; cios WRECZ wiąże atakującego i broniącego (_engageMelee); strzał nie wiąże. Związana jednostka w _activateUnit (_engagedLockStep, przed trybem ręcznym i AUTO) nie rusza się, nie strzela, bije wiążącego w zasięgu 1 raz na turę; wiążący poza zasięgiem zrywa wiązanie. Rozbicie/śmierć wiążącego = brak żywych wiążących = wiązanie nieaktywne.
  - Z3: wyjątek rzymski po NAZWIE (isRomanManipleExempt: hastati/evocati/triari, normName). Jednostka spoza wyjątku po ciosie WRECZ stoi (_continueAfterStrike: wczesny return przy struckMelee && !exempt). Wyjątek zachowuje regułę zmiany kąta. Przyjęte założenie: jednostka wyjątkowa nigdy nie dostaje engagedWith (nie jest wiązana), ale wiąże przeciwnika, który dostał od niej cios WRECZ.
  - Strzelcy po strzale (struckMelee=false): stara ścieżka _continueAfterStrike bez zmian (pierwsza wersja zmieniała też ten przypadek i złamała test (a) strzelców — naprawione).
  - D2: jednostka dystansowa z żywym wiążącym nie strzela, bije wręcz bez zużycia pocisków (_doAttack: shoots = canShoot && brak wiążących).
  - Zatrzask (d): _meleeContactNow liczy jednostkę z rangedBase, gdy nie ma pocisków albo jest związana (wcześniej filtr !rangedBase wykluczał ją zawsze).
NIE ZROBIONE (pozostaje w zakresie tematu):
  - D1: strzelanie z pola przylegającego. Kite (_kiteStep, _rangedAction) nadal cofa jednostkę od sąsiada zamiast strzelać z sąsiedztwa; nie zmieniano (wymaga osobnej decyzji w _rangedAction).
  - Testy: NIE napisano nowych testów czerwony→zielony (gra/tools/battle-engagement-lock-*-test.cjs). Brak mutacji markerów ONE_STRIKE/FULLMOVE_LATCH/nowych.
  - Dostosowanie testów zależnych od starej reguły po ciosie (battle-after-strike-test.cjs): nie wykonano (patrz TESTY).
  - Pomiary przed/po (AUTO, maks. ustawienia): NIE ZMIERZONO.
  - Harnessy pełnego zestawu battle-* (baza vs kandydat): NIE ZMIERZONO.
  - Ruch wiążącego po wyjściu wyjątku rzymskiego ze zwarcia: zachowanie przyjęte jako "zerwanie wiązania", nie testowane.
TESTY:
  - tsc --noEmit (gra/, kandydat 3afdb2413): zielony (exit 0).
  - gra/tools/battle-full-move-strike-test.cjs, BFM_PART=code, BFM_SEEDS=1 (kandydat 3afdb2413): 5/5 pass (po poprawce struckMelee). Baza tego testu nie była uruchamiana w tej rundzie.
  - gra/tools/battle-after-strike-test.cjs (kandydat): FAIL 1 — rzym_grecja/seed2, check "brak poprawy kata (front -> front) po 1 krokach": strzelec (ranged:true, struckAlive:true, round 8, moveLeft 3) zrobił jeden krok bez poprawy kata i zatrzymał się. Baza (f3239c6ea, ten sam test): exit 0, wszystkie checki zielone. Przyczyna NIE ZBADANA: prawdopodobnie efekt dynamiczny (inne jednostki stoją w zwarciu, zmieniona zajętość pól i replan w stepOn), a nie bezpośrednio zmieniona ścieżka strzelca. Do zbadania w R2; testu NIE osłabiać.
  - Pozostałe bramki (logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, unit-power-test): NIE WYKONANO w tej rundzie.
BLOKADY:
  1. Regresja testu battle-after-strike-test (seed2 rzym_grecja) — wymaga analizy przed zieloną bramką.
  2. Brak testów czerwony→zielony dla nowego zachowania (wymagane dispatchem).
  3. Brak pomiarów i pozostałych bramek.
  4. Brak DODATKU-claude.md w gałęziach zdalnych (00-dispatch-DODATEK-claude.md nie istnieje w origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 ani w origin/main); przyjęto zakres = 00-dispatch.md.
RUNDY: 1/5. Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: nie (techniczne — do zrobienia w R2).
NASTĘPNY KROK: R2 Operatora na tym samym ID: (a) zbadać regresję strzelca w battle-after-strike-test seed2 (np. porównać trasę stepOn z bazą na tym samym ziarnie); (b) dopisać testy czerwony→zielony (zwarcie dwóch jednostek do śmierci, brak odskoku nie-wyjątku, wyjątek rzymski odskakuje, Wojownik tyrreński nie, trzeci wróg dołącza, strzelec strzela do przylegającego bez zwarcia, po ciosie WRECZ nie strzela i nie zużywa pocisków, skład tylko z zasięgiem zapala zatrzask); (c) D1 jako osobny krok po decyzji; (d) pomiary AUTO przy maksymalnych ustawieniach.
DEPLOY/PUSH: NIE WYKONANO
