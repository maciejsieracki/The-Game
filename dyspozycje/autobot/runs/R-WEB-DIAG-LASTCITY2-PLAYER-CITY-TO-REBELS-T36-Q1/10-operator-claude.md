STATUS: DECISION_REQUIRED
DOMAIN: GAME (diagnoza; bez zmian kodu gry)
TEMAT: R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1
GOAL: ustalić przyczynę przejścia jedynego miasta gracza (Memfis) do frakcji rebeliantów (-99) w T36/T37 i rozstrzygnąć: (A) zamierzona reguła gry, (B) artefakt harnessu, (C) błąd gry.
ZMIANY/COMMIT: brak zmian w gra/ (diagnoza). Zmieniony tylko ten raport w runs/<ID>/. SHA: patrz sekcja COMMIT na końcu.
BAZA: origin/main 567814d095300f574029aa9567ac0797509851d9 (FALA 971), detached.

## 1. Źródło danych
- Dane surowe z pomiaru VANISH (R4-B, "normalny"), wyniki pobrane z gałęzi origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0: pomiary/surowe-r4/wyniki-R4-B-normalny-seed{123,42,4242}.json.gz oraz log-R4-seed123.txt. Parsowanie: python3 -I, perTurn[].dump.cities (miasto "Memfis", id city0, q51 r48).
- Seed 7 NIE ZMIERZONO (brak danych w pomiarze VANISH). Dispatch wymagał ≥4 ziaren; dostępne są 3 (123, 42, 4242).
- Seria kontrolna z AKTYWNYM graczem (krok 3 dispatchu) NIE ZMIERZONO: wymaga zbudowania przebiegu z harnessem (npm/vite w gra/, Playwright/Chrome) i ~8 min na 40 tur; nie wykonano w tej rundzie. Wniosek o roli garnizonu poniżej jest wnioskiem z kodu i danych, nie z kontroli.

## 2. Przebieg Memfis (surowe wartości z dump, ziarno 123)
Tura | pop | szczescie | szPct | prawPct | (szPct+prawPct)/2 | revoltGraceRemaining | linia "Osiedle" w szLines | właściciel
T30 | 4 | 5.2 | 9.7 | 19.9 | 14.8 | None | tak | 0
T31 | 5 | 6.2 | 11.5 | 19.9 | 15.7 | None | tak | 0
T32 | 5 | 1.2 | 2.2 | 16.5 | 9.3 | 3 | nie | 0
T33 | 5 | 1.2 | 2.2 | 16.5 | 9.3 | 2 | nie | 0
T34 | 5 | 1.2 | 2.2 | 16.5 | 9.3 | 1 | nie | 0
T35 | 5 | 1.2 | 2.2 | 16.5 | 9.3 | 0 | nie | 0
T36 | 5 | 1.2 | 2.2 | 16.5 | 9.3 | 0 | nie | -99 (bunt)

Ziarno 42: pop 5 od T32, szczescie spada 6.2→1.2 w T33, grace 3 w T33, 2/1/0 w T34–T36, bunt w T37 (owner -99 od T37).
Ziarno 4242: pop 5 od T27, linia Osiedle znika od T28, szPct 14.7, prawPct 16.5 → (szPct+prawPct)/2 = 15.6 > 12, grace None przez T26–T40, miasto zostaje gracza. Pop 6 od T36.

Uwaga: w tabeli (szPct+prawPct)/2 to moje przybliżenie wagi 0,5/0,5 (order.ts:196-197, domyślne wagaSzczescie/wagaPrawo); przy tych wagach wartości zgadzają się z kolejnością grace w obu ziarnach 123 i 42 (start grace przy ~9,3 < 12, odliczanie 3→0, bunt w następnej turze).

## 3. Mechanizm w kodzie (funkcja i warunek)
- Próg: REVOLT_CRITICAL_POR_PCT = 12, REVOLT_GRACE_TURNS = 3 — gra/src/game/society-breakdown.ts:218-219, FALLBACK_REVOLT_PARAMS :227-230.
- Porządek łącznie: computePorPct = wagaSz*szPct + wagaPraw*prawPct, obcięte do capu — society-breakdown.ts:1124-1134; wagi 0,5/0,5 — order.ts:196-197.
- Odliczanie: updateRevoltGrace — society-breakdown.ts:1261-1300. Porządek ≥12 zeruje grace; poniżej 12 odlicza 3→2→1→0, a przy 0 zwraca shouldTriggerRebellion=true.
- Bramka startu buntu: shouldStartCityRebellion — society-breakdown.ts:522-530. Dla właściciela-człowieka: shouldTriggerRebellion && !hasRebelState (bez warunku poziomu ustawień).
- Wywołanie w pętli Porządku: gra/src/main.ts:45696 (updateRevoltGrace), :45716-45720 (shouldStartCityRebellion), :45727-45728 (markCityRebellionStarted, transferCityToRebelFactionWithLedger). Sama zmiana właściciela: main.ts:42162-42170 (city.ownerId = REBEL_FACTION_OWNER_ID = -99; REBEL_FACTION_OWNER_ID: society-breakdown.ts:232).
- Osiedle (pop 1–4): pickOsiedlePopBonus zwraca 0 dla pop > 4 — society-breakdown.ts:338-352 (linia p > 4 → 0). Linia szczęścia "Osiedle" dodawana w computeHappinessBreakdown: society-breakdown.ts:871.
- Immunitet buntu dla osiedla: isOsiedleRevoltImmune = pop <= osiedlePopMax (domyślnie 4) — society-breakdown.ts:491-499; użycie w main.ts:45682-45687 (przy immunitecie grace = null, bez buntu).
- Garnizon w Prawie: linia "Garnizon (N jedn.)" = perUnit (domyślnie 20) × min(liczba jednostek, cap 5) — society-breakdown.ts:944-950 (computeLawBreakdown). Bez jednostek w mieście linia nie istnieje.
- Kara "brak garnizonu" USUNIĘTA NA STAŁE (komentarz society-breakdown.ts:178 i :983) — brak kary, sam brak punktów z garnizonu.

