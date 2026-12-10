# R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1 — raport Operatora (runda 4/5)

STATUS: PASS-WITH-NOTES (pomiar częściowy: P1 tylko ziarno 4242; P2, P3 i liczniki handlu NIE ZMIERZONO)
DOMAIN: GAME (pomiar, gra/ bez zmian)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: porównać bazę 12af28608 z kandydatem łańcucha niebitewnego 26724737a w pełnych partiach AUTO 60 tur (sojusze, wojny, handel) oraz sprawdzić etykiety handlu na żywo.
ZMIANY/COMMIT: tylko runs/R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1/** (skrypty i wyniki pomiaru). gra/ nietknięta. SHA: patrz sekcja „Commit” na końcu.

## Konfiguracja pomiaru (P1)

- Harness: `pomiary/run-alliances.cjs` (kopia z ALLYDIAG-r1, f99101e41) + `live-harness-endturn.cjs`, uruchamiany przez `pomiary/lane-r4.sh` (sekwencja `pomiary/lanes-r4-seq.sh`). `GRA_DIR_OVERRIDE` wskazuje na gra/tools tego worktree, `--pw` na node_modules innego worktree (tylko odczyt, bez instalacji).
- Parametry: AUTO 60 tur, `--every 10`, `--pace wysoki` (koszt jednostek wysoki), `--difficulty trudny` (AI), `--diplo` domyślnie `trudna` (harness, nie podano jawnie), `--civ-types 8` (7 AI + gracz), `--endturn-helper 1`, `--bypass 1`, `--hash 0`, ziarno 4242.
- Mapa: `Standardowy` (domyślna w harnessie). Maksimum „Duży” NIE użyte — NIE ZMIERZONO na Dużym.
- Readback ustawień z przebiegu (summary.json): `difficulty: hard`, `kosztJednostekPace: wysoki`, ale `diplomacyWarLevel: latwa`. Rozbieżność z zamiarem „dyplomacja trudna” nie została rozstrzygnięta; zapisuję ją jako dług pomiaru. Dla obu przebiegów identyczna, więc porównanie baza vs kandydat pozostaje ważne względem siebie.
- Bundle: `/home/user/vb-base` (baza 12af28608) i `/home/user/vb-cand` (kandydat 26724737a), zbudowane w poprzedniej rundzie. Weryfikacja SHA bundli przez grep znaczników („Płytkie morze”, „Ruda żelaza”) dała 0 trafień w obu, więc NIE ZWERYFIKOWANO, który kod jest w którym bundlu. Kandydat 26724737a nie jest w ancestry HEAD mojego worktree (f9d97307d), więc nie porównałem go z gitem.

## Wyniki P1 (ziarno 4242, 60 tur)

| Miara | Baza 12af28608 | Kandydat 26724737a |
|---|---|---|
| Dojście do tury 60 | tak (stop: null, 59 próbek) | tak (stop: null, 59 próbek) |
| Czas przebiegu (wallSec, jedna próba) | 392 s | 353 s |
| Wojny AI↔AI: start / max jednocześnie | 3 / 2 | 3 / 2 |
| Wojny AI↔AI w t40 / t60 | 2 / 1 | 2 / 1 |
| Wojny z graczem w t40 / t60 | 1 / 1 | 1 / 1 |
| Sojusze AI↔AI zawarte | 1 (para 4-7, t56) | 1 (para 4-7, t56) |
| Wojny epoki (gracz, t40) | 1 (Brąz, 10→0) | 1 (Brąz, 10→0) |
| Analiza (analiza.cjs), pełny JSON | identyczny | identyczny (różni się tylko nazwą katalogu) |

Werdykt P1 dla wymiarów dyplomatycznych: **bez regresji** (ziarno 4242). Pliki: `pomiary/wyniki-base-s4242-analiza.json`, `pomiary/wyniki-cand-s4242-analiza.json`, `pomiary/wyniki-*-summary.json`, logi `pomiary/log-*-s4242.txt`.

## Nie zmierzone (jawnie)

- **Liczba transakcji handlu łącznie i per surowiec** (Sól / Koń / Żelazo / Ruda miedzi / Ruda żelaza / Ruda cyny): NIE ZMIERZONO. Decyzja orkiestratora B1: harness nie ma haka liczników handlu, a dodanie haka do gra/ jest zakazane w tym temacie. Ten punkt wymaga osobnego tematu z hakiem w tools/ lub w kopii.
- **Umowy handlowe AI↔AI i AI↔gracz**: NIE ZMIERZONO (ten sam powód).
- **Mediana czasu tury**: NIE ZMIERZONO. Dane z `[econ]` daje czas skumulowany co 5 tur; mediany nie wyliczono. Z jednej próby widać tylko wallSec całego przebiegu (różnica 392 vs 353 s to jeden pomiar, bez wniosku o wydajności).
- **Ziarno 7**: NIE ZMIERZONO (brak czasu w tej rundzie).
- **Maksimum mapy „Duży”**: NIE ZMIERZONO (użyto Standardowy).
- **P2 (render live panelu negocjacji: „Sól ×N” / „Ruda miedzi” / „Ruda żelaza” / „Polarny”, zrzuty PNG)**: NIE ZMIERZONO. Przebiegi 60-turowe zajęły cały czas rundy; nie uruchomiono osobnego harnessu renderu. Wcześniejsza próba pełnej partii (proces 4769 z poprzedniej rundy) padła.
- **P3 (zapis→wczytanie z ofertą rudy żelaza)**: NIE ZMIERZONO.

## Incydenty w tej rundzie

- Proces poprzedniej rundy (`run-alliances.cjs`, PID 4769, Chromium 4783) zawisł w t26 po `crash strona przegladarki padla` (ERR_INSUFFICIENT_RESOURCES). Przebieg nie wracał przez 17 min. Zabiłem PID 4764 (lane-trade.sh), 4769 i 4783. Procesy były z tego samego tematu, sprzątanie wyłącznie tych trzech PID.
- Pierwsze uruchomienie mojego pasu padło przez zły `GRA_DIR` (wskazywał na nieistniejący worktree). Poprawione przez `GRA_DIR_OVERRIDE` i `--pw`. Log błędu został w `/home/user/alltrade-out/r4-base-s4242-122257/run.log` (poza repo).
- Nie usuwałem katalogów budowy (`/home/user/vb-base`, `/home/user/vb-cand`) ani wyjść `/home/user/alltrade-out`. Usunięcie wymaga osobnej decyzji, bo bundle jeszcze mogą być potrzebne do następnej rundy.
- Dysk po pomiarze: 4,3 GB wolne (wymóg ≥3 GB spełniony).

## Ograniczenia

- Jedna próba na wariant (ziarno 4242). Porównanie „bez regresji” obowiązuje tylko dla tego ziarna i tej konfiguracji.
- Sojusze i wojny AI↔AI wychwytywane co 10 tur (`--every 10`), więc krótkie epizody mogły zostać pominięte w obu wariantach jednakowo.

## Następny krok

Pas kandydata ziarna 7 (`lanes-r4-seq.sh` z innym ziarnem) i hak liczników handlu w osobnym temacie. Renderowanie P2/P3 jako osobny temat po zwolnieniu dysku i CPU.

DEPLOY/PUSH: NIE WYKONANO
