STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
RUNDA: 5/5 (Obrona; baza e24c82c5e0b9e377b8814ebe7d13cc8fad58760f; gałąź claude-wip/d5-odmiana-reszta; zarzuty z 27-evaluator-r5.md)

## ODPOWIEDZI NA ZARZUTY EVALUATORA

1. PRZYJMUJĘ — naprawiono w tej rundzie.
   Dwa klucze premii (poza listą 55, ale z tym samym błędem „+N Handlu” przy N = 1) dostają selektor `$premiaTrasHandloNum` z wariantami [one] Handel / [few] Handlu / [many] Handlu / *[other] Handlu. Wszystkie cztery kategorie są wymagane przez parytet pl (i18n-parity.test.mjs, K2: „brak kategorii liczebnikowej [few]”, przed poprawką czerwone).
   - Pliki: locales/pl/ui-city.ftl:181-186 (kcs-premiatrashandlo-handlu-aktywn), locales/pl/ui-city3.ftl:134-139 (k08d-handel-premiatrashandlo-handlu-aktywn).
   - Parytet zmiennych pl/en (K2/K3 parity): locales/en/ui-city.ftl:181-186 i locales/en/ui-city3.ftl:134-139 mają ten sam selektor; obie gałęzie en to „Trade” (angielski rzeczownik się nie odmienia), tekst en bez zmian.
   - Wywołania: src-tauri/frontend-v2/src/ui/cityPanel/k03-cards.ts:435 i src-tauri/frontend-v2/src/ui/cityPanel/k08d-handel.ts:143 — dopisano `premiaTrasHandloNum: Math.round(premiaTrasHandlowych)`; napis `premiaTrasHandlo: String(Math.round(premiaTrasHandlowych))` bez zmian (ta sama wartość, zgodnie z regułą W1).
   - Dowód wyniku (@fluent/bundle, prawdziwy plik z e24c82c przez git show HEAD:locales/pl/ui-city.ftl, porównanie z nowym plikiem):
     - N = 1: baza „+1 Handlu (2 z budynkiem) — już w brutto powyżej”, po zmianie „+1 Handel (2 z budynkiem) — już w brutto powyżej”.
     - N = 0, 2, 5, 22: „+0 Handlu”, „+2 Handlu”, „+5 Handlu”, „+22 Handlu” — bez zmian.
   - Testy: tools/i18n-plural-odmiana.test.mjs — dwa wiersze w ROWS (pl: 0, 1, 2, 5, 12, 21, 22, 25 wpisane ręcznie; en: 1 i 2), ROWS = 55, `fraction: false` (Math.round daje liczbę całkowitą). Wiersz N = 1 na bazie daje „+1 Handlu”, więc jest czerwony na bazie. tools/i18n-plural-call.test.mjs — SELECTORS = 55 (K2, wyprowadzone z locales/pl).
   - Mutacja K2: `premiaTrasHandloNum: String(Math.round(premiaTrasHandlowych))` w k03-cards.ts:435 → wynik: „premiaTrasHandloNum podany jako napis (String(Math.round(premiaTrasHandlowych)))”, czerwone. Plik przywrócony (grep: jedno wystąpienie `premiaTrasHandloNum: Math.round`).
   - Mechanizm nakładki: tools/i18n-web-divergence.json — dwa nowe wpisy kind "plural" (selectors: premiaTrasHandloNum; webValue = tekst bazy „+{ $premiaTrasHandlo } Handlu (…)”, czyli to, co pokazuje web). Liczniki zaktualizowane z 50 do 52: tools/i18n-plural.test.mjs i tools/dom-harness/plural-variants.test.mjs (ten drugi także dopisany do listy testów).
   - Pozostałość K6 z raportu 26 pkt 2b jest zamknięta, nie zostaje jako jawna.

2. PRZYJMUJĘ — uzupełnienie dowodu w raporcie, bez zmiany kodu.
   - Zrzuty „przed” dla panelu armii i pracy są zrzutami weba (pin 9b019a7d) w scratchpad/odm-op-r3/png/r3e/ui2c/: web-panel-armia@1280x720.png, web-panel-armia@360x640.png, web-panel-praca@1280x720.png, web-panel-praca@360x640.png. Nie są zrzutami z bazy 405177390.
   - Tekst bazy i weba dla edpl-glod-wojska-za-zywnosckarencja jest ten sam: baza locales/pl/ui-empire.ftl:522 („Głód wojska za { $zywnoscKarencjaZ } tur”, git show 405177390), web gra/src/ui/empireDetailPanel.ts:4111 („Głód wojska za ${e.zywnoscKarencjaZaTur} tur”, git show 9b019a7d). W porcie ten klucz jest w locales/pl/ui-empire.ftl:567-.
   - Brak portowej pary 360x640 dla armii (jest tylko port-panel-armia@1280x720.png). Nie uzupełniono — zarzut oznaczony przez Evaluatora jako nie blokujący.

