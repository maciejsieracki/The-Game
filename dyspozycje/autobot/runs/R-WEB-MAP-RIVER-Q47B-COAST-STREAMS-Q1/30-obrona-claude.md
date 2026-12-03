# 30-obrona-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (obrona, runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Wariant B (decyzja Q47=B): krótkie rzeki do morza na lądach (wg ECHO właściciela: wszystkie lądy od 8 pól) poza hierarchią 1:4:16; limit odstępu ujść 7 pól nie osłabiany.
ZMIANY-COMMIT: poprawka regresji logic-test (złoże gliny bez rzeki). Pliki: `gra/src/map/gen-helpers.ts` (nowa funkcja `clearOrphanGlinaDeposits`), `gra/src/map/generator.ts` (wywołanie po przebiegu drzew rzek, poza blokiem `isRiverTreeMode`), ten raport. Baza obrony: kandydat `00a04e200`; kod operatora `41858759e` bez zmian.
SHA: czubek commita obrony (podany w odpowiedzi Operatora).

## Odpowiedzi na zarzuty Evaluatora

1. Regresja logic-test (glina na polarnym bez rzeki, seed 42, heksy 8,3 / 9,3 / 11,3) — PRZYJMUJĘ, NAPRAWIONO.
   Przyczyna (zmierzona): `placeDeposits` w `generator.ts` (ok. l.651) wołane jest PRZED `enforceRiverTreeParentRatio` (ok. l.749). Ten przebieg wywołuje `clearRiverMarks` i ponownie stawia tylko przycięte ścieżki, więc część heksów ze złożem gliny traci `rzeka.obecna`. Reguła `glina.allowedOn` wymaga `rzeka.obecna === true`, więc złoże łamie regułę. Poprawka: `clearOrphanGlinaDeposits(hexes)` zdejmuje złoże gliny (nakladka → Brak) z heksów bez rzeki; wołane po wszystkich przebiegach rzek, poza blokiem drzewa.
   Dowód: `node tools/logic-test.cjs` przed poprawką: `LOGIC FAIL (212/213)`. Po poprawce: `LOGIC OK (213/213)`.
   Uwaga: zmienia to liczbę złóż gliny (tylko tych, które łamały regułę). Wpływu na rozkład złóż w pomiarach tabeli operatora nie zmierzono.

2. Limit odstępu ujść 7 pól nie osiągnięty — PRZYJMUJĘ, NIE NAPRAWIONO w tej rundzie.
   Ponowny pomiar `river-mouth-gap-enforce-test.cjs` (168x120): `2 pass, 2 fail`; kontynenty s42: masy 2005/199/128/4/8 (odstęp 8) i 1011/183/94/2/13 (odstęp 13); pangea s7: 7056/313/172/12/13 (odstęp 13). Zgodne z raportem operatora. Test NIE został osłabiony.
   Przyczyna: NIE_ZMIERZONO. Wariantu bez halo nie zbadano. Przyczyny nie podaję jako ustalonej.

3. Zakres szerszy niż wariant B (limit 56 zdjęty dla wszystkich mas 8+) — ODRZUCAM z dowodem; konflikt zaznaczony w dispatchu.
   Dowód: w `00-dispatch.md` (ECHO właściciela, 2026-12-03) jest zdanie: „Lądy 57–59 pól: wyjątek rozszerzony na dodatkowe krótkie rzeki dla WSZYSTKICH lądów od 8 pól.” Zakres 8+ wynika więc z ECHO. Treść ZADANIA w tym samym dispatchu mówi natomiast „na lądach od 57 pól”. To sprzeczność w dispatchu, nie w kodzie. Rozstrzygnięcie należy do orkiestratora/FC.
   Jeśli FC uzna zakres 57+: zmiana jest wąska (w `coveredCoastalKeysFromMainRivers` przywrócić górną granicę 56 dla krótkich cieków poza wariantem B; w `enforceRiverTreeParentRatio` ograniczyć dodawanie do mas ≥57). Nie wprowadzono jej, bo wymagałaby zmiany kontraktu testu proporcji i ponownych pomiarów.

