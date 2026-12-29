# C22/MIG15/TASK03/G30/OP/REJECT-EXPIRY-BOUNDARY/01

## Cel i status

Scenariusz kwalifikacyjny dla #43: rozdzielić jawne odrzucenie oferty od jej wygaśnięcia, potwierdzić stan wojny i dokładną granicę tury na rzeczywistej ścieżce produkcyjnej. To kontrakt testu, nie wynik działania gry. Status wykonania: **BLOCK / runtime nieuruchomiony**.

Zakres poprzedniego TASK03 w `scratch/C22-MIG15-R3/TASK03/` już dokumentuje statyczne kotwice i kontrakt odmowy/timeoutu dla rozejmu, lecz wyraźnie nie dowodzi resolvera, adaptera stanu ani zapisu/odczytu. Nie uruchamiam ani nie powielam tamtego zablokowanego przebiegu. Ten dokument doprecyzowuje nowy testowy kontrakt dla terminów oferty negocjacyjnej i rozróżnia je od zegara końca rozejmu.

## Przypięte źródła i rozróżnienie zegarów

Baza dokumentów: build F1020, commit `0168941e3d084207402bd8fc4c21457764b3f703` (identyfikator z istniejącego TASK03 R3; przed uruchomieniem host ma potwierdzić commit i SHA aktualnych plików). Odczytane lokalnie, bez uruchamiania runtime:

- `The-Game/gra/src/game/diplomacy-proposals.ts`: `negotiationStillValid` traktuje ofertę jako terminową, gdy `world.turn <= entry.expiresTurn`; pierwsza nieważna tura to `expiresTurn + 1`.
- `The-Game/gra/src/game/diplomacy-peace-lock.ts`: `truceEndOfferExpired` używa porównania `currentTurn > offerTurn`; sam koniec rozejmu korzysta z osobnego `truceExpiryAction`, aktywnego od `currentTurn >= until`.
- `The-Game/gra/src/main.ts`: wpięcie `tickTruceExpiries` i `runDiplomacyTurnTick` wymaga sprawdzenia na dokładnych bajtach uruchamianego builda.

Nie wolno utożsamiać `PendingNegotiation.expiresTurn`, `truceEndOffer.turn` i `truceUntilTurn`: to odrębne granice. Oceniany test ma zapisać osobno każdą wartość oraz numer tury przed i po ticku.

## Fixture i rozgałęzienia

Host przygotowuje świeży, izolowany zapis na przypiętym buildzie, co najmniej trzy nieeliminowane strony (gracz 0, partner 8, postronny 9), pary `(0,8)` i `(0,9)`, pokój/rozejm oraz aktywną umowę pary docelowej i postronnej. Zapis początkowy musi zawierać rzeczywiste ID oferty, inbox ID, revision/modal token, `createdTurn`, `expiresTurn`, `truceUntilTurn` albo `truceEndOffer.turn` (jeśli ta ścieżka jest użyta), deal IDs, relacje, salda oraz stan przedmiotu transferu. Nie podstawiać ID ani pól testowych do żywego stanu poza udokumentowanym adapterem fixture.

Z jednego zapisu bazowego utworzyć osobne klony, żeby wynik jednej gałęzi nie wpływał na drugą:

