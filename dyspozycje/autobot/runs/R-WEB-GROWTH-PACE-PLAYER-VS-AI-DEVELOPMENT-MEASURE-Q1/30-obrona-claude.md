# R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1 — Obrona Operatora (Claude, Haiku), runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/src, gra/data, testach, WERSJE.md, rust-port)
TEMAT: R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1
GOAL: ustalić pomiarem, czy samo tempo wzrostu ludności (Wzrost ludności: Wolny / Normalny / Wysoki) tłumaczy wolniejszy rozwój gracza względem AI przy tym samym ustawieniu. Pomiar live wykonany: 4 ziarna (42, 7, 123, 4242) × 40 tur × 3 tempa, gracz = Egipt, AI = pozostałe cywilizacje i miasta-państwa.
BAZA: kandydat 9b91ba220 (origin/main 032cc1cc5). Worktree detached.

## Odpowiedź na zarzuty Evaluatora

1. ZARZUT (brak tabeli gracz vs AI per ziarno i tura) — PRZYJMUJĘ. Wykonano 12 przebiegów (11 kompletnych po 40 tur, 1 przerwany w T21). Tabela: `runs/R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1/pomiary/tabela.md` (tury T1, T5, T10 … T40; gracz: miasta, ludność, wzrost %, ułamek wzrostu, nakarmione %; AI: miasta, ludność na miasto, wzrost %, ułamek, nakarmione %). Surowe dane: `pomiary/out/*.json.gz`.
2. ZARZUT (brak rozkładu przyczyn z liczbami i wniosku) — PRZYJMUJĘ częściowo. Zmierzono: wzrost %, ułamek wzrostu, nakarmienie, liczbę miast i ludność. NIE ZMIERZONO: Praca/produkcja, badania, irygacja (zrzut miasta nie zawiera tych pól; `__growthAudit.dump` eksportuje tylko pola liczbowe/tekstowe miasta z `cityGrowthLive`). Wniosek w pkt „Wniosek” niżej.
3. ZARZUT (BLOCK zamiast pracy z założeniem) — PRZYJMUJĘ. Runda 1 nie powinna zakończyć się BLOCK; w rundzie 2 pomiar wykonany.
4. ZARZUT (niewykorzystane poprzednie pomiary) — PRZYJMUJĘ w zakresie harnessu: użyto `egypt-growth-audit-run.cjs` / `egypt-growth-audit-patch.cjs` z gałęzi dispatchów (obecne na tym commicie w `gra/tools`). Nie użyto wyników SMOKE-60T-MAX i AUDIT-AI-DEVELOPMENT-ADVANTAGE (brak ich ścieżek w runs/ na tym commicie; SMOKE-60T-MAX nie analizowano — poza zakresem tej rundy, do sprawdzenia przez orkiestratora).
5. ZARZUT (kandydat BŁĘDU GRY z odczytu kodu; pytania proceduralne) — PRZYJMUJĘ. Kandydat (latentny): domyślna wartość `growthPace = 'wysoki'` w `applyPostCentralPopulationGrowth` (`population-growth-v85.ts:562`) rozjeżdża się z kreatorem (`newGameFlow.ts:313`, 'normalny'). Pomiar tego nie dotyczy (gra przekazuje pace jawnie); status: latentny. Propozycje pytań w języku gry — patrz sekcja „Pytania do właściciela”.

## Ustawienia pomiaru (co faktycznie ustawiono)

- Trudność gry: `hard` (Trudny) i trudność miast-państw: `hard` — maksimum wg ZASADY TESTOWANIA. UWAGA: dispatch GOAL pisze „trudność Normalna”; przyjęto zasadę standardową (maksimum). Odchylenie od dispatchu.
- Wzrost ludności (zmienna pomiaru): `normalny` (GOAL) oraz `wolny` i `wysoki` (sweep ×0,5 / ×1 / ×1,5 — kod `WZROST_LUDNOSCI_PACE` ma 1,5 dla wysokiego, nie ×2).
- Suwak Żywności: 6 (WYZYWIENIE_MAX) dla każdego właściciela. Potwierdzone przez `policyAfter`.
- Pula Pracy na ulepszenia: 100% (`pracaAutoPercent: 100`, potwierdzone w `policyAfter`).
- Administrator: NIE ZMIERZONO — harness nie ustawia Administratora; pomiar bez niego (odchylenie od ZASADY: najwyższy poziom Administratora nie został zastosowany).
- Koszt jednostek: `niski` (domyślny hak `startNewGame`). Odchylenie od pierwotnego wysokiego maksimum: przy `wysoki` gra zatrzymuje koniec tury w T17–T18 („Nie można zakończyć tury — skarbiec”, nawet przy maksymalnym podatku; pomiar przerwany). Zapis: `pomiary/out/` nie zawiera przebiegów z kosztem `wysoki` poza próbą, którą odrzucono.
- Barbarzyńcy `trudny`, kultura i religia `trudny` (gracz i AI), civTypesCount 14 — z patcha kopii (`egypt-growth-audit-patch.cjs`).
- Harness: headless Chromium, kopia `gra/` poza repo (`/tmp`-odpowiednik w scratchpad), realny `doStartGame` przez `__cityStateStartUnitsTestDebug.startNewGame`, realne `__eraTestDebug.endTurn()`. Dodatkowo w kopii: `wzrostLudnosciPace` z parametru `--pace`, `kosztJednostekPace: 'niski'`. Opis: `pomiary/PATCH-DODATKOWY.txt`. Repo `gra/src` NIE zmienione.
- Build kopii: `vite build` w kopii, bez `npm run build/dev/export-data` w `gra/`. `npm ci --ignore-scripts` w worktree wykonano.
- Ziarna: 42, 7, 123, 4242. Plan: 40 tur. Wykonanie: 11 z 12 przebiegów DONE; `wolny/4242` przerwany w T21 (zatrzymanie końca tury: skarbiec, zabraknie 3 złota; nawet maksymalny podatek nie wystarcza; harness nie rozwiązuje jednostek — NIE ZMIERZONO T22–T40 dla tego przebiegu).

