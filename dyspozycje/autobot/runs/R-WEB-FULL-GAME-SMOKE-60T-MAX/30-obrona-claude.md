# R-WEB-FULL-GAME-SMOKE-60T-MAX — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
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