| Gałąź | Działanie | Oczekiwane rozróżnienie |
|---|---|---|
| A — jawna odmowa | Na ostatniej dozwolonej turze odpowiedz „Odrzuć” przez aktualny inbox ID, revision i token. Następnie odtwórz tę samą odpowiedź raz jako kontrolę idempotencji. | Resolver kończy tę konkretną ofertę jako odmówioną; nie wykonuje transferu ani akceptacyjnych skutków. Ponowiony/stary callback nie stosuje skutków drugi raz. Zapisz, czy i kiedy odrębna reguła rozejmu powoduje stan wojny. |
| B — termin minął | Nie klikaj żadnej odpowiedzi. Odczytaj i tickuj przy `expiresTurn-1`, `expiresTurn`, następnie `expiresTurn+1`; spróbuj odpowiedzieć starym tokenem po przekroczeniu. | Oferta pozostaje ważna do końca `expiresTurn` zgodnie z predykatem; przy `+1` wygasa i stary callback nie może zastosować transferu. Wynik nie może być oznaczony jako jawna odmowa. |
| C — wygaśnięcie na granicy | W odrębnej gałęzi ustaw deal lub rozejm z końcem w turze `T`, bez równoległego callbacku odmowy i bez umowy, która może zostać zerwana wcześniej przez powrót do wojny. Sprawdź `T-1`, `T`, `T+1`. | Deal ma być obecny/aktywny przed granicą i usunięty/nieaktywny dokładnie zgodnie z właściwym API w `T`; nie może zostać mylnie przypisany do odmowy albo timeoutu. Umowę z `wygasaTura=T` sprawdzać osobno od rozejmu. |
| D — kontrola wojny | Dla każdej gałęzi A/B/C zachowaj kontrolną parę `(0,9)` i śledź stan `(0,8)` przed akcją, po akcji i po ticku. | Wojna lub jej brak ma odpowiadać tylko rzeczywistej regule danej ścieżki; umowy, reputacja/kary i transfery pary postronnej nie zmieniają się. Powrót do wojny po timeout/odmowie, jeśli właściwy w tej gałęzi, następuje najwyżej raz i bez kary dobrowolnego zerwania. |

Nie łączyć gałęzi A i B przez ponowne użycie tego samego obiektu albo sesji. Jeśli produkt nie udostępnia rozróżnienia statusów „odmowa” i „wygaśnięcie”, wynik jest FAIL dla rozróżnienia; brak dostępu do realnego resolvera/adaptora pozostaje BLOCK.

## Obserwacje i kryteria

Przed każdą akcją oraz po niej zebrać: turę, relację pary, wszystkie pola zegara, listę inbox/ofert z ID i rewizją, ID oraz status dealów, zasoby obu stron, liczbę zastosowań skutków, kary/reputację, stan pary postronnej. Zserializować przez prawdziwy zapis gry, wczytać ponownie i porównać te same pola po każdej granicy. Zapisać każde twierdzenie oddzielnie z oczekiwanym i otrzymanym wynikiem.

- **PASS scenariusza** dopiero po wykonaniu wszystkich gałęzi na dokładnie zahashowanych bajtach produkcyjnego builda oraz pozytywnym zapisie/odczycie: jawna odmowa i timeout są rozróżnialne, granice `T-1/T/T+1` zgodne z odpowiednim predykatem, nieaktualny callback bez skutków, brak podwójnego zastosowania, wojna i usunięcie dealów ograniczone do właściwej pary, ekonomia/kary zgodne z oczekiwaniem.
- **FAIL** przy dowolnym odchyleniu w wykonanej asercji: off-by-one, mylenie odmowy z timeoutem, akceptacyjny transfer po odrzuceniu/wygasłej ofercie, druga mutacja po callbacku, błędna wojna, kara, zmiana pary postronnej, zły deal boundary lub różnica po odczycie.
- **BLOCK** gdy nie można przypiąć builda, wywołać produkcyjnego resolvera/ticku, sprawdzić tożsamości callbacku albo wykonać prawdziwego round-trip zapisu. Brak procesu, fixture parsing i odczyt kodu nie stanowią PASS.

## Ograniczenia i środowisko

Runtime pozostaje **BLOCK**: nie uruchomiono gry, Chrome, WSL, WebGL ani hostowego testu; nie odczytano żadnego save’a z sesji i nie zmieniono produktu, wejść, raportów ani istniejących artefaktów. To wyłącznie nowy scenariusz do `scratch/G30-TASK03-OP-EXPIRY/`. Znane ID sesji/tury produktu i ID testowej sesji/tury: **UNKNOWN**; brak potwierdzonego hostowego uruchomienia. Znane źródłowe klucze to tylko historyczny TASK03 R3 i ścieżki źródeł powyżej — nie są ID sesji runtime.
