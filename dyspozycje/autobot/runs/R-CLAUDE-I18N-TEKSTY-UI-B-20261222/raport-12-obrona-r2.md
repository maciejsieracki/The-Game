STATUS: PASS-WITH-NOTES (ustalenia 2, 3, 4 naprawione; ustalenie 1 wykonane TYLKO CZĘŚCIOWO, potrzebny podział na B2/B3)
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 -> Fluent (PL dosłownie jak web, EN szkic).

ZMIANY/COMMIT: 5e0845a87c47ff78711b276e36160f3d16f493c2 (baza b4e6ff4a1), gałąź claude-wip/i18n-ui-b, 46 plików.

Ustalenie 1 (zakres, częściowo):
- Przeniesione m.in.: buildModeHud, techDiscoveryNotice, preBattle, diplomacyNegotiationModal, diplomacyDealDisplay,
  scienceHubHud, techTreeView, hexContextTooltip, sciencePicker, diplomacyTradeBasket, diplomacyAudience,
  diplomacyAcceptanceBalance, interHumanDiplomacyHud, diploListHud, diplomacyPanel, diploUiSkin, saveLoadDialog.
- Nowe pliki locales: ui-cards, ui-diplomacy, ui-panels2, ui-values (pl + en), razem 866 komunikatów.
- Licznik Evaluatora (ev-count.mjs, literały z polskimi znakami): baza 153 pliki / 2605 -> po Operatorze 128 / 2444
  -> teraz 124 / 2000.
- ZOSTAJE: m.in. empireDetailPanel, hud, cityPanel/k*, entityCards, unitInfoCard, pliki z zapisami \uXXXX
  (postBattleSummary, armyMergePickPanel, newGameFlow w części), armyListHud i cityListHud (tylko liczebniki przez Fluent).
  W EN gra pokazuje więc nadal mieszankę PL/EN.
- Systematyczna lista (segmenty z polskimi znakami: 1808 w 103 plikach; bez polskich znaków wg listy słów: 1075,
  zawiera też dane mock i logi): dyspozycje/autobot/runs/<ID>/pozostale-literaly-r2.txt.
- Propozycja podziału: B2 = empireDetailPanel + hud + pozostałe HUD/listy; B3 = cityPanel/k* + entityCards
  (uwaga: verify-k* i harnessy k* czytają te źródła; część harnessów k* jest czerwona już na bazie).

Ustalenie 2 (naprawione):
- armyMergePanel " na " -> amp-on; TYP_SWIATA_LABEL -> gettery.
- Liczebniki: nowy ui/formatPlI18n.ts (formatPl.ts nietknięty, kopia pinu); PL identyczne z formatPl dla n 0..30, 101,
  102, 1000, 12345 (test). Wołający zmieniają tylko linię importu.
- Wódz/Generał: wartość wewnętrzna zostaje, tłumaczenie przy rysowaniu (ui/i18nValues.ts valueLabel); tak samo
  poziomy relacji i epoki.
- Przy okazji poprawione błędy EN, które wprowadziłaby sama konwersja: klucz epoki w ZONES (porównywany z node.epoka)
  i "tur"/"szybkie"/"standardowe" pominięte przez skan.

Ustalenie 3 (naprawione): nakładka usuwa/przepisuje tylko dokładne linie importu (po jednej na rodzaj), odrzuca trzeci
argument, powtórzoną i nieużytą nazwę argumentu. Testy odmowy w tools/i18n-overlay.test.mjs. Dopisek
"import './evil'; globalThis.x = 1; // i18n-overlay" w armyMergePanel: verify-repin-ui3-copies niezgodnych=2.

Ustalenie 4 (naprawione): src/ui/viewErrors.test.mjs (saveLoadPanel zapis i wczytanie, foundFirstCityPanel,
hexInfoPanel; EN i po przełączeniu na PL). Po przywróceniu surowego message: 4 testy FAIL. Testy dodane do
frontend-v2.yml razem z i18nValues.test.mjs.

Harnessy narzędziowe:
- run-repin-ui3c czytał surowe źródło (13/14 asercji po konwersji) -> czyta tekst odwrócony, 14/14.
- mutate-c4, mutate-cycles, mutate, mutate-repin-ui2d/2e/3c: wzorce przykładane do tekstu sprzed konwersji.

TESTY:
- typecheck 0; test:i18n 7/7; node --test 160/160 (baza 150/150); npm run check niezgodnych=0 (3 bramki);
  verify:repin-render3 rc=0; vite build OK (index 375,77 kB; baza 292,38 kB); git diff --check OK.
- harness:newgame: oczekiwane=124 known_bug=6 nieoczekiwane=0.
- Wszystkie harnessy DOM porównane z logami bazy (ob/h, ob/hrest; skrypt cmp-ob.sh): różnią się tylko ścieżki
  tymczasowe i czasy. Czerwone na bazie pozostają czerwone z tymi samymi liczbami. l2 w jednym przebiegu dał 472
  zamiast 471 (toast w mainMenu, zależny od czasu; powtórka 471).
- Równość PL: dla każdego zmienionego pliku src tekst po odwróceniu nakładki jest identyczny z odwróconym tekstem
  z b4e6ff4a1 (ob/plchk.mjs, 0 różnic).
- Mutacyjne: uruchomione tylko mutate-cycles --only dla 8 wcześniej zepsutych wzorców (8/8 wykryte).
  Pełne przebiegi mutate*: NIE_ZMIERZONO. mutate-repin-ui2d B3/B4/B5 "wzorzec 0x" tak samo na bazie.
- Natywnej aplikacji Tauri nie uruchamiano: NIE_ZMIERZONO.

UWAGI: EN to mój szkic bez przeglądu; liczby w EN mają nadal przecinek dziesiętny (formatLiczbaPl);
logi console.* zostają po polsku.

BLOKADY: brak.
RUNDY: 2/5.
NASTĘPNY KROK: Evaluator; orkiestrator decyduje o B2/B3 dla reszty zakresu.
DEPLOY/PUSH: NIE WYKONANO
