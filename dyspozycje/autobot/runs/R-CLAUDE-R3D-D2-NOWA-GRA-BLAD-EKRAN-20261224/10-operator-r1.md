# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224
GOAL: Gdy nowa gra się nie utworzy, gracz dowiaduje się o tym zwykłym językiem i jednym kliknięciem wraca do kreatora ze swoimi ustawieniami, z którego może spróbować ponownie.

## ZMIANY/COMMIT
Commit z kodem: ac219a2fcc, „ekran błędu nowej gry z powrotem do kreatora” na gałęzi claude-wip/d2-nowa-gra-blad; ten raport jest w następnym commicie. Wszystkie pliki mieszczą się w allowliście.

- `src/ui/newGameError.ts` (nowy): ekran błędu. Tytuł i treść w `role="alert"`, przycisk „Wróć do kreatora” z fokusem, zwinięte „Szczegóły dla zgłoszenia błędu”, wybór języka. Enter i Escape wracają do kreatora. Klawisz trzymany od czasu kreatora nie zamyka ekranu.
- `src/main.ts`: `showNewGameError` zamyka kreator, wybór miasta, atak, koniec bitwy i panele, pisze błąd do konsoli i pokazuje ekran. Powrót przywraca ekran startowy i otwiera kreator z `resume`. Zamykanie kreatora jest w jednej funkcji `closeWizard`.
- `src/ui/newGameFlow.ts`: pole `resume?: NewGameParams` otwiera ostatni krok z wyborami i ziarnem nieudanej próby. Układ i style bez zmian.
- `locales/pl|en/session.ftl`: usunięte `create-unconfirmed-*`, dodane pięć kluczy `new-game-failed-*`.
- `tools/repin-ui3-manifest.json`: 52 nowe linie `newGameFlow.ts` z klasą i uzasadnieniem; liczby w teście manifestu 514 → 566.
- Testy: nowy `main.newgame-error.test.mjs` (21 testów), `newGameWizard.fixture.mjs`, rozszerzony `viewRefresh.fixture.mjs`.
- Zmienione testy wcześniejszych tematów: `cityPick`, `main.newgame-reopen`, `main.viewRefresh.error` szukały starego `<h1>`, teraz szukają nowego ekranu. Asercja „ekran błędu nie ma przycisku” jest odwrócona zgodnie z decyzją właściciela: jeden przycisk i sprawdzony powrót. Test tekstów D5 ma pełne brzmienie pięciu nowych kluczy zamiast dwóch usuniętych.

## POMIAR PRZED
- Testy frontu: 653, 652 zielone, 1 pominięty.
- Web (pin 07d2fbd72): `showNewGameFlow` (`gra/src/ui/newGameFlow.ts:2486`) zawsze zaczyna od kroku 1 i wczytuje z `localStorage` epokę, cywilizację, ustawienia, opcje zaawansowane i wybranych rywali. Hot-seat i ziarno nie są pamiętane. `hideNewGameFlow` (`:2517`) dopisuje niezapisane zmiany. Port robi to samo, więc zwykłe ponowne otwarcie nie spełniłoby kryterium 3: zły krok, brak hot-seatu i ziarna, brak ustawień bez `localStorage`.
- Miejsca błędów w `onStart`, stan silnika i widok gracza: `tabela-bledy.md` (14 wierszy). Odmowa mostu jest zwykłym obiektem, więc stara strona pokazywała `[object Object]`.

## KRYTERIA
| # | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-bledy.md` |
| 2 | PRAWDA | test każdego wiersza (treść, brak zakazanych słów, zwinięte szczegóły, konsola); zrzuty |
| 3 | PRAWDA | „the wizard resumes with every field of NewGameParams” (lista pól z interfejsu, wartości inne niż domyślne) i „a changed setting goes into the second try”; `localStorage` jest czyszczony przed powrotem; podwójny klik daje jeden rozkaz |
| 4 | PRAWDA | „the first try is still running…”, „a late failure of an abandoned try…” |
| 5 | PRAWDA | opis w tabeli; „the game view has no way to the wizard”; brak okien gry w każdym wierszu; test `cityPick` |
| 6 | PRAWDA | testy Enter i Escape, fokus, brak `inert`; Chromium |
| 7 | PRAWDA | test zmiany języka, test D5, `harness:i18n` |
| 8 | PRAWDA | mutacje i zrzuty niżej |

