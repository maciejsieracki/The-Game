# R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1
GOAL: ustalić, dlaczego to samo ziarno daje różny świat w Workerze i w wątku głównym; którą ścieżką gra generuje świat dla gracza; czy po poprawce determinizmu (kandydat 227ffc9e1) ten sam numer ziarna daje ten sam świat niezależnie od ścieżki (Q59).
BAZA/KANDYDAT: 2dbd66494 (detach); kod gry 227ffc9e1 bez zmian w gra/src w tym commicie.

## Odpowiedzi na zarzuty Evaluatora

1. **Warstwy niepełne — PRZYJMUJĘ, uzupełnione.** Dodany pomiar warstwowy `gra/tools/worker-vs-main-layers.cjs` porównuje mapę po generacji pole po polu dla każdego heksa (20 160 heksów) oraz `riverPaths`, `startPositions` i resztę mapy, potem stan świata. Wyniki: `runs/.../warstwy-pomiar-r2.json`.
   - Kandydat 227ffc9e1 (z poprawką): dla każdej pary worker vs main zero różnic w każdym polu heksa, w `riverPaths`, `startPositions` i w świecie (ziarna 123, 42, 777; gęstość normalna i maksymalna).
   - Kopia przed poprawką (cztery `sort` z `rand()` przywrócone), ziarno 123 normalne: różnice w polach heksów: `rzeka` 5296 heksów, `nakladka` 1005, `zloze` 2020, `terenBazowy` 80, `zlozeMinEra` 548, `wioska` 84. Różnią się `riverPathKinds`, `riverPaths`, `startPositions`, świat (42 vs 43 miast).
   - Ziarno 42 normalne (kopia): `rzeka` 5848, `zloze` 2115, `zlozeMinEra` 529, `nakladka` 1045, `terenBazowy` 89, `wioska` 80. Pierwszy różniący się heks w kolejności kluczy: 123 — `10,11` pole `rzeka`; 42 — `10,12` pole `rzeka`.
   - Wniosek: różnica nie jest tylko w rzekach. Teren (`terenBazowy`) też się rozjeżdża w ok. 80–90 heksach, więc warstwy są rzeka + teren + nakładki/złoża + starty. Kolejność przyczynowa między warstwami NIE ZMIERZONO: „pierwszy” znaczy pierwszy w porządku sortowania kluczy, nie w porządku generatora (brak haków na fazach).

2. **Instrumentacja i hashe niezacommitowane — PRZYJMUJĘ, naprawione.** Teraz w commicie są:
   - `gra/tools/worker-vs-main-layers.cjs` (narzędzie pomiaru i porównania),
   - `runs/.../instrumentacja-wvm-dump.diff` (jedyna instrumentacja: zrzut mapy w `gra/src/map/mapGenAsync.ts`; NIE jest w gra/src w commicie, zdjęta po pomiarze),
   - `runs/.../warstwy-pomiar-r2.json` (wyniki warstw, źródło tabel poniżej).
   Surowe zrzuty map (ok. 3 MB każdy) zostają poza repo, odtwarzalne narzędziem po nałożeniu patcha. Nie są to już „nieweryfikowalne” liczby z pamięci.
   - Uwaga: md5 świata z r1 (0bcd203d dla ziarna 123) NIE odtworzyło się w nowym narzędziu (995fe811). Narzędzie czeka stałe 1,5 s po założeniu stolicy zamiast odpytywać o stan miast, więc harness się różni. NIE ZMIERZONO, czy to jedyna przyczyna. Porównania w tym temacie są tylko wewnątrz jednego harnessu (worker vs main), nie z tabelą r1.

3. **Hashe r4 nieodtworzone — PRZYJMUJĘ.** Nie porównuję hashy z r4 i nie twierdzę, że któryś zgadza się z r4. Bazą r4 była starsza wersja kodu. Hashe z zarzutu (a34fa6f1/9b838b41, d7e195f6/fd3c7c89) nie były przeze mnie mierzone; zostają po stronie Evaluatora. Mój wzorzec to „worker == main” na tym samym kodzie, nie zgodność z r4.

4. **JIT i liczba wywołań komparatora — PRZYJMUJĘ, zdegradowane do hipotezy.** Liczba wywołań komparatora (16 vs 17) i tier JIT są cytowane z SEED1ND (r3) i NIE zostały powtórzone w tym temacie. Mechanizm „rand() w komparatorze” jest potwierdzony dowodem przez kopię (patrz pkt 1), a nie przez JIT. Maksimum: pomiar przy maksymalnej gęstości świata (`worldDensity` = high dla rzek, zasobów, pustyni, lasów, rzeźby; zgodnie z zasadą testowania na maksimum) został wykonany dla ziaren 123 i 42 na kandydacie: worker == main we wszystkich warstwach. Kopia przy MAX dla ziarna 123 nie dała różnicy (r1, jeden przebieg, NIE powtórzone); kopia przy MAX dla 42 dała różnicę (r1). Parametry trudności i kosztów w sondzie były już ustawione na najwyższe (Trudny, koszty Wysoki).