## 4. Werdykt scenariusza (ziarno 123 i 42)
1. Miasto rośnie 4→5 mieszkańców. Bonus osiedla (+5 szczęścia, linia "Osiedle") przestaje działać w tej samej turze (cliff przy progu 4/5; zamierzony projekt D-START-OSIEDLE, pop 1–4).
2. Szczęście spada 6,2→1,2; Porządek łącznie spada do ~9,3 < 12. Trzy tury grace, czwarta tura → bunt (-99).
3. Gracz pasywny harnessu nie ma jednostek w mieście (jego 2 jednostki startowe zginęły w walce z barbarzyńcami w centrum miasta T21–T26, patrz raport VANISH). Linia "Garnizon" w Prawie nie istnieje, więc prawPct = 16,5–19,9 bez wkładu garnizonu. Wniosek z kodu: jedna jednostka w mieście dodaje do Prawa perUnit=20 punktów (przed normalizacją), co przy wadze 0,5 podnosi Porządek łącznie o kilka do kilkunastu punktów i w tych danych wystarczyłoby, by nie przekroczyć progu 12 (NIE ZMIERZONO liczbowo — kontrola niewykonana).
4. Ziarno 4242 (miasto z wyższym szPct 14,7) nie przekracza próbnie progu 12 (15,6) i nie buntuje się do T40 — to pokazuje, że przejście zależy od marginesu nad progiem, a nie od samej utraty garnizonu.

Ocena A/B/C:
- (B) artefakt harnessu: częściowo. Pasywność gracza (brak rozkazów, brak garnizonu po walce z barbarzyńcami) jest warunkiem koniecznym; bez tego miasto nie spadłoby poniżej 12.
- (C) błąd gry: NIE STWIERDZONO. Każdy krok łańcucha ma jawną regułę w kodzie (próg, grace, osiedle, bramka buntu), a stan zgadza się z tymi regułami w 2 z 2 ziaren, które doszły do buntu.
- (A) zamierzona reguła w warunkach pasywnego gracza: TAK, potwierdzona w kodzie. Pytanie projektowe otwarte (patrz §6).

Ile z ≥4 ziaren: w danych 2 z 3 ziaren (123: T36; 42: T37). Ziarna 7 i 4242 wg tego pomiaru: 7 NIE ZMIERZONO; 4242 bez buntu.

## 5. Zakres niezmierzony (NIE_ZMIERZONO)
- Seria kontrolna z aktywnym graczem (krok 3): NIE ZMIERZONO.
- Czy w realnej grze z garnizonem pop 4→5 kończy się buntem: NIE ZMIERZONO (wnioskowane z kodu, nie dowiedzione).
- Instrumentacja funkcji zmiany właściciela w tym pomiarze: nie dokładano nowego logu; ślad zmiany właściciela pochodzi z istniejącego dump.cities (T35 owner 0 → T36 owner -99) i ścieżki transferCityToRebelFactionWithLedger (main.ts:42162).
- Seed 7: NIE ZMIERZONO.

## 6. Pytanie do właściciela (DECISION_REQUIRED, bez proponowania rozwiązania)
Temat: czy utrata bonusu osiedla przy 5. mieszkańcu ma zostać taka, jaka jest (skok szczęścia -5 w jednej turze, a przy braku garnizonu Porządek spada poniżej progu buntu).
- Wariant A (bez zmiany): miasto gracza, które urośnie do 5 mieszkańców bez garnizonu, po czterech turach może przejść do rebeliantów, tak jak w ziarnie 123 i 42.
- Wariant B (zmiana reguły): reguła progu osiedla albo progu buntu zostaje zmieniona; gracz zobaczy inny przebieg wzrostu miasta bez garnizonu, a forma zmiany wymaga osobnego tematu.
(Sformułowanie celowo bez konkretnego rozwiązania.)
Uwaga orkiestratora: pytanie należy do turnieju C-018 przed pokazaniem właścicielowi, zgodnie z ZASADAMI ABC.

## 7. Propozycje do kolejnego tematu (nie wykonane)
- Pomiar kontrolny: ta sama partia z aktywnym graczem z 1 jednostką garnizonu w Memfis (ziarna 123, 42, 7, 4242, do T40): sprawdzić, czy grace startuje. Wymaga zbudowania harnessu (poza zakresem tej rundy).

TESTY: brak zmian w kodzie, tsc/bramki nie uruchamiano (zero zmian w gra/). Analiza JSON: python3 -I, liczby z surowego wyjścia powyżej.
BLOKADY: brak blokad procesu; luka: seria kontrolna NIE ZMIERZONO (koszt czasu i zależności środowiska).
RUNDY: 1/5 (Operator, Haiku).
NASTĘPNY KROK: orkiestrator: pytanie §6 przez turniej C-018; seria kontrolna jako osobny temat (jeśli właściciel uzna, że rola garnizonu ma być potwierdzona przed decyzją).
UWAGI-DLA-ORKIESTRATORA: nie sprawdzono, czy panel miasta pokazuje graczowi próg buntu i liczbę tur łaski (do weryfikacji, jeśli właściciel poprosi o czytelność). Nie tworzono zadań ani sesji.
DEPLOY/PUSH: NIE WYKONANO
