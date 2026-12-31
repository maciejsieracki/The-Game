# R-WEB-GRAFIKA-BRAZ-20261230-G9 — raport Operatora, runda 3

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9

GOAL: modele „Galera” i „Wieża oblężnicza” w jakości co najmniej 5–6/10, klockowe jak F1041. Ocenę liczbową
wystawia właściciel.

## ZMIANY/COMMIT

Commit poprawek: `699e7d79e86500649d19b959ef2570ba1f2955db` (baza rundy `e5b069e44`). Ten raport i raporty
rundy 2 (`15-evaluator-r2.md`, `17-final-control-r2.md`) są w następnym commicie.

Ustalenia Final Control z rundy 2:

1. **H8, wysokość wieży na ekranie (naprawione).** `braz-g9-wieza.ts`: skala całego modelu 0,93 → 0,91.
   Z kamery gry wieża ma 226 px (przedtem 232 px), Katapulta 228 px. Wysokość modelu 0,756 → 0,740·HEX_R.
   Progu H8 nie zmieniałem. Liczby w `opisy-jednostek.md` są poprawione.
2. **H13, warunek dla wieży (naprawione).** W `zelazo-katapulta-real-render-test.cjs` próg `mesh > 40` został
   dla Tarana i Tarana okutego. Dla samej wieży warunek to: model ma meshe, żaden nie ma nazwy `kt-*` i nie
   ma kotwicy `machineType` (czyli nie zbudował jej `buildCatapult`). Porównanie liczby meshy z Katapultą
   zostaje dla wszystkich trzech. W szczegółach H13 doszło pole `ok` dla każdej machiny.

Sonda H13: po chwilowym skierowaniu wieży w `units.ts` do `buildCatapult` wieża miała 48 meshy i `ok=false`.
Zmiana została cofnięta.

Odświeżone: `stats.json`, `testy.txt` i 7 zrzutów (trzy z wieżą osobno, zestawienie, kolory gracza, dwa z bitwy).
Zrzuty Galery są identyczne bajt w bajt. W `crowd.json` zmieniły się tylko czasy, więc go nie podmieniałem.

## TESTY (`node_modules` z `npm ci` poza repo; dowiązanie usunięte po testach)

| Test | Baza `a7150ee5e` (Final Control r2) | Przed (`e5b069e44`) | Po |
|---|---|---|---|
| `zelazo-katapulta-real-render` | 20/2 (H13, M2) | 19/3 (H8, H13, M2) | 20/2 (H13, M2) |

**H13 nadal jest czerwony i to jest stan sprzed tematu, poza zakresem.** Jedynym powodem jest Taran: ma 13
meshy przy progu większym niż 40. M2 („wszystkie H zielone na niezmienionym źródle”) pada wyłącznie przez H13.
Dopóki Taran czerwieni H13, nowy warunek dla wieży widać tylko w polu `ok`, a mutacja M13 nie dowodzi
nietautologiczności H13. Tak samo było na bazie.

Pozostałe testy po poprawce:

- `tsc --noEmit -p .`: exit 0.
- `braz-g9-modele`: WSZYSTKO PASS.
- `memory-unit-static-merge` 9/0, `small-part-lod` 24/0, `unit-renderer-overlay-sync` 17/0.
- `material-pool` 7/0, `model-pool` 6/0, `geometry-pool --gra` 18/0.
- `commander-star-emblem` 12/0, `unit-info-card-contract` 23/0, `commander-unit-label` 5/5.
- `siege-tower-breach-everywhere` 47/0, `battle-siege-machines-walls` exit 0,
  `siege-engines-built-during-siege` 33/0, `siege-storm-needs-machines` 18/0.
- `battle-commander-star` 17/0 (+ reset 10/0), `general-hex-ring-outline` 28/0.
- `battle-attack-dir-per-selection`, `battle-cap-500`, `battle-initial-placement-runtime`,
  `battle-side-colors-3d`: exit 0.
- `unit-owner-emblem-ring-civ-color` 15/0, `naval-water-access-gate` 40/0, `unit-recruit-nazwa` 17/0,
  `unit-deferred-reveal-dim-real-render` 19/0.
- `map-models-scale-2x`: 150 PASS / 135 FAIL, te same liczby co w rundach 1 i 2.
- `unit-card-3d-preview-coverage`: exit 1, test się nie buduje (brak loadera `.webp`), tak samo jak na bazie.
- Harness w Chromium: zmienione względem bazy tematu są nadal tylko „Galera” i „Wieża oblężnicza” (73 z 75
  bez zmian).

## Uwagi

- Zapas w H8 to 2 px. Wieża jest dziś najniższą machiną rodziny, więc powiększenie jej o więcej niż te 2 px
  znów zaczerwieni H8.
- Komentarz przy H8 w teście nadal podaje 217 px jako wysokość wieży (liczba sprzed tematu). Nie ruszałem go.
- Uwagi Evaluatora r2 bez wymogu poprawki (szarfy i łokcie wioślarzy, długość galery w `opisy-jednostek.md`,
  komentarz o strzelcu) oraz uwaga B Final Control (łódź zaokrętowanych patrzy w -Z) zostają.
- NIE_ZMIERZONO: prawdziwe GPU, urządzenie właściciela, natywna aplikacja Tauri.
- Nie uruchamiałem `hotseat-etap6e-render-noop`, `memory-static-ascii-bundle` i
  `unit-info-card-entitycard-migration`. Testów bazy `a7150ee5e` nie powtarzałem.

BLOKADY: brak.

RUNDY: 3/10.

NASTĘPNY KROK: Evaluator, Final Control, potem ocena właściciela. Port do Rust dopiero po akceptacji weba.

DEPLOY/PUSH: NIE WYKONANO
