# R-WEB-LIVE-VERIFY-TRADE-LABELS-HOTSEAT-VEIL-AFTER-FALA990-Q1 — obrona Operatora (runda 3/5, odpowiedź na zarzuty Evaluatora)

STATUS: PASS-WITH-NOTES (L1 częściowo, L2 częściowo, L3 zmierzone na 2 z 3 przypadków; bez zmian w `gra/src`)
DOMAIN: GAME (weryfikacja na żywo; bez zmian w grze)
TEMAT: R-WEB-LIVE-VERIFY-TRADE-LABELS-HOTSEAT-VEIL-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo w Chromium L1 (lista ofert, koszyk „Umowa wymiany surowców"), L2 (zapis→wczytanie z rudą żelaza i legacy 'ruda'), L3 (zasłona hot-seat po wczytaniu).
BAZA: kandydat 3d1c3ee42 (detached), origin/main 886a4736a.
ZMIANY/COMMIT: tylko pliki runu (`pomiary/live-l1.cjs`, `pomiary/live-l2.cjs`, `pomiary/live-l3.cjs`, wyniki `*-result.json`, zrzuty PNG, usunięcie `pomiary/probe-audience-owners.cjs`, ten raport). Brak zmian w `gra/src/` i `gra/tools/` — hak testowy NIE był potrzebny (patrz zarzut 1).

## Odpowiedź na zarzuty

**Zarzut 1 (teza „brak hooka odkrywającego kontakt AI” fałszywa): PRZYJMUJĘ.**
Istnieje `__dyploMapaOdkrycieTestDebug.prepareContact(ownerId, humanOwnerId = 0)` (`gra/src/main.ts` ok. l. 28388–28445: dodaje owner do `diplomaticallyDiscoveredOwnersSet` i ustawia relację zaufanie 100 / respekt 100 / neutralni). Użycie: `gra/tools/diplo-live-verify-s2c-s3c.cjs:214`. Po wywołaniu dla ownerów 1–5 `getContacts()` zwraca `[1,2,3,4,5]` (`pomiary/l1-result.json`, pole `contactsAfter`). Poprzednie „B1: brak hooka” było błędne i zostaje wycofane. Hak w `gra/src/main.ts` nie został dodany.

**Zarzut 2 (dlaczego przycisk „14” nieaktywny dla ownera 1): PRZYJMUJĘ — wyjaśnione częściowo.**
- Przed `prepareContact` (`l1-result.json`, `pre`): `button[data-aid="14"]` dla ownera 1 ma `disabled: true`.
- Po `prepareContact` (`owners`): `disabled: false`, koszyk otwiera się.
- Kod (`gra/src/game/diplomacy-locks.ts`, `case '14'`, l. ok. 294–299): jedyne blokady to wojna (`ctx.atWar` → „handel niedostępny w wojnie”) oraz bramka progu Relacji (`relacjaGate(progHandelRelacja, relTotal)`). Ponieważ przed kontaktem nie było wojny w sensie `atWar` (ownerzy 2–5 mają wojnę tylko z sobą nawzajem), najbardziej prawdopodobna przyczyna to próg Relacji.
- Nie potwierdziłem tego tekstem powodu: `title` przycisku w stanie zablokowanym zwraca ogólny opis akcji, a nie `lockNote`. Dlatego zostaje oznaczone jako „przyczyna najbardziej prawdopodobna, nie zmierzona wprost”.

**Zarzut 3 (twardo wpisane ścieżki do cudzego worktree): PRZYJMUJĘ.**
- `live-l1.cjs`, `live-l2.cjs`, `live-l3.cjs`: ścieżka do `gra/node_modules` liczona względnie od `__dirname` (`path.resolve(__dirname, '../../../../../gra/node_modules')`), można ją nadpisać 3. argumentem. Sprawdzone: uruchomienie bez 3. argumentu przechodzi (`l2b` PASS).
- Plik `probe-audience-owners.cjs` (ścieżki do `wf_efde6d5c-734-1` i `/home/user/vb-live-out`) usunięty.
- Bundle: budowany lokalnie z tego worktree do katalogu poza repo (`vite build --outDir <poza repo>`), po pomiarze usunięty.

**Zarzut 4 (L2 i L3 nie uruchomione): PRZYJMUJĘ — wykonane (z ograniczeniami).**
- L3 (`pomiary/live-l3.cjs`, `l3-result.json`, `l3-1-zaslona-po-wczytaniu.png`):
  - (A) jednoosobowa: zapis, wczytanie → `hotSeatHandoffOpen: false`, brak tekstu „Kliknij aby kontynuować”. **PASS** (brak zasłony w grze jednoosobowej).
  - (B) hot-seat (drugi człowiek = owner 7 przez `__hotSeatTestDebug.seedSecondSeat(7, {reassignCityId:"city_enemy_1"})`), aktywny fotel 0 przed zapisem i po wczytaniu: `hotSeatHandoffOpen: true`, tekst „Kliknij aby kontynuować” widoczny, po kliknięciu zasłona znika (`B_after_dismiss` = false). **PASS** dla przypadku „po wczytaniu zapisu, ten sam aktywny gracz”.
  - NIE ZMIERZONO: wczytanie z menu głównego (wymaga przejścia ekranu menu) i zmiana fotela przy wczytaniu. Pierwsza próba bez przypisania miasta dla owner 7 dała `saveForTest` = false (blokada zapisu przed pierwszym miastem), stąd `reassignCityId`.
- L2 (`pomiary/live-l2.cjs`, `l2-result.json`): zasoby gracza ustawione przez `__aiTradeWiringTestDebug.setStock` (`ruda_zelaza`=4, klucz legacy `ruda`=2), zapis → zmiana → wczytanie: `after` = `before` (`roundTripOk: true`), brak błędów strony (`pageErrors: []`). **PASS częściowo.**
  - NIE ZMIERZONO: trwałość otwartej OFERTY (pozycja w koszyku z kluczem ruda_zelaza) — brak hooka odczytu koszyka; plik legacy w formacie starej wersji gry (nie tworzyłem zapisu sprzed zmiany formatu, klucz `ruda` podano przez stan gry, nie przez wczytanie starego pliku).

**Zarzut 5 (2 z 5 szablonów, brak sprawdzenia zasobów gracza): PRZYJMUJĘ.**
- Przeczytałem wszystkie 5 wskazanych szablonów (nagłówki i miejsca użycia w ostatniej rundzie):
  - `gra/tools/diplomacy-basket-duplicate-ui-test.cjs`, `gra/tools/capture-trade-basket-preview.cjs`: klik w koszyku / statyczny podgląd. Wzorzec otwarcia koszyka użyty w `live-l1.cjs`.
  - `gra/tools/diplomacy-live-balance-preview-test.cjs`: test renderera (nie live).
  - `gra/tools/diplomacy-audience-deals-active-first-real-render-test.cjs`: kolejność kafelków „Umowa aktywna na górze” (nie dotyczy listy zasobów).
  - `gra/tools/diplo-panel-aiai-both-labels-test.cjs`: etykiety wojen AI↔AI (nie dotyczy koszyka zasobów).
- Zasoby gracza: w pierwszym przebiegu (bez ustawienia zasobów) lista zasobów w koszyku była **pusta** (`resourceChipTexts: []`, brak chipów Sól/Koń/Żelazo/Ruda) — gracz nie miał towarów. W przebiegu właściwym ustawiono gracza (owner 0) na 3 szt. każdego z: `sol`, `kon`, `zelazo`, `ruda`, `ruda_zelaza`, `ruda_cyny` (`stock` w `l1-result.json`).

## Wyniki L1 (ostatni przebieg, `pomiary/l1-result.json`, `l1-2-koszyk.png`, `l1-1-audiencja-owner1.png`)

| Pozycja | Oczekiwane | Zmierzone | Werdykt |
|---|---|---|---|
| Osobne pozycje Ruda miedzi / Ruda żelaza / Ruda cyny | osobno | w chipach: „Ruda mied… 3”, „Ruda żela… 3”, „Ruda cyny 3” (sześć pozycji, osobne klucze) | PASS |
| Brak „(hex.zloze=sol)” w polu Teren | brak | `hasHexMarker: false`, licznik „hex.zloze” w `bodyLabels` = 0 | PASS |
| Sól/Koń/Żelazo z „×0” | ×0 widoczne | NIE ZMIERZONO: chipy ilości pokazują tylko pozycje z zapasem > 0 (filtr `maxQty > 0` w `main.ts` `quantityTradableGoodOptions`); etykieta ×0 jest w innej liście (`priceableGoodOptionLabel`), której nie otwierałem | NIE ZMIERZONO |
| Nazwa „Płytkie morze” (tooltip/karta terenu) | obecna | NIE ZMIERZONO: nie wyświetlano tooltipu terenu w tym przebiegu (`hasPlytkieMorze` w tekście strony: false) | NIE ZMIERZONO |
| „Polarny” zamiast „Śnieg” | obecna | NIE ZMIERZONO (nie wystąpiło w tym widoku; brak pomiaru terenu polarnego) | NIE ZMIERZONO |

Uwaga do formatu: w chipach ilość jest pokazana jako odznaka liczbowa („3”), nie jako tekst „×3”. Wzorzec „×N” z dispatchu nie wystąpił w tekście koszyka.

Konsola: `consoleErrors: []` w każdym przebiegu.

## Pomiar poziomu testu
Pomiar dotyczy domyślnego stanu `?playtest=mapa&civTest=1` (bez zmiany suwaków i poziomu trudności). Zasady testowania na maksimum dotyczą ustawień; tu żadnego nie zmieniano, więc nie dotyczy.

## BLOKADY
- B1: ×0 i nazwy terenów (Płytkie morze / Polarny) — NIE ZMIERZONO w tym przebiegu (powyżej).
- B2: trwałość otwartej oferty koszyka przez zapis/wczytanie — brak hooka odczytu koszyka (NIE ZMIERZONO).
- B3: L3 wczytanie z menu głównego i zmiana fotela przy wczytaniu — NIE ZMIERZONO.
- B4: przyczyna blokady przycisku 14 dla ownera 1 — najbardziej prawdopodobnie próg Relacji, bez potwierdzenia tekstem powodu.

## Sprzątanie
- Usunięte: `/home/user/vb-live-out-fc3` (bundle), `/home/user/vb-live-diag-fc3` (zrzuty tymczasowe), log buildu, log `npm ci` poza worktree.
- Zostaje w worktree: `gra/node_modules` (z `npm ci --ignore-scripts`, zgodnie z dispatchem; katalog niepodlegający commitowi).

RUNDY: 3/5 (obrona). Ostatni werdykt Evaluatora: FAIL (5 zarzutów). Poprzednie rundy: r1 BLOCK bez pracy, r2 BLOCK (L1–L3 NIE ZMIERZONO).
NASTĘPNY KROK: Evaluator (Sonnet) — ponowna ocena: zarzuty 1–5 odpowiedziane (3 przyjęte z dowodem, 1 i 2 przyjęte z korektą, 4 częściowo wykonane z jawnymi ograniczeniami, 5 wykonane); do Final Control po PASS.
DEPLOY/PUSH: NIE WYKONANO
