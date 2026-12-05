# 30-obrona-claude — R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (obrona Operatora r3, runda 3/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: odpowiedzieć na 6 zarzutów Evaluatora (raport 6a49cfd30) dla kandydata 0434976400 (Operator r3: poprawka przeplanowania pościgu piechoty w `_beginAutoBatchPhase`). Zmiany w tej obronie: wyłącznie test `gra/tools/battle-pursuit-ally-claim-test.cjs`. Zero zmian w gra/src i gra/data.

## Odpowiedzi na zarzuty

1. **PRZYJĘTE i naprawione.** Asercja (d) (udział kroków bocznych, próg +3 pp) została zamieniona na raport, bo test nie jest stabilny przy tych samych ziarnach. Zmierzona rozbieżność w tej obronie: kod 49,2% vs mutacja 46,5% (+2,7 pp), a Evaluator widział +3,7 pp i +1,6 pp. Test nadal wymusza (a), (b) i (c).
2. **PRZYJĘTE.** Wycofuję zdanie „brak regresu BATTLEREG” z raportu Operatora r3. Test nie rozstrzyga BATTLEREG. Zmierzony wzrost udziału bocznych kroków (+2,7 pp w tym przebiegu) jest zgodny z zarzutem, że nie można wykluczyć regresu. Sondy `battle-sideways-*` nadal nie ma w repo i w tej rundzie jej nie dodano. BATTLEREG (#331) pozostaje OTWARTY.
3. **PRZYJĘTE, NIE WYKONANE w tej rundzie.** Tryb ręczny z poleceniami gracza (≥2 scenariusze) — NIE ZMIERZONO. Rzeka/bród — NIE ZMIERZONO. Uciekająca Konnica naturalnie — NIE ZMIERZONO (wymuszona tylko w przebiegach Operatora r3). Fakt kodowy potwierdzony diffem: `git diff d69ddf975 0434976400 -- gra/src` zmienia wyłącznie blok `_beginAutoBatchPhase` (battleScene.ts ~5919–5930); ścieżka ręczna `_computeManualArbitrationClaims` nie jest zmieniona. Brak zmierzonego efektu w trybie ręcznym to luka, nie dowód braku błędu.
4. **PRZYJĘTE jako pozostałość (bez zmiany kodu).** Po poprawce zostaje 7 planów `hold` zwycięzcy przy żywym rozbitym wrogu w 15 bitwach (mutacja: 184). Próg (a) ≤ 25 jest spełniony. Poprawka obejmuje tylko cel z `routed === true`; przypadek żywego celu zostaje przy zachowaniu z szyku W19 i jest poza zakresem tej poprawki.
5. **PRZYJĘTE i ZWERYFIKOWANE.** Test `battle-collision-arbitration-test.cjs` uruchomiony na kandydacie (`gra/src/battle/battleScene.ts` z 0434976400) i na bazie d69ddf975 (plik sceny podmieniony na wersję bazową na czas przebiegu, potem przywrócony; `git status` po przywróceniu: tylko test). Wynik na obu: `WYNIK: 29 ok, 1 FAIL`, ten sam komunikat `live z odwroconym priorytetem: piechota ustepuje lucznikowi (0 > 0)`. FAIL jest przedistniejący i nie wynika z poprawki. Logi: `/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/fvp4/coll-cand.log` i `.../coll-base.log`.
6. **PRZYJĘTE częściowo (źródło NIE ZMIERZONO).** Niedeterminizm tego samego ziarna nie został zmierzony ani naprawiony w tej rundzie. Obserwacje kodowe (NIE są dowodem przyczyny): harness nadpisuje `Math.random` generatorem ziarnowym (`gra/tools/battle-flee-vs-pursuer-browser-entry.ts:23`); domyślne losowanie walki to `Math.random` (`gra/src/battle/battleScene.ts:2345`, `combatRng` nie jest przekazywany przez wejście); ten sam globalny strumień zużywa bufor szumu dźwięku `_noiseBuf` (`battleScene.ts:11782`). HIPOTEZA NIEPOTWIERDZONA: kolejność zużycia strumienia zależy od czasu klatek/dźwięku, co dawałoby niedeterminizm. Test nie opiera się na porównaniu bit-w-bit, tylko na agregatach (7 vs 184).

## Pomiar po obronie (surowe wyjście, `node tools/battle-pursuit-ally-claim-test.cjs`, 3 scenariusze × 5 ziaren = 15 bitew na część)

```
KOD {"holds":7,"fleeBreaches":0,"fleeUnitRounds":4013,"fleeMax":2,"steps":8438,"lateral":4155,"battles":15,"lateralPct":49.24}
MUTACJA PURSUIT_REPLAN=false {"holds":184,"fleeBreaches":0,"fleeUnitRounds":4118,"fleeMax":2,"steps":7843,"lateral":3649,"battles":15,"lateralPct":46.53}
(d, tylko raport) boczne kroki: kod 49.2% vs mutacja 46.5%
PASS battle-pursuit-ally-claim-test   (exit 0)
```

Reguła 50% z danych: 0 przekroczeń w 4013 (kod) i 4118 (mutacja) jednostkotur uciekinierów, max 2 (Wojownik: floor(4×0,5)=2).

## Zmiany w tej obronie

- `gra/tools/battle-pursuit-ally-claim-test.cjs`: asercja (d) zamieniona na `console.log` (raport); nagłówek zaktualizowany (BATTLEREG nierozstrzygnięty).
- `gra/src/**`, `gra/data/**`: BEZ zmian (`battleScene.ts` przywrócony do wersji kandydata po pomiarze bazy).

## TESTY

- `npm ci --ignore-scripts` w gra/: 71 pakietów (bez `build`/`dev`).
- battle-pursuit-ally-claim-test (kod + mutacja): PASS, exit 0 (surowe wyjście wyżej).
- battle-collision-arbitration-test: kandydat 29 ok / 1 FAIL; baza d69ddf975 29 ok / 1 FAIL (przedistniejący).
- NIE URUCHAMIANO: tsc, logic, tech-tree, research, unit-replace, combat, unit-power, ai-test, pozostałe testy battle-*. Powód: zmiana tej obrony dotyczy wyłącznie pliku testu; gra/src nie zmieniona w tej rundzie (wyniki bramek Operatora r3 zostają bez nowej weryfikacji).
- NIE ZMIERZONO: tryb ręczny, rzeka/bród, Konnica-uciekinier naturalna, sonda BATTLEREG, źródło niedeterminizmu, bramki z pkt powyżej.

## Poziom ustawień (zasada testowania)

Harness nie ma suwaków puli Pracy ani trudności. Bitwa testowa: PRESETS „maly”, teren Równina (plus kafle las/wzgórza dla B/C), prędkość FF 9 (maksimum klampowane przez harness). Uznano to za maksimum dostępne w harnessie. Inne poziomy NIE ZMIERZONO.

## BLOKADY

- Wymóg dispatchu r3 pkt 1 nie jest spełniony: tryb ręczny z poleceniami gracza (≥2 scenariusze) NIE ZMIERZONO; rzeka/bród NIE ZMIERZONO; uciekająca Konnica tylko wymuszona.
- BATTLEREG (#331) nierozstrzygnięty: brak sondy `battle-sideways-*`; zmierzony wzrost bocznych kroków +2,7 pp w tej obronie.
- Źródło niedeterminizmu NIE ZMIERZONO (hipoteza wyżej).
- Przedistniejący FAIL battle-collision-arbitration-test (potwierdzony na bazie).
- Podpis commitów: patrz sekcja COMMIT poniżej.

## RUNDY

3/5 (obrona). Operator: SONNET (wyjątek po dwóch nieudanych rundach Haiku, wg dispatchu r3).

## NASTĘPNY KROK

Orkiestrator: decyzja, czy Final Control przyjmuje PASS-WITH-NOTES. Przed jakąkolwiek integracją zmiany w `battleScene.ts` potrzebne: (a) pomiar trybu ręcznego z poleceniami gracza, (b) sonda bocznych kroków (BATTLEREG) z większą liczbą ziaren, (c) decyzja, czy osłabiona asercja (d) jest akceptowalna. BATTLEREG (#331) i kolizja z Q64 (`_continueAfterStrike`) pozostają otwarte.

## UWAGI-DLA-ORKIESTRATORA

- Osłabienie asercji (d) to zmiana progu testu: uzasadnienie to szum pomiaru (zarzut 1), nie zmiana oczekiwania co do BATTLEREG. Jeśli FC uzna to za niedopuszczalne, potrzebna jest większa próba ziaren albo osobna sonda.
- Pliki surowe i logi: katalog scratchpad `/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/fvp4/` (poza repo).
- `gra/node_modules` w worktree do usunięcia przy sprzątaniu.

DEPLOY/PUSH: NIE WYKONANO