## Wyniki (skrót; pełna tabela w pomiary/tabela.md)

Wzrost % miasta (średnia; 'gracz' = miasto Egiptu, 'AI' = średnia wszystkich miast innych właścicieli):

| tempo | tura | gracz wzr% (42 / 7 / 123 / 4242) | AI wzr% (42 / 7 / 123 / 4242) |
|---|---|---|---|
| wolny | T1 | 6,00 (wszystkie) | 6,27 / 6,27 / 6,27 / 6,27 |
| wolny | T10 | 4,75 / 6,00 / 4,75 / 4,50 | 6,15 / 6,18 / 6,19 / 6,09 |
| normalny | T1 | 12,00 (wszystkie) | 12,57 / 12,55 / 12,55 / 12,54 |
| normalny | T10 | 9,50 / 9,50 / 9,50 / 9,00 | 11,43 / 11,44 / 11,74 / 11,12 |
| normalny | T20 | 5,00 / 6,00 / 5,00 / 1,00 | 13,18 / 13,19 / 12,71 / 12,96 |
| wysoki | T1 | 18,00 (wszystkie) | 18,86 / 18,82 / 18,82 / 18,81 |
| wysoki | T10 | 14,25 / 14,25 / 14,25 / 7,50 | 16,93 / 16,11 / 15,95 / 16,05 |

Liczba miast i ludność na T40 (ostatnia tura przebiegu):

| tempo | gracz: miasta / pop. | AI: miasta / pop. na miasto |
|---|---|---|
| wolny | 42: 0 · 7: 0 · 123: 1 / pop 2 · 4242: przerwany T21 | 131 / 2,09 · 139 / 1,89 · 127 / 2,08 |
| normalny | 42: 1 / pop 3 · 7: 0 · 123: 0 · 4242: 0 | 142 / 6,40 · 148 / 6,11 · 141 / 6,09 · 140 / 6,29 |
| wysoki | 42: 1 / pop 4 · 7: 1 / pop 5 · 123: 1 / pop 4 · 4242: 1 / pop 3 | 139 / 8,01 · 150 / 7,89 · 144 / 7,58 · 148 / 7,89 |

Obserwacje (fakty z pomiaru):
- Mnożnik tempa działa identycznie po obu stronach: wzrost % gracza i AI przy tym samym tempie skaluje się ×0,5 / ×1 / ×1,5 (T1: 6,0 / 12,0 / 18,0 vs AI 6,3 / 12,6 / 18,8). Dla wysokiego mnożnik = ×1,5 (nie ×2).
- Na T1 gracz i AI rosną niemal tak samo (różnica ≤0,6 pp przy normalnym tempie).
- Od T5–T10 wzrost % miasta gracza spada szybciej (normalny: 12,0 → 9,5 → 5,0 przy T1/T10/T20), a AI utrzymuje ~11–13. Miasto gracza pozostaje na pop 1 jeszcze w T15 w 2 z 4 przebiegów normalnych (42, 123), podczas gdy średnia AI wynosi ~1,4–1,5 już na T10.
- Liczba miast: AI rośnie z 54 do 131–150 miast; gracz ma 1 miasto i w 5 z 11 kompletnych przebiegów traci je między T25 a T35 (wolny 42, wolny 7, normalny 7, normalny 123, normalny 4242). Przyczyna utraty NIE ZMIERZONA (dump nie zapisuje zdarzeń podboju). Ta utrata jest zmienną zakłócającą po T25 — porównanie po T25 jest w tabeli, ale nieważne dla gracza.
- Nakarmienie miast gracza: 100% w każdej turze, w której miasto istnieje; AI 89–100%.

## Rozkład przyczyn różnicy (wymagany przez kryterium)

