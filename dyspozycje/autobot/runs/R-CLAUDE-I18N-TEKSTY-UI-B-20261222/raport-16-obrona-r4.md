# R-CLAUDE-I18N-TEKSTY-UI-B-20261222 — Obrona, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 przez Fluent; PL dosłownie jak w pinie, EN jako szkic.

## ZMIANY/COMMIT
621ee70b6ba48cc2d5da1fae8fc9ea6aa8f59eb5 (baza 53a0bb249), gałąź claude-wip/i18n-ui-b. 39 plików, wszystkie w allowliście.
- Ustalenia 1-8: poprawione przez t()/valueLabel (nowe klucze w locales/{pl,en}/ui-b4.ftl).
- Dodatkowo, znalezione skanem słownikiem: spójnik "z" (armyListHud, cityListHud, k03-cards, k08d-handel, sidePanelHud,
  empireDetailPanel), "bezterminowa", "aktywna", "konwersja", "obca", "zbudowany", "Dyplomacja", "Super-jednostka",
  "Rys historyczny", "[podgląd]", etykiety daniny z DTO (k04c, k04d, k06b-garnizon), rysowane nazwy epok także z danych
  (HUD, hub nauki, drzewko, karty; zamknięty zbiór 3 epok ze słownika ui-values).
- EN: sphd-wymaga-decyzji "require" -> "requires a decision".
- Pkt 9: tools/i18n-visible-text.test.mjs bierze słownik ze słów pl.ftl bez en.ftl (plus polskie znaki i spójniki z/i);
  allow.json przegenerowany, bez 'bilans' i 'Kamień' w adapterach wonder/improvement. Lista jest dłuższa, bo słownik
  łapie też identyfikatory wewnętrzne (np. 'nauka', 'skarbiec').
- Pkt 10: runs/<ID>/pozostale-literaly-r4.txt.

## TESTY
- typecheck: rc 0
- test:i18n: 7/7
- node --test (src i tools, bez i18n.test): 166/166
- npm run check: rc 0, trzy bramki niezgodnych=0; verify:repin-render3: OK
- odwrócenie nakładki: zmienione pliki src identyczne bajtowo z 29ee6af2d i 53a0bb249 (66/66 porównań), PL bez zmian
- vite build: OK (index 748,59 kB, ostrzeżenie o rozmiarze jak wcześniej)
- harness:newgame: oczekiwane=124 known_bug=6 nieoczekiwane=0
- harnessy DOM wobec logów Evaluatora r3 (53a0bb249): różnią się nazwy katalogów tymczasowych i czasy; w l2 mainMenu
  w biegu równoległym wyszła 1 różnica (klasa toasta, pliku nie zmieniałem), powtórzony sam: 0 różnic. Harnessy
  czerwone wcześniej są czerwone nadal.
- git diff --check: czysto
- NIE_ZMIERZONO: mutacje mutate*, CI GitHub, natywny Tauri, widok EN w przeglądarce, cargo (brak zmian Rust).

## BLOKADY
brak

## Pozostaje po polsku w EN (poza tym tematem lub do decyzji)
- nazwy z danych silnika (jednostki, budynki, surowce, nacje), w tym podgląd zastępczy 'Koń','Sól','Złoto';
- panele diagnostyczne ui/perfReport.ts i ui/sceneTimingReport.ts (nieprzekonwertowane);
- chunk index 376 -> ok. 749 kB (teksty PL i EN w paczce).

## RUNDY
4/5

## NASTĘPNY KROK
Evaluator r4.

## DEPLOY/PUSH: NIE WYKONANO
