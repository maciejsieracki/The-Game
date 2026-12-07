# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — obrona Operatora, runda 2 (odpowiedź na zarzuty Evaluatora)

STATUS: BLOCK
DOMAIN: GAME (logika bitwy: salwa hybryd) — zmiana wyłącznie w narzędziach testowych; kod gry (`gra/src`) NIE zmieniony w tej rundzie
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: domknąć zarzuty Evaluatora na kandydacie 424f23802 (r2 Operatora): test salwy z dowodami (czerwony na bazie, mutacje, dolna granica), pomiar AUTO przy maksimum, regresje 4/6 i 38/1 — zbadać i rozstrzygnąć.
BAZA KANDYDATA: 424f2380268b79aff4d57d62d22859512880d4e3 (checkout --detach). BAZA POROWNAWCZA (czerwony/zielony, pomiary): 17743c20e (BATLOCK-r3-cand).
ZMIANY-COMMIT: patrz sekcja „Commit" niżej (SHA w polu `sha` odpowiedzi).

## Odpowiedź na zarzuty

1. **Regresja full-move-strike (4/6, nie 6/6). NIE ZAMKNIĘTE — PRZYJMUJĘ, otwarte do r3.**
   - Wynik na kandydacie (surowo): `=== battle-full-move-strike-test: 4/6 pass, mutacje wykryte 4/4 ===`. FAIL: (a) piechota msmInf=0, (a) strzelcy postHitThenMoveRanged=0.
   - Zmierzone w tej rundzie (AUTO, 2 ziarna, maksimum: prędkość 9, trudność 1,05; `battle-engagement-lock-measure.cjs`, zestawy z tego samego pomiaru):
     | zestaw | baza 17743c20e: rundy / ocalali atk / postStrikeMoves | kandydat 424f23802: rundy / ocalali atk / postStrikeMoves |
     |---|---|---|
     | hastati+lucznicy (ziarna 1,2) | 20, 12 / 13, 16 / 23, 21 | 13, 12 / 18, 17 / 0, 0 |
     | hybrydy (ziarna 1,2) | 16, 16 / 6, 7 / 8, 8 | 13, 8 / 9, 9 / 0, 2 |
   - Wniosek: to NIE jest wyłącznie błąd metryki. Na kandydacie ruch po ciosie prawie znika (0–2 zamiast 8–23 na bazie). Metryka „msm” (bucket po PIERWSZYM trafieniu) tłumaczy tylko część: hybryda zaczyna od salwy, więc trafia do kubełka strzałów. Przyczyna nadal nieustalona. Hipotezy (niepotwierdzone, brak pomiaru): (i) dojście hybrydy do wroga zużywa punkty ruchu, więc po ciosie zostaje ich mało (zgodne z Q83=A, „po ciosie jeśli został ruch”); (ii) łucznicy związani zwarciem z hybrydami nie wykonują ruchu po strzale (Z1); (iii) regresja `_continueAfterStrike` po `_doHybridSalvo`. Do rozstrzygnięcia wymaga pomiaru `moveLeft` w chwili ciosu i „związany w chwili strzału” — NIE ZMIERZONO w tej rundzie.
   - Dowód pośredni, który już istnieje: bez hybryd metryka łuczników jest identyczna w obu wersjach (r2, zob. poprzednia wersja raportu). Czyli zmiana dotyczy zachowania w mieszanych składach.