- Tempo wzrostu (mnożnik): ZMIERZONO — identyczne dla gracza i AI; nie tworzy różnicy między nimi. Udział w różnicy gracz–AI: 0%.
- Wzrost % na miasto przy tym samym tempie: ZMIERZONO — różnica do ~2 pp (T10), później gracz traci więcej. Przyczyna (produkcja, irygacja, badania) NIE ZMIERZONO.
- Liczba miast: ZMIERZONO — 1 (lub 0) vs 54 → 150. To jest największa różnica w rozwoju, ale NIE jest rozbiciem przyczynowym (nie zmierzono, dlaczego gracz nie zakłada miast; także przerwy po utracie miasta).
- Praca, badania, irygacja: NIE ZMIERZONO (brak pól w zrzucie).

## Wniosek

Tempo wzrostu ludności NIE TŁUMACZY wolniejszego rozwoju gracza względem AI: przy tym samym ustawieniu mnożnik działa identycznie na obie strony (udział 0% w różnicy). Różnicę niosą inne czynniki — przede wszystkim liczba miast (1 lub 0 vs 54–150) i wzrost na miasto po T5 — których przyczyn ten pomiar nie rozstrzyga (NIE ZMIERZONO: Praca, badania, irygacja, zdarzenia podboju).

## Kandydaci BŁĘDU GRY (z pomiaru i kodu)

1. (Latentny, z odczytu kodu) domyślne `growthPace = 'wysoki'` w `applyPostCentralPopulationGrowth` (`gra/src/game/population-growth-v85.ts:562`) vs kreator `'normalny'` (`gra/src/ui/newGameFlow.ts:313`). W grze produkcyjnej nieaktywne (`main.ts:46107` przekazuje pace jawnie).
2. (Z pomiaru, do potwierdzenia) skarbiec blokuje koniec tury przy `kosztJednostekPace: wysoki` w T17–T18 (ziarno 42 i 4242) i przy `niski` w T21 (ziarno 4242, tempo wolny): „Nie można zakończyć tury … Nawet maksymalny podatek nie wystarczy”. Czy to zamierzone, czy błąd — NIE ROZSTRZYGNIĘTE; pomiar nie rozwiązuje jednostek.
3. (Z pomiaru) utrata jedynego miasta gracza w 5 z 11 przebiegów (T25–T35), przy zachowaniu tych samych ustawień AI — przyczyna NIE ZMIERZONA; kandydat do osobnego pomiaru.

## Pytania do właściciela (propozycja, w języku gry, nie redagowane)

- Czy wolniejszy rozwój gracza ma być rozpatrywany przy ustawieniu Normalnym (jak w zleceniu), czy również przy Wolnym i Wysokim — pomiar pokazuje, że tempo skaluje obie strony tak samo.
- Czy skarbiec, który przy pełnym koszcie jednostek zatrzymuje koniec tury (T17–T21), ma być tak zostawiony, czy zmieniony — to decyduje, czy maksymalne koszty jednostek są w ogóle grywalne.
- Czy domyślne tempo `wysoki` w hooku testowym traktować jako błąd do naprawy (rozjazd z kreatorem), czy jako świadomy wybór.

## Pliki

- Tabela: `dyspozycje/autobot/runs/R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1/pomiary/tabela.md`
- Dane surowe (12 plików, gzip): `pomiary/out/run-egipt-<ziarno>-<tempo>.json.gz`
- Skrypty: `pomiary/run.cjs` (harness z parametrem --pace), `pomiary/analyze.py` (tabela), `pomiary/matrix.sh` (macierz)
- Opis kopii: `pomiary/PATCH-DODATKOWY.txt`

## Zmiany w repo

Wyłącznie `dyspozycje/autobot/runs/R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1/**`. Brak zmian w gra/src, gra/data, testach, WERSJE.md, rust-port.

## TESTY

- npm ci --ignore-scripts w gra/: OK (57 pozycji w node_modules).
- Build kopii (vite, poza repo): OK, built in 15 s.
- Przebiegi: 11 × DONE 40 tur (bez błędów strony), 1 × przerwany T21 (zatrzymanie końca tury, opisane wyżej). Błędy strony (pageerror) w 11 przebiegach kompletnych: lista pusta (`errors: []`); przebieg przerwany nie ma błędów strony.

## BLOKADY

- Administrator na poziomie maksymalnym: NIE ZMIERZONO.
- Praca, badania, irygacja per miasto: NIE ZMIERZONO (brak pól w zrzucie).
- Przebieg wolny/4242 po T21: NIE ZMIERZONO (zatrzymanie skarbca).
- Koszt jednostek `wysoki`: nie użyty w tabeli (zatrzymanie skarbca T17–T18).
- Przyczyna utraty miasta gracza: NIE ZMIERZONO.

## RUNDY

2/5 (obrona). Ostatni werdykt Evaluatora: FAIL → zarzuty 1–5 (wyżej).

## NASTĘPNY KROK

Evaluator (Sonnet) sprawdza tabelę `pomiary/tabela.md` względem JSON w `pomiary/out/` oraz allowlistę. Orkiestrator decyduje o pytaniach do właściciela wg turnieju C-018.

## DEPLOY/PUSH: NIE WYKONANO
