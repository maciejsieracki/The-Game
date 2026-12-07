STATUS: BLOCK
DOMAIN: GAME (diagnoza; zero zmian w gra/)
TEMAT: R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1
GOAL: ustalić przyczynę przejścia jedynego miasta gracza (Memfis) do rebeliantów (-99) w T36/T37 i rozstrzygnąć: (A) zamierzona reguła gry, (B) artefakt harnessu, (C) błąd gry.
ZMIANY/COMMIT: brak zmian w gra/. Zmieniony tylko ten raport: dyspozycje/autobot/runs/R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1/30-obrona-claude.md. SHA czubka: w polu sha odpowiedzi (commit o temacie "obrona r1").
BAZA: kandydat 0fe48d59e (r1), baza origin/main 567814d09.
DANE: surowe wyniki VANISH z origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0: pomiary/surowe-r4/wyniki-R4-B-normalny-seed{123,42,4242}.json.gz (perTurn[].dump.cities, miasto Memfis). Odczyt: python3 -I, tylko stdout; kopie w scratchpad (poza repo).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Seria kontrolna z aktywnym graczem NIE ZMIERZONO w tej rundzie. Stan środowiska: gra/node_modules nieobecne w worktree (0 wpisów), nie zbudowano kopii (npm install i vite build do /tmp nie były uruchomione), a harness z pomiarów egipskich (egypt-growth-audit-run.cjs) wymaga --pw, --dist i headless Chrome. Brak pomiaru = brak dowodu na tezę "jedna jednostka wystarczyłaby". Ta teza pozostaje HIPOTEZĄ z kodu, nie wynikiem.

2. PRZYJMUJĘ. Werdykt jest jeden: NIEROZSTRZYGNIĘTY między (A) i (B) do czasu serii kontrolnej; (C) nie stwierdzono. Nie ogłaszam "A tak" ani "B częściowo" jako werdyktu.

3. PRZYJMUJĘ, z dowodem istnienia haka:
   - Definicja: gra/src/main.ts:5935-5945 `noteCityOwnerChangeForTest` (zapisuje turn, oldOwner, newOwner, path, stack, population, porPct, revoltGraceRemaining).
   - Bramka: linia 5936 `isCivTestEnabled(window.location.search)` (definicja gra/src/game/civ-test-hooks.ts:105). W pomiarze VANISH hak nie był włączony w danych: log-R4-seed123.txt ma 40 linii, same czasy tur, bez wpisów PLRREVOLT.
   - Naturalna ścieżka buntu na -99: gra/src/main.ts:42166-42167 w `transferCityToRebelFactionWithLedger` (path = 'transferCityToRebelFactionWithLedger'). Grep po `ownerId = REBEL_FACTION_OWNER_ID` w gra/src daje dwa trafienia: 42166 (ścieżka buntu) i 31868 (`stageRebelCity`, hak testowy stagingu, nie ścieżka gry). Komentarz przy 31868 wskazuje "~27780" jako naturalne miejsce; grep nie znajduje tam takiego przypisania, więc odwołanie jest nieaktualne.
   - Wniosek: źródło zmiany na -99 w tym scenariuszu to ścieżka 42166 (wniosek z kodu i z tego, że dump pokazuje zmianę właściciela w tej samej turze co koniec odliczania). Potwierdzenie logiem NIE ZMIERZONO (brak włączonego haka w danych).

4. PRZYJMUJĘ częściowo. Tabela uzupełniona o pola z dumpu (sekcja "Tabela", seed 123 i 42 pełne T26–T40, seed 4242 T26–T40). Garnizon: dump nie zawiera jednostek miasta (brak klucza, lista pól: autoWyzywienie…zdrowieOs; brak jednostek, oblężenia i barbarzyńców w pobliżu) — NIE ZMIERZONO w tym pomiarze. Zasoby: dodane (upkeep.missing). Barbarzyńcy: tylko z raportu VANISH (walka w centrum T21–T26), nie z dumpu.

5. PRZYJMUJĘ. W dumpie nie ma porPct (pełna lista pól powyżej). (szPct+prawPct)/2 jest przybliżeniem. Wagi 0,5/0,5 to wartości domyślne (gra/src/game/order.ts:196-197); w grze wagi mogą być nadpisane przez trudność (order.ts:287-288, `pick(p.porzadek_waga_szczescie, difficulty, ...)`), a przybliżenie tego nie uwzględnia. Zgodność z progiem 12 jest więc zgodnością z przybliżeniem, nie dowodem. Surowe porPct jest zapisywane przez hak z pkt 3 (main.ts:5941), ale tylko przy włączonym teście.