2. **Regresja routed-pursued (38 PASS / 1 FAIL). NIE ZAMKNIĘTE — PRZYJMUJĘ.**
   - Surowo (kandydat): `38 PASS, 1 FAIL`; FAIL: „przewaga 2:1 wręcz (ziarno z uciekinierami)”, „wszyscy uciekinierzy dobiegli do krawędzi” — wynik `[0,0]` (fledAtEdge=0, fledNotAtEdge=0).
   - Analiza: asercja w `battle-routed-pursued-destroyed-test.cjs` (ok. l. 41–43) wymaga `fledAtEdge > 0` na tym ziarnie. Kandydat nie daje żadnego uciekiniera na krawędzi; sąsiedni przypadek (ziarno 1) dopuszcza „0 uciekinierów, wszyscy rozbici dobici”. Mechanizm jest zgodny z Q107=A (rozbici w zwarciu giną). Nie wiem jeszcze, czy wszyscy przegrani zginęli, czy też część nie uciekła — NIE ZMIERZONO liczb `killed`/`total` dla tego ziarna.
   - Nie złagodziłem asercji: złagodzenie bez dowodu jest zakazane. Wymagane w r3: zbadać liczby zabitych/uciekających na ziarnie 4 i porównać z bazą przed jakąkolwiek zmianą testu.

3. **Słabość battle-hybrid-salvo-test (zasięg, mutacje, dolna granica). PRZYJMUJĘ — ZAMKNIĘTE W TEJ RUNDZIE (częściowo, zob. niżej).**
   - Test przepisany (`gra/tools/battle-hybrid-salvo-test.cjs`): dolna granica (≥1 salwa; salwy = liczbie jednostek z salwą; hybrydy bijące wrecz ≤ salw), każda salwa: zapas = H3 (Hastati 2, Evocati 2, Wojownik germański 4, Thorakites 2, Gaesatae 4, Drużynnik 2), spend = cała amunicja, odległość 1; brak ciosu wrecz po salwie w tej samej rundzie; brak zwarcia hybrydy bez salwy; brak strzału pojedynczego; dane units.json: zasięg wrecz 1, Atak dystansowy = Q92 (Hastati 6, Evocati 6, Thorakites 4, Drużynnik 4, Wojownik germański 4, Gaesatae 4), Ilość pocisków = H3.
   - Mutacje: nowy plik `gra/tools/battle-hybrid-salvo-mutation-test.cjs` (M1–M5), zob. wynik niżej.
   - Brak asercji „przejście na zwykłą piechotę po wyczerpaniu” w sensie bezpośrednim (tylko pośrednio: hybryda, która rzuciła salwę i żyje, musi bić wrecz w tej rundzie). NIE ZMIERZONO osobno.
   - Brak bezpośredniej asercji „Triari bez oszczepów” (Triari nigdy nie pojawia się w salwoLog; nie ma osobnego składu z Triari).
   - Siła rzutu Q92 sprawdzona w DANYCH, nie w czasie działania (runtime damage salwy nie jest logowany).

4. **Dolna granica rzutów, H3, Q92, cios po salwie, odejście na zwykłą piechotę, Triari. CZĘŚCIOWO PRZYJMUJĘ** — jak w pkt 3. Dolna granica i H3 i cios po salwie: zaimplementowane i zielone. Q92 w danych: zielone. Odejście na zwykłą piechotę i Triari: brak bezpośredniej asercji (wpisane jako luka).

5. **Dowód „czerwony na bazie → zielony” dla asercji salwy. ZAMKNIĘTE (dowód).**
   - Baza 17743c20e (`BEL_BASE_SRC`, plik z `git show 17743c20e:gra/src/battle/battleScene.ts`), ten sam test:
     `BITWA ... {"rounds":11,...,"ranged":20,"salvos":0,"hybMelee":7,"hybSalvoUnits":0,"violations":20}` (ziarno 5); `violations":26` (ziarno 6); `violations":12` (ziarno 7); `FAIL 14`.
   - Kandydat 424f23802: `OK battle-hybrid-salvo-test (3 bitwy AUTO, dane H3/Q92/zasieg 1)`; `{"rounds":7,"alive":{"atk":7,"def":0},"ranged":7,"salvos":7,"hybMelee":7,"hybSalvoUnits":7,"violations":0}` (ziarno 5); `{"rounds":15,...,"ranged":13,"salvos":10,"hybMelee":10,"hybSalvoUnits":10,"violations":0}` (ziarno 6); `{"rounds":9,...,"ranged":12,"salvos":6,"hybMelee":6,"hybSalvoUnits":6,"violations":0}` (ziarno 7).

