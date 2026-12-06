# 50-final-control-claude.md — Final Control, R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (temat analityczny; zero zmian kodu gry)
TEMAT: R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1
GOAL: ustalić, co w regułach rzek przeszkadza zasadzie „na każdym poziomie (Mało/Normalnie/Dużo) i na każdym lądzie, bez względu na wielkość, rzek jak najwięcej”; wynik = tabele, luki z przyczynami, warianty do pytania ABC.
ZMIANY/COMMIT: oceniany kandydat c89b86d013a91509907cdcb953004a58d184250f (baza 0d3b4cdf0d2a858d5b98f5370c89ba4512fef425). Ten raport: jedyny plik dodany przez FC.

## 1. Weryfikacja własna

| Kontrola | Wynik |
|---|---|
| `git merge-base --is-ancestor 0d3b4cdf0 c89b86d01` | TAK (ANC) |
| `git diff --stat 0d3b4cdf0 c89b86d01` | 168 plików, +1316; wszystkie pod `dyspozycje/autobot/runs/<ID>/**` (lista plików spoza tej ścieżki: pusta) |
| `git diff --stat 0d3b4cdf0 HEAD -- gra tools gra-robocza rust-port WERSJE.md` | pusto (zero zmian kodu/danych gry, brak WERSJE.md) |
| `git diff --check 0d3b4cdf0 HEAD` | czysto |
| Pliki pomiarowe | `pomiary/out/` 78, `pomiary/out-main/` 78 (= 156 pomiarów jak w raporcie) |
| tsc / 5 bramek | NIE URUCHAMIANE: brak zmian kodu (dispatch §KRYTERIUM: nie wymagane); potwierdzone pustym diffem `gra/` |

Selektywna weryfikacja treści (z surowych danych i kodu, nie z raportu):
- Numery linii kodu na 0d3b4cdf0 zgodne: `gen-helpers.ts:12992` (`if (mass.length < riverTreeMinMass()) continue;`), `:13001` (`if (mouths.length === 0) continue;`), `:12984` (`treeTierFactor` 0,6/1/3), `:12034` (`RIVER_TREE_LAND_PER_MAIN = 140`), `:13004` (`want = max(1, round(mass/140 × tier))`), `:13025` (`maxAttempts = want*6+10`), `:13245` (`m.length >= 5`), `:13252` (`if (isRiverTreeMode())`); `riverGenSwitch.ts:73` (`main+medium`), `:96-98` (tryb drzewa true), `:122` (57); `newGameMapDefaults.ts:277-282` (15/25/35). Drobna nieścisłość opisowa: `:13252` to `if (isRiverTreeMode()) {`, nie `return` (bez wpływu na wniosek).
- Ponowne przeliczenie z surowych JSON (Mały wyspy, ziarno 42, kandydat): Mało 367 / Normalnie 453 / Dużo 472 ścieżek; 53 masy; masy ≤8 hexów: 16, z czego 11 bez rzeki NA KAŻDYM poziomie (poziom suwaka nie zmienia); masy >8 bez rzeki: 0 na każdym poziomie; orphanPaths = 0; masy 9–56 hexów: 2,14 / 2,10 / 2,00 rzek na masę (Mało / Normalnie / Dużo) = tier nie działa na tej klasie (Dużo nawet minimalnie niżej). To potwierdza główne wnioski raportu §4.1–4.3 (R07: próg 57 pomija masy małe w pętli drzewa) oraz korektę zarzutu 4 (11 mas bez rzeki, nie 20).

## 2. Ocena zarzutów Evaluatora (bez etykiet ról) i odpowiedzi obrony

| nr | Zarzut | Ocena | Uzasadnienie |
|---|---|---|---|
| 1 | Brak raportu 10-operator-claude.md (a, c, d, e) | NAPRAWIONY | Raport istnieje na c89b86d01: tabela 34 reguł z plik:linia (§2), luki z przyczynami (§5), 3 warianty z rozdziałem gra/inżynieria (§8), lista NIE ZMIERZONO (§7). Linie zweryfikowane punktowo. |
| 2 | Brak tabeli (b) per klasa × poziom × typ × ziarno / summary.md | NAPRAWIONY | `summary.md`, `summary-compare.md`, `summary-by-seed.md` zacommitowane. |
| 3 | Niepełne pokrycie (Ziemia, rozmiar, main 4 mapy) | NAPRAWIONY CZĘŚCIOWO, jawnie | Main 78 map, Ziemia dodana, Duży kontynenty+ziemia (ziarno 42). Braki (Duży pangea/wyspy, ziarna 7/123 Duży, Super/Ogromny) uczciwie w §7 jako NIE ZMIERZONO. Akceptowane jako uwaga, bo temat jest analityczny i wnioski nie opierają się na brakujących komórkach. |
| 4 | Surowe dane bez interpretacji | NAPRAWIONY | Interpretacja §3–§6; „20 bez rzeki” wyjaśnione jako artefakt metody p[0] (v1: 38 sierot; v2: 0 sierot, 11 bez rzeki) — zgodne z moim przeliczeniem (11). |
| 5 | Niepowtarzalność (stała ścieżka WT, brak SHA) | NAPRAWIONY | JSON zawiera `git`, `graTree`, `load`; ścieżka z `git rev-parse --show-toplevel`; powtarzalność 472/472 deklarowana (nie powtarzałem generatora — patrz NIE ZMIERZONO FC). |
| 6 | Brak load przy pomiarach czasu | NAPRAWIONY | `load.nproc/loadAvg1Before/After` w każdym JSON (zweryfikowane w próbce). Wniosek o czasie ostrożny (niepowtarzalny przy współdzielonej maszynie) — akceptowane. |

