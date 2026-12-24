# Raport Obrony, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224
GOAL: Gracz otwiera w main listę dyplomacji tak jak w web i widzi odkryte państwa z danymi silnika, z jedną wspólną kopią funkcji i tekstami z i18n.

Oba zarzuty Evaluatora są trafne i naprawione. Uwaga dotyczy tylko `harness:i18n`: jest czerwone od bazy, poza zakresem tematu.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — celownik bez wyznaczonej stolicy bierze najstarsze miasto właściciela (najmniejsze `id`), jak web `capitalCityIdForOwner` (`gra/src/main.ts:34999-35003`) i silnik (`city_view.rs:300`).
   - Poprawka: `diploListMount.ts:85-89` (`capitalOf`), użyta w `focusCapital` (`:93`). „Brak stolicy” jest tylko wtedy, gdy państwo nie ma żadnego miasta.
   - Test: `main.diploList.test.mjs:265`. Ateny i Efez bez flagi → kamera na Ateny (57, 54) i „Stolica: Ateny”, także gdy Efez jest pierwszy w odpowiedzi. Wyznaczona stolica wygrywa ze starszym miastem. Nieodkryte najstarsze miasto → „Nie znasz jeszcze położenia stolicy…”.
   - Wiersz o położeniu stolicy w `tabela-dyplomacja.md` poprawiony.
2. PRZYJMUJĘ — ikona chipu wynika teraz z rodzaju traktatu, nie ze słów etykiety.
   - Poprawka: `diploListMount.ts:34` (`TREATY_ICON`) i `:127` (`adapt`). `ui/diploUiSkin.ts` bez zmian.
   - Test: `main.diploList.test.mjs:435`, wszystkie 9 rodzajów. Ikony po polsku i po angielsku są takie same jak te, które `treatyChipsHtml` daje dla polskich etykiet. Test porównuje tabelę z tą regułą, więc rozjazd będzie czerwony.
   - Chromium, web z pinu obok portu po angielsku: „Military alliance” ma uścisk dłoni, „Trade treaty” monety, tak jak „Sojusz wojskowy” i „Traktat handlowy”.

## ZMIANY/COMMIT

Kod: `2031b3dba01b9219ae74afdcffe651345dc16214`, na `1259c352b3`. Osobny commit dodaje ten raport i raport Evaluatora. Wszystkie pliki są w allowliście:

- `src-tauri/frontend-v2/src/controller/diploListMount.ts`
- `src-tauri/frontend-v2/src/main.diploList.test.mjs` (dwa nowe testy, istniejące bez zmian)
- `tabela-dyplomacja.md` (wiersze o stolicy i traktatach)

## TESTY

| Bramka | Przed (`1259c352b3`, pomiar Evaluatora) | Po |
|---|---|---|
| `node --test` (wszystkie) | 682 ok, 0 błędów, 1 pominięty | 684 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit` | ok | ok |
| `npm run check` | ok | ok |
| `npm run harness:i18n` | CZERWONE, 7 wpisów | CZERWONE, 7 wpisów, żaden nie dotyczy listy dyplomacji |
| `git diff --check` | ok | ok |
| `tools/bramki-przed-push.mjs --base 3e39822e6d` | szybkie zielone | kod 0; długie i CI nie uruchomione |
| `git merge-tree` z D2-61 | bez konfliktów | bez konfliktów |

- **Mutacje:** 5, wszystkie czerwone: bez zapasowego miasta, bez sortowania po `id`, bez pierwszeństwa flagi, bez podmiany ikon, zła ikona traktatu handlowego.
- **D2-61:** lokalnej gałęzi `claude-wip/d2-remis` już nie ma, więc scalenie sprawdzone z `origin/rust-port-wip/claude-d2-remis-fc`.
- **Chromium:** 139 elementów o tych samych pozycjach i rozmiarach co w web przy 1280 i 1920; różni się tylko podpowiedź o audiencji. Zrzuty w runie zostają: `lista-port-en.png` nie obejmuje wierszy z poprawionymi ikonami.
- **Rust:** kod bez zmian, cargo nie uruchamiane, `.target` nie istnieje.

## Uwagi

- NIE_ZMIERZONO: natywne okna Tauri.
- `harness:i18n` wymaga zmiany `tools/dom-harness/i18n-panels.mjs` (skutek D2-55, poza allowlistą).

BLOKADY: brak dla tego tematu. Przed push całej bazy trzeba naprawić `harness:i18n`.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
