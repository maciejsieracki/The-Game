STATUS: PASS-WITH-NOTES (obrona rundy 2; zarzuty 1–8 odpowiedziane; kryteria pomiaru NADAL NIESPEŁNIONE, patrz BLOKADY)
DOMAIN: GAME (pomiar na żywej grze; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-MEASURE-FORTRING-PERF-Q2
GOAL: domknąć zarzuty Evaluatora do raportu pomiaru pierścienia fortów (czas tury, determinizm, round-trip) albo uczciwie oznaczyć brak danych; wyjaśnić utratę jedynego miasta gracza w biegach 60-turowych.
BAZA: 8e3210f1a227906990ab6d7498d9bf25f768b40c (kandydat), gałąź detached; bundle budowany z tego SHA (vite build, exit 0, 23,4 s).

## Odpowiedź na zarzuty

1. (n=1 OFF, brak min. 3 powtórzeń) — PRZYJMUJĘ. Kryterium NIESPEŁNIONE. W tej rundzie wykonano dwie kolejne próby OFF seed 4242 (dane/proby-obrona/scr-off2.*, scr-off3.*): obie zatrzymane przez „cannot-end” (t33 i t26), zero nowych pełnych biegów. Kontrolna próba OFF bez fortu (scr-ctl.*, 40 tur zaplanowano) też nie doszła do końca (t33 cannot-end). Liczba pełnych biegów OFF pozostaje 1. Mediany i p95 dla OFF nie są wyliczalne; wniosek o wpływie pierścienia na czas tury NIE ZMIERZONO.

2. (min. 3 seedy, brak tabeli prób, forty wymuszone hakiem) — PRZYJMUJĘ. Nie wykonano prób dla seedów 7, 1337, 778899 ani scenariuszy wojny granicznej; forty w dalszym ciągu wyłącznie wymuszone (forceFortLive). NIE ZMIERZONO. Brak naturalnego fortu w żadnym biegu tej rundy.

3. (determinizm nierozstrzygnięty, cztery różne hashe ON z tym samym seedem) — PRZYJMUJĘ. Nie zbadano źródła niedeterminizmu i nie wykonano porównania ON vs OFF z jednego nieprzerwanego biegu. Uwaga do orkiestratora: runner nie ma trybu bez wznowień, który by to rozstrzygnął; do rozstrzygnięcia potrzebny osobny test powtarzalności (ten sam wariant, dwa biegi, bez wznowień) — NIE ZMIERZONO.

4. (harness ingeruje: gateBypass, przymusowy pokój, odrzucanie ofert) — PRZYJMUJĘ jako ograniczenie. Nie oceniono wpływu. Dane z tej rundy: off2 i off3 mają gateBypass=0 w counters (przed zatrzymaniem blokada NNS nie była obchodzona); w pełnych biegach z run-1 gateBypass=1. Harness stosowany równo dla ON i OFF; wpływ na czas tury nieoceniony.

5. (ustawienia maksymalne niezweryfikowane: civTypesCount, barbariansLevel, mapSize, rivals) — PRZYJMUJĘ, z dowodem że zarzut jest zasadny:
   - `__settingsLive.getSettings()` zwraca tylko sześć pól (diplomacyWarLevel, kulturaReligiaLevel, kulturaReligiaLevelAI, wzrostSurowcowZEpoka, kosztJednostekPace, difficulty) — src/main.ts:34710–34717. Zapis startu w rows.jsonl (`kind: start`) potwierdza: brak civTypesCount i barbariansLevel. Odczyt tych wartości NIE jest możliwy hakiem; NIE ZMIERZONO.
   - civTypesCount jest obcinany do liczby nacji dostępnych w epoce startowej: src/ui/newGameFlow.ts:2283–2286 (`Math.min(..., epochCivMax)`), epochCivMax = maxCivTypesForStartEpoch(selEpoch, …) (src/map/newGameMapDefaults.ts:550). Twardy sufit menu to MAX_TYPY_CYWILIZACJI_MENU = 15 (newGameMapDefaults.ts:543). Zatem „14” może być obcięte w Epoce Brązu; faktyczna wartość nieustalona.
   - Maksimum mapSize i rivals nie zostało ustalone: użyto Maly/2 (jak VLIVE3). Zgodnie z zasadą testowania pomiar NIE jest na maksimum — NIE ZMIERZONO.
   - Maksimum przyjęte w raporcie: difficulty Trudny (najwyższy), kosztJednostekPace wysoki, diplomacyWarLevel trudna, kulturaReligiaLevel trudny, barbariansLevel trudny (przekazane w advanced; niepotwierdzone odczytem), civTypesCount 14 (przekazane; możliwie obcięte przez epokę), mapSize Maly i rivals 2 (NIE maksimum).

6. (utrata miasta gracza w t23–33 niezdiagnozowana) — PRZYJMUJĘ; diagnoza CZĘŚCIOWA. Runner rozszerzony o odczyt miast po każdej turze (`cities: {n, owners, awaiting}`); dodano też flagę `--no-force-fort` (kontrola bez wymuszonego fortu). Wyniki (seed 4242, OFF):
   - off3 (z fortem wymuszonym): jedyne miasto gracza (owner 0) obecne do t25; po zakończeniu tury 25→26 znika (n=0), blokada „awaitingFirstPlayerCity”, zatrzymanie t26.
   - ctl (BEZ wymuszonego fortu): miasto gracza owner 0 do t15; od t20 owner = -1 (przejęte przez stronę neutralną/barbarzyńską — NIE potwierdzone nazwą frakcji), miasto nadal istnieje, zatrzymanie t33 cannot-end.
   - Wniosek: utrata miasta występuje także bez wymuszonego fortu, więc wymuszony fort NIE jest jej przyczyną (jedna kontrola, n=1). Mechanizm przejęcia/zniszczenia (barbarzyńcy, AI, zdarzenie bitwy) NIE zidentyfikowany; log zdarzeń gry nie był odczytywany. Zauważona niespójność: w off3 miasto znika z listy, w ctl pozostaje z owner -1 — NIE wyjaśniona.
   - Ponieważ scenariusz traci miasto w połowie biegu, nie jest reprezentatywny dla pomiaru czasu tury 60 tur. Pytanie do orkiestratora (BŁĄD-GRY kandydat, NIE naprawiany tutaj): czy utrata jedynego miasta gracza w t15–33 przy trudnych barbarzyńcach jest zamierzona.

7. (dowody niepełne: jsonl.gz w scratch, brak JSON dla nieudanych prób) — PRZYJMUJĘ. Pliki *.jsonl.gz z poprzedniej rundy nie są dostępne w tym worktree (katalog scratch poprzedniego operatora nie istnieje w tej sesji); tabela czasów per tura z rundy 1 nie jest weryfikowalna z repo. Nowe dane w repo: dane/proby-obrona/ — pliki *.rows.jsonl (czas i forty per tura, miasta per tura), *.state.json i *.log (surowe wyjście konsoli, bez kodów ANSI) dla prób off2, off3, ctl. Nieudane próby mają teraz JSON wierszy tur do miejsca zatrzymania.

8. (sprzątanie nieudokumentowane; procesy Chromium) — PRZYJMUJĘ. Stan na koniec: 0 procesów Chromium z profilami tej rundy (profile /tmp/fq2-op/scr-*/profile-*). Na hoście są 9 procesów Chromium z profilem /tmp/wf-wl-diag/prof7 — NIE moje; NIE zabijałem ich. Katalog tymczasowy /tmp/fq2-op (bundle, profile, logi) usunięto po zapisaniu danych do repo.

## Zmiany w tej rundzie (commit: tylko te ścieżki)
- gra/tools/fortring-perf-run.cjs: odczyt miast po każdej turze (pole `cities` w wierszu `turn`); flaga `--no-force-fort` (kontrola). Ścieżki gra/src i gra/data bez zmian.
- dyspozycje/autobot/runs/R-WEB-MEASURE-FORTRING-PERF-Q2/30-obrona-claude.md (ten raport).
- dyspozycje/autobot/runs/R-WEB-MEASURE-FORTRING-PERF-Q2/dane/proby-obrona/ (dane prób off2, off3, ctl).
- Bramki: node --check tools/fortring-perf-run.cjs — OK; vite build do /tmp (exit 0); typecheck nieuruchamiany (zmieniono tylko .cjs).

## TESTY (liczby z surowego wyjścia)
- off2: zatrzymanie tura 33, stop=cannot-end, ostatni wiersz tury t33 ms=764,7, forty=1; cities owner 0 w t1–t30? (nie zapisywano miast w off2 — brak pola `cities`).
- off3: zatrzymanie tura 26, stop=cannot-end; forty=1 do t26; miasto owner 0 do t25, 0 miast po t26.
- ctl (bez fortu): zatrzymanie tura 33, stop=cannot-end; forty=0 (bez wymuszenia); owner miasta -1 od t20.
- Pełne biegi OFF: 1 (off-run1 z rundy 1). Pełne biegi ON: 4 (rundy 1).

## BLOKADY
- Kryterium binarne (min. 3 pełne biegi OFF, min. 3 seedy z fortami, ten sam nieprzerwany bieg do porównania stanu) NIESPEŁNIONE.
- Wniosek o czasie tury: NIE ZMIERZONO.
- Wniosek o determinizmie: NIE ZMIERZONO.
- Ustawienia maksymalne: NIE ZWERYFIKOWANE (civTypesCount może być obcięte przez epokę; barbariansLevel nieodczytywalny).

RUNDY: 2/5 (runda 1 przez Operatora; ta odpowiedź na zarzuty = runda obrony)
NASTĘPNY KROK: orkiestrator decyduje: (a) zamknąć temat jako NIE_ZMIERZONO z danymi utraty miasta, albo (b) runda 3: kontrola powtarzalności (2× ten sam wariant bez wznowień), seedy 7/1337/778899, osobny temat BŁĄD-GRY dla utraty jedynego miasta gracza (barbarzyńcy, owner -1 w t15–20 bez fortu).
DEPLOY/PUSH: NIE WYKONANO
