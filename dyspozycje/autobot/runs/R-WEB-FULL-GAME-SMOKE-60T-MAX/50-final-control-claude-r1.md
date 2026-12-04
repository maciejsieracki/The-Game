# R-WEB-FULL-GAME-SMOKE-60T-MAX — Final Control (runda 2/5)

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: pełne 60-turowe partie na MAKSYMALNYCH ustawieniach, kandydat FALI 959 vs baza; wykryć anomalie przed zgodą na wdrożenie.
ZMIANY/COMMIT: oceniany kandydat 7d3741240 (baza e2c45b6ab52ad01a288f44250208b0bbd888b63f). Raport FC: ten plik.
TESTY: patrz niżej (własne kontrole FC, liczby z surowego wyjścia).
BLOKADY: ustawienia maksymalne niespełnione (zarzut 1, przyjęty przez obronę, nienaprawiony); przyczyna utraty miasta gracza nieustalona; ostrzeżenia konsoli NIE ZMIERZONO; przyczyna rozbieżności 4242 T56-57 NIE ZMIERZONA.
RUNDY: 2/5
NASTĘPNY KROK: runda 3 tego samego ID — pomiar przy rzeczywistych maksimach (hak/parametry startGame, sprawdzenie które pola przyjmuje), z odczytem właściciela utraconego miasta (w tym owner -1) i zliczaniem ostrzeżeń konsoli.
DEPLOY/PUSH: NIE WYKONANO

## Kontrole własne FC

- `git merge-base --is-ancestor e2c45b6ab 7d3741240`: ANC_OK.
- `git diff --stat e2c45b6ab..7d3741240`: 51 plików, +1126/-0; wyłącznie `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/**` oraz `gra/tools/smoke-60t-analyze.cjs`, `gra/tools/smoke-60t-compare.cjs`.
- `git diff --name-only e2c45b6ab..7d3741240 -- gra/src gra/data`: 0 plików. Allowlista zachowana.
- `git diff --check` na `gra/tools`: czysto; `node --check` obu narzędzi: OK.
- tsc i 5 bramek referencyjnych: NIE URUCHAMIANO — kandydat nie zmienia żadnego pliku `gra/src`/`gra/data`, więc wynik byłby identyczny z bazą e2c45b6ab (kod gry bajt w bajt ten sam). To świadome pominięcie, nie wynik.
- Dowody w repo: 9 katalogów `evidence/*`, w każdym `seed*.jsonl.gz` ma 59 wierszy (liczone `zcat | wc -l`); `grep -ci warn` w `stdout.log.gz` = 0 w 9/9 (to wyjście runnera, nie konsola przeglądarki).
- Spot-check ziarno 7 (kand): wiersze T25-T27 mają `owners[0].miasta = 0`, `jednostkiWojskowe = 0`; w T26 `endTurnHelper.battle = 1`. Zgodne z tabelą Operatora.

## Ocena zarzutów Evaluatora (bez etykiet ról)

1. Ustawienia maksymalne tylko częściowo — ZASADNY, NAPRAW. Obrona to przyjmuje i sama stwierdza, że stała zasada testowania (2026-11-26) nie jest spełniona: maksimum miały tylko trudność i koszty jednostek (x4); koszty budynków x1 (maks. x4), ruch świata krótki (maks. długi), barbarzyńcy normalny (maks. trudny), ląd 30 (maks. 80), gęstość Normalnie (maks. Dużo), kultura domyślna; suwak Pracy niezlokalizowany. Cel tematu to „maksymalne ustawienia”; wynik dotyczy innej konfiguracji, więc nie może uzasadniać decyzji o FALI 959 jako pomiar na maksimum. Nie naprawione w tej rundzie (obrona odroczyła do nowej rundy) — to powód FAIL. Uwaga: przy brakujących polach w `startGame` wymagany jest zapis, które pola hak faktycznie przyjmuje.
2. Utrata miasta gracza bez „przez kogo” — ZASADNY, ODDANY częściowo: obrona poprawiła wniosek (wycofała tezę o przejęciu przez AI; `to: null`), uczciwie oznaczyła NIE USTALONO. Hipoteza barbarzyńców niezweryfikowana (owner -1 nie jest w `owners`). Do domknięcia w rundzie 3.
3. Ostrzeżenia konsoli — ZASADNY, ODDANY: poprawnie opisane jako NIE ZMIERZONO (runner loguje tylko `error`/`pageerror`). Brak naprawy, bo wymaga zmiany runnera (nowy plik smoke-*.cjs).
4. Dowody niepełne, błędne użycie narzędzia, brak SHA — NAPRAWIONE: evidence dodane (59 wierszy ×9), poprawne użycie (katalog nadrzędny względem `runs/`), SHA podane. Uwaga formalna: raport obrony odsyła do „pola sha w wyniku”; ostateczny SHA = 7d3741240.
5. Anomalie 1-2 niezweryfikowane względem #257/#263 — ODDANY: obrona pokazała, że kandydat i baza są identyczne w T1-T60 dla ziaren 7 i 2026, więc to nie regresja FALI 959; zgodność z #257/#263 NIE ZMIERZONA (kandydaci BŁĘDU GRY lub artefaktu runnera pasywnego gracza). Do rundy 3.
6. Rozbieżność 4242 T56-57 — ODDANY z notatką: różnica powtarzalna (rerun identyczny), hipoteza ai.ts (+45) niepotwierdzona; obrona słusznie nie ogłasza jej zamierzonym skutkiem FALI 959. Wymaga izolacji (wariant bez zmiany ai.ts).

## Co jest ważne w danych (w granicach zmierzonej konfiguracji)

- 8/8 partii doszło do T60, mapHash równy w 4/4 parach, kand = baza w 3 z 4 ziaren (59/59 wierszy), w 4242 różnica dopiero od T56. Brak NaN/ujemnych zasobów w zmierzonej konfiguracji.
- Q57=C w pełnej partii nadal NIE ZMIERZONY: w żadnej partii AI nie zajęło pustego miasta gracza.

## Werdykt

FAIL (zarzut 1: ustawienia maksymalne niespełnione i nienaprawione; stała zasada testowania). Dane są użyteczne jako pomiar „trudny + koszty jednostek x4 + reszta domyślna/minimalna”, bez rozstrzygnięcia o FALI 959 na maksimum. Nie jest to regresja kandydata względem bazy w zmierzonych partiach.

## UWAGI-DLA-ORKIESTRATORA

- FALA 959 jest już wdrożona na ROBOCZĄ (#313); ten pomiar nie wykazał regresji, ale też nie spełnia wymogu maksimum — nie cytować go jako pokrycia „na maksimum”.
- Runda 3 powinna być małym, wąskim tematem: parametry startGame (maksima), logowanie właściciela miasta gracza z owner -1, zliczanie ostrzeżeń konsoli, izolacja 4242 T56.
