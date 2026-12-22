# R-CLAUDE-I18N-TEKSTY-UI-B-20261222 — Evaluator, runda 5/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 -> Fluent; PL dosłownie jak web pin 07d2fbd72, EN szkic.
ZMIANY/COMMIT: oceniany 28d8e3485addbcd91135d75a8e1b6f755412205d (baza 29ee6af2d, 267 plików, wszystkie w allowliście; `git diff --check` OK). Evaluator niczego nie commitował.

## Ustalenia (PL działa; w EN psuje się działanie i wygląd)

Wszystkie trzy błędy P1 wprowadził commit 61624f3d4 (runda 3): wynik `t()/tx()` trafił tam, gdzie potrzebny jest stały klucz. Żadna bramka tego nie widzi, bo nakładka i18n odwraca `t()` do literału PL, a harnessy biegną w PL. Rundy 3-5 tego nie wykryły.

1. P1, klucze pól danych. `ui/entityCards/unitAdapter.ts:141,149,173,196,203,204,290` i `ui/cityPanel/k05b-jednostki.ts:108,110,127,138,139`: `extra(unit, tx('uar-opis'))`, `unitExtraField(u, t('k05b-jednostki-klasa'))` itd. W EN szukane są klucze `Class`, `Base morale`, których w units.json nie ma.
   Pomiar (unitAdapter, jednostka "Wojownik", units.json web): PL ma opis, rys historyczny, Klasę, Morale bazowe i ucieczki; EN nie ma żadnego z nich (sekcja opisu pusta, `historicalNote` brak). W dumpach harnessów c4/l2 w trybie EN kart bez rysu historycznego i opisu jest kilkadziesiąt. `k05b-jednostki.ts` potwierdzony statycznie.
   Poprawka: przywrócić literały PL jako klucze (`extra(unit, 'Klasa')` itd.), tłumaczyć tylko etykiety.
2. P1, klasa CSS głównego przycisku. `ui/bottomBarHud.ts:243`: `class="${t('bbhd-wykonaj')}"`. W EN wychodzi `class="execute"`, więc `.civ-bottom-bar .wykonaj`, `.on` i `:disabled` nie działają. Potwierdzone w dumpach l1a i hud (PL `wykonaj`/`wykonaj on`, EN `execute`/`execute on`).
   Poprawka: literał `class="wykonaj"`; klucz `bbhd-wykonaj` usunąć, jeśli zostanie bez użycia.
3. P1, atrybut selektora. `ui/empireDetailPanel.ts:256`: `data-racje-key="${i18nT('edpl-poziom')}"`, a linia ok. 290 robi `querySelector('input[data-racje-key="poziom"]')`. W EN atrybut to `level`, funkcja wraca na `if (!inp) return;`, więc suwak wyżywienia imperium nie działa. Atrybut potwierdzony w dumpie hud, skutek z kodu.
   Poprawka: literał `data-racje-key="poziom"`.
4. Test do dodania (wymagany, inaczej regresja wróci): render w EN porównany z PL co do atrybutów `class`, `id`, `data-*` i sekcji karty jednostki, albo statyczny zakaz `t()/tx()/i18nT()` jako klucza danych, klasy, id lub `data-*`. Sprawdzić też, czy codemod nie wprowadza tego ponownie, i czy po przywróceniu literałów przechodzi guard widocznych tekstów.
5. P2, nazwy epok bez `valueLabel()` (ta sama klasa, którą Obrona r5 uznała za naprawioną):
   - `ui/scienceHubHud.ts:364` `info.nextEraLabel` (dump c4 w EN: "Advance to the age Brąz — locked");
   - `ui/diploListHud.ts:281` `playerSummary.epochLabel`;
   - `ui/victoryScreen.ts:244,256` `stats.eraLabel` (w porcie ekran jeszcze niewpięty; statycznie).

## TESTY (własny worktree na 28d8e3485, node 22)

- typecheck: rc 0
- test:i18n: rc 0
- node --test (src + tools, bez i18n.test.mjs): 167/167
- npm run check: rc 0 (pin 426 plików, ui2 i ui3: niezgodnych 0; check-no-logic-imports 0)
- verify:repin-render3: rc 0
- vite build: rc 0 (index 749,07 kB, ostrzeżenie o rozmiarze)
- harness:newgame (web 86d510c66): rc 0, oczekiwane 124, known_bug 6, nieoczekiwane 0, nieaktualne 0
- diff --check, allowlista: OK
- Sonda EN: kopia frontendu w scratchpadzie z domyślnym językiem EN, harnessy main, l1a, c4, l2, cycles, hud, cityux, ui2e-cycles porównane z PL (klasy i atrybuty). Poza punktami 1 i 3 nie znalazłem innych różnic w kluczach lub klasach; różnica toasta "Multiplayer" wygląda na czasową.

NIE_ZMIERZONO: porównanie DOM port-web w PL dla harnessów innych niż newgame (przyjęte z raportu Obrony r5 i bramki pin), mutacje poziomu 2, CI na GitHub, natywna aplikacja Tauri, widok EN w przeglądarce, cargo (brak zmian Rust).

Znane i poza werdyktem: nazwy z danych silnika (osobny temat), perfReport.ts i sceneTimingReport.ts nieprzeniesione (panele diagnostyczne).

BLOKADY: brak technicznych. Wyczerpany limit rund (5/5).
RUNDY: 5/5, zużyte 5; ostatni werdykt Evaluatora FAIL.
NASTĘPNY KROK: decyzja orkiestratora (LIMIT-5). Nie integrować 28d8e3485 bez punktów 1-3; poprawka jest mała i mechaniczna (ok. 15 linii w 4 plikach plus test).
DEPLOY/PUSH: NIE WYKONANO
