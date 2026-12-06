# R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1 — obrona (odpowiedź na zarzuty Evaluatora r2), Operator HAIKU

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1
GOAL: zamknąć trzy zarzuty Evaluatora na kandydacie f3099a27b (kod 622798057, baza b274ec019): sprostować komunikat commita, uzasadnić zakres pokrycia testu tożsamości, zmierzyć testy długie (river-path-adjacency, river-map-scale, river-grid-coverage) na kandydacie i na bazie.
ZMIANY/COMMIT: w tej rundzie kod gry NIE był zmieniany (gra/src/map/gen-helpers.ts = stan f3099a27b, przywrócony z HEAD po pomiarze bazy). Commit tej rundy zawiera wyłącznie ten plik raportu. Komunikat commita 622798057 NIE został przepisany (zmiana SHA unieważniłaby recenzowany przez Evaluatora commit); sprostowanie jest w tym raporcie.
BAZA: b274ec0191573996ecfda49896b0f6c3ae33a0af (src identyczny z 0d3b4cdf0). Pomiar bazy: tymczasowo podmieniono gra/src/map/gen-helpers.ts na wersję z 0d3b4cdf0 (git show), po pomiarze przywrócono `git checkout HEAD -- gra/src/map/gen-helpers.ts`; git status czysty.
Środowisko: npm ci --ignore-scripts w gra/ (bez npm run build/dev); load 1,9–2,4 przez cały przebieg; df / 12 GB wolne.

## Odpowiedzi na zarzuty Evaluatora

1. Komunikat commita 622798057 mówi „skroty 13/13”, a test ma 15 konfiguracji — PRZYJMUJĘ. Dowód: odczyt REF_HASHES w gra/tools/map-gen-hash-identity-test.cjs = 15 wpisów (CONFIGS: 12 + 3 dodatkowe); test na f3099a27b: `HASH-IDENTITY: PASS`, 15/15 OK. Prawdziwa liczba to 15. Sprostowanie w tym raporcie; komunikat commita nie przepisywany (patrz ZMIANY/COMMIT).

2. Pokrycie testu tożsamości (ziarna 42 i 7, rozmiary Mały/Standardowy, minPathSep>100, sepIndex z zewnątrz) — ODRZUCAM jako brak zgodności, z dowodem; zakres pokrycia przyjmuję jako notatkę.
   - Zmieniona gałąź to wyłącznie: `sepIdx = sepIndex ?? (blockRiverKeys && size>0 && minPathSep>0 && minPathSep<=100 ? RiverHexSpatialIndex.fromKeys(...) : null)` (gen-helpers.ts ~6496–6502). Dla minPathSep>100 albo gdy sepIndex podany z zewnątrz, wartość przekazana dalej jest taka sama jak w bazie (sepIndex z zewnątrz lub null).
   - null i undefined są traktowane identycznie: `nearestRiverHexDistance` (gen-helpers.ts:9476) sprawdza `if (spatialIndex && spatialIndex.size > 0)`, więc ścieżka bez indeksu jest semantycznie identyczna z bazą.
   - Główne rzeki generatora używają MAIN_RIVER_MIN_PATH_SEP = 3 (gen-helpers.ts:5760), czyli mieszczą się w zmienionej gałęzi (0<3<=100). Ta gałąź jest pokryta przez 15 konfiguracji testu tożsamości.

3. Testy długie nie zakończone w 900 s (river-grid-coverage, river-map-scale, river-path-adjacency) — PRZYJMUJĘ i ZMIERZONO na kandydacie f3099a27b oraz (grid-coverage) na bazie. Wyniki poniżej.

## Pomiary tej rundy (surowe wyniki)

| test | kandydat f3099a27b | baza 0d3b4cdf0 | wniosek |
|---|---|---|---|
| map-gen-hash-identity-test.cjs | HASH-IDENTITY: PASS, 15/15 OK, czas 5 min 14 s, EXIT 0 | (w rundzie obrony r2 — 15/15 PASS, patrz runs/<ID>/10-operator-claude.md) | identyczne mapy |
| river-path-adjacency-test.cjs | `18110 pass, 0 fail`, EXIT 0, 984 s | nie zmierzona do końca (w r2 timeout 900 s) | PASS na kandydacie; brak regresji (wynik zielony, brak porównania) |
| river-map-scale-test.cjs | 8× PASS, 0× FAIL w mierzonej części (Maleński: minLen, minLen<=floor(52·0,35), 0 głównych bez ujścia, dopływy>0, główne>0; Standard: 0 bez ujścia, dopływy>0, główne>0). EXIT 124 (timeout 3000 s) w trakcie generowania rozmiaru „Super Ogromny” 672×476 | nie zmierzona | NIE ZMIERZONO dla Super Ogromny — brak wyniku końcowego |
| river-grid-coverage-test.cjs | `11 pass, 6 fail`, EXIT 1, 1332 s | `11 pass, 6 fail`, EXIT 1 (baza, tymczasowy gen-helpers z 0d3b4cdf0) | IDENTYCZNE: wszystkie 17 asercji z tymi samymi wartościami liczbowymi (np. hierarchia 3 etapów: 307 / 93 / 411 naruszeń na obu wersjach; siatka hex ≥75%: 5/7 mas na obu); 6 czerwonych asercji jest przedistniejących, nie regresją |

Szczegóły grid-coverage (identyczne na kandydacie i bazie): FAIL „hierarchia 3 etapów OK” (Standard kontynenty 307, Standard Ziemia 93, Ogromny Ziemia 411); FAIL „siatka hex ≥75%” (Standard kontynenty 5/7 mas); FAIL „max suchy płat nizin ≤30 hex” (Standard kontynenty 232); FAIL „siatka hex ≥50%” (Ogromny Ziemia 3/4 mas).

## Co pozostaje otwarte (NIE ZMIERZONO)
- river-map-scale-test: część „Super Ogromny” (672×476) nie kończy się w 3000 s na kandydacie; baza nie zmierzona (ten sam rozmiar, ta sama ścieżka generatora). Sama generacja tego rozmiaru jest bardzo długa — to osobny sygnał dla orkiestratora (koszt czasu map Super Ogromny), nie regresja tej zmiany wykazana dowodem.
- Czas CPU z pkt 4 dispatchu (≥2 powtórzenia): nie powtarzany w tej rundzie; zostaje tabela z r2 (pangea Standardowy 42 Dużo: baza 57,9 s, kandydat 27,4 s mediana, load 1,0–1,5) oraz Evaluatora (54,8 s vs 25,7 s, load 1,7–2,2).
- Pełny zestaw bramek referencyjnych (tsc, logic, tech-tree, research, unit-replace, combat) — nie powtarzany w tej rundzie; wynik z r2 operatora i potwierdzenie Evaluatora (zielone na f3099a27b).

## BLOKADY
- Brak blokady technicznej tej rundy.
- river-map-scale-test „Super Ogromny”: timeout 3000 s (NIE ZMIERZONO), baza nieporównywalna w limicie.

## RUNDY
Obrona po raporcie Evaluatora r2; runda operatora 3/5 (bez kolejnej optymalizacji — zarzuty dotyczyły dowodów i dokumentacji, nie kodu).

## NASTĘPNY KROK
Evaluator/Final Control: weryfikacja tabeli pomiarów (river-grid-coverage: identyczne 11/6 na obu wersjach; river-path-adjacency: PASS 18110/0 na kandydacie). Decyzja o rozmiarze Super Ogromny (czas generowania) — dla orkiestratora. Integracja tylko po FC.

## DEPLOY/PUSH: NIE WYKONANO
