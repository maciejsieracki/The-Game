# R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1
GOAL: rozstrzygnąć, czy 2 czerwone asercje gra/tools/world-density-test.cjs (rzeki sum, pustynia sum) to BŁĄD GRY czy WADA TESTU; zmierzyć tabelę ziarna × gęstość × rozmiar mapy; sprawdzić ścieżkę kreatora.
BAZA: a806667b23b931eae230a6a28a1aa6697ec0bbe7 (origin/main, FALA 962). Zero zmian w gra/src i gra/data.

## Werdykt

| Asercja | Werdykt | Krótko |
|---|---|---|
| rzeki sum (test: gra/tools/world-density-test.cjs:141) | **BŁĄD GRY** | Suwak Rzeki nie daje monotonicznie więcej rzek. Mało > Normalnie na obu rozmiarach; Dużo nie przebija Normalnie w liczbie rzek. |
| pustynia sum (test: gra/tools/world-density-test.cjs:142) | **BŁĄD GRY** | Suwak Pustynia nie działa wcale: liczba heksów pustyni jest identyczna dla Mało / Normalnie / Dużo na każdym ziarnie i rozmiarze. Asercja „504 > 503” to szum 1 heksu z innych suwaków, nie efekt pustyni. |

Test oczekuje, że wyższy tier daje więcej (zgodne z opisem w UI: newGameFlow.ts:1984 „Wyższy tier = gęstsza siatka”). Test nie jest wadliwy; wadliwa jest gra.

## Odtworzenie na bazie (dowód)

Pełny `node tools/world-density-test.cjs` na a806667 (po `npm ci --ignore-scripts` w gra/):
- `world-density-test: 29 pass, 2 fail`
- `FAIL: rzeki sum low=600 med=570 high=583`
- `FAIL: pustynia sum low=504 med=503 high=503`
Zgodne z opisem w dispatchu. Log: scratchpad (nie w repo).

## Tabela pomiarów (5 ziaren × 3 gęstości × 2 rozmiary, wszystkie suwaki razem jak w teście)

Skrypt: `gra/tools/world-density-diag-table.cjs` (tylko odczyt generatora). Surowe CSV: `pomiar-maly-all.csv`, `pomiar-std-all.csv` w tym katalogu. Kolumny: riverPaths = liczba ścieżek rzek (`map.riverPaths.length`), riverHexSum = suma długości ścieżek (heksy na rzekach), desertHexes = heksy `Pustynia`.

Rozmiar „Mały” (`maly`):

| seed | rzeki Mało (ścieżki/heksy) | Normalnie | Dużo | pustynia Mało / Norm. / Dużo |
|---|---|---|---|---|
| 1 | 119 / 1293 | 114 / 1262 | 108 / 1322 | 105 / 105 / 105 |
| 7 | 122 / 1271 | 111 / 1294 | 126 / 1433 | 99 / 99 / 99 |
| 42 | 107 / 1232 | 112 / 1162 | 109 / 1174 | 90 / 90 / 90 |
| 99 | 138 / 1488 | 113 / 1258 | 128 / 1436 | 129 / 128 / 128 |
| 2026 | 114 / 1175 | 120 / 1303 | 112 / 1230 | 81 / 81 / 81 |
| **suma** | **600 / 6459** | **570 / 6279** | **583 / 6595** | **504 / 503 / 503** |

Rozmiar „Standardowy” (`standardowy`):

| seed | rzeki Mało | Normalnie | Dużo | pustynia Mało / Norm. / Dużo |
|---|---|---|---|---|
| 1 | 233 / 3005 | 248 / 3299 | 240 / 3266 | 234 / 234 / 234 |
| 7 | 259 / 3327 | 246 / 3307 | 253 / 3198 | 251 / 250 / 252 |
| 42 | 246 / 3063 | 229 / 3026 | 223 / 3083 | 215 / 215 / 215 |
| 99 | 251 / 3215 | 251 / 3302 | 242 / 3421 | 223 / 222 / 223 |
| 2026 | 253 / 3139 | 247 / 3311 | 252 / 3227 | 130 / 129 / 128 |
| **suma** | **1242 / 15749** | **1221 / 16245** | **1210 / 16195** | **1053 / 1050 / 1052** |

Izolacja (tylko jeden suwak zmieniany, `maly`):
- Tylko pustynia (rzeki Normalnie): heksy pustyni 105/105/105, 99/99/99, 90/90/90, 128/128/128, 81/81/81 dla Mało/Norm./Dużo. Wpływ pustyni = 0. Pliki: `pomiar-maly-desert.csv`.
- Tylko rzeki (pustynia Normalnie): ścieżki Mało/Norm./Dużo sumarycznie 600/570/583, heksy rzek 6459/6279/6595. Plik: `pomiar-maly-rivers.csv`.

Wniosek z tabeli: rzeki nie są monotoniczne w żadnej z dwóch miar (na „Małym” Mało ma więcej ścieżek niż Normalnie; na „Standardowym” liczba ścieżek maleje wraz z gęstością: 1242 > 1221 > 1210, a heksy rzek Mało są najmniejsze i Normalnie < Dużo). Pustynia: brak efektu.

## Mechanizmy (plik:linia)

**Pustynia — suwak martwy.** Próg pustyni wpływa tylko na pierwszą klasyfikację (`src/map/gen-helpers.ts:934` / `:984`, `desNoise > desTh`). Potem `src/map/generator.ts:423` wywołuje `applyClimateBandsToHexes` (`src/map/gen-helpers.ts:3380`), który przez `climateBandBaseTerrain` (`:3360–3366`: pas pustyni → `h < 0.5 ? Pustynia : Rownina`, bez szumu) nadpisuje każdy heks Łąka/Równina/Pustynia w pasie (`:3398–3399`). Próg gęstości nie ma więc wpływu na wynik; zostaje tylko geometria pasa i hash.

