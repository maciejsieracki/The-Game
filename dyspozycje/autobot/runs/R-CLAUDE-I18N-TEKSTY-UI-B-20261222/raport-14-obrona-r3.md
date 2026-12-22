STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 przez Fluent; PL dosłownie jak w pinie, EN jako szkic.
ZMIANY/COMMIT: 61624f3d4 (konwersja i testy) + 53a0bb249 (harnessy mutacyjne); baza 5e0845a87; gałąź claude-wip/i18n-ui-b.

Ustalenia:
1. Zakres listy B: dokonwertowany (empireDetailPanel, hud, cityPanel/k01-k09, entityCards, unitInfoCard, postBattleSummary, armyMergePickPanel i pozostałe). Literały z polskimi znakami: baza 153 pliki / 2605, po r2 124 / 2000, teraz 65 / 271. Pozostałe to wartości wewnętrzne i porównywane, dane mock/demo, komunikaty console, stałe trzymane dla odwrócenia bajtowego (wyświetlane przez t()/valueLabel) oraz newGameFlow z części A.
2. Widoczny polski w plikach już przekonwertowanych: wymienione miejsca oraz odmiany tura/miasto/surowiec idą przez t()/valueLabel. Nowy test tools/i18n-visible-text.test.mjs (lista dozwolonych: tools/i18n-visible-text.allow.json, 36 plików) dodany do workflow frontend-v2. Bramka nakładki: różni się tylko src/ui/i18nValues.ts (oczekiwane, słownik wartości).
3. Lista pozostałych: runs/<ID>/pozostale-literaly-r3.txt (skan po tekście widocznym; 269 wierszy z nagłówkiem, zawiera też szum - przed użyciem jako zakresu przejrzeć).
4. armyListHud i cityListHud: domknięte.

Dodatkowo: weryfikatory kopii czytają porty przez odwróconą nakładkę; harnessy esbuild dostały i18nPlugin; harnessy mutacyjne nakładają wzorce na odwrócone źródło; mutate-k07b-copies zaliczał brak modułu jako wykrytą mutację - naprawione (kopia bazowa musi być zielona, 82/82 na webie 9b019a7d8).

TESTY (po zmianach):
- typecheck: czysto
- test:i18n: 7/7
- node --test: 172/172
- npm run check: exit 0, niezgodnych=0; verify:repin-render3: OK
- vite build: OK; chunk index 746 kB (w r2 376 kB)
- harness:newgame: oczekiwane=124 known_bug=6 nieoczekiwane=0
- git diff --check: czysto
- Harnessy DOM: wyniki jak w r2 (main 2 różnice, l1a 205 itd. - te same co przed r3); ui3c teraz rc=0 (w r2 rc=1). Czerwone harnessy K (k01b, k03-units, k05a, k06b, k07a, k08b-title, piny k08/k09 i inne) były czerwone już w bazie.
- Mutacje: uruchomione dla K (poza k01a) i próbki ui2d/ui2f/ui2g. Przy czerwonej linii bazowej wyniki mutacji nie są wiarygodne (NIE_ZMIERZONO). Wzorce niepasujące już w bazie: k02 M6, k03 (2), k05b (1). Pełne mutacje UI-2/UI-3 i poziomów 0-2: NIE_ZMIERZONO.
- Widok EN w przeglądarce i aplikacja natywna: NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 3/5.
NASTĘPNY KROK: Evaluator r3. Orkiestrator: czy pozostałości wymagają osobnego B2 oraz czy wzrost chunku index jest akceptowalny.
DEPLOY/PUSH: NIE WYKONANO
