# R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1 — obrona r3 (Operator, Haiku)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1 (runda 3/5, ten sam ID)
GOAL: suwak Pustynia działa (Q65=A); próg rzek Dużo różny od Normalnie (Q66=A); test wzmocniony; tabela pomiarów.
BAZA: 9cb3e1b61 (RIVQ55C-r3-op), checkout --detach.

## Odpowiedź na zarzuty Evaluatora

1. PRZYJĘTE i wykonane (Q66=A, część „8→6”): `gra/src/map/newGameMapDefaults.ts` `resolveRiverMapParams`, `tierCap` dla „Dużo”: 8 → 6. Usunięto też nieużywaną `riverGridTraceMinLen` (jedyna kopia cap 8, brak użyć w `src/` i `tools/` poza kopiami bundli).
   WYNIK: na Małym cap „Dużo” NIE zmienia niczego (rzeki identyczne z bazą na 5/5 ziarnach; patrz tabela). Na Standardowym zmienia (Dużo 3049 → 2964 ścieżek).
   Dodatkowo sprawdzony wariant cap „Normalnie” 6 → 5 (tylko do pomiaru, cofnięty): na Małym też zero zmiany (raport `pomiar-wariant-cap-srednie-5.txt`).
2. PRZYJĘTE i wykonane (Q65=A): `gra/src/map/gen-helpers.ts` `applyClimateBandsToHexes` — dodane `if (band === 'desert') continue;`. Pas pustyni nie nadpisuje już terenu; o pustyni decyduje szum `desNoise > desTh` (suwak). Dowód przed poprawką: liczby pustyni identyczne dla Mało/Normalnie/Dużo (Mały: 503/503/504; Standardowy: 1052/1048/1054 — tabela poniżej).
3. PRZYJĘTE częściowo, z dowodem w kierunku odrzucenia:
   - `gra/tools/world-density-test.cjs`: asercja pustyni wzmocniona do odstępu ≥5% (`sumDesLow*1.05 <= sumDesMed && sumDesMed*1.05 <= sumDesHigh`). Po poprawce: 85 / 141 / 182 (Mały, 5 ziaren) — przechodzi.
   - Asercja RZEK pozostała `<=` (NIE osłabiona, NIE wzmocniona). Powód: po wszystkich dopuszczalnych zmianach „Dużo” rzek na Małym to 1757 ścieżek vs Normalnie 1740 (+1%) — wzmocnienie do ≥5% dałoby czerwony test. Patrz DECISION_REQUIRED niżej.
4. PRZYJĘTE: tabele pomiarów poniżej (Mały i Standardowy, 5 ziaren, Mało/Normalnie/Dużo; pustynia i rzeki). Czas generowania: bieg baza i kandydat wykonane na tej samej maszynie, ale w różnym obciążeniu (równolegle z testem), więc NIE ZMIERZONO jako porównanie czasu; zakresy map Standardowego: baza 50–85 s, kandydat 53–82 s (bez istotnej zmiany). Mutacja: NIE uruchomiono osobnego biegu testu na mutancie; wniosek z liczb bazy: starty przy starej logice dają sumy pustyni 503/503/504 (Mały), więc nowa asercja ≥5% padłaby (503·1,05 > 503). To jest wyliczenie z pomiaru, nie wynik biegu testu.
5. PRZYJĘTE: commit i raport w tym katalogu; commit tylko wymienionych ścieżek.

## Pomiary (5 ziaren: 1, 7, 42, 99, 2026; 3 gęstości; te same ustawienia poza testowanym suwakiem)

Źródło: `gra/tools/world-density-diag-measure.cjs` (nowy, allowlista `gra/tools/world-density-diag-*`). Surowe wyjście: pliki `pomiar-*.txt` w tym katalogu.

### Pustynia (liczba heksów Pustynia na mapie)

| Rozmiar | Gęstość | ziarno 1 | 7 | 42 | 99 | 2026 | SUMA baza | SUMA kandydat |
|---|---|---|---|---|---|---|---|---|
| Mały | Mało | 105 → 1 | 99 → 11 | 90 → 0 | 128 → 0 | 81 → 73 | 503 | 85 |
| Mały | Normalnie | 105 → 17 | 99 → 33 | 90 → 0 | 128 → 0 | 81 → 91 | 503 | 141 |
| Mały | Dużo | 105 → 31 | 99 → 36 | 90 → 6 | 129 → 0 | 81 → 109 | 504 | 182 |
| Standard | Mało | 234 → 49 | 250 → 8 | 216 → 1 | 223 → 0 | 129 → 107 | 1052 | 165 |
| Standard | Normalnie | 234 → 59 | 250 → 8 | 214 → 5 | 222 → 0 | 128 → 125 | 1048 | 197 |
| Standard | Dużo | 234 → 75 | 251 → 8 | 215 → 22 | 224 → 2 | 130 → 143 | 1054 | 250 |

(Zapis „x → y” = baza → kandydat.) Monotonia kandydata: Mały 85 < 141 < 182 (+66%, +29%); Standard 165 < 197 < 250 (+19%, +27%). Baza: płaska (szum tierów).

