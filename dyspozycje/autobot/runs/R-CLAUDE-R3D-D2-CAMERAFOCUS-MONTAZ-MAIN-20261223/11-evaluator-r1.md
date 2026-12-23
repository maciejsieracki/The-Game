# Evaluator r1

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223
GOAL: każdy wyzwalacz fokusu, którego panel ma dziś komplet danych, działa w grze od kliknięcia lub klawisza do przesunięcia kamery 3D, jak w web
ZMIANY/COMMIT: oceniany 3f15e101f625f0552deca5d7732f6247b682905d; Evaluator nic nie zmienił
TESTY: 229/229, tsc, i18n 7/7, no-logic-imports 0 trafień, npm run check, git diff --check: OK; żywy Chromium: OK; własne mutacje: 7 z 12 czerwonych
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
```

Pomiary we własnym świeżym worktree na ocenianym commicie. Obrona nie jest potrzebna: nie znalazłem wady działania w zakresie tematu.

## Zakres

Diff względem c52d09bc2 to 9 plików, wszystkie z allowlisty. `src/ui`, Rust, `.github` i `gra/` są bez zmian. Dwa nowe klucze językowe odpowiadają tekstom z `buildPlayerArmyListEntries` w web.

## Kryteria końca

| # | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | Tabela obejmuje wszystkie wiersze `tabela-focus.md`. Wyrywkowo sprawdzone braki się potwierdzają: w `bridge.rs` i `view-model` nie ma DTO karty jednostki, panelu miasta ani linii dyplomacji; `advance_turn` czyści zaznaczenie; stan nie ma auto-eksploracji, garnizonu ani buntu |
| 2 | PRAWDA | Minimapa, lista armii z medalionem i Spacja używają przeniesionych paneli i danych z `render_session` i `get_state`. Jedyna stała we froncie: jasność mgły 0,175, równa web `visibility.ts:31` |
| 3 | PRAWDA | Test uruchamia prawdziwy `main.ts`. Klik lub klawisz daje jeden `gpu3d_input` z właściwym `q`, `r`, bez `dist` (web zachowuje zoom), także po założeniu miasta, wczytaniu i nowej grze |
| 4 | PRAWDA | Usunięcie montażu, zamiana `q` z `r`, dodanie dystansu, brak zaznaczenia w Rust i nieusuwanie paneli czerwienią testy |
| 5 | PRAWDA | `onMarchStep` nie jest podłączony, `main` nie wysyła `move_unit` |
| 6 | PRAWDA | Pełny zestaw testów zielony; panele zmieniają język na miejscu (test i zrzut) |
| 7 | nie dotyczy | Trzy pozycje zamontowane |

Kolejność Spacji, grupowanie w stosy, oblężenia, treść wiersza listy i widoczność miast na minimapie porównałem z web @07d2fbd72: zgodne dla stanu, który silnik dziś ma.

## Żywy Chromium

Zbudowałem frontend z ocenianego commita i uruchomiłem skrypt Operatora z jego binarką prawdziwego silnika, w nowej grze (gracz na 123,65). Minimapa, wiersz armii i Spacja dały po jednym `focusHex`, także po wczytaniu; po wczytaniu jest jeden komplet paneli. Spacja na kontrolce wybranej klawiszem Tab nie ruszyła kamery. Zrzuty: `/tmp/claude-0/s/463370339795/scratchpad/evl/`. Gracz miał jedną armię, więc przejście między armiami potwierdza tylko test jsdom.

## Uwagi (nie blokują)

1. **Liczba mutacji w raporcie Operatora się nie zgadza.** Raport podaje 15 prób i 13 czerwonych, a `mut.log` i `mut.py` mają 14 prób i 12 czerwonych. Dwie zielone są opisane poprawnie.
2. **Pięć moich mutacji zostało zielonych.** Dwie nie zmieniają działania:
   - usunięcie `unmount()` w `presentSession`: to samo robi `mount()`,
   - usunięcie filtra miast na nieodkrytych heksach: panel sam je pomija.

   Trzy pokazują działający kod bez testu:
   - podświetlenie zaznaczonej armii zaraz po montażu,
   - usunięcie paneli na ekranie błędu startu gry,
   - odświeżenie minimapy przy otwarciu listy.
3. **Minimapa może być nieaktualna po ruchu w oknie 3D**, do otwarcia listy armii lub przebudowy widoku. Potwierdzam przyczynę: `src/gpu3d` nie wysyła do `main` zdarzenia o zmianie stanu. Klik nadal trafia we właściwy heks. To zadanie dla osobnego tematu.
4. **Nowy test nie jest w CI**, bo `.github` jest poza allowlistą (do przekazania D5).
5. **Lista armii i minimapa zasłaniają część tekstu widoku sesji**, w tym na zrzucie przyciski zapisu i wczytania pod otwartą listą. Układ jest z web; po zamknięciu listy lub przewinięciu przyciski są dostępne.