**Rzeki — tier zmienia dwa parametry, w przeciwnych kierunkach.** `src/map/newGameMapDefaults.ts:274–278` (`riverMinPathLengthForTier`: Mało 15 / Normalnie 25 / Dużo 35) oraz `:281–285` (`riverGridCellSizeForTier`: Mało 10 / Normalnie 5 / Dużo 5). Dużo ma tę samą siatkę co Normalnie, a minimalna długość 35 zmniejsza liczbę ścieżek. Mało ma rzadszą siatkę, ale krótkie ścieżki (15) → najwięcej ścieżek. Efekt: brak monotoniczności. UI obiecuje „Wyższy tier = gęstsza siatka” (newGameFlow.ts:1984), a kod tego nie realizuje dla Dużo vs Normalnie.

## Część 4: kreator nowej gry (newGameFlow.ts:2219–2226)

Kreator zbiera etykiety (`settingValue('…_density')`, domyślnie „Normalnie”) i przekazuje je do `worldGenerationPresetFromLabels` (newGameFlow.ts:2226). Sprawdzone uruchomieniem (esbuild bundle z kodu bazy):
- `densityTierFromLabel('Mało') → low`
- `densityTierFromLabel('Normalnie') → medium`
- `densityTierFromLabel('Dużo') → medium` (BŁĄD)
- `worldGenerationPresetFromLabels` z „Dużo” we wszystkich pięciu suwakach → `{resources, rivers, desert, forest, relief: "medium"}`.

Przyczyna: `src/map/newGameMapDefaults.ts:144–151` (`normQualityLabel`) zamienia tylko ł, ó, ą, à, ę, a potem usuwa wszystko poza a–z0–9. „Dużo” daje „duo”, a warunek w `densityTierFromLabel` (`:200`) szuka „duzo”. Efekt dla gracza: wybór „Dużo” w kreatorze jest identyczny z „Normalnie” dla każdego suwaka (zasoby, rzeki, pustynia, las, relief). Test tego nie widzi, bo przekazuje tier `high` wprost. Kandydat poprawki (refs/keep/DENSITYLABEL-r1-cand = 1601dd9b8, wg dispatchu) NIE jest w bazie a806667 — tu błąd nadal występuje.

## Propozycje poprawek (r2 po akceptacji; r1 nic nie zmienia w gra/)

Każda zmienia wygląd map lub balans, więc wymaga decyzji właściciela:

1. **Pustynia (suwak martwy):**
   - A: próg/tier steruje udziałem pustyni w pasie (zmiana wyglądu map wszystkich graczy, pustynia Mało < Normalnie < Dużo).
   - B: usunąć suwak Pustynia z kreatora (mniej opcji, mapy bez zmian dla wszystkich).
2. **Rzeki (niemonotoniczne):**
   - A: Dużo dostaje gęstszą siatkę (np. 4 zamiast 5) i zachowuje minimalną długość 35 (więcej rzek, dłuższe trasy; mapy Dużo wszystkich graczy się zmienią).
   - B: Dużo wraca do minimalnej długości 25 i gęstszej siatki; Mało zostaje krótkie (mapy Mało i Dużo się zmienią, Normalnie bez zmian).
3. **Etykieta „Dużo” w kreatorze:** 1 linia w `normQualityLabel` (ż→z) + test (kandydat 1601dd9b8). Skutek: wybór „Dużo” zacznie działać we wszystkich suwakach — mapy graczy, którzy wybiorą Dużo, się zmienią; to już jest zamierzone działanie opisane w UI.

Konsekwencja testowa: po wybraniu wariantów 1–2 asercje world-density-test.cjs:141–142 powinny przejść; wymagana powtórka pomiaru na 5 ziarnach × 3 × 2 (ten sam skrypt).

## Testy i bramki

- world-density-test (baza): 29 pass / 2 fail (odtworzone).
- world-density-diag-table.cjs: 4 uruchomienia (maly all, standardowy all, maly rivers, maly desert), 15 wierszy każde; wyniki w CSV.
- Zero zmian w gra/src i gra/data (potwierdzić `git status` przed commitem).

## BLOKADY

Brak. Uwaga: `npm ci` z `--ignore-scripts` w gra/ (dozwolone przez dispatch); `npm run build` nie uruchamiano.

## RUNDY

1/5. Werdykt FC/Evaluator nie wydany — rundę kończy Operator.

## UWAGI-DLA-ORKIESTRATORA

- Nie zgłaszam spawn_task ani innych sesji (zakaz z dispatchu).
- Znalezisko poza zakresem (bez działania): w kreatorze wszystkie suwaki gęstości mają ten sam błąd „Dużo” (wyżej, pkt 3). Warto to dać do kolejki razem z DENSITYLABEL, bo wpływa na wszystkie pięć suwaków, nie tylko rzeki i pustynię.
- Decyzje wymagane od właściciela (wg zasad ABC, bez pytania z mojej strony): wariant pustyni (1A/1B), rzek (2A/2B) i etykiety (3).

## NASTĘPNY KROK

Orkiestrator: turniej pytań ABC dla wariantów 1–2 (pustynia, rzeki) oraz zgoda na poprawkę etykiety (3). Po odpowiedzi — runda r2 z poprawką i ponownym pomiarem tabeli.

DEPLOY/PUSH: NIE WYKONANO