6. PRZYJMUJĘ z danymi. Składniki szczęścia (szLines) Memfis w T33 (seed 123 i 42 identyczne, T32–T36 bez zmian poza odliczaniem łaski):
   - Kultura 6, Religia 6, Wealth 1, Wysokie podatki −7,78, Zaopatrzenie obywateli −4. Suma = 1,22, zgodna z szczęściem 1,2 w dumpie.
   - upkeep: missing = [drewno, kamien, ceramika]; available = [glina]; growthPctDelta −3; happinessDelta −4.
   - Seed 4242 w T33: Kultura 6, Religia 6, Wysokie podatki −7,78, Zaopatrzenie obywateli +4 (missing = [ceramika]). Suma = 8,22 (bez linii Wealth). Różnica 123 vs 4242 = 7,0 = Zaopatrzenie (+8) minus Wealth (1).
   - Spadek szczęścia 6,2 → 1,2 (seed 123 T31→T32; seed 42 T32→T33) równa się dokładnie −5, czyli utracie linii "Osiedle" (suma szLines 6,22 → 1,22). To potwierdza tezę raportu o −5 od Osiedla.
   - Ale raport przypisywał spadek wyłącznie Osiedlu. Dane pokazują, że w obu ziarnach, które doszły do buntu, składnik Zaopatrzenia był −4 (brak drewna, kamienia i ceramiki u pasywnego gracza), a w ziarnie 4242 +4. To składnik pasywnego gracza, nie tylko Osiedle.
   - Nowa obserwacja (nieobjęta raportem): prawPct spada 19,9 → 16,5 (−3,4) w turze po wzroście do 5 mieszkańców we wszystkich trzech ziarnach (123: pop 5 w T31, prawo 16,5 w T32; 42: pop 5 w T32, prawo 16,5 w T33; 4242: pop 5 w T27, prawo 16,5 w T28). Mechanizm spadku Prawa NIE ZBADANY w kodzie w tej rundzie.
   - Ziarno 42 ma jednorazowy odchył prawPct 76,9 w T26 (dump, nie analizowany; poza zakresem).

7. PRZYJMUJĘ. Ziarno 7: NIE ZMIERZONO (brak danych w pomiarze VANISH). Ziarno 4242: zmierzone (tabela poniżej, nie tylko akapit). Zmierzone ziarna: 3 z ≥4 wymaganych. Kryterium KRYTERIA "≥4 ziaren" NIESPEŁNIONE.

8. PRZYJMUJĘ. §6 poniżej przepisane wg zasad ABC: jedno zdanie skutku na wariant, bez żargonu i bez rekomendacji (redakcja pytania po turnieju C-018 należy do orkiestratora). Pytanie wstrzymane do wyniku serii kontrolnej (zarzut 1).

9. PRZYJMUJĘ. Dodane: SHA (pole ZMIANY/COMMIT i pole sha odpowiedzi); BLOKADY uzupełnione (§Blokady).

## Tabela (surowe wartości z dumpu, miasto Memfis)
Kolumny: pop = population; szcz = szczescie; szPct/prawPct z dumpu; (szPct+prawPct)/2 = przybliżenie porządku (pkt 5); łaska = revoltGraceRemaining; właściciel = ownerId; Osiedle = linia w szLines; brak = upkeep.missing.

Seed 123:
| tura | pop | szcz | szPct | prawPct | (sz+pr)/2 | łaska | właściciel | Osiedle | brak |
|---|---|---|---|---|---|---|---|---|---|
| T30 | 4 | 5,2 | 9,7 | 19,9 | 14,8 | — | 0 | tak | drewno, kamień, ceramika |
| T31 | 5 | 6,2 | 11,5 | 19,9 | 15,7 | — | 0 | tak | jw. |
| T32 | 5 | 1,2 | 2,2 | 16,5 | 9,35 | 3 | 0 | nie | jw. |
| T33 | 5 | 1,2 | 2,2 | 16,5 | 9,35 | 2 | 0 | nie | jw. |
| T34 | 5 | 1,2 | 2,2 | 16,5 | 9,35 | 1 | 0 | nie | jw. |
| T35 | 5 | 1,2 | 2,2 | 16,5 | 9,35 | 0 | 0 | nie | jw. |
| T36 | 5 | 1,2 | 2,2 | 16,5 | 9,35 | 0 | −99 | nie | jw. |
| T37 | 4 | 2,4 | 4,4 | 15,1 | 9,75 | 0 | −99 | nie | jw. |
| T38 | 3 | 7,4 | 13,8 | 18,5 | 16,15 | — | −99 | tak | jw. |