5. **Q59 zakres — PRZYJMUJĘ, zawężam odpowiedź.** Q59 = TAK, ale TYLKO w zmierzonym zakresie:
   - Ziarna: 123, 42 (normalne: po 2 przebiegi na tryb; maksymalne: po 1 przebiegu na tryb) oraz 777 (normalne: 1 przebieg na tryb).
   - Jedna maszyna, headless Chromium (`/usr/bin/google-chrome`, swiftshader). Worker vs wątek główny wymuszony blokadą `window.Worker`.
   - Nie mierzono: inne przeglądarki i silniki, inne ziarna, prawdziwe maszyny gracza, ścieżkę zapisu/wczytania (v3 snapshot), inne rozmiary map.
   - Poprawka z 845d60b86 obejmuje tylko sortowanie z `rand()` w komparatorze. Inne źródła niedeterminizmu nie są wykluczone.

## Wyniki pomiaru (kandydat 227ffc9e1 z poprawką; instrumentacja tylko w kopii pomiarowej)

| pomiar | worker vs main (warstwy) | świat (md5) worker / main |
|---|---|---|
| 123 normalne, run 1 i 2 | zgodne we wszystkich polach heksów, riverPaths, startPositions | 995fe811 / 995fe811 |
| 42 normalne, run 1 i 2 | zgodne | 17fb6f5d / 17fb6f5d |
| 123 maksymalne (1 run) | zgodne | 74b0840c / 74b0840c |
| 42 maksymalne (1 run) | zgodne | 3eb85f68 / 3eb85f68 |
| 777 normalne (1 run) | zgodne | 86829d86 / 86829d86 |
| wewnątrz trybu: 123 worker run1 vs run2; main run1 vs run2 | zgodne | zgodne |

Kopia przed poprawką (`dowod-kopia-przed-poprawka-sort.diff`): różnice w 2 z 2 par normalnych (123, 42) — patrz pkt 1.

## Ścieżka dla gracza

Bez zmian względem r1 (kod `mapGenAsync.ts` nie został zmieniony poza instrumentacją w kopii): `generujSwiatAsync` najpierw próbuje Worker; fallback na wątek główny tylko przy wyjątku konstruktora albo błędzie workera. Ponowne generowanie przy `trySeed` idzie tą samą drogą. Wczytanie zapisu v3 bierze `mapSnapshot`, a generator odpala się tylko przy uszkodzonym snapshocie.

## Zmiany w kodzie

- Brak zmian w `gra/src` w tym commicie. Instrumentacja pomiarowa została zdjęta (`git checkout -- gra/src/map/mapGenAsync.ts`); zapisana jako patch w runs/.
- Nowy plik: `gra/tools/worker-vs-main-layers.cjs` (allowlista: `gra/tools/worker-vs-main-*.cjs`).
- Brak poprawki z testem czerwony→zielony: kandydat już ją ma (845d60b86).

## Testy

- Sonda warstwowa na kandydacie z instrumentacją: 14 przebiegów przeglądarki (123 normalne: 2 worker + 2 main; 42 normalne: 2 + 2; 123 MAX: 1 + 1; 42 MAX: 1 + 1; 777 normalne: 1 + 1). Kopia przed poprawką: 4 przebiegi (123 i 42 normalne, po 1 na tryb).
- Testy jednostkowe ani bramki gry nie były uruchamiane (brak zmian w kodzie gry; narzędzie pomiarowe przechodzi `node --check`).
- NIE ZMIERZONO: nowy harness vs md5 świata z r1 (różnica harnessu, pkt 2); kolejność przyczynowa warstw; inne przeglądarki.

## BLOKADY

Brak.

## RUNDY

2/5 (obrona). Wcześniej: runda 1/5 (Operator, PASS-WITH-NOTES, commit 2dbd66494).

## NASTĘPNY KROK

Evaluator/Final Control: ocenić warstwy i zawężoną odpowiedź Q59 (pkt 1 i 5) oraz zdegradowany JIT (pkt 4). Orkiestrator decyduje o Q59 wg zakresu powyżej.

DEPLOY/PUSH: NIE WYKONANO
