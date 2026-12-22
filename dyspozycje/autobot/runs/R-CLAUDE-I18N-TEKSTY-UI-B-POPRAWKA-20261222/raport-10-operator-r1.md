# R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222 — Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222
GOAL: naprawić wyłącznie ustalenia Evaluatora r5 (identyfikatory zależne od języka, nazwy epok), PL bez zmian.

ZMIANY/COMMIT: c9e8d94845d190bb17fc5a132f951987076fca85 na claude-wip/i18n-ui-b (baza 28d8e3485), 18 plików, +497/-35, 0 w gra/.
- P1: unitAdapter.ts (7 kluczy) i k05b-jednostki.ts (5 kluczy) czytają pola po literałach PL; etykiety nadal przez t().
- P1: bottomBarHud.ts class="wykonaj"; empireDetailPanel.ts data-racje-key="poziom".
- P2: valueLabel() dla nazw epok: scienceHubHud.ts, diploListHud.ts, victoryScreen.ts (2 miejsca).
- locales pl/en: usunięte 4 klucze, które po zmianie nie miały żadnego odwołania (bbhd-wykonaj z dispatchu oraz uar-budynek, uar-historia, edpl-poziom).
- tools/i18n-keys.mjs (nowy): reguła statyczna; i18n-codemod.mjs pomija identyfikatory i przerywa, gdy tłumaczenie stałoby się kluczem.
- tools/i18n-visible-text.test.mjs: guard uznaje literał w extra()/unitExtraField() za klucz danych, a niedomknięty atrybut techniczny za nierysowany.
- Testy: +3 w tools/i18n-overlay.test.mjs (reguła, zakaz dla całego src, codemod), +5 w src/ui/i18nValues.test.mjs (render PL i EN). Oba pliki są już na liście CI, workflow bez zmian.

TESTY (PRZED na 28d8e3485 -> PO):
- typecheck: rc0 -> rc0
- test:i18n: rc0 -> rc0
- node --test (src i tools bez i18n.test): 167/167 -> 175/175
- npm run check: rc0 -> rc0, niezgodnych=0 (3 bramki kopii pinu)
- verify:repin-render3: rc0 -> rc0
- vite build: rc0 -> rc0 (ostrzeżenie o rozmiarze chunków jak przed)
- harness:newgame: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0 -> identycznie
- git diff --check: czysto
- nowe testy uruchomione na kodzie bazy: render 5/5 nowych FAIL; zakaz statyczny FAIL (14 miejsc z ustaleń Evaluatora + 1 świadomy wyjątek)
- sonda PL/EN (porty DOM z 8 harnessów, porównanie class/id/data-*/name/for): 405 rekordów z różnicą -> 129
  - main 0->0, l1a 8->0, c4 77->0, l2 210->129, cycles 0->0, hud 110->0, cityux 0->0, ui2e-cycles 0->0
  - pozostałe 129 to wyłącznie data-lock-hint: tekst tooltipa, który ma być tłumaczony (jak w webie jest tekstem, nie kluczem)
- PL: liczby różnic harnessów względem pinu web identyczne przed i po; zrzuty portu main, l1a, c4, l2, cycles, hud identyczne (w main różni się tylko ścieżka katalogu sondy w śladzie stosu). cityux i ui2e-cycles: porównane tylko liczby (0 i 0).

UWAGI:
- Harnessy main, l1a, l2, cycles, hud są czerwone wobec pinu web także w PL, już na bazie (2 / 205 / 471 / 2731 / 842 różnic). Ta zmiana ich nie rusza; przyczyn nie badano.
- Jedyny wyjątek w zakazie statycznym: k05b-karty.ts porównuje upkeepLine z valueLabel(BUILDING_UPKEEP_ZERO_LABEL); obie strony są tłumaczone tak samo.
- data-lock-hint jest w regule zwolniony jako atrybut z tekstem.
- W angielskim tooltipie zostaje polska nazwa technologii (np. «Inżynieria»): to nazwy z danych, poza zakresem tematu.
- Reguła statyczna śledzi tylko bezpośrednie użycia i stałe const w tym samym bloku; przepływ przez parametry funkcji lub pola obiektów łapie dopiero test renderu w pokrytych widokach.
- NIE_ZMIERZONO: natywne Tauri, widok EN w prawdziwej przeglądarce, przebieg CI na GitHubie, cargo (brak zmian w Rust).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