6. **Pomiar AUTO przy maksimum. CZĘŚCIOWO PRZYJMUJĘ; ODRZUCAM część „harness ma trudność 1,0”.**
   - Odrzucam twierdzenie „harness nadal ustawia trudność 1,0”: `gra/tools/battle-engagement-lock-entry.ts` (tryb battle) i `gra/tools/battle-engagement-lock-measure-entry.ts` ustawiają `attackerDifficultyCombatMult: 1.05, defenderDifficultyCombatMult: 1.05` oraz `scene._setSpeedIdx(9, { clamp: true })` (dowód: grep). Harness jest już na maksimum.
   - Wykonany pomiar: zestawy `hastati+lucznicy` i `hybrydy`, ziarna 1,2, baza vs kandydat — tabela w pkt 1 (długość bitew, ocalali atk, ruch po ciosie).
   - NIE ZMIERZONO: zestawy `rzym_grecja`, `konnica`, `bitwa_duza_pole` (koszt: ok. 84 vs 84 jednostek, >20 min na wersję); zestaw „hybrydy” ma tylko 2 ziarna; zwycięzca w obu zestawach = atk.

7. **Pełny zestaw battle-* baza vs kandydat (83 pliki). NIE ZMIERZONO — NIE ZAMKNIĘTE.**
   - Powód: pełny zestaw trwa godziny na wersję (pomiary ~1,5–2,5 s na pojedynczą bitwę, ale pełne testy z przeglądarką i vite trwają minuty każdy). Nie uruchomiono w tej rundzie. Do r3.

## Mutacje (`gra/tools/battle-hybrid-salvo-mutation-test.cjs`, surowe wyjście, ziarno 5)

```
WYKRYTA  M1 salwa wylaczona                       violations=34 salwy=0  hybMelee=7 niezmienniki=hybEngagedNoSalvo dolnaGranica=true
WYKRYTA  M2 salwa zuzywa 1 oszczep                violations=24 salwy=18 hybMelee=7 niezmienniki=hybEngagedNoSalvo dolnaGranica=true salwaZle=true
NIE WYKRYTA  M3 strzal pojedynczy hybrydy (canShoot + rangedBase)  violations=0 salwy=7 hybMelee=7
WYKRYTA  M4 brak ciosu po salwie                  violations=7  salwy=7 hybMelee=7 niezmienniki=hybMeleeBeforeSalvoRound
WYKRYTA  M5 zasieg 2 dla hybryd (canShoot usuniety) violations=20 salwy=0 hybMelee=7 niezmienniki=hybShotNoSpend dolnaGranica=true
INFO  M3s tylko straznik canShoot  violations=0 (rownowazna)
INFO  M5s tylko zasieg 2           violations=0 (rownowazna)
FAIL mutacje niewykryte: M3 strzal pojedynczy hybrydy (strażnik canShoot + rangedBase hybrydy)
```

- M3 (łączona) NIE jest wykryta i to wynika z kodu, nie z testu: przy zasięgu 1 ścieżka strzału (`_rangedAction`) nie odpala na dystansie 1, a pojedynczy strażnik `canShoot` jest zdublowany przez `rangedBase = attackRange >= 2` (battleScene.ts ok. l. 4689) i `_unitCanRangedAttack` (l. ~12288). M3 i M5 w wersji pojedynczej są równoważne w obecnym kodzie (INFO). Nie „naprawiam" testu do wykrycia mutanta, który nie zmienia zachowania. Do decyzji orkiestratora: M3 zostaje jako znany mutant równoważny, albo r3 dodaje asercję, która wykrywa również to zdublowanie.
- M4 wykryta przez `hybMeleeBeforeSalvoRound` i `violations` (cios po następnej rundzie), nie przez `salvoUnfollowed` — zgodnie z logiką (pozostała oczekująca salwa, potem cios w innej rundzie).

## Testy i bramki (surowe wyjścia)

