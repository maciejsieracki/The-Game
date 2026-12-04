# R-WEB-FULL-GAME-SMOKE-60T-MAX — obrona Operatora (runda 2/5)

STATUS: BLOCK (korekta obrony r3: wcześniejszy PASS-WITH-NOTES nie uwzględniał luki maksimum, zarzut 1 i 6)
DOMAIN: GAME (pomiar; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: odpowiedzieć na zarzuty Evaluatora (aa31d4c1e) z dowodem; poprawić raport i dowody; ustalić, które ustawienia były naprawdę maksymalne.
ZMIANY-COMMIT: `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/30-obrona-claude.md` (ten raport), `evidence/<wariant>-<ziarno>/` (logi tur, zdarzeń, stdout, state w `.gz`). Kandydat: f2e955081. Commit obrony: patrz pole `sha` w wyniku.
TESTY: nie uruchamiano nowych partii (patrz zarzut 1). Ponownie wykonano narzędzie `gra/tools/smoke-60t-analyze.cjs` na katalogu nadrzędnym `runs/` (wyjście: 8 wierszy wariantów, zgodne z tabelą 10-operator §2). Liczby z surowego wyjścia narzędzia i z surowych wierszy `seedN.jsonl`.
BLOKADY: (a) pomiar przy RZECZYWISTYM maksimum wszystkich ustawień NIE WYKONANY — 8 partii było przy maksimum tylko dla poziomu trudności i tempa kosztów jednostek (sekcja 1); (b) przyczyna utraty miasta gracza przez kogo — NIE USTALONO w danych (sekcja 2); (c) ostrzeżenia konsoli przeglądarki — NIE ZMIERZONO (runner rejestruje tylko typ `error`, sekcja 3); (d) rozbieżność 4242 T56–57 — mechanizm NIE ZMIERZONO (sekcja 6).
RUNDY: 2/5
NASTĘPNY KROK: osobny temat (nowa runda pomiarowa, nie ta obrona): hak ustawiający maksima (sekcja 1), potem ponowne 8 partii; decyzja orkiestratora, czy to wystarczy do FALI 959.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

### Zarzut 1 — ustawienia maksymalne tylko częściowo. PRZYJMUJĘ.

Maksima ustalone z kodu (enumy i tabele tempa), nie z pamięci:

| Pole | Użyte w 8 partiach | Maksimum z kodu | Dowód |
|---|---|---|---|
| Poziom gry (difficulty) | trudny | trudny (enum latwy/normalny/trudny) | `gra/tools/ai-economy-measure-run.cjs` (DIFFICULTY, domyślnie trudny) |
| Koszty jednostek (`kosztJednostekPace`) | wysoki = **x4** | wysoki = x4 (`KOSZT_JEDNOSTEK_PACE` normalny x2, wysoki x4) | `gra/src/game/unit-cost-tempo.ts:19-23` |
| Koszty budynków (`buildingCostPace`) | niski = **x1** | wysoki = x4 (`KOSZT_BUDYNKOW_PACE`) | `gra/src/game/building-cost-tempo.ts:19-23` |
| Ruch świata (`ruchSwiataPace`) | krotki = **1** | dlugi = 6 (krotki 1, normalny 3) | `gra/src/game/ruch-swiata-tempo.ts:23-27` |
| Barbarzyńcy (`barbariansLevel`) | normalny | trudny (latwy/normalny/trudny; `brak` = wyłączeni) | `gra/src/ui/newGameFlow.ts:208`, `:303` |
| Udział lądu (`landFractionPercent`) | 30 | 80 (opcje 80…20) | `gra/src/map/newGameMapDefaults.ts:460` |
| Gęstość świata (surowce, rzeki, pustynie, lasy, relief) | Normalnie | Dużo (menu: Mało/Normalnie/Dużo) | `gra/src/map/newGameMapDefaults.ts:195` |
| Kultura/religia (gracz, AI) | domyślne (nie przekazywane) | trudny / trudny | `gra/src/ui/newGameFlow.ts:232` (`KulturaReligiaOption`) |
| Tempo wzrostu ludności | wysoki (hak) | nie sprawdzono kolejności enumu w tej rundzie | `gra/src/game/population-growth-tempo.ts:7` |
| Pula Pracy na ulepszenia (suwak 100%) | nie ustawiana | NIE ZLOKALIZOWANO suwaka w kodzie kreatora (w tej rundzie) | — |

Korekty do raportu 10-operator §1:
- Poprzednie zdanie „multiplikator 2 w newGameFlow.ts” dla `wysoki` było błędne: wysoki = x4 (normalny = x2).
- Poprzednie zdanie „maksimum to 'wysoki' (buildingCostPace)” było poprawne, ale hak ustawiał `niski`, czyli MINIMUM. Stwierdzenie „ruchSwiata — maksimum nie zmierzone” zastępuję: maksimum = dlugi, użyto krotki (minimum).

Wniosek: 8 partii było przy maksimum tylko dla poziomu trudności i kosztów jednostek. Dla kosztów budynków, ruchu świata, barbarzyńców, udziału lądu, gęstości świata i kultury/religii partie były przy wartościach NIE będących maksimum. Zasada testowania (2026-11-26) NIE jest spełniona przez te 8 partii. Ponowne pomiary przy maksimum wymagają nowego hakowania `startGame` (sprawdzenie, czy przyjmuje te pola); nie wykonano ich w tej rundzie, bo wymagałoby to nowej rundy pomiarowej i wykracza poza obronę. Stąd BLOKADA (a).

### Zarzut 2 — utrata miasta gracza: „przez kogo” i „AI 13→14”. PRZYJMUJĘ (korekta wniosku).

Dane `kand-7/seed7.jsonl`, kolumna `owners` (owner 31 = AI z największą liczbą miast):
- T24: owner 31 = 13 miast, lista `city34…city163` (bez `city0`).
- T25: owner 31 = 14 miast, lista `city34…city166`. `city0` NIE występuje w żadnej liście właścicieli AI w T25 ani T26.
- Nowy wpis w T25 to `city166`, nie `city0`. Liczba miast owner 31 rośnie też w T23→T24 (12→13) i T25→T26 (14→15), więc +1 w T25 nie dowodzi przejęcia.
- Narzędzie `smoke-60t-analyze.cjs` zapisuje zdarzenie `cap [{turn: 25, city: "city0", to: null}]`: nowy właściciel NIE ustalony.

Wniosek poprawiony: „miasto city0 (gracz) zniknęło z listy właścicieli w T25 (ziarno 7) i T32 (ziarno 2026); nowy właściciel w danych nie występuje (`to: null`)”. Teza „AI nie zajęło pustego miasta” jest bez pokrycia w danych i zostaje wycofana.

Przyczyna NIE ZMIERZONA w tych biegach. Hipoteza do sprawdzenia (nie dowód): przejęcie przez barbarzyńców. Przesłanki: (i) raport `dyspozycje/analizy/GRACZ-BUNT-OSTATNIE-MIASTO-2026-11-27.md` §00 pkt 2 opisuje na ziarnie 7 utratę jedynego miasta gracza przez barbarzyńców (właściciel 0 → -1, `applyCityCaptureToMap`) w T29, (ii) lista właścicieli w runnerze nie zawiera właściciela -1 (sprawdzone: brak wpisu `owner:-1` w wierszach T24/T25), więc przejęcie przez barbarzyńców byłoby niewidoczne w `owners`, (iii) zdarzenie `battle@25` przy `wars.active = 0` pasuje do walki z barbarzyńcami (wojny liczone tylko między cywilizacjami). Wymaga osobnego sprawdzenia (np. zapis `ownerId` miasta po turze).

### Zarzut 3 — ostrzeżenia konsoli NIE ZMIERZONO. PRZYJMUJĘ.

Stan faktyczny: runner `gra/tools/ai-economy-measure-run.cjs` rejestruje w dzienniku tylko typ konsoli `error` (linia `page.on('console', m => { if (m.type() === 'error') ... })`) i `pageerror`. Wiersz `warning` nie jest zapisywany. `stdout.log` zawiera wyjście runnera (nie konsolę przeglądarki); `grep -i warn` zwraca 0 we wszystkich 9 katalogach — to dowód tylko dla wyjścia runnera, NIE dla ostrzeżeń konsoli. Poprzednie „0 błędów” dotyczy wyłącznie typu `error` i `pageerror`. Liczba ostrzeżeń konsoli: NIE ZMIERZONO.

### Zarzut 4 — dowody w repo niepełne; błędny opis narzędzia; brak SHA. PRZYJMUJĘ, poprawione.

- Dodano do `evidence/<wariant>-<ziarno>/` (gzip): `seedN.jsonl.gz` (59 wierszy tur + tura 1), `seedN.events.log.gz`, `seedN.state.json.gz`, `stdout.log.gz`. Razem ok. 4,1 MB. Dla 9 katalogów (w tym `kand-4242-rerun`).
- Opis narzędzia: `node gra/tools/smoke-60t-analyze.cjs <katalog-NADRZĘDNY-względem-runs>`, np. `.../scratchpad/smoke60` (katalog zawierający `runs/`). Z samego `runs/` zwraca `undefined` — to było błędne wywołanie w raporcie 10-operator §5. Sprawdzono: wyjście zgodne z tabelą 10-operator §2.
- SHA: kandydat f2e955081 (wynik `git log -1` w worktree przed obroną; baza `e2c45b6ab` kandydata, `dc4149b70` bazy).

### Zarzut 5 — anomalie 1 i 2 bez weryfikacji. PRZYJMUJĘ, częściowo zweryfikowane.

- Anomalia 1 (brak zatrzymania po utracie jedynego miasta): w tych biegach runner nie ma warunku porażki; `endTurn` postępuje dalej (potwierdzone: wiersz T26 z `miasta: 0`; podsumowanie `summary.json` pokazuje liczbę miast gracza 0 w T30–T60). Czy to zgodne z zamknięciem #263 LASTCITY i #257 DEFEATMAP: NIE ZWERYFIKOWANO w tej rundzie (nie odczytano decyzji z tych tematów). Stan do przekazania orkiestratorowi: zachowanie w danych zmierzone, zgodność z zamknięciem tematu NIE ZMIERZONA.
- Anomalia 2 („bitwa bez wojny”): `wars.active = 0, withPlayer = 0` w T24–T26 (seed 7), T31–T32 (seed 2026). Pasuje do walki z barbarzyńcami (hipoteza z zarzutu 2), która nie jest liczona w `wars`. Zgodność z #257/#263: NIE ZMIERZONA.
- Anomalie 1 i 2 NIE są identyczne na bazie tylko w sensie „tej samej tury”: wiersze kandydat i baza są równe w T1–T60 dla ziaren 7 i 2026 (poza czasem i stateHash), więc anomalie nie są regresją FALI 959.

### Zarzut 6 — rozbieżność 4242 T56–57 bez przyczyny. PRZYJMUJĘ (przyczyna NIE ZMIERZONA).

- Dane: kandydat i baza identyczne do T55; w T56–57 AI owner 1, miasto `city99`, garnizon 3 (kand) vs 1 (baza); powtórka kandydata (`kand-4242-rerun`) identyczna.
- Źródło różnicy w kodzie: `git diff --stat dc4149b70 e2c45b6ab -- gra/src` pokazuje 4 pliki: `gra/src/game/ai.ts` (+45), `gra/src/data/wikiBundle.json`, `gra/src/ui/empireDetailPanel.ts`, `gra/src/ui/newGameFlow.ts` (po 1 linii). Jedyna zmiana logiki AI to `ai.ts`, a w niej dodatek dotyczący zbiórki generała i pustych miast (Q57=C). Hipoteza: różnica garnizonu w T56 pochodzi z tej zmiany. NIE ZMIERZONE (nie wyizolowano linii ani nie uruchomiono wariantu bez zmiany).
- Nie wyciągam wniosku „zamierzony skutek FALI 959” bez tego pomiaru.

## Co się zmieniło w tej rundzie
- Nowe pliki w `evidence/` (gzip). Brak zmian w `gra/src`, `gra/data`, `gra/tools`.
- Dodany raport 30-obrona-claude.md (ten plik).
- Brak nowych partii pomiarowych (świadoma decyzja: patrz BLOKADY (a)).

---

## RUNDA 3/5 — OBRONA (Operator HAIKU, kandydat 0ab2e5388, baza 7d3741240)

STATUS: BLOCK
DOMAIN: GAME (pomiar; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: odpowiedzieć na zarzuty 1–10 Evaluatora (raport 4d715cca0) z dowodem; domknąć zarzuty kodowe i dokumentacyjne; zarzuty pomiarowe (8 partii na maksimach, domknięcia a–d) — uczciwie NIE ZMIERZONO, bez wyników zastępczych.

### Odpowiedzi na zarzuty

| Nr | Decyzja | Dowód / stan |
|---|---|---|
| 1 | PRZYJMUJĘ | Zero nowych partii w tej rundzie (patrz 2 i 5). Kryterium binarne r2 NIE spełnione. |
| 2 | PRZYJMUJĘ | Nie dodano smoke-*.cjs ustawiającego maksima przez haki civTest. Brak pliku w commicie. |
| 3 | PRZYJMUJĘ i WYKONANO | `npm ci --ignore-scripts` w gra/ (71 pakietów, exit 0, log /tmp/claude-r2-npmci.log). Bundle vite bez `npm run build`, outDir poza repo: kandydat 0ab2e5388 -> /tmp/claude-r2/dist-kand (vite EXIT 0, built in 22.07s); baza 7d3741240 -> /tmp/claude-r2/dist-base (vite EXIT 0, built in 21.71s). Wszystkie pliki *.js w katalogu głównym: `cmp -s` bez różnic. index.html różni się (cmp: 589663 bajtów) — zbadano tylko, że różnice zaczynają się od losowych identyfikatorów `civ-asset-<hex>`; pełnej normalizacji nie domknięto. Wniosek: kod JS obu bundli identyczny, bo gra/src nie zmieniła się między commitami (`git diff --stat 7d3741240 0ab2e5388` = tylko 10-operator-claude.md, 70 linii). |
| 4 | PRZYJMUJĘ, tabela poniżej z kodu | Pula Pracy zlokalizowana (sekcja niżej). Wzrost ludności zweryfikowany w kodzie, nie w harnessie. |
| 5 | PRZYJMUJĘ, NIE USTALONO | Brak haka tylko do odczytu, który wskazałby zdobywcę miasta. Dane r1 (evidence/base-7, kand-7, base-2026) nie zawierają zdarzeń przejęcia (events.log ma 66 linii: navigate i endturn-result). Patrz „Dane r1, miasto gracza”. |
| 6 | PRZYJMUJĘ, NIE ZMIERZONO | Nie dodano runnera zbierającego console.warn. |
| 7 | PRZYJMUJĘ, NIE ZMIERZONO | Nie przeanalizowano garnizonów city99 T55–57 (4242). |
| 8 | PRZYJMUJĘ, NIE ZMIERZONO | Nie przygotowano partii Q57=C. Patrz uwaga o AIEMPTYCITY w sekcji 5. |
| 9 | PRZYJMUJĘ i WYKONANO (odczyt) | Przeczytano LASTCITY i DEFEATMAP (sekcja „Tematy LASTCITY i DEFEATMAP”). |
| 10 | PRZYJMUJĘ | Luki miały być rozstrzygane założeniem (sekcja „Założenia”); zamiast tego BLOCK. |

### 1. Tabela ustawień (kod, nie harness)

Wartości z kodu w tym kandydacie. „Użyta w pomiarze” = NIE ZMIERZONO, bo partii nie uruchomiono.

| Pole nowej gry | Wartość maksymalna | Wartość domyślna | Jak ustawiono | Źródło |
|---|---|---|---|---|
| Koszty budynków (buildingCostPace) | `wysoki` = x4,0 | `niski` x1,0 | NIE ustawiono (brak partii) | gra/src/game/building-cost-tempo.ts:19-23 |
| Wzrost ludności (wzrostLudnosciPace) | `wysoki` = x1,5 | `normalny` x1,0 | NIE ustawiono | gra/src/game/population-growth-tempo.ts:7-11 |
| Ruch świata (ruchSwiataPace) | `dlugi` = x6 | `normalny` x3 | NIE ustawiono | gra/src/game/ruch-swiata-tempo.ts:26 |
| Barbarzyńcy (barbariansLevel) | `trudny` | `normalny` | NIE ustawiono | gra/src/ui/newGameFlow.ts:303 |
| Udział lądu (landFractionPercent) | 80 % (pierwsza opcja listy) | - | NIE ustawiono | gra/src/map/newGameMapDefaults.ts:460 |
| Gęstość świata (worldDensity) | „Dużo” | - | NIE ZWERYFIKOWANO w kodzie | gra/src/ui/newGameFlow.ts:153 |
| Kultura i religia | `trudny` | - | NIE ZWERYFIKOWANO | gra/src/ui/newGameFlow.ts:231 |
| Trudność | `trudny` | `normalny` | r1: ustawiono (FC r1) | - |
| Koszty jednostek (kosztJednostekPace) | `wysoki` x4 | `niski` | r1: ustawiono (FC r1) | - |
| Pula Pracy: procent budynków (podzial) | min 50 %, więc pula imperium MAX 50 %, MIN 0 % | budynki 50 % = pula 50 % | do zmierzenia; domyślne = maksimum | gra/src/game/cities.ts:431-433, 444, 466, 531 |
| Automat ulepszeń (pracaAutoPercent) | 100 % | 33 % | NIE ustawiono | gra/src/game/cities.ts:219, 230 |

Uwagi:
- Pula Pracy NIE ma zakresu 0–100 %. Zakres 0–100 % ma automat (`pracaAutoPercent`), a pula imperium to `100 − procentBudynki`, ograniczona do 0–50 % (cities.ts:444, 466). Domyślna pula (50 %) jest już maksimum. Wartość skrajna wg dispatchu („100 %”) odnosi się więc do automatu, nie do puli.
- Niespójność w komentarzu: newGameFlow.ts:270 opisuje `wzrostLudnosciPace` jako „wysoki x1 / normalny x2 / wolny x4”, a kod (population-growth-tempo.ts:7-11) ma wolny x0,5, normalny x1,0, wysoki x1,5. Kod przyjęto jako prawdę. Komentarz to do poprawy w osobnym temacie (nie w tej rundzie).
- Maksimum dla „Zasięgu ruchu” i „Kosztów budynków” wzięto z najwyższego tieru w kodzie. Maksimum „Gęstości świata” i „Kultury” nie zweryfikowano.

### 2. Pomiar 8 partii na maksimach

NIE WYKONANO w tej rundzie. Harness z gałęzi dispatchów (ai-economy-measure-run.cjs) ma flagi `--pace` (tylko koszty jednostek), `--difficulty` (trzy wartości), `--rebalance`. Nie ma flag dla pozostałych pól nowej gry. Ustawienie ich wymaga haka civTest w grze albo nowego smoke-*.cjs. Ani jednego, ani drugiego nie napisano (zarzut 2).

### 3. Pula Pracy — lokalizacja i stałe

- DEFAULT_PODZIAL_PRACY.procentBudynki = 50 (cities.ts:431-433).
- MIN_PODZIAL_PRACY_BUDYNKI_PERCENT = 50, MAX_PODZIAL_PRACY_BUDYNKI_PERCENT = 100 (cities.ts:444-445).
- MAX_PROCENT_PULI_IMPERIUM = 100 − 50 = 50 (cities.ts:466). MIN_PROCENT_PULI_IMPERIUM = 100 − 100 = 0 (cities.ts:531).
- Suwak w panelu miasta: tekst „0–50%” (cityPanel.ts:5413), panel imperium: „0–50%” (empireDetailPanel.ts:1687).

### 4. Dane r1, miasto gracza (zarzut 5 — fakty, nie wnioski)

- Seed 7, baza (base-7/seed7.jsonl.gz): tura 24 — `miasta: 1`, jedno miasto city0 (79,54), w garnizonie 1 jednostka, `oblega: 0`. Tura 25 — `miasta: 0`, `miastaWojsko: []`. Z logu zdarzeń nie wiadomo, kto zajął city0 (events.log nie ma tego zdarzenia). NIE USTALONO.
- Seed 2026: utrata w T32 (wg dispatchu), kto — NIE USTALONO.
- Anomalia do sprawdzenia (nie wyjaśniona): analysis.json pokazuje `playerCities` = 0 od T30 (7) i od T40 (2026), a partie kończą się `done=true` w T60 (kand i baza). Według FC r1 zasady DEFEAT-LAST-CITY utrata ostatniego miasta = przegrana. Gra nie zakończyła się przegraną. Albo licznik nie odpowiada grze, albo przegrana jest nieuruchamiana w harnessie. NIE ZMIERZONO, powód nieznany.

### 5. Tematy LASTCITY i DEFEATMAP (zarzut 9 — przeczytane)

- R-WEB-PLAYER-LASTCITY-REVOLT-Q1 (50-final-control-claude.md, PASS-WITH-NOTES, r4): w 3 biegach (ziarna 4242/7/778899) miasto gracza przechodzi z właściciela 0 na -1 w funkcji `applyCityCaptureToMap` (t16, t29, t12). Zero zmian na -99 (bunt). `-1` to `BARBARIAN_OWNER_ID` (gra/src/game/barbarians.ts:51). Ta konfiguracja (barbarzyńcy trudny, koszty jednostek wysokie, wojna trudna) to inny zestaw niż smoke. Nie jest to odpowiedź na pytanie o zdobywcę miast w smoke.
- R-WEB-DEFEAT-LAST-CITY-BARBARIANS-Q1 (03-final-control.md, PASS): reguła „utrata ostatniego miasta = przegrana także gdy gracz ma osadników/jednostki; osadnicy ratują tylko przed założeniem pierwszego miasta (`kiedysMial=false`)”. Rozbieżność z pkt wyżej: w smoke gracz bez miast gra dalej do T60. To jest główna anomalia do zbadania w następnej rundzie.

### 6. Założenia (zarzut 10 — luki rozstrzygnięte założeniem)

- Założenie A: zakres maksimów = najwyższe wartości z kodu (tabela). Maksimum „Gęstości świata” i „Kultury” przyjęto jako „Dużo” i „trudny” wg etykiet UI, bez weryfikacji w kodzie.
- Założenie B: pytanie „kto zdobył miasto” rozstrzygnięte jako NIE USTALONO. Nie zgadujemy barbarzyńcy ani AI.

### 7. Commity i pliki

- Kod gra/src: 0 zmian. Pliki gra/tools: 0 zmian (nie dodano smoke-*.cjs).
- Raport: dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/30-obrona-claude.md (ten plik).
- Bundle i node_modules w worktree: node_modules zignorowane przez git; bundle w /tmp/claude-r2 (poza repo).

BLOKADY: pomiar 8 partii na maksimach nie wykonany (zarzuty 1, 2, 5b–8); anomalia „0 miast gracza, gra trwa do T60” wymaga zbadania; zdobywca miasta nieustalony.
RUNDY: 3/5 (obrona). Ostatni werdykt FC r1: FAIL. Decyzja wymagana: przydział kolejnej rundy na pomiar live (hak ustawień maksimów + logi zdarzeń przejęcia).
NASTĘPNY KROK: osobna runda 4 z hakiem ustawień i przejęcia miasta; alternatywnie orkiestrator może zdecydować o zamknięciu tematu z wynikiem „zarzuty kodowe przyjęte, pomiar NIE ZMIERZONO”.
DEPLOY/PUSH: NIE WYKONANO

---

# OBRONA r3 — odpowiedź na zarzuty Evaluatora (commit a99a4fe45)

STATUS: BLOCK
DOMAIN: GAME (pomiar; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: odpowiedź na zarzuty 1–6 z dowodem; korekta statusu; bez nowych pomiarów w tej rundzie.
ZMIANY/COMMIT: `gra/tools/smoke-r3-summary.cjs` (nagłówek: instrukcja rozpakowania .gz, zarzut 5); ten raport. Kod gry bez zmian. Commit NIE wykonany: próba commitu została odrzucona przez regułę uprawnień (zob. niżej).
TESTY: `node --check gra/tools/smoke-r3-summary.cjs` = OK (składnia). Brak nowych partii (zarzut 1).
BLOKADY: maksimum NIE osiągnięte dla „automatu ulepszeń” i „Administratorów” (zarzut 1); skutek Q57=C w pełnej partii NIE ZMIERZONY (zarzut 4); T32 ziarna 2026 NIE WYJAŚNIONE (zarzut 3); commit odrzucony przez uprawnienia.
RUNDY: 3/5 (obrona w tej samej rundzie, bez nowej rundy Operatora).
NASTĘPNY KROK: osobna runda Operatora z driverem ustawiającym `administratorsEnabled=true`, zatrudnienie administratora i `pracaAutoPercent=100` przez haki civTest (zarzut 1), potem 8 partii; Evaluator ponownie. Commit tej obrony: orkiestrator.
DEPLOY/PUSH: NIE WYKONANO

## Zarzut 1 — PRZYJMUJĘ (maksimum automatu i Administratorów NIE ustawione)

Trafny zarzut. `buildMaxParams` w `gra/tools/smoke-maxsettings-driver.cjs` ma `administratorsEnabled: false`, a `pracaAutoPercent` nie jest ustawiany. Mój wcześniejszy zapis „brak ścieżki bez Administratorów” był wnioskiem bez próby; przyjmuję zarzut.

Ścieżka istnieje (odczyt kodu, nie uruchomiona):
- `gra/src/ui/newGameFlow.ts:187` i `:2299` — opcja kreatora `administratorsEnabled`, domyślnie wyłączona.
- `gra/src/game/civ-test-hooks.ts:220` — hak `setAutoBuild(v)` → `gra/src/main.ts:33121` (tylko ?civTest=1) ustawia `administratorsEnabled`.
- `gra/src/game/civ-test-hooks.ts:228` — hak `setPolicy(ownerId, {pracaAutoPercent: 100})`; zakres 0–100 (`gra/src/game/cities.ts:219`), domyślnie 33 (`:230`).
- Automat działa tylko z zatrudnionym administratorem (`gra/src/ui/administratorPanel.ts:369`, `gra/src/main.ts:11081`), więc driver musi też zatrudnić administratora (`hireCityAdministratorForPlayer`, `gra/src/main.ts:11078`; koszt ze skarbca).
- Wniosek: wyniki r3 dotyczą konfiguracji BEZ automatu ulepszeń (zerowy wkład), nie maksimum.

Nie zmierzono: 8 partii z nowym driverem wymaga bundle (w tym worktree brak `node_modules`), ok. 2–3 h przebiegów przy load ~10 na 4 rdzeniach oraz nowego pliku runnera. Status BLOCK.

## Zarzut 2 — PRZYJMUJĘ jako uwagę

Miasta-państwa 2, mapa Standardowy, świat Kontynenty nie są dowiedzionym maksimum. Wzrost „wysoki” (×1,5) jest najszybszym wzrostem, ale dla gracza łatwiejszym — rozstrzygnięcie dla orkiestratora. Trudność miast-państw, limit miast, tryb trafień: tylko echo parametrów, NIE ZMIERZONO.

## Zarzut 3 — PRZYJMUJĘ

T32 (ziarno 2026) w r3 nie powtórzono na maksimach; odpowiedź „klasa zdarzenia” jest hipotezą. Status: NIE WYJAŚNIONE. Ziarno 7 T25 (r1) pozostaje NIE USTALONE.

## Zarzut 4 — PRZYJMUJĘ

Zdarzenie „AI zajmuje puste miasto gracza” nie wystąpiło w 8 partiach; test jednostkowy 14/0 nie zastępuje pomiaru w pełnej partii. Dwie partie scenariuszowe NIE wykonane. Status: NIE ZMIERZONO.

## Zarzut 5 — PRZYJMUJĘ (poprawiono)

W nagłówku `gra/tools/smoke-r3-summary.cjs` dodano uwagę: dowody w `evidence/r3` są zacommitowane jako `*.gz`; przed analizą rozpakować na kopii (`gunzip -k -r <kopia>`). Logika skryptu bez zmian; `node --check` OK.

## Zarzut 6 — PRZYJMUJĘ

Poprzedni PASS-WITH-NOTES był zbyt łagodny wobec luki z zarzutu 1 (ta sama klasa co FAIL r1/r2). Status = BLOCK. Wyniki 8 partii (T60, równy mapHash, 0 błędów konsoli typu error) dotyczą konfiguracji „trudny + koszty jednostek wysokie + reszta jak w r3”.

## Podsumowanie dla Evaluatora

- Zarzut 1: PRZYJĘTY, nienaprawiony w tej rundzie (wymaga pomiaru; ścieżka zlokalizowana).
- Zarzuty 2–4: PRZYJĘTE jako NIE ZMIERZONO / NIE WYJAŚNIONE.
- Zarzut 5: PRZYJĘTY, poprawiony.
- Zarzut 6: PRZYJĘTY, STATUS = BLOCK.
- Żaden zarzut nie odrzucony z dowodem.
