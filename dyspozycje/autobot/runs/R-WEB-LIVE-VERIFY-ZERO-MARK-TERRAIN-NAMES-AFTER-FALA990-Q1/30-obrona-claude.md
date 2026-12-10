# Obrona Operatora r2 — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: FAIL
DOMAIN: GAME (pomiar na zywo; zero zmian gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: odpowiedz na zarzuty Evaluatora r1 (ec11d5544) dotyczace kandydata fa3b685bb (baza 886a4736a); wycofac bledny kandydat bledu; zachowac uczciwy stan Z1-Z4.

## Odpowiedzi na zarzuty

1. Z1a niewazny metodycznie — PRZYJMUJE. Fixture ustawia tylko zapas (setStock) bez aktywnego dostepu do zloza; brak x0 w „Dobra handlowe" nie dowodzi bledu. Potwierdzone kodem: diplomacy-goods.ts:85-100 (indeks dobr z `activeResourceLabels`); main.ts:3934 (`activeResourceLabels: diplomacyActiveResourceLabelsForOwner(ownerId)`). Wniosek „x0 nigdzie nie widoczne" WYCOFANY.

2. Kandydat bledu wskazujacy filtry maxQty>0 — PRZYJMUJE (wycofuje). Cytat: main.ts:3982 `.filter(g => g.maxQty > 0)` nalezy do `quantityTradableGoodOptions` (lista ofert/koszyka); diplomacyNegotiationModal.ts:230 i diplomacy-pn-engine.ts:465 tez dotycza ofert. Komentarz w diplomacy-goods.ts:95-100 opisuje to jako zamierzone. Wariant B z dispatchu nie jest nowa opcja — decyzja Q122=B pozostaje.

3. Pomiar nazw w audiencji przez innerText — PRZYJMUJE. Wynik z1-result.json (audienceHits qty=3: 3 trafienia „×3", 0 nazw) pokazuje, ze metoda nie jest wiarygodna dla nazw. Pomiar audiencji NIE ROZSTRZYGA nazw.

4. Z2, Z3, Z4 NIE ZMIERZONE — PRZYJMUJE. W tej rundzie Z2–Z4 nie zostaly wykonane (brak bundla vite i przebiegu Chromium). Status PASS-WITH-NOTES z poprzedniej rundy jest wycofany; wynik dla celu tematu to FAIL.

5. Z1c „brak duplikatu" oparte tylko na tekscie koszyka — PRZYJMUJE. Nie sprawdzono listy dobr audiencji ani karty umowy. Z1c NIE ZMIERZONE dla tych miejsc.

6. Brak kontroli pozytywnej — ODRZUCAM CZESCIOWO z DOWODEM (test jednostkowy, nie live): resource-zero-mark-test (19 pass / 0 fail) i salt-horse-iron-quantity-display-test (17 pass / 0 fail), odtworzone przez Evaluatora na fa3b685bb; w tych testach aktywny dostep + zapas 0 daje „Sól ×0" (kontrola pozytywna na poziomie testu). Brak kontroli pozytywnej LIVE PRZYJETY: nie wykonano przebiegu „aktywny dostep + zapas 0" na zywo.

7. Brak deklaracji poziomow ustawien — PRZYJMUJE. Poziom maksymalny nie zostal zadeklarowany. Wg tego raportu suwaki gry nie wplywaja na Z1, ale nie jest to zmierzone.

## Stan po rundzie

- Kandydat bledu „×0 nigdzie nie widoczne" (Z1) — WYCOFANY. Brak zgloszenia DECISION_REQUIRED.
- Z1 (zapas 0 bez aktywnego dostepu): nie jest bledem; zgodne z indeksem dobr (brak pozycji).
- Z2, Z3, Z4 — NIE ZMIERZONO.
- Brak zmian w gra/. Allowlista: tylko runs/<ID>/**.

## Zmiany w tej rundzie

Commit obrony zawiera tylko ten plik raportu. Pomiary r1 (pomiary/live-z1.cjs, z1-result.json, 2 PNG) pozostaja bez zmian jako artefakt r1.

BLOKADY: pomiar live Z2–Z4 i kontrola pozytywna LIVE wymagaja bundla vite i przebiegu Chromium; nie wykonane w tej rundzie.
RUNDY: 2/5 (obrona)
NASTEPNY KROK: runda 3 Operatora: aktywny dostep do Soli/Konia/Zelaza + zapas 0 (kontrola pozytywna LIVE), potem Z2, Z3, Z4 wg dispatchu; Z1c dla listy dobr audiencji i karty umowy.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: kandydat bledu z r1 wycofany; nie uruchamiac DECISION_REQUIRED dla Z1.
