STATUS: FAIL (zakres dispatchu domknięty częściowo; dostarczona część ma bramki zielone i nadaje się do zachowania)
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 do Fluent (lista B z raportu A i uwagi Evaluatora/FC A)

ZMIANY/COMMIT: b4e6ff4a119dc685a0bc622c8039126580f48e67 (gałąź lokalna claude-wip/i18n-ui-b, baza 29ee6af2d)

Zrobione:
- Uwagi z A: komunikaty błędów fieldPower / foundFirstCity / saveLoad mają klucze (nowy controller/localizedError.ts, locales/*/ui-errors.ftl, 22 klucze; message zostaje po polsku).
- Uwagi z A: literały bez diakrytyków w mapUnitHudSkin.ts, naukaLabel.ts (ui-shared.ftl), power-labels.ts (data-power-label-moc w en/data.ftl).
- Uwagi z A: test przerysowania aria-label mapy po zmianie języka (main.language.test.mjs).
- Lista B: 30 plików src/ui przeniesionych codemodem (łącznie z dwoma z uwag); ui-notices.ftl 73 i ui-panels.ftl 241 kluczy, ui-shared.ftl 3. EN to szkic.
- Narzędzia: tools/i18n-codemod.mjs (przenosi), tools/i18n-overlay.mjs (odwraca), tools/i18n-overlay.test.mjs; oba nowe testy dopisane do frontend-v2.yml.

Do sprawdzenia przez Evaluatora:
- Bramki kopii bajtowych (verify-pin-copies, repin-ui2, repin-ui3) porównują teraz źródło po odwróceniu nakładki i18n (pinnedBytes), a nie surowe bajty pliku.
- 5 harnessów mutacyjnych (level1a, level2, repin-ui2b/2c/3a) nakłada wzorce na to samo odwrócone źródło; bez tego 19 wzorców by nie pasowało.
- dom-harness/build.mjs ma opcję language (domyślnie 'pl') i zapasowy katalog locales.

NIE zrobione (lista B):
- Literały z polskimi znakami w src: przed 157 plików / 2647, po 132 pliki / 2486 (górne oszacowanie, są w tym wartości wewnętrzne; literałów bez diakrytyków ta liczba nie obejmuje).
- Największe: empireDetailPanel 313, hud 101, diplomacyTradeBasket 95, cityPanel/k03-cards 87, diplomacyAudience 75, dalej cityPanel/k*, diplomacyAcceptanceBalance, buildModeHud, techDiscoveryNotice, techTreeView, hexContextTooltip, entityCards.
- W przeniesionych panelach po polsku zostają: stałe na poziomie modułu (np. nazwy typów świata w saveLoadDialog), odmiana z ui/formatPl.ts ("Armia — N jednostek"), słowo "Multiplayer" w mainMenu.
- armyMergePickPanel i postBattleSummary mają zapisy \uXXXX, których codemod nie obsługuje.
- Celowo bez zmian: błędy deweloperskie, walidacje mostu i błędy silnika Rust, nazwy z danych silnika (osobny temat).

PL względem weba 07d2fbd72: sprawdzone fragmentami 317 kluczy z ui-notices/panels/shared; 315 występuje dosłownie w gra/src. Dwa (urp-hint, erp-hint-2) to tekst z pinu portu (kopia 86d510c66), którego web 07d2fbd72 już nie ma; zostawione bez zmian (to re-pin, nie tłumaczenie).

TESTY (PRZED na bazie 29ee6af2d -> PO):
- tsc --noEmit: 0 -> 0
- test:i18n: 7/7 -> 7/7
- node --test (controller, main.*, tools, ui, rendering): 144/144 -> 150/150
- npm run check: niezgodnych=0 -> 0 (pin 426 plików, ui2, ui3); check-no-logic-imports 0 trafień
- verify:repin-render3: rc=0 -> rc=0
- vite build: OK, index 261.34 kB -> OK, 292.38 kB (teksty ftl w paczce)
- harness:newgame: oczekiwane=124 known_bug=6 nieoczekiwane=0 -> identycznie
- git diff --check: czysto
- Harnessy DOM (run*, k*, ui2*, ui3*, tile-yield, mapa-duza): logi PRZED i PO identyczne poza ścieżkami tymczasowymi i czasami. Czerwone już na bazie, bez zmian: main (2 różnice), level1a (205), level2, hud (842), cycles (2731), ui2b (670, PIX 2), ui2c (559), ui2d (313), ui2f surowy (99), ui3b (37, PIX 6) oraz część harnessów k*.
- Mutacje: mutate-level2 próbka 9/9 wykryta; ui2b --check złych wzorców 0; ui2c --dry-run OK.
- NIE_ZMIERZONO: CI GitHub (bez pusha), natywna aplikacja Tauri, pełne przebiegi mutacji, wygląd paneli w EN w przeglądarce.
- PRZED mierzone na kopii bazy w scratchpadzie. Pierwszy npm run check w tej kopii dał 7 niezgodnych w ui2 z braku plików dyspozycje/; po ich dołożeniu 0.

BLOKADY: brak blokad technicznych. Zakres listy B jest za duży na jedną rundę. Jedno zdarzenie: tryb auto odmówił złożonego polecenia (git worktree remove --force + add + reset --hard) na moim tymczasowym worktree do pomiaru; nie ponawiałem go, pomiar zrobiłem inną drogą, a czysty tymczasowy worktree usunąłem później zwykłym git worktree remove po sprawdzeniu statusu.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator na b4e6ff4a1; potem kolejna runda (lub podział na B2, B3) dla pozostałych paneli: empireDetailPanel i hud, dyplomacja, cityPanel/k*, techTree i entityCards. Wcześniej dodać do codemodu obsługę \uXXXX i stałych modułowych.
DEPLOY/PUSH: NIE WYKONANO
