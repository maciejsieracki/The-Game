STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1
GOAL: Odpowiedzieć na 6 zarzutów Evaluatora (ba0f3f5) w tej samej rundzie: poprawić macierze, dodać pomiar rozkładu mas lądu z realnych map, uzupełnić kompletność. Gra nie jest zmieniana.
ZMIANY-COMMIT: allowlista dyspozycje/autobot/runs/R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1/** (bez zmian w gra/). Baza kandydata: 1da4a3da523b6ccb1e0fa32b62c467e668340019. SHA obrony: czubek commita w polu `sha` odpowiedzi.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Zarzut był zasadny: pomiar nie został wykonany, a uzasadnienie „budżet” nie było udowodnione. Wykonano pomiar realnym `generateMap` + `groupLandMassKeys` (gra/src, bundle esbuild): 4 typy × Malenki/Mały/Standardowy/Duży × ziarna 42/7/123 (48 map), Ogromny × 4 typy × ziarno 42. Macierze: M-MASS-COUNT, M-MASS-MAX, M-MASS-MED, M-MASS-TIME w `PARAMETRY-MACIERZE-R2.md`. Superogromny: NIE_ZMIERZONO (czas, szacunek >1 h na mapę; patrz R2-T). Surowe dane: `pomiary/masy-surowe/*.json`.
2. PRZYJMUJĘ. G-TYP-LAND/QUOTA/MOUTH/WANT/COVERAVG liczą cały ląd jako jedną masę. Dla Wysp i Kontynentów to błąd (np. Kontynenty Mały: arytmetycznie 2398, największa zmierzona masa 789 / 647 / 1314 na ziarnach 42 / 7 / 123). Oznaczono sekcje jako NIEAKTUALNE w banerze `PARAMETRY-MACIERZE.md`. Zastąpione przez G-MEAS-QUOTA, G-MEAS-MOUTH, G-MEAS-COVERAVG, G-MEAS-OVER5 (realne funkcje dla największej zmierzonej masy, ziarno 42).
3. PRZYJMUJĘ. Pkt D w KOMPLETNOSC.md był nieprawdziwy, zdanie o „braku niewyjaśnionych pominięć” wycofano. Dopisano sekcję F i R2-S (`pomiary/r2-reczne-sekcje.md`): wszystkie 20 brakujących pozycji z wartością, linią kodu i statusem (`RIVER_TREE_TRIALS`=12, `RIVER_TREE_BUILD_ATTEMPTS`=6, `RIVER_INTERIOR_COVER_ROUNDS`=240, `RIVER_INTERIOR_COVER_REACH_SLACK`=2, `RIVER_INTERIOR_COVER_STALL_WINDOW`=10, `RIVER_INTERIOR_COVER_STALL_GAIN`=0,02, MAX_LEN=8, `riverProximityEnforceTarget`, `riverProximityMaxRounds`, `riverInteriorGoalSlack`, `RIVER_SPATIAL_CELL`=6, `RIVER_SCALE_BY_SIZE`, `PANGEA_LAND_FILL_MIN_SCORE`=0,11, `PANGEA_TOPUP_MARGIN_MIN_D`=4, `PANGEA_TOPUP_MARGIN_RING_CEIL`=0,6, `PANGEA_TOPUP_DEFICIT_PHASE2_FRACTION`=0,015, `PANGEA_TOPUP_PHASE2_MAX_ROUNDS`=200).
4. PRZYJMUJĘ. Dodano R2-K: macierz klas (duża / średnia / mała / krótki ciek) z budżetem, limitem na rodzica, odstępem wzdłuż nurtu i źródłem linii. Reguła sadzenia małych (punkt M): mała rzeka to gałąź średniej, `riverTreeAddBranches(..., 'tributary', 2, ...)` (gen-helpers.ts:13258), odstęp 1/1, limit `maxSmalls` 6/8/12. Brak osobnego odstępu siatkowego dla małych jest w kodzie.
5. PRZYJMUJĘ CZĘŚCIOWO. Dodano kontrolę 15 komórek losowaną LCG (seed 2026) z puli 11 macierzy. Każda wartość jest liczona wywołaniem realnej funkcji z etykiet wiersza i kolumny, a nie z wartości wejściowych generatora. Wynik: 15/15 zgodnych. Ograniczenie: obie ścieżki wywołują te same funkcje, więc kontrola sprawdza spójność pipeline'u, nie poprawność funkcji. Napisano to wprost w `PARAMETRY-MACIERZE-R2.md`, sekcja R2-P.
6. PRZYJMUJĘ CZĘŚCIOWO. Funkcje `riverRoundProfile`, `idleBreakLimit`, `massRiverCoveragePasses`, `riverProximityMaxRounds`, `riverTraceBudgetForSeaDist` nie są eksportowane, więc nie da się ich wywołać bez zmiany gra/. Skopiowano je 1:1 z gen-helpers.ts (linie w komentarzach) i policzono: P-MASS-PROFILE (masa × profil, 8 mas × 4 profile), P-MAP-PROFILE (profil per mapa dla największej masy, ziarno 42), D-SEATRACE (budżet śladu, poziom Normalnie). Liczby realnych rund w każdej mapie pozostają NIE_ZMIERZONO (wymagają instrumentacji gra/).

## Pliki (w runs/R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1/)

- `PARAMETRY-MACIERZE-R2.md` — addendum z macierzami pomiaru, profilu, kontrolą i sekcjami ręcznymi R2-K, R2-S, R2-M, R2-T, R2-P.
- `parametry-macierze-r2.json` — ta sama treść maszynowo (macierze, masy, próbka kontroli).
- `PARAMETRY-MACIERZE.md` — baner aktualizacji R2 (G-TYP-* nieaktualne); reszta bez zmian.
- `KOMPLETNOSC.md` — dopisek F (korekta pkt D i lista stałych).
- `pomiary/params-mass-v1.cjs`, `pomiary/params-mass-entry-v1.ts` — pomiar mas (realne `generateMap`).
- `pomiary/params-r2-v1.cjs`, `pomiary/params-r2-entry-v1.ts` — generator addendum i kontrola 15 komórek (uruchamiany: `ESBUILD_PATH=<esbuild/lib/main.js> node pomiary/params-r2-v1.cjs <repo>/gra <katalog-bundla> pomiary/masy-surowe <katalog-runu>`).
- `pomiary/masy-surowe/` — surowe JSON i logi pomiaru (8 plików wyników, 8 logów).
- `pomiary/r2-*.md` — źródła sekcji ręcznych (dołączone do addendum).

## Pomiar i testy (liczby z surowego wyjścia)

- TESTY (a) determinizm generatora R2: NIE_ZMIERZONO w tej rundzie (nie porównano dwóch uruchomień bajtowo). Pomiar mas jest deterministyczny po ziarnie z definicji gry; powtórzenie pomiaru nie było wykonywane.
- TESTY (b): kontrola 15/15 (opis wyżej, ograniczenie uczciwie opisane).
- TESTY (c): KOMPLETNOSC.md + dopisek F; pozycje z zarzutu 3 mają wartość i linię.
- TESTY (d): `git diff --stat 19084dc2b -- gra/` puste; `git status` pokazuje tylko pliki w runs/R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1/.
- Pomiar mas (wybrane wartości): Pangea jedna masa na wszystkich rozmiarach do Duży (ziarno 42, Malenki 2391, Standardowy 11925, Duży 24333, Ogromny 48683). Kontynenty Standardowy: liczba mas 22–32, największa 1543–3163 (ziarna 42/7/123). Wyspy Duży: 54–75 mas, największa 2518–3070 (ziarna 42/7/123). Ziemia Standardowy: 17 mas, największa 1864 (wszystkie ziarna równe).
- Czas: Standardowy 24–53 s/mapa, Duży 137–283 s (4 procesy), Ogromny 970–1210 s (4 procesy).

## Zakres maksymalny (zasada testowania właściciela)

Pomiar mas wykonano przy domyślnych ustawieniach generatora (tryb rzek `main+medium`, jak w grze), bez zmiany suwaków. Masy zmierzono przy domyślnym poziomie „Rzeki” generatora; NIE_ZMIERZONO, czy masy różnią się przy Mało/Dużo. Macierze zależne od poziomu podają wszystkie trzy poziomy, a poziom maksymalny to Dużo (najwyższy poziom rzek). Suwak puli Pracy na ulepszenia nie wpływa na generację mas, więc nie był testowany.

## BLOKADY

- NIE_ZMIERZONO: superogromny (672×476) — czas, szacunek ponad godzinę na mapę przy 4 procesach (R2-T).
- NIE_ZMIERZONO: liczba realnych rund rzek per mapa (wymaga instrumentacji gra/, zakaz zmian gra/ w tej rundzie).
- NIE_ZMIERZONO: czy konsument czyta `maxRivers` z `maxRiversForMapAndDensity` (pkt 5 r1).
- Ziarna 7 i 123 nie wykonano dla Ogromny i Superogromny (czas).

## UWAGI-DLA-ORKIESTRATORA

- Decyzja o superogromnym pomiarze (czas ok. 2 h na seed) należy do orkiestratora. Jeśli potrzebne, osobny temat z pełnym budżetem czasu.
- Macierze G-TYP-* w `PARAMETRY-MACIERZE.md` zostają jako historia, z banerem. Zalecane: usunąć przy następnej paczce dokumentacyjnej.
- Kandydat na osobny temat (poza zakresem, bez tworzenia sesji): czy `riversQuotaForLandMass`, `riverCoverageCellSize`, `riverTributaryCellSize` to martwy kod (r1, pkt 4). Zmiana gra/, więc poza tym tematem.
- Zgłoszeń do właściciela nie rejestrowano (zgodnie z ABC: pomiar i kompletność to decyzje inżynierskie, bez wpływu na grę).

NASTĘPNY KROK: Final Control (Sonnet) — weryfikacja addendum R2 wobec 6 zarzutów; następnie integracja orkiestratora.
RUNDY: 2/5 (obrona po rundzie 1)
DEPLOY/PUSH: NIE WYKONANO
