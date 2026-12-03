# R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1 — Operator (Claude), runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar + analiza; bez zmian w gra/src i gra/data)
TEMAT: R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1
GOAL: ustalić, dlaczego miasta-państwa o egipskich nazwach (ownerId 9, 10, 11) rosną mocniej przy graczu-Egipcjaninie niż przy graczu-Grekach, i rozstrzygnąć przyczynę (a/b/c/d) danymi i kodem.
ZMIANY/COMMIT: tylko ten plik raportu (allowlista: runs/R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1/**). Brak zmian w gra/src, gra/data, gra/tools. Kod bazowy: origin/main 4aadd3f01 (FALA 953), checkout detached.

## Metoda

1. Dane: 4 pełne przebiegi z poprzedniej rundy (R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1, gałąź dispatchów claude/sprawdzenie-funkcjonalnosci-ek4ra0, evidence/run-{egipt,grecy}-{4242,1337}.json, 30 tur, checkpoint co turę) oraz 2 przebiegi maksymalne (evidence/max/, 20 tur, civTypesCount 14). Analiza JSON skryptem w scratchpadzie (node, bez zmian w repo).
2. Pary miast-państw dopasowane PO POZYCJI (q,r): w obu wariantach T1 te same współrzędne (seed 4242: (58,30), (58,35), (63,35); seed 1337: (39,34), (41,42), (44,34)); ownerId 9/10/11 w wariancie domyślnym.
3. Kod: ścieżka przypisania cywilizacji miastom-państwom (gra/src/main.ts) i ścieżka wzrostu zależna od cywilizacji właściciela (gra/src/game/population-growth-v85.ts, gra/data/population-growth-civ-bonuses.json, gra/data/civ-matrix.json).
4. NIE_ZMIERZONO w tej rundzie: nowy przebieg w Chromium (nie wykonano; wyniki z poprzedniej rundy, zgodne z tym samym harnessem — poprzedni Evaluator potwierdził powtarzalność 0 różnic w T30 na kopii); rozkład efektu na składowe (era-bonus vs limit populacji) przez eksperyment z hakiem (wymagałby kopii z dodatkowym odczytem — nie wykonano).

## Tabela par miast-państw (wariant domyślny, populacja; w nawiasie: pozycja = ta sama w obu wariantach)

Seed 4242 (pozycje: P1 (58,30), P2 (58,35), P3 (63,35)):

| tura | egipt P1 | egipt P2 | egipt P3 | egipt suma | grecy P1 | grecy P2 | grecy P3 | grecy suma | różnica |
|---|---|---|---|---|---|---|---|---|---|
| T5  | 1 | 1 | 1 | 3  | 1 | 1 | 1 | 3  | 0 |
| T10 | 3 | 2 | 3 | 8  | 3 | 2 | 2 | 7  | +1 |
| T15 | 5 | 5 | 5 | 15 | 5 | 4 | 5 | 14 | +1 |
| T20 | 6 | 6 | 6 | 18 | 5 | 5 | 5 | 15 | +3 |
| T25 | 6 | 6 | 7 | 19 | 5 | 5 | 5 | 15 | +4 |
| T30 | 6 | 6 | 10 | 22 | 5 | 5 | 6 | 16 | +6 |

Seed 1337 (pozycje: P1 (39,34), P2 (41,42), P3 (44,34)):

| tura | egipt P1 | egipt P2 | egipt P3 | egipt suma | grecy P1 | grecy P2 | grecy P3 | grecy suma | różnica |
|---|---|---|---|---|---|---|---|---|---|
| T5  | 1 | 1 | 1 | 3  | 1 | 1 | 1 | 3  | 0 |
| T10 | 2 | 3 | 3 | 8  | 1 | 2 | 3 | 6  | +2 |
| T15 | 3 | 5 | 5 | 13 | 2 | 4 | 4 | 10 | +3 |
| T20 | 4 | 7 | 6 | 17 | 3 | 5 | 5 | 13 | +4 |
| T25 | 5 | 10 | 6 | 21 | 4 | 5 | 5 | 14 | +7 |
| T30 | 6 | 10 | 6 | 22 | 5 | 5 | 5 | 15 | +7 |

Miasto gracza (T30): egipt 5 / grecy 4 (seed 4242); egipt 5 / grecy 4 (seed 1337).

Uwaga: poziom racji (poziomRacji) jest w obu wariantach ustawiany tą samą ścieżką (setOwnerRation 6 na starcie) i potem obniżany przez grę w zależności od żywności; różnice racji w tabelach są SKUTKIEM rozwoju populacji, nie przyczyną.

Max (civTypesCount 14, 20 tur, seed 4242): miasta-państwa o ownerId 53–55 (nazwy zgodne z cywilizacją gracza: egipt Teby/Heliopolis/Abydos; grecy Sparta/Korynt/Teby):
- T10: egipt 2+3+2 = 7; grecy 2+3+2 = 7 (różnica 0)
- T20: egipt 7+6+5 = 18; grecy 6+5+5 = 16 (różnica +2)
Grupa ownerId 9 (9 miast, nazwy hetyckie w obu wariantach, suma 16 w obu) NIE różni się — to inna grupa (AI-major/kopia typu), nie miasta-państwa tej samej cywilizacji co gracz. Raport poprzedniej rundy „16 vs 16 przy maksimum” dotyczył właśnie tej grupy, stąd nie pokazywał asymetrii.

## Przyczyna (rozstrzygnięcie danymi i kodem)

### (a) TAK — przyczyna główna: miasta-państwa „tego samego typu" dostają cywilizację gracza

Kod, gra/src/main.ts:
- ~l. 12020: `const rivalCivId = isSecondFounder ? (secondHumanCivIdForRivals ?? _menuCivId) : _menuCivId;` (funkcja `spawnPendingSameTypeRivals`, komentarz: państwa wokół stolicy „tego samego typu" jak gracz).
- ~l. 12090: `aiOwnerCivMap.set(ownerId, rivalCivId);` oraz `simplifiedDiplomacyOwners.add(ownerId)` — miasta-państwa (ownerId 9–11) dostają `civ` = cywilizacja gracza.
- ~l. 10659 `civKeyForOwnerId` i ~l. 21356 / 45962 (`ownerCivByOwnerId: ownerCivMap`) — wzrost i matryca populacji czytają cywilizację WŁAŚCICIELA miasta z tej samej mapy `aiOwnerCivMap`. Miasto-państwo więc dziedziczy premie cywilizacji gracza.

Dane i parametry cywilizacji wpływające na wzrost (gra/data):
- population-growth-civ-bonuses.json, premia cywilizacja–epoka (pkt/turę, epoki kamień/brąz/żelazo): `egipt` [2, 3, 4], `grecy` [1, 2, 3]. Różnica: +1 pkt/turę w każdej epoce. Wyjaśnia, dlaczego różnica zaczyna się od T10 (era kamienia) i rośnie; w wiedzy z poprzedniej rundy tempo wysokie daje ×1,5 (zgodne z obserwowanym +1,5 p.p.).
- civ-matrix.json, parametr `lud_limit_populacji`: `egipt` = 2, `grecy` = 1 (pozostałe parametry populacji lud_wzrost/lud_spadek/lud_zdrowie/lud_zadowolenie = 0 w obu). Efekt: +1 do limitu populacji miasta-państwa → wyższy sufit wzrostu w T20+ (zgodne z przewagą w T25–T30, np. miasto P3 pop 10 vs 6 na seed 4242).

Wniosek: ten sam mechanizm tłumaczy obie różnice (T10–T20 przez premię epokową, T20–T30 przez limit populacji). Ilościowego podziału (ile z różnicy z której składowej) NIE rozstrzygnięto — NIE_ZMIERZONO (wymaga eksperymentu z hakiem, nie wykonano w tej rundzie).

### (b) Pola/teren — NIE (wykluczone przez konstrukcję pomiaru)
Pozycje startowe i mapa identyczne w obu wariantach (ta sama współrzędna, ten sam seed; ustalone w T1). Różnica nie może pochodzić z innego terenu startowego. Nie zbadano pól w zasięgu w T10–T30 (NIE_ZMIERZONO).

### (c) Polityka racji — NIE jako przyczyna
Harness ustawia rację 6 identycznie dla wszystkich właścicieli w obu wariantach. Zapisane poziomRacji rozchodzą się dopiero po rozwoju populacji (skutek).

### (d) Losowość niezależna od cywilizacji — mała
Porównanie seedów: suma miast-państw przy egipt = 22 w obu seedach (4242 i 1337); przy grecy 16 vs 15. Rozrzut między seedami po stronie grecy to ±1 miasto-punkt; różnica między wariantami (6 i 7) jest większa niż ten rozrzut. Dwa seedy to za mało, by podać odchylenie standardowe — NIE_ZMIERZONO wielokrotnie z tym samym seedem.

## Ocena: błąd czy zamierzone?

Komentarz kodu wskazuje, że „państwa tego samego typu" są zamierzone jako odpowiedniki cywilizacji gracza (wybór cywilizacji gracza wpływa na to, jakie miasta-państwa powstają). Dziedziczenie premii wzrostu i limitu populacji przez te państwa jest natomiast efektem ubocznym mapowania `civ → właściciel`: obecny kod nie rozróżnia „nazwy/typu" od „premii gospodarczych". Rozstrzygnięcie: KANDYDAT BALANSU / DECYZJA WŁAŚCICIELA (czy miasta-państwa o cywilizacji gracza mają mieć jej premie wzrostu i limit populacji). Nie naprawiano (zakaz logiki gry w tym temacie).

Skutek w grze (do decyzji): przy graczu-Egipcjaninie trzy miasta-państwa tego samego typu rosną szybciej: po 30 turach o około 6–7 mieszkańców więcej w sumie (domyślnie); przy maksimum o około 2 mieszkańców więcej w T20 (grupa 53–55). Gracz-Grek widzi słabsze państwa tego typu.

## Testy i bramki
Brak testów asercyjnych (temat pomiarowy). Brak zmian kodu, więc bramki tsc/logic nie były wymagane; nie uruchamiano npm w gra/. Chromium w tej rundzie NIE uruchomiono (NIE_ZMIERZONO).

## BLOKADY
- Brak nowego przebiegu Chromium w tej rundzie (dane z poprzedniej rundy, wcześniejsza baza 108246343).
- Brak eksperymentu rozdzielającego składowe (a) (era-bonus vs limit populacji) — wymaga kopii z hakiem odczytu cywilizacji miasta-państwa.

## RUNDY
1/5 (Operator). Ostatni werdykt: brak (pierwsza runda).

## NASTĘPNY KROK
Evaluator (Sonnet): sprawdzić tabele względem JSON (4 + 2 pliki) i rozstrzygnięcie (a) względem main.ts l. ~12020/12090 i data/*.json; zdecydować, czy dołożyć rundę 2 z eksperymentem rozdzielającym (era-bonus wyzerowany dla CS vs limit populacji) w kopii poza repo.

## UWAGI-DLA-ORKIESTRATORA
- Pytanie ABC do właściciela (nie zadawać przez subagenta): czy miasta-państwa tego samego typu co gracz mają dziedziczyć premie wzrostu cywilizacji gracza (obecnie tak, +1 pkt/turę i +1 limit populacji dla Egiptu). Wariant A: zostawić (zamierzone); B: dziedziczyć tylko nazwy/wygląd, premie wzrostu wg neutralnej cywilizacji; C: wyłączyć limit populacji, zostawić premię epokową. Do ustalenia po decyzji o balansie.
- Zgłoszenie poza zakresem: gra/src/main.ts ma dwie ścieżki rivalCivId (isSecondFounder), co dla drugiego fotela zmienia cywilizację miast-państw na `secondHumanCivIdForRivals` — nie badano w tej rundzie.

DEPLOY/PUSH: NIE WYKONANO