3. DO DECYZJI CZŁOWIEKA — trailer commita e24c82c5e nie jest zarzutem kodu i nie został zmieniony (bez amend i bez przepisywania historii).
   - Konflikt: dispatch (wpis D5) wymaga w nowych commitach „Co-Authored-By: Claude <noreply@anthropic.com>” bez nazwy modelu; instrukcja atrybucji tej sesji wymaga „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”.
   - Commit obrony (ta runda) niesie trailery zgodne z instrukcją atrybucji sesji (z nazwą modelu). To jest decyzja do rozstrzygnięcia przez orkiestratora: jeśli obowiązuje dispatch, do zmiany jest tylko e24c82c5e (jedyny commit z tym trailerem w tej rundzie) i commit obrony.

## ZMIANY/COMMIT

Allowlista (wszystkie pliki w allowliście D4/D5; gra/, Rust, workflow nietknięte):
- locales/pl/ui-city.ftl, locales/pl/ui-city3.ftl, locales/en/ui-city.ftl, locales/en/ui-city3.ftl (selektor premii, zarzut 1).
- src-tauri/frontend-v2/src/ui/cityPanel/k03-cards.ts, src-tauri/frontend-v2/src/ui/cityPanel/k08d-handel.ts (po jednym argumencie w wywołaniu klucza premii).
- src-tauri/frontend-v2/tools/i18n-web-divergence.json (dwa wpisy plural).
- src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs, src-tauri/frontend-v2/tools/i18n-plural-call.test.mjs, src-tauri/frontend-v2/tools/i18n-plural.test.mjs, src-tauri/frontend-v2/tools/dom-harness/plural-variants.test.mjs (liczniki i wiersze K1/K2/K4).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/28-obrona-r5.md (ten raport).
Commit: SHA commita obrony r5 jest w polu commit wyniku i w `git log -1` gałęzi claude-wip/d5-odmiana-reszta. Commit dodany przez `git add` konkretnych plików (bez git add -A).

## TESTY

Przed commitem, w src-tauri/frontend-v2 (npm ci nie było potrzebne, node_modules własne):
- node --test wszystkich 47 plików *.test.mjs (find src tools): tests 370, pass 370, fail 0 (po poprawce liczników w dom-harness/plural-variants.test.mjs; pierwszy przebieg: 369/370, błąd licznika 50 → 52, poprawiony).
- Grupa i18n (plural, plural-odmiana, plural-odmiana-formatery, plural-call, parity, overlay, ticket-number): tests 58, pass 58, fail 0.
- npm run check: RC 0.
- npm run typecheck: RC 0. npm run typecheck:harness: RC 0.
- npm run test:i18n: RC 0.
- npm run harness:i18n (DOM, Chromium): RC 0, WYNIK PASS (klucze w src: 4470; brak w en: 0; brak w pl: 0).
- npm run harness:newgame (Chromium): RC 0; oczekiwane=139, known_bug=6, nieoczekiwane=0, nieaktualne=0 (ten sam wynik co w ocenie Evaluatora).
- git diff --check: RC 0.
- Pomocniczo: tools/dom-harness/run-k03-units.mjs --pin-dir (pin edb8fb56): 7 linii ROZNICA. Wynik na e24c82c5e i na zmianie jest identyczny (diff logów: 0 linii), więc różnice nie są nowe. Zmiana nie dokłada żadnej różnicy w tym harnessie.
- Cargo: nie dotyczy (brak zmian w Rust); CARGO_TARGET_DIR nie powstał, nic do usunięcia.
- NIE POWTÓRZONO: harness:mapa-duza (tekst miasta nie wpływa na mapę), harness:repin-ui2c/3b/3c/3d (liczby z raportu 26 przyjęto jako pomiary operatora, zgodnie z D1/D2 dispatchu).
- K8 (CI na gałęzi): NIE WYKONANO (po pushu przez dział).

Ocena kryteriów po rundzie 5 (wszystkie 55 pozycji listy + 2 klucze premii):
- K1: PASS (tools/i18n-plural-odmiana.test.mjs, ROWS 55, wartości ręczne; premia: N = 0, 1, 2, 5, 12, 21, 22, 25).
- K2: PASS (SELECTORS 55; mutacja z pkt 1 czerwona).
- K3: PASS (1000, 12345, 1.5 dla każdego wiersza, także premii; web to webValue z nowych wpisów).
- K4: PASS (en 1 i 2 dla 55 kluczy; parytet pl/en zielony).
- K5: PASS (kind "plural" w i18n-web-divergence.json, harness:newgame bez nieoczekiwanych).
- K6: PASS — pozostałość z raportu 26 pkt 2b usunięta.
- K7: bez zmian względem oceny Evaluatora (PASS z notą z pkt 2).

## BLOKADY

1. K8 (CI na gałęzi): NIE WYKONANO (po pushu przez dział).
2. Atrybucja commitów (pkt 3 odpowiedzi): DO DECYZJI CZŁOWIEKA (orkiestrator).
3. run-k03-units.mjs ma 7 linii ROZNICA, identycznych na bazie e24c82c5e i na zmianie; nie są wymienione w bramkach dispatchu.

## RUNDY

5/5 (ostatnia dozwolona). Po tej rundzie FAIL oznacza LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Final Control (runda 5) z tym samym ID: weryfikacja commita obrony i testów z tego raportu; decyzja orkiestratora w pkt 3 (atrybucja). Obrona nie integruje i nie pushuje.

## DEPLOY/PUSH

NIE WYKONANO
