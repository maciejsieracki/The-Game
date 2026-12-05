# 10-operator-claude — R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1 (RUNDA 3/5)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1
GOAL: Q61=A (ECHO w dispatchu): (a) odstęp ujść na lądzie liniowo od wielkości lądu (7·pola/57, min 2, górna 7);
(b) pełny układ rzek na większych małych lądach, z mniejszą liczbą średnich i małych odnóg na mniejszych lądach; najmniejsze lądy krótkie rzeki.
BAZA: 6129d31521e8a81bd5ca2494ea0c35bd03e222ab (refs/keep/RIVQ56A-r5-fc; zawiera RIVQ56A — pokrycie wnętrz, Q63=A).

## ZMIANY / COMMIT
- Kod r1 (funkcja odstępu, riverTreeMinMass, 6 miejsc generatora) JUŻ JEST w bazie 6129d31 (potomek 839d7e7 razem z RIVQ56A); nie trzeba było przenosić cherry-pickiem. Konfliktów nie było.
- `gra/src/map/gen-helpers.ts`: `maxMouthGapForLandSize` ZMIENIONA z wzoru √ (r1) na liniowy:
  `min(cap, min(7, max(2, round(7·n/57))))`, cap = 5 dla „mala”, inaczej 7. Tablica: 8–20 → 2, 28 → 3, 40 → 5, 56 → 7, 57+ → 7.
- `gra/tools/river-mouth-gap-scaled-test.cjs`: dodana asercja A5 (dokładna tablica liniowa; wzór √ dałby f(28)=5 → czerwone).
- Próg pełnego drzewa `RIVER_TREE_FULL_MIN_MASS_DEFAULT` = 57 — NIE ZMIENIONY (patrz POMIARY: żaden próg 8–50 nie zmienia układu na wyspach).
- `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1/10-matrix-raw-r3.jsonl`: surowe wiersze pomiaru (24 linie JSON).
- Commit: zob. sekcję DEPLOY/PUSH (SHA podaje orkiestrator z `git log -1`; czubek = commit tej rundy).

## POMIARY (84×60, landFraction 0.3, rivers=high, 1 bieg na mapę; wiersze w 10-matrix-raw-r3.jsonl; liczby z surowego wyjścia)
Wyspy (seed 42 / 7 / 777), kontynenty (seed 42):

| tryb | ścieżki (42/7/777) | main/medium/tributary | short | pola wody (riverHexes 42/7/777) | łamania limitu liniowego (overScaled) |
|---|---|---|---|---|---|
| B = baza r5 (próg 57) | 256 / 230 / 227 | 0/0/0 (wyspy); kont.: 3/12/58 | 256/230/227 | 717 / 678 / 682 | 0 / 0 / 0 |
| T8 | 254 / 233 / 230 | 0/0/0; kont. 3/12/58 | 254/233/230 | 732 / 678 / 700 | 0 / 0 / 0 |
| T20 | 261 / 232 / 221 | 0/0/0; kont. 3/12/58 | 261/232/221 | 713 / 661 / 661 | 0 / 0 / 0 |
| T30 | 257 / 227 / 224 | 0/0/0; kont. 3/12/58 | 257/227/224 | 749 / 677 / 654 | 0 / 0 / 0 |
| T40 | 254 / 220 / 228 | 0/0/0; kont. 3/12/58 | 254/220/228 | 715 / 632 / 668 | 0 / 0 / 0 |
| T50 | 259 / 217 / 224 | 0/0/0; kont. 3/12/58 | 259/217/224 | 728 / 675 / 654 | 0 / 1 / 0 |
| C40 (Q47=B wył., próg 57) | 38 / 46 / 57 | 0/0/0 | 38/46/57 | 187 / 205 / 248 | 11 / 11 / 10 (lądy bez rzeki: 11/11/10) |
| PRE (drzewo na 8+, bez Q47=B) | 40 / 47 / 56 | 0/0/0 | 40/47/56 | 200 / 224 / 279 | 11 / 11 / 10 |
| LEG (tryb przed drzewem = „obecna gra”) | 100 / 95 / 94 | 57/34/9; 54/30/11; 55/29/10 | 0 | 912 / 884 / 822 | 5 / 15 / 16 |

Czas generowania (mediana z 1 biegu; ten sam tryb różni się o 2× między biegami — NIE ZMIERZONO wiarygodnie): B wyspy 42 = 11 682 ms, T8–T50 = 6 488–12 435 ms; kontynenty 42: B 9 487 ms, T 8 161–9 796 ms. Brak wyraźnej regresji względem r5 (limit +15%); pomiar wymaga 3+ biegów na tryb.

