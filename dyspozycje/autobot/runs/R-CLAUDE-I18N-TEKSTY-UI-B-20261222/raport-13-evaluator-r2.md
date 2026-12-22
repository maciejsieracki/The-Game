# R-CLAUDE-I18N-TEKSTY-UI-B-20261222 - Evaluator, runda 2

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 do Fluent (lista B z raportu A, uwagi Evaluatora/FC A; PL dosłownie z weba 07d2fbd72; EN szkic)

## ZMIANY/COMMIT
Oceniany 5e0845a87c47ff78711b276e36160f3d16f493c2, baza 29ee6af2d. 102 pliki, wszystkie w allowliście; brak zmian w gra/, Rust, src-tauri/src. git diff --check rc 0.
Evaluator nie commitował i nie zostawił zmian w kodzie (mutacje próbne cofnięte, własny worktree usunięty).

## TESTY (własny świeży worktree, node 22.23.5)
- typecheck rc 0; test:i18n 7/7; node --test (controller, main*, tools, ui, rendering) 160/160; npm run check rc 0 (niezgodnych=0);
  verify:repin-render3 OK; vite build OK (index 375,77 kB); harness:newgame oczekiwane=124 known_bug=6 nieoczekiwane=0.
- Wszystkie harnessy DOM (runharness.sh + runrest.sh) wobec logów bazy: różnią się tylko ścieżki tymczasowe i czasy.
  l2 w biegu równoległym 472 (toast mainMenu, zależne od czasu), powtórka solo 471 = baza.
- Odwrócenie nakładki wobec 29ee6af2d: 60 plików .ts w diffie, 49 identycznych bajtowo; 8 różnic to oczekiwane zmiany portowe
  (błędy, power-labels) i 3 nowe pliki.
- Klucze: PL 1557, braków w EN 0, zmienne zgodne; 1183 klucze ui-* (bez errors) wobec gra/src+data@07d2fbd72: nieznalezione 3
  (urp-hint, erp-hint-2, tdne-odkrycie-nie-buduje-automatycz) - tekst obecny w bazie portu, nie w tym pinie webu.
- Nakładka: dopisek "import './evil'; ... // i18n-overlay" i powtórzony import t dają verify-repin-ui3-copies niezgodnych=2. Ustalenie r1/3 domknięte.
- viewErrors.test: po przywróceniu surowego message 4 FAIL, 1 PASS. Ustalenie r1/4 domknięte.
- NIE_ZMIERZONO: mutacje mutate*, CI GitHub, natywna aplikacja Tauri, wygląd w przeglądarce w EN, cargo (brak zmian Rust).

## USTALENIA (do Obrony)
1. Zakres listy B niewykonany (główne). Licznik z r1: baza 153 pliki / 2605 literałów, teraz 124 / 2000 (ok. 23% ubyło).
   Zostają m.in. ui/empireDetailPanel.ts, ui/hud.ts, ui/cityPanel/k*, ui/entityCards/*, ui/unitInfoCard.ts, ui/postBattleSummary.ts,
   ui/armyMergePickPanel.ts. Albo dalsza konwersja, albo formalny podział na B2/B3 przez orkiestratora (wtedy B nie jest "zrobione").
2. Widoczny polski w plikach już przekonwertowanych (EN pokazuje mieszankę), nie zgłoszony jako częściowy:
   - ui/preBattle.ts:859 "= Wycofaj";
   - ui/diplomacyDealDisplay.ts:54,71 "jednorazowo" (gałąź per-turn obok jest już przez t());
   - ui/diplomacyTradeBasket.ts:239 "miasto: ";
   - ui/diplomacyAcceptanceBalance.ts:144 "(baza ", :454 " · bilans ";
   - ui/diplomacyAudience.ts:1654 "· klamra: ", :2234 "· nastawienie: " (sam label nastawienia w :1323/:2234 pochodzi z DTO silnika - uwaga, nie wada tego tematu);
   - ui/techTreeView.ts:288 "brak: ", :707 "teren: ", :708 "surowiec: ", :755 "budynek: ", :1030 "zablokowana";
   - ui/sciencePicker.ts:443 "budynek:", :450 "ulepszenie:".
   Oczekiwane: t() (PL bajt w bajt jak dziś, bramka nakładki zielona) i skan/test EN.
3. Lista "systematyczna" pozostale-literaly-r2.txt gubi napisy bez polskich znaków: nie ma w niej m.in. "Wycofaj", "klamra",
   "teren: ", "surowiec: ", "zablokowana", "(baza ". Nie może służyć jako zakres B2/B3 bez uzupełnienia.
   Oczekiwane: skan po tekście widocznym (treść między znacznikami, title, textContent), nie po liście słów.
4. (Częściowe, zgłoszone przez Obronę) ui/armyListHud.ts i ui/cityListHud.ts mają tylko liczebniki przez Fluent; reszta napisów po polsku,
   Do domknięcia razem z pkt 1.

## Porównanie z raportem Obrony
Liczby bramek i harnessów potwierdzone. Ustalenia 2 (w zakresie wymienionych przykładów), 3 i 4 z r1 naprawione; klasa błędu z ustalenia 2
(polski w przekonwertowanych plikach) nadal występuje. Status PASS-WITH-NOTES zawyżony: kryterium zakresu niespełnione.

## BLOKADY
brak technicznych

## RUNDY
2/5

## NASTĘPNY KROK
Obrona (ten sam ID): pkt 2-3 oraz dalsza konwersja lub decyzja orkiestratora o podziale B2/B3.

## DEPLOY/PUSH: NIE WYKONANO
