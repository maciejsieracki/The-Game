# R-CLAUDE-I18N-TEKSTY-UI-B-20261222 — Evaluator, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 do Fluent (lista B z raportu A, uwagi Evaluatora/FC A; PL dosłownie z weba 07d2fbd72; EN szkic)

## ZMIANY/COMMIT
Oceniany b4e6ff4a119dc685a0bc622c8039126580f48e67, baza 29ee6af2d. 63 pliki, wszystkie w allowliście; brak zmian w gra/, rust-port, src-tauri/src.
git diff --check rc 0. merge-tree z origin/rust-port-wip/civ3-claude-20261220 (9f104f2a7) bez konfliktu. Evaluator nie commitował i nie poprawiał kodu.

## TESTY (własny świeży worktree, node 22.23.5)
- typecheck rc 0; test:i18n rc 0; node --test (controller, main*, tools, ui, rendering) 150/150; npm run check rc 0 (niezgodnych=0);
  vite build OK (index 292,38 kB); harness:newgame oczekiwane=124 known_bug=6 nieoczekiwane=0; verify:repin-render3 rc 0.
- DOM harnessy (main, l1a, c4, l2, cycles, hud, cityux, ui2a-g, ui2e-cycles, ui3a-e, run-k*, newgame-rust, tile-yield, mapa-duza):
  własny bieg baza i commit, te same rc; 61 logów różni się tylko czasami i nazwami katalogów tymczasowych. Czerwone są czerwone także na bazie.
- Odwrócenie nakładki: 30/30 przekonwertowanych plików == baza bajt w bajt. 339 kluczy ui-*: wartość z runtime Fluent == literał, zmienne PL==EN, 0 brakujących i 0 nieużywanych.
- PL wobec gra/src@07d2fbd72: 315/317 (notices/panels/shared); poza: urp-hint, erp-hint-2 (tekst starszego pinu portu).
- main.language.test: usunięcie redraws.push(drawMapLabel) daje FAIL (uwaga FC A domknięta). Zmiana PL w ui-panels.ftl: verify-repin-ui3 niezgodnych=2.
- Wzorce harnessów mutacyjnych: żaden literał obecny na bazie nie zniknął (sprawdzenie statyczne). Pełne mutacje, CI GitHub, natywny Tauri, cargo (brak zmian Rust): NIE_ZMIERZONO.

## USTALENIA (do Obrony)
1. Zakres niewykonany (główne). Literały z polskimi znakami w src (liczone AST): 153 pliki / 2605 -> 128 / 2444. Zrobione 30 plików.
   Zostają m.in. empireDetailPanel 312, hud 96, diplomacyTradeBasket 94, cityPanel/k03-cards 87, diplomacyAudience 74, cityPanel/k*, entityCards,
   techTreeView, hexContextTooltip, buildModeHud, armyMergePickPanel i postBattleSummary (zapisy \uXXXX nieobsłużone przez codemod).
   "Systematyczne" wyszukanie literałów bez diakrytyków z dispatchu nie dało w raporcie listy; przeniesione są tylko trzy nazwane i te w 30 plikach.
2. Polski został w plikach już przekonwertowanych (EN pokazuje mieszankę):
   - ui/armyMergePanel.ts:201  `formatArmiaLabel(total) + ' na ' + opts.hexLabel` — literał ' na ' pominięty i NIE zgłoszony w raporcie;
   - ui/saveLoadDialog.ts:33-37 TYP_SWIATA_LABEL (stała modułowa);
   - ui/armyStackHud.ts:283,322 i ui/armyMergePanel.ts:201,296,300, cityUnitPick.ts:179: odmiana formatPl ("3 jednostki on the hex") i tytuły Wódz/Generał.
   Oczekiwane: te napisy przez t() (stałe tłumaczone przy rysowaniu, liczba mnoga w Fluent) przy PL bajt w bajt jak dziś.
3. Dziura w bramce bajtowej: tools/i18n-overlay.mjs:98 usuwa KAŻDĄ linię zaczynającą się od 'import ' i kończącą '// i18n-overlay'.
   Dowód: dopisane w armyMergePanel.ts `import './evil'; globalThis.x = 1; // i18n-overlay` — verify-pin-copies, ui2 i ui3 niezgodnych=0.
   Oczekiwane: tylko dokładna linia `import { t } from '(../)+i18n'; // i18n-overlay` (najwyżej jedna) + test odmowy w i18n-overlay.test.mjs.
4. Brak testu wpięcia tłumaczonych błędów w widoki: ui/saveLoadPanel.ts:70,82, ui/foundFirstCityPanel.ts:106, ui/hexInfoPanel.ts:159.
   Przywrócenie surowego error.message we wszystkich czterech miejscach: node --test nadal 150/150. (Działanie sprawdziłem ręcznie dla zapisu: EN i PL po redraw poprawne.)
   Oczekiwane: test błędu w EN i po przełączeniu na PL.

## Uwagi (bez Obrony)
- urp-hint i erp-hint-2 różnią się od weba 07d2fbd72 (web zmienił treść rekrutacji); to re-pin, osobny temat dla orkiestratora.
- npm run check nie jest w frontend-v2.yml (stan zastany).
- Zakres z pkt 1 jest za duży na jedną rundę: warto, by orkiestrator rozbił go na B2/B3.

## Porównanie z raportem Operatora
Liczby bramek i harnessów potwierdzone. Status FAIL Operatora zasadny. Niezgłoszone: pkt 2 (' na '), pkt 3, pkt 4.

## BLOKADY
brak technicznych

## RUNDY
1/5

## NASTĘPNY KROK
Obrona (ten sam ID): pkt 2-4 i dalsza część pkt 1 (lub decyzja orkiestratora o podziale).

## DEPLOY/PUSH: NIE WYKONANO