WNIOSKI Z POMIARU:
1. Na wyspach (lądy 8–56 hexów) drzewo 1:4:16 (tryb „drzewo”) NIE POWSTAJE przy żadnym progu 8–50: 0 głównych rzek na 3 mapach. Próg nie jest wiążącym ograniczeniem; wiąże go reguła 1:4:16 (≥4 średnie na główną, ≥4 małe na średnią), której lądy 8–56 nie pomieszczą.
2. Tryb LEG (bez reguły 1:4:16) daje pełny układ na wyspach: 94–100 ścieżek, 54–57 głównych — to odpowiada „obecnej grze”. Oznacza to, że „pełny układ rzek” na małych lądach istnieje w kodzie, ale łamie 1:4:16.
3. Limit liniowy: w trybie domyślnym (B) 0 łamań na wszystkich zmierzonych lądach 8–56 (wyspy 42/7/777, kontynenty 42). Jedno łamanie w T50 (seed 7) — tryb nieużywany w grze.

## TESTY (liczby z surowego wyjścia, po zmianie na liniowy wzór)
- `tsc --noEmit`: 0 błędów (exit 0).
- `river-mouth-gap-scaled-test.cjs`: **11 pass / 0 fail** (A1–A5, B1 0 z 81 łamań, C1 0). Mutacja czerwona (f(8)=7): NIE ZMIERZONO osobnym biegiem; A5 ją wykrywa przez tablicę (f(8) musi być 2).
- logic-test: **LOGIC OK (213/213)**
- tech-tree-test: **20 pass, 0 fail**
- research-test: **PASSED 33 / FAILED 0**
- unit-replace-test: **21/21 zielone**
- combat-test: **6/6 pass**
- unit-power-test: **6 pass, 0 fail**
- river-mouth-gap-enforce-test: **4 pass, 0 fail**
- river-coast-streams-q47b-test: **12 pass, 0 fail**
- river-sea-buffer-test: **9 pass, 0 fail**
- river-tree-proportion-test: **88 pass, 0 fail** (mutacja tryb drzewa OFF łamie 1:4:16: wykryto)
- river-interior-coverage-test: **98 pass, 0 fail** (progi kompromisu NIE zmienione; INFO wyspy 7/777 śr. 1,23/1,19, łamań ujść 0)
- Zmienione testy: tylko river-mouth-gap-scaled-test.cjs (A5 + komentarz). Żaden próg testu nie został osłabiony.

## BLOKADY
- **Wymagana decyzja o grze (nie rozstrzygam sam):** Q61=A (ECHO właściciela: „z mniejszą liczbą średnich i małych odnóg na mniejszych lądach”) jest sprzeczne z zapisaną w kodzie regułą 1:4:16 (stałe 4 i 4). Wariant (a): zostawić 1:4:16 bez zmian — lądy 8–56 pozostają przy krótkich rzekach, bo pełny układ tam nie powstaje; Q61=A wtedy zmienia tylko odstęp ujść. Wariant (b): poluzować 1:4:16 na lądach poniżej 57 i skalować liczbę średnich/małych odnóg z wielkością lądu — to daje pełny układ jak w obecnej grze (pomiar LEG: 94–100 ścieżek), ale wymaga wzoru liczby odnóg i progu wielkości, których właściciel nie podał.
- Próg wielkości: pomiarem nie da się wskazać (żaden próg 8–50 nie daje drzewa na wyspach). Próg 57 zostaje do czasu decyzji.
- Wykonane: wzór liniowy odstępu ujść (zgodny z dispatchem). Nie wykonane: skalowanie liczby odnóg i wszystko, co zależy od wariantu (a)/(b).

## RUNDY
3/5 (ten sam ID). Poprzednie rundy na gałęzi r1/r2: 9f0115ad0 (r1, wzór √), 21dcf8f42 (obrona r2), 084ce6dee (FC r2 PASS-WITH-NOTES). Ich kod (wzór √, riverTreeMinMass) jest już w bazie 6129d31, zweryfikowane grep-em w gen-helpers.ts.

## NASTĘPNY KROK
Orkiestrator: zadać właścicielowi pytanie ABC (wariant a / b) wg ZASAD PYTAŃ, z konfliktem opisanym w słowach gry (ile rzek na małym lądzie). Po odpowiedzi: runda 4/5 — wariant (a): tylko FC i integracja; wariant (b): implementacja skalowania odnóg + pomiar + test progu.

## DEPLOY/PUSH
NIE WYKONANO (commit lokalny w worktree; brak pusha na main; deploy wyłącznie po READY_FOR_DEPLOY).

## UWAGI-DLA-ORKIESTRATORA
- Zauważone (poza zakresem): `gra/tools/river-q55c-measure.cjs` i `river-mouth-gap-scaled-test.cjs` tworzą pliki tymczasowe `.river-*-entry.ts`/`.river-*-bundle.cjs` w tools/ (ignorowane przez git; nie commitowane).
- Dispatch mówił o kodzie r1 do przeniesienia; okazało się, że jest już w bazie 6129d31 (RIVQ56A był zbudowany na r1).
- Pomiar czasu: 1 bieg na mapę; rozrzut 2× — wynik orientacyjny.
