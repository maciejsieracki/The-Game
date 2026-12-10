# R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 — obrona Operatora r2

STATUS: PASS-WITH-NOTES (K2 bisect wykonany i rozstrzygnięty do poziomu commita; K3 tylko częściowo, rozbieżność z pomiarem r1 nieusunięta; K4 bez pełnej analizy mechanizmu zgonów)
DOMAIN: GAME (diagnoza; zero zmian gry i zero zmian testu w repo)
TEMAT: R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1
GOAL: rozstrzygnąć, czy czerwień testu survivor-retreat (ziarno 1, pole/skip) na B7 to (a) zamierzony skutek zmiany zasad, czy (b) regresja/błąd.
ZMIANY/COMMIT: tylko ten plik raportu (allowlista runs/R-WEB-DIAG-.../**). Kod gry i test NIETKNIĘTE. Pliki tymczasowe poza repo: /home/user/vb-r2-base, /home/user/vb-r2-b7 (do usunięcia po raporcie); logi w scratchpad/r2.
BAZA: kandydat 21fbce0da (gra/ identyczne z ebfb05805 = B7); 886a4736a = origin/main (baza).

## Metoda

- Ten sam harness co w r1 (`battle-defeat-survivor-retreat-browser-test.cjs`), wycięty do przypadku `field/skip` (ziarno wg listy), Chromium `/usr/bin/google-chrome`, swiftshader, `E2E_MAX_MS=540000`. Każda kopia gra/ z `git archive <sha> gra` poza repo, `node_modules` z dowiązania do istniejącej kopii (`/home/user/vb-lakes-base/gra/node_modules`, bez zmian).
- Dla każdej wersji wynik z surowego wyjścia: `loserSurvivorsExported`, `loserDead`, `loserRetreatDistances`, `BROWSER PASS/FAIL`, `timedOut`, `errors`.

## K1 — odtworzenie (potwierdzone)

| Wersja | Ziarno | Wynik | Ocaleli przegranego (wyeksportowani) | Poległych | Odległości |
|---|---|---|---|---|---|
| 886a4736a (origin/main) | 1 | BROWSER PASS | 5 | 23 | [2,2,2,2,2] |
| ebfb05805 (B7) | 1 | BROWSER FAIL | 0 | 28 | [] |
| 21fbce0da (kandydat) | 1 | nie uruchamiano osobno: gra/ identyczne z ebfb05805 (`git diff --stat` pusty) | — | — | — |

Dwa uruchomienia B7 ziarno 1 (r1 i r2) dały ten sam wynik. Zieleń bazy na ziarnie 1 — w r1 NIEPOTWIERDZONA — jest teraz POTWIERDZONA (PASS, 5 ocalałych).

## K2 — bisect (wykonany)

**Pierwszy-rodzic (merge'e na main, 8 kroków z dispatchu):** wszystkie czerwone, począwszy od pierwszego: 50ef833e5 (łańcuch B2) → FAIL 0. Czyli zmiana, która czerwieni test, leży w łańcuchu drugiego rodzica 83efa86d3.

**Łańcuch drugiego rodzica (45 commitów nie-merge z 886a4736a..83efa86d3, kolejność chronologiczna, każdy commit testowany osobno, ziarno 1):**

| # | Commit | Temat (skrót) | Wynik | Ocaleli |
|---|---|---|---|---|
| 1–2 | 16a640023, efaa9bec4 | FALA967: reguła po ciosie + PURSUIT_REPLAN; raport | FAIL | 1 (odległość [2]) |
| 3–4 | f3239c6ea, ceb0b86f6 | obrona/raport | PASS | 1 |
| 5–12 | 3afdb2413 … 17743c20e | B2 BATLOCK (zwarcie = związanie), testy, raporty | PASS | 5 |
| 13 | 1052e6551 | B1b JAVPOW (dane siły rzutu) | PASS | 3 |
| **14** | **18519ecfa** | **B3 salwa hybryd w zwarciu (Q83=A)** | **FAIL** | **0** |
| 15–16 | eac93ff7c, a02c5970 | raport / obrona (bez zmian kodu) | FAIL | 0 |
| 17 | 424f2380 | r2: zasięg hybryd 1, metryka salwy | PASS | 2 |
| 18–32 | e35a2b8a … 354b5844 | testy, raporty r3–r5 (bez zmian kodu lub testy) | PASS | 2 |
| **33** | **f43983d24** | **B2b K3/K4: konnica zwarciowa poza zwarciem (Q108=B)** | **FAIL** | **0** |
| 34–45 | 7855b19b … 83efa86d3 | B2b/B4/B2c (raporty, siege, rydwany) | FAIL | 0 |

Wnioski z K2:
- Pierwsze przejście PASS→FAIL na łańcuchu: **18519ecfa (B3, Q83=A)**. Commit B2 (BATLOCK) jest zielony (PASS, 5 ocalałych jak baza).
- Wynik nie jest monotoniczny: 424f2380 przywraca 2 ocalałych, a f43983d24 (B2b) znowu zeruje. Dwa commity projektowe zmieniają wynik na ziarnie 1, nie jeden.
- Kod B3 (18519ecfa, battleScene.ts): `canShoot` = false dla hybryd (Hastati, Evocati, Wojownik germański, Thorakites, Gaesatae, Drużynnik); hybryda rzuca salwę dopiero w zwarciu. Czyli hybrydy nie ostrzeliwują wroga z dystansu — zmiana zamierzona przez Q83=A, nie efekt uboczny.
- Test (linie 14–19 komentarza) podaje, że asercja „ziarno 1 → ≥1 ocalały” powstała po integracji PURSUIT_REPLAN (FALA 967), czyli PRZED B3. Asercja opisuje zachowanie sprzed Q83=A.

## K3 — skala (częściowo; rozbieżność nierozstrzygnięta)

Zmierzone w tym samym harnessie, field/skip, ziarna 1..10 (ta sama lista co w r1):

| Wersja | Ziarna z ocalałym przegranego | Ocaleli na ziarno | Uwagi |
|---|---|---|---|
| 886a4736a (baza) | 10/10 | 5 na każdym ziarnie (wyniki identyczne) | BROWSER PASS |
| ebfb05805 (B7) | 0/10 | 0 na każdym ziarnie | BROWSER FAIL; powtórzone dla ziaren 2 i 6: ponownie 0 |

**Rozbieżność z r1:** operator r1 podał dla B7 na ziarnach 1..10: 4/10 z ocalałym (ziarna 2, 3, 6, 7 z 3–5 ocalałymi). W tym pomiarze r2 na tym samym commicie i tym samym harnessie wyniki na ziarnach 2 i 6 wyszły 0 (dwa niezależne przebiegi). Nie wiem, co różni oba pomiary (możliwy wpływ obciążenia/czasu na wynik, inna wersja pliku testu, inny stan kopii). Nie rozstrzygam tego. Wiem tylko, że w obecnym harnessie wyniki nie zmieniają się z ziarnem: baza daje 5 na każdym ziarnie, B7 daje 0 na każdym ziarnie.

Konsekwencja dla pytania „zwykle ginie”: jeśli pomiar r2 jest prawdziwy, to na B7 **0 z 10** bitew daje ocalałych (baza: 10 z 10), a nie 6 z 10 jak zakładał r1. To byłaby zmiana skali, nie tylko jednego ziarna — i wtedy wniosek o „zwykle” wymaga decyzji właściciela (patrz K5).

NIE ZMIERZONO: tryb siege=true, tryb AUTO, tryb instant/cap na kandydatach po B2–B4; powód wyniku ziaren (czy ziarno wpływa na wynik: na bazie wszystkie ziarna dają identyczny wynik, więc harness może nie przenosić ziarna do rozgrywki — NIE ZBADANO).

## K4 — analiza kodu (częściowa)

- `_pursuitPending` (battleScene.ts ok. l. 11250–11272) i `_resolveRemainingRouted` (ok. l. 11279–11295): `_resolveRemainingRouted` iteruje WYŁĄCZNIE `_routedOnField(roster)` (uciekinierzy, `routed && !dead`). Rozstrzygnięcie „dogoniony i zniszczony” dotyczy więc tylko jednostek już rozbitych. Ścieżka pościgu NIE zabija jednostek nierozbitych. Wariant (b) z dispatchu w tej ścieżce odrzucony z dowodem (kod).
- Pozostaje nierozstrzygnięte, czy 28 zgonów przegranej na ziarnie 1 to zgony w zwarciu przed rozbiciem (losers nigdy nie zalamują morale), czy rozbicie z późniejszym zabiciem. Log bitwy nie jest eksportowany przez harness; NIE ZMIERZONO (wymaga instrumentacji logu w kopii, poza zakresem tej rundy).
- Relacja do Q107=A („rozbita jednostka w zwarciu zwykle ginie”): Q107 dotyczy jednostek rozbitych. Tu skala zgonów przy zerze ucieczek może oznaczać, że przegrana nie rozbija się wcale (morale nie spada do progu) — wtedy problem leży poza Q107 (w B2/B3: jednostki związane nie uciekają). To NIE jest rozstrzygnięte.

## K5 — wniosek (w języku skutku dla gracza)

Co zmieniło się w grze (zmierzone na ziarnie 1, bitwa 28 na 28, pole, bez oblężenia):
- Przed B3 (baza, ziarno 1): z 28 przegranych 5 wraca na swoją mapę jako ocaleli (zmierzone na jednym ziarnie).
- Po B3 (+ B2b): przegrana armia nie wycofuje ani jednej jednostki; wszyscy 28 giną na polu. Efekt jest zgodny z zapisem Q83=A (hybrydy idą do zwarcia i walczą wręcz, nie strzelają z dystansu), ale skutek dla gracza jest ostrzejszy niż „zwykle ginie”, jeśli powtarza się na większości bitew (patrz K3: rozbieżność).

Rekomendacja (zmieniona względem r1):
- Nie osłabiać asercji w teście (wycofuję rekomendację r1 — przedwczesne).
- Stan: czerwień ma przyczynę w zamierzonej regule (B3, Q83=A), a asertywna wartość „ziarno 1 → ≥1 ocalały” jest sprzed tej reguły. Samo to nie rozstrzyga, czy skala 0/10 jest zamierzona.
- Otwarte pytanie wymagające decyzji właściciela (nie orkiestratora, bo dotyczy gry): czy po Q83=A przegrana armia ma nadal wycofywać część jednostek w polu, czy zginąć w całości. Wariant A: akceptować 0 ocalałych jako nowy standard (test do przepisania na nową asercję). Wariant B: przywrócić część ucieczek (temat naprawczy, gdzie w kodzie: ścieżka rozbicia przed zwarciem / morale). Opcje do zapisania w ABC przez orkiestratora po potwierdzeniu skali (K3).
- Przed jakąkolwiek zmianą testu: potwierdzić K3 dwoma przebiegami 10 ziaren na bazie i na B7 (ta sama wersja harnessu) i sprawdzić, czy parametr ziarna dociera do rozgrywki (na bazie wynik nie zależy od ziarna).

## Odpowiedź na zarzuty (1–8)

1. K2 bisect nie wykonany — PRZYJMUJĘ, WYKONANO (tabela wyżej): pierwszy PASS→FAIL = 18519ecfa (B3, Q83=A).
2. Przesłanka „baza zielona na ziarnie 1” niepotwierdzona — PRZYJMUJĘ, POTWIERDZONE: 886a4736a, ziarno 1: PASS, 5 ocalałych, odległości [2,2,2,2,2].
3. Teza „B2 zmienił zachowanie” bez dowodu — PRZYJMUJĘ, teza B2 ODRZUCONA danymi: łańcuch do 17743c20e (B2 BATLOCK) zachowuje PASS z 5 ocalałymi; zmiana leży w B3 (18519ecfa). Dodatkowo: commit 16a640023 (FALA967 z PURSUIT_REPLAN) daje FAIL przy 1 ocalałym — niewyjaśnione, zapisane jako dług.
4. K3 niekompletne — PRZYJMUJĘ, CZĘŚCIOWO: baza 10 ziaren i B7 10 ziaren zmierzone; NIE ZMIERZONO siege=true i AUTO; rozbieżność z r1 (4/10 vs 0/10) nierozstrzygnięta.
5. K4 bez analizy battleScene.ts — PRZYJMUJĘ, CZĘŚCIOWO: pościg przeanalizowany (`_resolveRemainingRouted` tylko dla rozbitych — wariant (b) w tej ścieżce ODRZUCONY z dowodem kodu); mechanizm zgonów w zwarciu NIE ZMIERZONO.
6. Rekomendacja osłabienia asercji przedwczesna — PRZYJMUJĘ, rekomendacja wycofana (patrz K5).
7. Próba spawn_task w r1 — PRZYJMUJĘ jako naruszenie w r1. W r2 nie wywołano żadnego narzędzia tworzącego sesje ani zadania. Uwaga: w r2 użyto `nohup` w tle wyłącznie do przebiegów testów (zgodnie z dispatchem: długie przebiegi po powłokowemu).
8. Status PASS-WITH-NOTES zawyżony — PRZYJMUJĘ: status r2 opisuje, co zostało zmierzone; NIE ZMIERZONO wypisane jawnie.

## TESTY (surowe wyniki)

- Baza 886a4736a, field/skip, ziarno 1: BROWSER PASS (loserSurvivorsExported 5, loserDead 23, distances [2,2,2,2,2]).
- B7 ebfb05805, field/skip, ziarno 1: BROWSER FAIL (0 ocalałych, 28 poległych, distances []). Powtórzone na ziarnach 2 i 6: FAIL (0, 0).
- Łańcuch 45 commitów, ziarno 1: wyniki w tabeli K2 (logi: scratchpad/r2/summary.txt).
- Baza, 10 ziaren: 10/10 PASS (5 ocalałych każde).
- B7, 10 ziaren: 0/10 ocalałych, BROWSER FAIL (log: scratchpad/r2/b7-10seeds.log).
- Brak zmian w repo: `tsc`/testy repo nie były uruchamiane (diagnoza, bez zmian kodu).

## BLOKADY

- Rozbieżność K3 (4/10 w r1 vs 0/10 w r2 na tym samym commicie): nierozstrzygnięta.
- Parametr ziarna: na bazie wynik niezależny od ziarna — NIE ZBADANO, czy harness przenosi ziarno do rozgrywki.
- Mechanizm zgonów przegranej (zwarcie vs rozbicie): NIE ZMIERZONO (brak logu bitwy w wyniku harnessu).
- Tryby siege i AUTO: NIE ZMIERZONO.

## RUNDY

2/5 (obrona r2 po zarzutach 1–8).

## NASTĘPNY KROK

1. Orkiestrator: nie zmieniać testu. Potwierdzić K3 w jednym czystym przebiegu na każdej wersji (baza i B7, ziarna 1..10, dwa powtórzenia) i sprawdzić przeniesienie ziarna w harnessie.
2. Jeśli skala 0/10 się potwierdzi: pytanie do właściciela (ABC, skutek w grze: czy przegrana armia po Q83=A ma nadal się wycofywać, czy ginąć w całości), z rekomendacją wg K5. Nie w tym tematu.
3. Dług do osobnego tematu: commit 16a640023 (FAIL przy 1 ocalałym) oraz instrumentacja logu bitwy w kopii testu, żeby rozstrzygnąć zwarcie vs rozbicie.

DEPLOY/PUSH: NIE WYKONANO