Seed 42: T32 pop 5 (szcz 6,2, prawo 19,9, łaska —); T33 szcz 1,2, szPct 2,2, prawPct 16,5, łaska 3; T34 łaska 2; T35 łaska 1; T36 łaska 0, właściciel 0; T37 właściciel −99 (łaska 0). Brak: drewno, kamień, ceramika przez cały okres. Zgodne z raportem.

Seed 4242 (bunt nie wystąpił):
| tura | pop | szcz | szPct | prawPct | (sz+pr)/2 | łaska | właściciel | Osiedle | brak |
|---|---|---|---|---|---|---|---|---|---|
| T26–T27 | 4→5 (w T27) | 13,2 | 24,5 | 19,9 | 22,2 | — | 0 | tak | ceramika |
| T28–T35 | 5 | 8,2 | 14,7 | 16,5 | 15,6 | — | 0 | nie | ceramika |
| T36 | 6 | 8,2 | 14,7 | 16,5 | 15,6 | — | 0 | nie | ceramika |
| T37–T40 | 6 | 8,2 | 14,1 | 15,8 | 14,95 | — | 0 | nie | ceramika |

Uwaga: 15,6 (ziarno 4242) jest przybliżeniem (pkt 5); próg 12 nieprzekroczony z marginesem ok. 3,6 pkt (przybliżony).

## Ocena A/B/C (werdykt jeden)
WERDYKT: NIEROZSTRZYGNIĘTY (A vs B) do wyniku serii kontrolnej z aktywnym graczem. (C) błąd gry: NIE STWIERDZONO — każdy krok łańcucha ma jawną regułę w kodzie (próg 12 i odliczanie łaski: society-breakdown.ts:218-219, 1261-1300; bramka buntu: :522-530; zmiana właściciela: main.ts:42166), a dane zgadzają się z tą logiką w 2 z 2 ziaren, które doszły do buntu.
Kontrolna seria NIE ZMIERZONO (pkt 1). Bez niej nie ma podstaw, by zdecydować, czy pasywność gracza jest warunkiem koniecznym (B), czy zamierzoną regułą (A).

## Pytanie do właściciela (DECISION_REQUIRED, wstrzymane do serii kontrolnej)
Sytuacja: w grze miasto gracza, które urosło do 5 mieszkańców, traci bonus Osiedla (szczęście −5 w jednej turze). Jeśli gracz nie ma w mieście żadnego wojska, Porządek spada poniżej progu buntu i po czterech turach miasto może przejść do rebeliantów. Dane pochodzą z testu gracza, który niczego nie robi.
- Wariant A: zostaje jak jest — miasto gracza bez wojska, które urośnie do 5 mieszkańców, może po czterech turach przejść do rebeliantów.
- Wariant B: zmiana zasad tak, by miasto bez wojska nie przechodziło do rebeliantów przy wzroście do 5 mieszkańców — gracz zobaczy inny przebieg wzrostu miasta; wymaga osobnego tematu.
(Konsekwencje implementacyjne i testowe: do rozpisania przez orkiestratora po wyniku serii kontrolnej.)

## Blokady
- Seria kontrolna z aktywnym graczem NIE ZMIERZONO (brak zbudowanej kopii: gra/node_modules nieobecne; build i harness nie uruchomione).
- Garnizon, barbarzyńcy w pobliżu, oblężenie: NIE ZMIERZONO w dumpie.
- Ziarno 7: NIE ZMIERZONO.
- Porzadek: przybliżenie (brak porPct w dumpie).
- Mechanizm spadku Prawa o −3,4 po wzroście do 5 mieszkańców: NIE ZBADANY.
- Blokada kryteriów: brak ≥4 ziaren i brak serii kontrolnej.

## Rundy
RUNDY: 2/5 (Operator obrona, Haiku). Poprzedni werdykt: DECISION_REQUIRED (r1, Evaluator zarzuty 1–9).

## Uwagi dla orkiestratora
- Najszybsza droga do rozstrzygnięcia: osobny temat pomiarowy (seria kontrolna, aktywny gracz z jedną jednostką w Memfis, ziarna 123/42/7/4242, do T40) z wcześniejszym `npm install` w kopii i bez zmian w gra/. Harness z innego tematu wymaga adaptacji.
- Hak noteCityOwnerChangeForTest (main.ts:5935) można włączyć parametrem testowym w tym temacie, aby uzyskać log źródła zmiany właściciela.
- Nie tworzono zadań ani sesji.

## Zakończenie
DEPLOY/PUSH: NIE WYKONANO
