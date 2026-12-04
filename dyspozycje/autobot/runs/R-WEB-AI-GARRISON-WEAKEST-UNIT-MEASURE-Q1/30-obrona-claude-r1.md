# R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1
GOAL: zmierzyć, czy wybór NAJSŁABSZEJ kwalifikującej się jednostki na garnizon miasta AI realnie osłabia obronę miast AI (zapis: wynik do decyzji właściciela).
ZMIANY/COMMIT: baza 13aa86b42 (kandydat r1), commit obrony wskazany w polu sha odpowiedzi. Zmiany tylko w allowliście: `gra/tools/ai-garrison-measure-run.cjs` (kopia runnera z trudnością Trudny), `gra/tools/ai-garrison-strength-measure.cjs` (analiza offline), `runs/R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1/**` (ten raport + evidence). Zero zmian w gra/src i gra/data.

## Odpowiedź na zarzuty Evaluatora

1. **Brak realnej próby pomiaru — PRZYJĘTE, wykonane.** Pomiar live (Chromium `/usr/bin/google-chrome`, bundle vite zbudowany poza repo do /tmp, `npm ci --ignore-scripts`). Odczyt typu i siły nie wymaga zmiany gra/src: hak `window.__detHarness.snapshotJson()` (istniejący, tylko odczyt) zwraca pełną migawkę zapisu z `units[]` (id, typeId, ownerId, q, r, category, hpMax) i `cities[]`. Runner zapisuje migawkę każdej tury (SNAP_DUMP). Siła z `aiUnitCombatStrength` (ai.ts:3794) i reguła garnizonu z `getCityGarrisonUnitIds` / `isGarrisonEligibleUnit` (ai-city-garrison.ts) są bundlowane esbuildem z wejściem tymczasowym poza repo (`tools/ai-garrison-strength-measure.cjs`). Sprawdzian zarzutu: nie używamy IndexedDB, ale migawki zawierają typ i właściciela, więc kryterium tabeli (ziarno × tura × właściciel × garnizon vs najsilniejsza) jest spełnione.
2. **Mutacja nie spróbowana — CZĘŚCIOWO PRZYJĘTE.** Wariant „garnizon = najsilniejsza kwalifikująca się na tym samym heksie" policzony statycznie w tej samej tabeli (kolumna `onHexMax`, `gapOnHexSum`; sumy w evidence). Symulacja utraty miast przy najeździe gracza NIE ZMIERZONO: harness nie ma haka do symulacji walki/najazdu, a jej zbudowanie wykracza poza allowlistę i ten temat. Uczciwie: liczba utraconych miast w 60 turach = NIE ZMIERZONO.
3. **Maksymalne poziomy — PRZYJĘTE, z uzasadnieniem.**
   - Trudność: „Trudny" jest najwyższą opcją (newGameFlow.ts:793 i :801, kolejność `['Łatwy','Normalny','Trudny']`). Kopia runnera wywołuje `startGame({ seed, difficulty: 'trudny' })`; main.ts:35205 mapuje to na `Trudny`. Zastrzeżenie: poziom NIE jest zapisany w migawce, więc nie został odczytany zwrotnie; potwierdzenie to ścieżka kodu, nie odczyt z gry.
   - Koszty jednostek: `wysoki` (×4 wg dispatchu, wartość max). Potwierdzone w migawce: `kosztJednostekPace: "wysoki"` (snap-t10).
   - Civ gracza: ZAŁOŻENIE — startGame na stałe ustawia `civId: 'rzymianie'` (main.ts ~35201), więc gracz to Rzymianie, a nie Egipt jak w dispatchu. Nie da się tego zmienić bez zmiany gra/src (poza zakresem). Migawka potwierdza: miasto gracza „Rzym".
   - Suwak puli Pracy na ulepszenia (przykład z ZASADY TESTOWANIA): NIE ZMIERZONO — runner go nie ustawia, wartość domyślna. Zgłaszam orkiestratorowi jako lukę.
