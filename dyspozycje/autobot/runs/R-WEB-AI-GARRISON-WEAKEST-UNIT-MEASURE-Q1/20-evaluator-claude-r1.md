# R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1 — raport Evaluatora (runda 1/5, Claude)

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1
GOAL: zmierzyc, czy garnizon = najslabsza kwalifikujaca sie jednostka oslabia obrone miast AI (wynik do decyzji wlasciciela).
ZMIANY/COMMIT: oceniony kandydat 13aa86b42 (baza dc4149b70). `git diff --name-status` = jedyny plik A: runs/<ID>/10-operator-claude.md. Allowlista OK, zero zmian gra/src, gra/data, gra/tools, brak oslabionych testow (brak testow).
TESTY: nie dotyczy — kandydat nie zawiera kodu ani pomiaru, wiec tsc, 5 bramek referencyjnych i mutacje nie maja przedmiotu (nie uruchamialem; brak zmian kodu wzgledem bazy). Sprawdzone statycznie: hak `miastaWojsko` (gra/src/main.ts ~35115) zwraca rzeczywiscie tylko id/liczbe/flagi (potwierdzam teze Operatora); zapis slotu (save.ts: pole `units: RuntimeUnit[]`, IndexedDB przez idb-storage.ts) niesie typeId jednostek.
BLOKADY: brak (po stronie Evaluatora).
RUNDY: 1/5
NASTEPNY KROK: runda 2 Operatora z wymaganiem realnej proby pomiaru bez zmian w gra/src (zarzut 1), z jawnym wyborem poziomow maksymalnych.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
1. (10-operator-claude.md, BLOKADY (1)-(3); kryterium binarne) Brak realnej proby pomiaru. Dispatch: "NIE ZMIERZONO tylko po realnej probie"; Operator nie uruchomil npm ci, buildu ani Chromium. Teza "brak danych typu/sily bez zmiany gra/src" jest nieprawdziwa: runner ai-economy-measure-run.cjs juz zapisuje sloty (IndexedDB, snapshot z `units` z typeId); mozna odczytac slot z IndexedDB w page.evaluate i policzyc typ/sile z gra/data bez haka w main.ts. BLOCK nieuzasadniony, kryterium (tabela surowych danych) niespelnione.
2. (krok 3 dispatchu) Mutacja "garnizon = najsilniejsza" uznana za niemozliwa bez zmiany kodu — dispatch dopuszcza mutacje "w kopii" (kopia ai-city-garrison.ts w buildzie poza repo lub .patch w runs); Operator nie sprobowal ani nie wpisal NIE ZMIERZONO po probie.
3. Nie ustalono, ktory poziom trudnosci jest maksymalny ("Trudny" do potwierdzenia) ani nie zweryfikowano setUnitCostPace('wysoki') = x4; ZASADA TESTOWANIA wymaga maksimum i zapisu uzasadnienia.
4. (Procesowo) Operator odeslal decyzje do orkiestratora, choc dispatch nakazuje rozstrzygac luki ZALOZENIEM w raporcie.

Uwaga: opis reguly garnizonu (krok 1 raportu) wyglada rzetelnie i jest zgodny z ai-city-garrison.ts (nie weryfikowano kazdej linii wywolan).

## UWAGI-DLA-ORKIESTRATORA
- Alternatywnie dopuscic jednorazowo read-only pole typeId/sila w miastaWojsko (za ?civTest=1) — wymaga zmiany allowlisty; rekomendowana droga IndexedDB bez zmiany gry.
- Weryfikacja podpisu (`%G?`) w tym worktree daje N/blad allowedSigners (srodowisko), nie uchybienie kandydata.