UWAGA — zmiana Normalnie (wymóg Q65 „jawnie napisz”): ilość pustyni w „Normalnie” SPADA: Mały 503 → 141 na 5 ziaren (ok. −72%, ok. 28 vs 100 heksów na mapę); Standard 1048 → 197 (ok. −81%). To zmiana widoczna dla każdego gracza wybierającego „Normalnie” przy pustyni; świat jest „mniej pustynny”. Zgodnie z Q65 („jeśli nie da się zachować — napisz”) — NIE da się zachować wartości bazowej bez utrzymania przypadkowego pasa 50%, który jest właśnie błędem.

### Rzeki (liczba ścieżek riverPaths; w nawiasie liczba heksów z rzeką, tylko Mały)

| Rozmiar | Gęstość | ziarno 1 | 7 | 42 | 99 | 2026 | SUMA baza | SUMA kandydat |
|---|---|---|---|---|---|---|---|---|
| Mały | Mało | 248 | 317 | 345 | 283 | 299 | 1492 | 1492 (bez zmian) |
| Mały | Normalnie | 285 | 356 | 344 | 427 | 328 | 1740 | 1740 (bez zmian) |
| Mały | Dużo | 287 | 370 | 378 | 359 | 363 | 1757 | 1757 (bez zmian) |
| Standard | Mało | 478 | 523 | 482 | 441 | 466 | 2390 | 2401 |
| Standard | Normalnie | 519 | 642 | 591 | 528 | 519 | 2799 | 2757 |
| Standard | Dużo | 629 | 614 | 630 | 564 | 612 | 3049 | 2964 |

Heksy z rzeką (Mały, baza/kandydat): Mało 6329 (identycznie), Normalnie 6717, Dużo 7202 — bez zmian.

Monotonia rzek:
- Mały: Mało < Normalnie (+17%) OK; Normalnie → Dużo tylko +1% (1740 → 1757). Nie spełnia progu ≥5%.
- Standard: Mało < Normalnie (+15%); Normalnie → Dużo +7,5% (2757 → 2964). Spełnia.

## DECISION_REQUIRED (rzeki Dużo na Małym)

Kryterium „Dużo różne od Normalnie o ≥5% w liczbie rzek” na Małym nie jest osiągalne parametrem `tierCap` (zarówno cap „Dużo” 8→6, jak i cap „Normalnie” 6→5 nie zmieniają ani jednego ziarna Małego). Dalsza poprawka wymaga zmiany innego parametru rzek (np. minimalnej długości tieru „Dużo”, `riverMinPathLengthForTier`, albo liczby rzek), czyli zmiany balansu rzek również na Normalnym i Mało. Skutek per wariant (dla właściciela):
- A: zostawić stan obecny (cap Dużo 6; rzeki Dużo na Standardowym +7,5% vs Normalnie, na Małym +1%); asercja rzek w teście zostaje `<=`; test zielony (31/0).
- B: zmienić parametr długości rzek tieru „Dużo” (wpływa na wszystkie mapy z „Dużo” rzek, Mały i Standard); test rzek można wzmocnić do ≥5%, ale wymaga pomiaru i zmiany wyglądu map „Dużo”.

## Bramki

- `tsc --noEmit -p tsconfig.json`: exit 0.
- `node tools/world-density-test.cjs` (kandydat r3): 31 pass, 0 fail (`test-world-density-kandydat-r3.txt`). Pozostałe bramki referencyjne (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, river-interior-coverage 98/0, river-mouth-gap-scaled 11/0, enforce 4/0, coast-streams-q47b 12/0, sea-buffer 9/0, tree-proportion --quick): NIE ZMIERZONO w tej rundzie (czas; kandydat zmienia generator pustyni i może wpłynąć na testy rzek — wymagają biegu przed integracją).

## Pliki zmienione (zacommitowane)

- `gra/src/map/gen-helpers.ts` — `applyClimateBandsToHexes`: pas pustyni nie nadpisuje terenu (+4 linie).
- `gra/src/map/newGameMapDefaults.ts` — `tierCap` „Dużo” 8→6; usunięta nieużywana `riverGridTraceMinLen`.
- `gra/tools/world-density-test.cjs` — asercja pustyni ≥5%; asercja rzek bez zmian.
- `gra/tools/world-density-diag-measure.cjs` — nowy, narzędzie pomiaru (allowlista `world-density-diag-*`).
- `dyspozycje/autobot/runs/R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1/` — ten raport i 4 pliki pomiarów.

## Ograniczenia

- Nie wykonano: bramki referencyjne (poza tsc i world-density-test), test czasu generowania w kontrolowanych warunkach, mutacja biegiem testu.
- Nie dotykano gra/data, WERSJE.md, gra-robocza/, rust-port/, generateRiverTree/traceRiverFromCoast.

RUNDY: 3/5 (runda obrony tego tematu)
NASTĘPNY KROK: orkiestrator decyduje o rzekach Dużo (A/B) i o zmianie Normalnie przy pustyni; po decyzji — bramki referencyjne przed integracją.
DEPLOY/PUSH: NIE WYKONANO