- `node ./node_modules/typescript/bin/tsc --noEmit` → rc=0 (po zmianach w tools).
- `battle-hybrid-salvo-test` (kandydat) → `OK ... (3 bitwy AUTO, dane H3/Q92/zasieg 1)`, rc=0.
- `battle-hybrid-salvo-test` (baza 17743c20e) → `FAIL 14`, rc=1 (czerwony na bazie).
- `battle-hybrid-salvo-mutation-test` → 3/5 wykryte + 1 równoważna jako nie wykryta (M3), zob. wyżej.
- `battle-full-move-strike-test` (kandydat, uruchomione w tej rundzie) → `4/6 pass, mutacje wykryte 4/4` (NIE 6/6).
- `battle-routed-pursued-destroyed-test` (kandydat) → `38 PASS, 1 FAIL`.
- Bramki gry (tech-tree, research, unit-replace, combat, unit-power, battle-engagement-lock) — NIE uruchamiane w tej rundzie: zmiany dotyczą wyłącznie `gra/tools/`, `gra/src` jest bit-w-bit jak w kandydacie (r2 Operatora zielone wg jego raportu, nieprzeliczone przeze mnie).
- `battle-engagement-lock-entry.ts` zmieniony tylko przez DODANIE statystyk (`stat.salvos`, `salvoLog`, `hybEngagedNoSalvo` itd.) i wrapperów `_engageMelee`/`_doRangedAttack`/`_doMeleeAttack` w trybie battle. Zachowanie sondy dla innych testów nie zmienione (pola dodatkowe). Uwaga do orkiestratora: plik to „narzędzie pomiarowe” w sensie allowlisty, nie `battle-*-test.cjs`.

## Commit

Zmiany (tylko ścieżki, bez `-A`):
- `gra/tools/battle-engagement-lock-entry.ts` (statystyki salwy, tryb battle),
- `gra/tools/battle-engagement-lock-measure.cjs` (`BELM_BASE_SRC`, `BELM_SETS`, zestaw `hybrydy`),
- `gra/tools/battle-hybrid-salvo-test.cjs` (przepisany: niezmienniki, dane H3/Q92),
- `gra/tools/battle-hybrid-salvo-mutation-test.cjs` (nowy: M1–M5 + INFO),
- `dyspozycje/autobot/runs/R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1/30-obrona-claude.md` (ten raport).

## Co dalej (r3, orkiestrator decyduje o wejściu)

1. Pomiar `moveLeft` w chwili ciosu hybrydy oraz „związany w chwili strzału” łucznika na zestawach `hastati+lucznicy` i `hybrydy` (baza vs kandydat) — zarzut 1.
2. Liczby `killed`/`total`/`fled` dla ziarna 4 w routed-pursued, baza vs kandydat — zarzut 2.
3. Pełny zestaw battle-* baza vs kandydat (83 pliki) — zarzut 7; zestawy `rzym_grecja`, `konnica`, `bitwa_duza_pole` — zarzut 6.
4. Asercje: Triari poza salwą; odejście na zwykłą piechotę po wyczerpaniu; decyzja o M3 (równoważna czy wymaga asercji na zdublowanym strażniku).

## NASTĘPNY KROK
Operator r3 (HAIKU) — zarzuty 1, 2, 7 oraz pomiar moveLeft (pkt 1 powyżej). Orkiestrator decyduje, czy M3 pozostaje jako równoważny.

## DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Dodatek orkiestratora (`00-dispatch-DODATEK-claude.md`) i dispatch odczytane z origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0.
- Zakaz `run_in_background` przestrzegany; długie przebiegi przez `nohup bash -c "..." &` z logiem w scratchpadzie.
- Nie tworzono żadnych sesji, zadań ani triggerów (spawn_task/create_session/create_trigger/send_later nieużywane).
- W worktree zainstalowano `gra/node_modules` (`npm ci --ignore-scripts`); katalog do usunięcia przy sprzątaniu tematu.
- Logi i pliki pomiarowe w scratchpadzie sesji (`/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/`), nie w repo.