## 3. Uwagi (nie blokujące)

1. **Dispatch pkt (1): historia decyzji właściciela.** Dispatch kazał też wskazać, które reguły wykonują wcześniejsze decyzje (AC-RZEKI-PER-MASA, AC-RZEKI-BEZ-LIMITERA, Q46/Q47/Q53/Q55/Q56/Q61/Q63/Q66/Q73) a które są z nimi sprzeczne. Raport odnosi się do Q47=B (R14), Q66 (R27) i Q65/Q66 w uwadze, ale NIE zawiera osobnej tabeli „decyzja → reguła → status”. To luka kompletności; nie zmienia wniosków pomiarowych. Do uzupełnienia przez orkiestratora przed redakcją pytania ABC (Q55/Q61/Q63/Q73 są już w rejestrze).
2. §3.2 raportu zawiera komórki „(w summary.md)” zamiast liczb (Standardowy kontynenty Dużo) — dane są w plikach summary; raport mało czytelny, ale kompletny w pliku.
3. Przyczyny luk R15/R16/R25 (§5.1) są **wnioskowane z kodu**, bez mutacji kontrolnej — raport to jawnie oznacza (NIE ZMIERZONO #8). Dane (11/16 mas ≤8 bez rzeki na każdym poziomie, klasa 9–56 niezależna od poziomu) są spójne z hipotezą R06/R07/R15, ale nie dowodzą, która z reguł jest dominująca. Nie przedstawiać właścicielowi jako rozstrzygniętej.
4. Niemonotonia Mały pangea (Mało 223 > Normalnie 201) — hipoteza (jeden strumień rand), niezbadana.
5. Wniosek „tierCap (R27) nie czytany w ścieżce drzewa” oparty na grep — jeśli prawdziwy, decyzja Q66=A (8→6) nie ma efektu w grze; zasługuje na test, zanim wejdzie do pytania.
6. Koszt czasu (§6): orientacyjny przy loadavg 1–2,5, kandydat vs main różne obciążenie; raport sam to zastrzega. Nie używać do twierdzeń o „2–3× wolniej” poza pangeą.
7. ZASADA TESTOWANIA (maksymalny poziom): pomiary objęły wszystkie trzy poziomy, w tym maksymalny „Dużo” (maksimum suwaka Rzeki); poziomy Mało/Normalnie są tu potrzebne tylko do porównania monotonii („czy Dużo > Normalnie”), więc nie naruszają zasady.

## 4. Werdykt

PASS-WITH-NOTES. Kryterium binarne spełnione: (a) tabela reguł plik:linia, (b) tabele klasa × poziom × typ × ziarno (summary-by-seed.md), (c) luki z przyczynami i uczciwym statusem dowodu, (d) 3 warianty A/B/C z za/przeciw/plik:linia i rozdziałem gra vs inżynieria, (e) jawna lista NIE ZMIERZONO; zero zmian w `gra/`, `gra/data`, `gra/tools`. Brak podstaw do FAIL: zarzuty Evaluatora naprawione lub jawnie rozliczone, wnioski główne potwierdzone niezależnym przeliczeniem.

Kluczowy wniosek dla orkiestratora (do pytania ABC, w języku gry): na lądach do 8 pól rzek praktycznie nie ma na żadnym poziomie (89% takich mas bez rzeki), a na lądach 9–56 pól poziom „Dużo” nie daje więcej rzek niż „Normalnie”; od ok. 57 pól Dużo jest o kilka–kilkanaście procent większe niż Normalnie. Rekomendacja Operatora (wariant A jako pierwszy krok, z pomiarem przed B/C) jest rozsądna; wybór wariantu = decyzja o grze (właściciel), progi i budżety = inżynieria.

BLOKADY: brak (zero blokad technicznych).
NIE ZMIERZONO (FC): ponowne uruchomienie generatora (determinizm 472/472 przyjęty z raportu); ponowne przeliczenie wszystkich 156 JSON (przeliczono 3 pliki kandydata Mały wyspy 42 + przegląd diffu); tsc/5 bramek (n/d, brak zmian kodu); obciążenie kontrolowane.
RUNDY: 1/5 FC (r2 Operatora po zarzutach Evaluatora).
NASTĘPNY KROK: orkiestrator — (1) uzupełnić tabelę „decyzje właściciela vs reguły” (uwaga 1); (2) opcjonalnie zlecić pomiar kontrolny z mutacją R07/R15 na kopii pliku; (3) zredagować pytanie ABC wg ZASAD (turniej C-018, max 3 otwarte) — język gry, nie mechanizmu.
DEPLOY/PUSH: NIE WYKONANO
