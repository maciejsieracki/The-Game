# R-WEB-MANUAL-ROAD-PREVIEW-DENIED-TOAST-Q1 — uzupełnienie Operatora R2

**STATUS: LIVE EVIDENCE COMPLETE — candidate 18ab0b7e.**
**KANDYDAT KODU:** `18ab0b7ea25a6f59404b40844c5bf172d66518be` (`R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1-op-r2`).
**BAZA:** `b6e86da1de42c81195bbaddede6d403653ea1f42`.
**DISPATCH:** `00-dispatch.md`, oryginał commit `7bbd77e54848dbcc5adab3112570f75c00b74f5c`.
**POPRZEDNI FAIL:** commit `71d72e2dd3690b28e0f0639f04e095214de9b3c5` (brak dowodów live).
**PUSH / DEPLOY:** NIE WYKONANO.

## Środowisko i fixture

Uruchomiono bieżącego kandydata przez Vite w odizolowanym worktree (`gra/`, `npm run dev -- --host 127.0.0.1 --port 5173`) i Chromium `/usr/bin/chromium` przez Playwright, viewport 1365×900. Scena: `?playtest=mapa&civTest=1`, tura 1. Stan gry pochodzi z gry uruchomionej na mapie. Testowy hak `__civTest.foundCity(48,27)` założył miasto realną ścieżką gry; utworzył Rzym (właściciel 0) obok istniejącego Testpolis (właściciel 0) i Aten (właściciel 1). Hak fixture ustawił pulę Pracy na 999 980 P; to lokalna scena testowa, nie zapis ani stan wydanej gry.

Zrzut `evidence/00-before-fix-b6.png` pochodzi z porównania na dokładnym `gra/src/main.ts` z bazy `b6e86da1` (przed zmianą R1). Pozostałe zrzuty pochodzą z kandydata `18ab0b7e`. Porównanie dotyczyło tylko zachowania komunikatu; po pomiarze przywrócono plik kandydata i `git diff -- gra/src/main.ts` jest pusty.

## Próby i pomiary

| Próba | Wynik live | Dowód |
|---|---|---|
| Własny podgląd: Rzym `(48,27)` → Testpolis `(48,31)` | Na bazie tooltip `Niedozwolone — Droga musi łączyć się z miastem lub już istniejącą drogą` był widoczny mimo podglądu całej trasy. Na kandydacie widoczna jest trasa, chip ma `display:none`. Po zwolnieniu wydano 90 P na 3 odcinki po 30 P: `999 980 → 999 890`. | `00-before-fix-b6.png`, `01-two-owned-cities.png`, `02-valid-drag-preview.png`, `03-valid-drag-after-release.png` |
| Zwykły hover i klik w pojedynczy niedozwolony heks w trybie budowy | Nadal pokazuje powód `Droga musi łączyć się z miastem lub już istniejącą drogą`; klik nie pobrał Pracy (`999 980 → 999 980`). | `04-normal-hex-hover.png`, `05-normal-hex-click.png` |
| Obcy cel: Rzym → Ateny, właściciel 1 | W czasie przeciągania nie pojawił się podgląd trasy. Po zwolnieniu pojawił się komunikat `Tylko w swoim terytorium — ten heks należy do innego państwa`; Praca bez zmiany (`999 890`). | `06-foreign-drag-preview.png`, `07-foreign-release.png` |
| Ruch 2 px przed progiem, start na Rzymie; potem zwolnienie | Chip znika już po ruchu 2 px, zanim gest osiągnie próg drag. Po zwolnieniu wykonała się ścieżka zwykłego kliknięcia i pula zmieniła się o 30 P (`999 890 → 999 860`); nie powstała trasa wieloodcinkowa. | `08-subthreshold-move.png`, `09-subthreshold-click-after.png` |

**Zaobserwowana krawędź UX:** ukrywanie chipu jest uzbrojone od `mousedown` na własnym mieście, a nie od przekroczenia progu ruchu. Krótki ruch 2 px przed progiem również ukrywa chip; klik po zwolnieniu pozostaje ścieżką pojedynczego heksu. Zapisuję to jako wynik wymaganej próby, bez zmiany reguły lub kosztu w tej rundzie.

## Kontrole i zakres

Nie zmieniono kodu kandydata w tym uzupełnieniu; zmiany są wyłącznie dowodami i raportem Operatora. Raport Evaluatora z `71d72e2d` podał PASS dla testu regresji z mutacją, parytetu ręcznej drogi (17/0), sieci miast (57/0), TypeScript i `git diff --check`; w tej uzupełniającej sesji nie powtarzałem tych bramek. Próba obcego miasta w wydanej grze należy do osobnego Operatora; niniejsze zrzuty dotyczą kandydata, nie builda wydanego gry.

## Następny krok

Dołączyć ten raport i `evidence/` do tego samego ID co dispatch `7bbd77e5`; przekazać niezależnemu Evaluatorowi oraz Final Control. Odnotować przez nich, czy krótki ruch przed progiem wymaga osobnego UX poprawienia. Brak podstaw, by z tego wyniku deklarować walidację wydanej gry.