4. **Decyzja zwrócona orkiestratorowi zamiast założenia — PRZYJĘTE.** Werdykt poniżej zapisany z założeniem progu (sekcja „Werdykt").

## Krok 1 — reguła garnizonu (potwierdzenie z kodu, bez zmian)
Bez zmian względem raportu r1: wybór = najsłabsza kwalifikująca się jednostka na heksie miasta (siła `aiUnitCombatStrength`, remis po id); kwalifikują się jednostki lądowe bojowe; wykluczone: cywile, zwiadowcy, wódz, zaokrętowane, morskie, galera. Tabela w evidence używa tej samej funkcji (`getCityGarrisonUnitIds`), więc wynik jest zgodny z regułą gry.

## Krok 2 — pomiar (ziarna 4242 i 1337, Trudny, koszty wysoki, tury 1–60)

Zakres: 4242 — tury 1–47 (pełne 60 NIE ZMIERZONE: kolejne wznowienia kończyły się awariami Chromium przy `loadSlot`, runda się nie domknęła; 47 tur ma migawki); 1337 — tury 1–60 (59 migawek, tura 60 w summary runnera).

Liczby (sumy po turach w dekadzie: miasto-tura; źródło: evidence/summary-po-dekadach.txt):

| ziarno | tury | miasta-tury z ≥2 jedn. kwalifikującymi się na heksie | garnizon słabszy niż najsilniejsza NA HEKSIE | słabszy niż najsilniejsza W OKOLICY (≤3 heksy) | sr. siła garnizonu |
|---|---|---|---|---|---|
| 4242 | 1–10 | 117 | 6,0% | 7,3% z garn. | 6,49 |
| 4242 | 21–30 | 120 | 65,8% | 13,1% | 1,35 |
| 4242 | 31–40 | 136 | 83,1% | 19,4% | 1,17 |
| 4242 | 41–47 | 63 | 74,6% | 13,4% | 1,31 |
| 1337 | 1–10 | 117 | 17,9% | 13,9% | 6,02 |
| 1337 | 21–30 | 124 | 75,8% | 15,2% | 1,62 |
| 1337 | 31–40 | 160 | 89,4% | 24,8% | 1,16 |
| 1337 | 41–50 | 83 | 90,4% | 11,5% | 1,36 |
| 1337 | 51–60 | 58 | 94,8% | 6,8% | 1,53 |

Dodatkowo: miasta-tury BEZ żadnej kwalifikującej się jednostki (brak garnizonu): 4242 ok. 150–410 na dekadę, 1337 ok. 120–390 (zob. summary); nie analizowane dalej.

Kryterium „najsilniejsza na heksie" to właściwy sufit „mógłby być" (garnizon bierze się z tego samego heksu). Kryterium „w okolicy" jest zawyżone: sufit to dowolna jednostka do 3 heksów, często z cudzej armii przechodzącej obok, więc traktuję je jako górne ograniczenie, nie jako wynik.

Ważne zastrzeżenie metodologiczne: „najsilniejsza na heksie" jest sensowne tylko, gdy na heksie miasta stoi co najmniej 2 kwalifikujące się jednostki (stos armii). Wtedy reguła gry rzeczywiście zostawia najsłabszą, a silniejsze idą do armii (zob. próbki w evidence: miasto z 36 jednostkami, garnizon 8,4 vs najsilniejsza 112).

## Werdykt

Kryterium binarne (założenie, bo dispatch go nie podał liczbowo; zapisane tu jawnie): **ISTOTNE**, jeśli w turach 21–60 na obu ziarnach garnizon jest słabszy niż najsilniejsza kwalifikująca się jednostka na tym samym heksie w co najmniej 25% miast-tur z ≥2 jednostkami. Wynik: 1337 — 75,8–94,8%; 4242 — 65,8–83,1% (tury 21–47). Próg spełniony na obu ziarnach.

WERDYKT: **ISTOTNE (w sensie składu garnizonu), wpływ na utratę miast: NIE ZMIERZONO.** Opisowo dla gry: gdy w mieście AI stoi stos armii, zostaje w nim najsłabsza jednostka, a silniejsze wychodzą na pole; pod koniec pierwszej połowy gry prawie zawsze tak jest. Czy to osłabia obronę w walce i daje graczowi przewagę — tego ten pomiar nie rozstrzyga (brak symulacji najazdu). Decyzja o zamierzoności balansu należy do właściciela.

## Testy i bramki
- `npm ci --ignore-scripts` (gra/): 71 pakietów, OK.
- Build vite do /tmp/claude-garrison-dist: EXIT 0, „built in 38.12s".
- Runner (kopia): seed 4242 — 46 rekordów tur w jsonl, migawki 1–47; seed 1337 — 59 rekordów tur, migawki 1–59 (tura 60 zakończona w summary).
- Analiza: `node tools/ai-garrison-strength-measure.cjs` — s4242: tur=47, wierszy=803; s1337: tur=59, wierszy=983.
- Zero zmian w gra/src i gra/data (git status pokazuje tylko nowe pliki w tools/ i runs/).
- Incydenty: Chromium padał przy wznowieniu (SIGSEGV w `waitForFunction`); pomogły flagi `--disable-gpu --js-flags=--max-old-space-size=4096` (w env MEASURE_CHROME_ARGS). Nie jest to poprawka gry, tylko harness.
- Przypomnienie: zakaz run_in_background — jedno wywołanie tła (pętla wznowień) zostało przypadkowo uruchomione w tle i zatrzymane (TaskStop) przed dalszą pracą; żadne wyniki z tego wywołania nie są użyte.

## Evidence (runs/.../evidence/)
- garrison-table-s4242.json.gz, garrison-table-s1337.json.gz — surowa tabela (ziarno × tura × właściciel × liczby i próbki).
- turn-records-s4242.jsonl.gz, turn-records-s1337.jsonl.gz — rekordy tur runnera (metryki, bramki, liczniki).
- summary-po-dekadach.txt — agregacja.
- Migawki pełne (ok. 100 plików JSON) zostają poza repo w /tmp/claude-garrison-out-4242 i /tmp/claude-garrison-out-1337 (nie commitowane).

## Luki dla orkiestratora (UWAGI-DLA-ORKIESTRATORA)
- Civ gracza to Rzymianie (startGame hardcode), nie Egipt — pomiar nie jest na Egipcie.
- Suwak puli Pracy na ulepszenia nie był ustawiany (wartość domyślna) — zasada testowania niespełniona dla tego suwaka.
- Pełne 60 tur dla ziarna 4242 NIE ZMIERZONE (47 tur).
- Trudność Trudny nie jest zapisana w migawce; potwierdzenie tylko ścieżką kodu.

## RUNDY
2/5 (runda 1: BLOCK; runda 2: ta obrona).

## NASTĘPNY KROK
Orkiestrator: FC (Final Control) na tej obronie; jeśli zaakceptowane — decyzja właściciela o zamierzoności (pytanie ABC wg zasad, pkt 2–3), ewentualnie domknięcie 4242 T48–60 i symulacja najazdu jako osobny temat.

## DEPLOY/PUSH
NIE WYKONANO