4. Dowód mutacyjny częściowy — PRZYJMUJĘ w części, z pomiarem.
   Wykonane mutacje (plik przywrócony z kopii, `cmp` potwierdzone):
   - M-D (usunięcie warunku `occupied.has(k)` w akceptacji ścieżki): `FAIL: D: ... (wspólnych 29)`, `7 pass, 1 fail`. D jest zabijane.
   - M-B (usunięcie ponownego sprawdzenia „koniec na morzu” po `trimRiverPathRings`): `8 pass, 0 fail`. Mutacja PRZEŻYWA. Test nie zawiera przypadku, w którym przycięcie zrywa dojście do morza. Ten strażnik w kodzie jest nieprzetestowany. Nie dopisano testu (wymagałby osobnego fixtura; czy taki przypadek występuje w realnych mapach: NIE_ZMIERZONO).
   - Mutacja F (przełącznik `setRiverCoastStreamsLargeOverride`) — potwierdzona przez test F.
   - Mutacji dla E (determinizm) i C (halo) nie wykonano w tej rundzie; C zmierzył Evaluator (3 złe, 7 pass / 1 fail).

5. Commit `41858759e` bez opisu — PRZYJMUJĘ, NIE NAPRAWIONO.
   Zmiana historii zmieniłaby SHA kodu operatora. Opis zawiera raport `10-operator-claude.md`.

6. Pomiar czasu niejednoznaczny — PRZYJMUJĘ jako NIE_ZMIERZONO.
   Nie ponawiano pomiaru base vs B. Świeże dane z tej rundy to pojedyncze przebiegi: `total=8052` ms i `total=7302` ms (84x60, tier `medium`, test Q47B) oraz `total=64832` ms i `total=38875` ms (168x120, test mouth-gap). To nie są porównania base/B i nie są dowodem kosztu ani zysku.

## Pozostałe bramki (surowe wyniki w tej rundzie)

- `npx tsc --noEmit`: exit 0.
- `node tools/logic-test.cjs`: `LOGIC OK (213/213)`.
- `node tools/river-tree-proportion-test.cjs --quick`: `68 pass / 0 fail` (exit 0).
- `node tools/river-coast-streams-q47b-test.cjs`: `river-coast-streams-q47b-test: 8 pass, 0 fail` (exit 0). E (determinizm): PASS. F (wariant B wyłączony): 0 dodatkowych rzek na lądach 57+.
- `node tools/river-mouth-gap-enforce-test.cjs`: `2 pass, 2 fail` (CZERWONY, zgodnie z dispatchem).
- Pozostałe bramki referencyjne z dispatchu nie były ponawiane w obronie: NIE_ZMIERZONO.

## BLOKADY

1. Limit 7 pól nie spełniony na 168x120 (kontynenty s42: odstęp 13; pangea s7: odstęp 13). Temat NIE przechodzi bramki ujść. Przyczyna nieustalona.
2. Sprzeczność w dispatchu co do zakresu mas (57+ vs 8+). Wymaga decyzji orkiestratora/FC.
3. Test mutacyjny nie zabija usunięcia strażnika „koniec na morzu” po przycięciu (M-B).
4. Opis commita `41858759e` pusty (tylko tytuł).

## RUNDY

Runda obrony 1/5 (po Evaluatorze, w ramach tematu R1). Ostatni werdykt Evaluatora: zarzuty 1–6; ten raport odpowiada na wszystkie.

## NASTĘPNY KROK

Evaluator (SONNET) i Final Control (SONNET) na commicie obrony (czubek) oraz `41858759e`. Orkiestrator rozstrzyga sprzeczność zakresu (zarzut 3) i decyduje o residualnych odstępach ujść (zarzut 2) przed integracją.

## DEPLOY/PUSH

NIE WYKONANO