## TESTY
Wszystko na zatwierdzonym kodzie, chyba że zaznaczono inaczej.

- `node --test` (src, tools): 674, 673 zielone, 0 czerwonych, 1 pominięty, tak jak przed zmianą.
- `npx tsc --noEmit`: 0. `npm run check`: 0. `npm run harness:i18n`: PASS. `git diff --check`: czysto.
- `npm run harness:newgame` (Chromium): kod 0, nieoczekiwanych różnic 0, oczekiwanych 139, znany błąd Q27: 6. Uruchomione przed commitem na tej samej treści `newGameFlow.ts`; `main.ts` nie wchodzi do tego harnessu.
- `node tools/bramki-przed-push.mjs --base 4e64394f6f`: kod 0. Nie uruchomiono długich `bridge-contract-cjs` i `i18n-testy` (rust-port/i18n) ani części tylko dla CI.
- Bramki Rust: nie uruchamiano (dispatch: niepotrzebne).

Mutacje (`main.newgame-error.test.mjs`, 21 testów):

| Mutacja | Czerwone |
|---|---|
| `main.ts` z bazy (cofnięta poprawka) | 18 |
| `resume` nieprzekazany | 18 |
| ziarno niezachowane | 13 |
| `activeGeneration` bez zerowania | 1 |
| przełącznik mapy nie wraca na ekran startowy | 1 |
| brak kontroli nieaktualnej próby w `catch` | 1 |
| `startSubmitted` bez zerowania | 16 |

Zestaw mutacji przekroczył limit czasu tła przy ostatniej pozycji (`main.ts` z bazy). Powtórzyłem ją osobno, a pliki przywróciłem z kopii i porównałem.

Chromium (`zrzut-chromium.mjs`, prawdziwe main.ts i kreator, Rust podstawiony), PL i EN, 1280x800 i 400x700: fokus na przycisku, brak przewijania w poziomie, brak `inert`, powrót Enterem i Escape, druga próba z tymi samymi parametrami, 0 błędów strony. Obejrzałem zrzuty `blad-*`, `szczegoly-*` i `powrot-pl-400`: tekst mieści się w ramce, styl zgodny z kreatorem.

## UWAGI
1. Ziarno: pierwsza ponowna próba ma to samo. Po cofnięciu się w kreatorze i powrocie na ostatni krok losowane jest nowe, jak w webie (`:2146`).
2. Gdy poprzednia próba jeszcze trwa, ekran ma osobną treść („Odczekaj chwilę…”), bo natychmiastowe ponowienie znów by się nie udało.
3. Brak jakiejkolwiek odpowiedzi silnika nie pokazuje ekranu błędu; zachowanie bez zmian, limitu czasu nie dodano.
4. Gdy gra powstała, a front jej nie pokazał, silnik trzyma ją do następnej próby i okno 3D może ją pokazać. Rozkazy z okna głównego nie wychodzą. Natywnie NIE_ZMIERZONO.
5. Ustawienia `auto_build_enabled` nie ma jeszcze w danych Rust (`rust-port/engine/data/ui-params.json`), więc test dodaje ten wiersz z webu.
6. Próbne scalenia (`git merge-tree`; żadnej z gałęzi nie ma w bazie):
   - `claude-wip/d2-lista-dyplomacji` (39a21ace77): jeden konflikt w `main.ts`, w `catch` w `onStart`. Rozwiązanie: zostawić wersję tego tematu i dopisać `diploList.drop();` w `showNewGameError` obok `focusPanels.unmount()`.
   - D2-55 (97f4de1fb): bez konfliktów tekstowych. W scalonym `main.ts` panel miasta zamyka się przy udanym starcie, ale nie w `showNewGameError`: przy scalaniu dopisać tam `cityPanelHost.close(false);`. Scalonego drzewa nie testowałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r1
DEPLOY/PUSH: NIE WYKONANO
