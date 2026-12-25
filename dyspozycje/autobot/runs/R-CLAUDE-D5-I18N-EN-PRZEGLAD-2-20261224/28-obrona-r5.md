# 28-obrona-r5 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
OCENIANY COMMIT: 73285dfb5d7d9861a68de2bab8c322ed71ea46ff (Evaluator r5: PASS-WITH-NOTES, 9 ustaleń)
BAZA: 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba
POPRAWKI: 8eb8ac04c (parent 73285dfb5). Ten raport jest w commicie następnym; jego pełny SHA jest w polu `commit` wyniku.

## ZMIANY/COMMIT

- Commit poprawek 8eb8ac04c. Allowlista zachowana: locales/en/** (5 plików, 8 linii w 8 kluczach), tsv w runs/ (8 wierszy), raporty w runs/ (7 nieśledzonych plików dołączonych).
- Zmienione klucze (przed → po):

| klucz | plik:linia | przed | po |
|---|---|---|---|
| eohd-kultury | locales/en/ui-misc3.ftl:22 | culture | Culture pts |
| dtbt-miasto-do-oddania | locales/en/ui-diplomacy.ftl:255 | City to give away | City to hand over |
| dtbt-miasto-do-oddania-wycena | locales/en/ui-diplomacy.ftl:259 | City to give away (PW valuation; only in peace) | City to hand over (PW valuation; only in peace) |
| dtbt-wszystkie-miasta-do-oddania | locales/en/ui-diplomacy.ftl:258 | all cities available to give away are already in the proposal — | all cities available to hand over are already in the proposal — |
| dtbt-brak-miast-do-oddania | locales/en/ui-diplomacy.ftl:247 | no cities to give away (the capital and the last city are excluded) — | no cities to hand over (the capital and the last city are excluded) — |
| k04c-porzadek-zamoznosc-w-poziom-bonus | locales/en/ui-city.ftl:379 | Wealth W (level) → contentment bonus from the citizens' riches. | Wealth W (level) → Happiness bonus from the citizens' riches. |
| k08e-karty-b-zamoznosc-w-poziom-bonus | locales/en/ui-city3.ftl:476 | Wealth W (level) → contentment bonus from the citizens' riches. | Wealth W (level) → Happiness bonus from the citizens' riches. |
| edpl-szczescie-zadowolenie | locales/en/ui-empire.ftl:292 | Happiness · contentment | Happiness |

- Brak zmian w locales/pl, src-tauri/frontend-v2/src, gra/, Rust, workflow, WERSJE.md, .github.
- Ten raport: runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/28-obrona-r5.md (commit dokumentacyjny, ostatni na gałęzi claude-wip/d5-en-przeglad-2).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — naprawione. `locales/en/ui-misc3.ftl:22` jest teraz `eohd-kultury = Culture pts` (było `culture`). Renderowanie `src-tauri/frontend-v2/src/ui/empireOverlayHud.ts:82` daje „Empire: 12 Culture pts · +3/t · 4 cities”. Parzystość z `locales/en/ui-hud.ftl:73` (`hd-duza-liczba-stock-pkt-2 = Large number: { $stock } Culture pts`). Wiersz tsv: ocena „błąd odmiany”, EN_po „Culture pts”.

2. PRZYJMUJĘ — naprawione w czterech kluczach (cztery linie). `grep -rni "give away" locales/en` daje 0 trafień (przed poprawką: 4). Zmienione: `ui-diplomacy.ftl:255` (dtbt-miasto-do-oddania), `:259` (dtbt-miasto-do-oddania-wycena), `:258` (dtbt-wszystkie-miasta-do-oddania), `:247` (dtbt-brak-miast-do-oddania). Dwie ostatnie pozycje nie były na liście Ewaluatora; wykryłem je przy sprawdzeniu, czy fraza nie zostaje w innym miejscu. Ten sam sens (miasto przekazywane w traktacie) jak w `src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:1652, :1731, :1779`.

3. PRZYJMUJĘ — zarzut trafny, NIE naprawiony w tej rundzie. Złożenie „Era Bronze” jest w `src-tauri/frontend-v2/src/ui/techTreeView.ts:615–616` (`${i18nT('ttvw-epoka')} ${... i18nT('ttvw-brazu') ...}`), czyli poza allowlistą tego tematu. Zmiana samych `locales/en` nie daje jednej formy: `ttvw-brazu = Bronze Age` dałoby „Era Bronze Age”, a `ttvw-epoka = Era` zostaje sprzeczne z „Bronze Age” w `newgame.ftl:31,33` i `ui-cards.ftl:106`. Wymaga osobnego tematu z decyzją o formie epoki i zmianą techTreeView.ts. Klucze ttvw-epoka/ttvw-kamienia/ttvw-brazu/ttvw-zelaza bez zmian.

4. PRZYJMUJĘ — naprawione. `ui-city.ftl:379` (k04c-porzadek-zamoznosc-w-poziom-bonus) i `ui-city3.ftl:476` (k08e-karty-b-zamoznosc-w-poziom-bonus) mają „Happiness bonus”. Znalezisko własne Obrony: `ui-empire.ftl:292` (edpl-szczescie-zadowolenie) miało „Happiness · contentment” jako nagłówek, teraz „Happiness” (słowniczek: Szczęście / Zadowolenie = Happiness). `grep -rni contentment locales/en` daje 0 trafień. Korekta wiersza słowniczka: 24-obrona-r4 §2 „contentment 0 zmian” było błędne. W r5 zmieniono 3 linie; wpis należy czytać jako „contentment: usunięte w r5 z 3 linii”. Stary raport r4 nie jest edytowany wstecz; korekta jest tutaj i w tsv.

5. Część pierwsza PRZYJMUJĘ, część druga ODRZUCAM w zakresie faktu.
   - ng-sum-easy: PRZYJMUJĘ. Web rozstrzyga: `gra/data/ui-params.json:88` ma „Łatwy” (pin 07d2fbd72 i 9b019a7d8). Klasyfikacja „DO DECYZJI CZŁOWIEKA” w r4 była błędna. Naprawa `locales/pl/newgame.ftl:213` jest poza allowlistą PL (tylko P3): osobny temat, nie wykonane tutaj.
   - ng-city-limit-hint: ODRZUCAM stwierdzenie, że web nie ma fragmentu EN. `git show 07d2fbd72:gra/src/ui/newGameFlow.ts` linia 1808 zawiera ten sam tekst z „ / EN: base limit for founded cities — actual limit per era = base + (era−1)×5. Captured cities do not use the limit.”. Port zgadza się z webem, a leak „/ EN:” jest defektem wspólnym web i PL. Web więc rozstrzyga klucz (port = web), a nie jest to pytanie do właściciela. Usunięcie leaka z PL i web to osobny temat (PL poza allowlistą P3). Klasyfikacja r4 „DO DECYZJI CZŁOWIEKA” dla tego klucza również jest korygowana na „osobny temat”.

6. PRZYJMUJĘ — zarzut trafny i pre-existing (potwierdzone w bazie 772bb221): `src-tauri/frontend-v2/src/ui/empireOverlayHud.ts:98` (`c.borderRadius + ' hex</td>'`) oraz `src-tauri/frontend-v2/src/ui/cityPanel/k05b-jednostki.ts:130, :131, :134` (`n => \`${n} hex\``). NIE naprawione w tym temacie: te pliki nie są w allowlist tematu (jedyne ui-pliki P3 to empireDetailPanel.ts i visibleMapSvg.ts). Osobny temat. Uzupełnienie §BLOKADY w 24-obrona-r4: dopisać empireOverlayHud.ts:98 (zgodnie z ustaleniem 6).

7. PRZYJMUJĘ jako udokumentowany wyjątek zgodny z kodem. Dowód: `src-tauri/frontend-v2/src/ui/cityAttackChoice.ts:183` ma `t('cac-garrison-count') + String(city.garnizon) + t('cac-garrison-units')`, czyli liczba jest sklejana poza kluczem, a `tools/i18n-nazwy-z-kodu.exceptions.json` ma wpis `en:cac-garrison-units` z uzasadnieniem. Nie zmieniano: poprawna odmiana wymaga zmiany kodu poza allowlistą. Osobny temat, jeśli właściciel chce „1 unit / 2 units”.

8. PRZYJMUJĘ — naprawione. Raporty 13, 15, 17, 19, 23, 26 i 27 dołączone do commita 8eb8ac04c (były nieśledzone). `git status` przed tym raportem: czysto.

9. PRZYJMUJĘ — naprawione. Tabela liczb na plik poniżej (z tsv po poprawkach: 5060 wierszy, 0 zdublowanych kluczy, 0 wierszy o złej szerokości).

## P1 — liczby na plik i ocena (tsv po poprawkach r5)

| plik | wierszy | dobrze | zły termin | sztywne, ale poprawne | błąd sensu | błąd terminu | błąd odmiany | DO DECYZJI CZŁOWIEKA | OTWARTE |
|---|---|---|---|---|---|---|---|---|---|
| ui-city.ftl | 654 | 644 | 1 | 9 | 0 | 0 | 0 | 0 | 0 |
| ui-city3.ftl | 576 | 567 | 2 | 7 | 0 | 0 | 0 | 0 | 0 |
| ui-city2.ftl | 564 | 555 | 2 | 4 | 1 | 0 | 2 | 0 | 0 |
| ui-empire.ftl | 524 | 519 | 2 | 1 | 2 | 0 | 0 | 0 | 0 |
| ui-diplomacy.ftl | 462 | 456 | 0 | 2 | 4 | 0 | 0 | 0 | 0 |
| data.ftl | 362 | 351 | 5 | 1 | 0 | 0 | 0 | 5 | 0 |
| ui-cards2.ftl | 315 | 310 | 3 | 2 | 0 | 0 | 0 | 0 | 0 |
| ui-panels.ftl | 242 | 240 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| ui-panels2.ftl | 233 | 221 | 10 | 2 | 0 | 0 | 0 | 0 | 0 |
| newgame.ftl | 186 | 173 | 10 | 1 | 0 | 0 | 0 | 0 | 2 |
| ui-cards.ftl | 168 | 157 | 9 | 0 | 1 | 0 | 0 | 0 | 1 |
| ui-hud.ftl | 168 | 167 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| session.ftl | 106 | 104 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| ui-misc3.ftl | 88 | 84 | 0 | 2 | 1 | 0 | 1 | 0 | 0 |
| ui-notices.ftl | 73 | 72 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| common.ftl | 69 | 68 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| ui-panels3.ftl | 66 | 64 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| ui-b4.ftl | 50 | 50 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ui-values.ftl | 41 | 40 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| ui-city-panel.ftl | 28 | 28 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| battle-end.ftl | 27 | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ui-errors.ftl | 22 | 22 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| battle-panels.ftl | 21 | 19 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| city-attack.ftl | 9 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| menu.ftl | 3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ui-shared.ftl | 3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **razem** | **5060** | **4953** | **48** | **37** | **9** | **2** | **3** | **5** | **3** |

Porównanie z ocenami Evaluatora r5: dobrze 4961 → 4953; zły termin 45 → 48; błąd sensu 5 → 9; błąd odmiany 2 → 3. Suma nadal 5060. Kolumna OTWARTE to: newgame.ftl 2 (ng-sum-easy, PL poza P3) i ui-cards.ftl 1 (defekt weba, poza P3), razem 3.

## P5 — korekty słowniczka (delta do 24-obrona-r4 §2)

- Kultura: „Culture pts” (eohd-kultury, zmieniono w r5; parzyście z hd-duza-liczba-stock-pkt-2).
- Szczęście / Zadowolenie: „Happiness” jedyna forma. „contentment” usunięte z 3 linii w r5 (k04c, k08e, edpl-szczescie-zadowolenie). Wpis r4 „0 zmian” był błędny.
- Miasto do oddania (przekazanie w traktacie): „City to hand over”, a nie „give away”. Zmieniono 4 linie w r5 (dtbt-miasto-do-oddania, -wycena, dtbt-wszystkie-miasta-do-oddania, dtbt-brak-miast-do-oddania).

## TESTY (uruchomione w worktree tematu na commicie końcowym kodu, przed tym raportem)

- `git diff --check 73285dfb5 HEAD`: RC 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba`: 0 trafień, 0 ostrzeżeń, 35 linii w 9 plikach, allowed 3, RC 0.
- `npm run test:i18n` (frontend-v2): 7/7 pass, RC 0.
- `npm run harness:i18n`: WYNIK PASS, RC 0.
- `npm run harness:i18n:mutate`: RC 0 (oczekiwane czerwone mutacje).
- `npm run harness:newgame`: RC 0 (repin-ui2f-baza nieoczekiwane=0).
- `npm run typecheck`, `typecheck:harness`, `check`: RC 0.
- `node --test` po 80 plikach `*.test.mjs`: tests 735, pass 734, fail 0, skipped 1, RC 0.
- Repin z WEB (`git archive 9b019a7d8 gra/src gra/data` do katalogu poza repo): ui2c 752 wektory, różnic 0; ui3b 173 sceny, różnic 0; ui3c 696 przypadków, różnic 0; ui3d 10×2 sceny, różnic 0. RC 0 każdy.
- `cargo +1.100.1 test --locked` w rust-port/i18n (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0): 6 passed, 0 failed, RC 0. Katalog .target usunięty.
- Aplikacja natywna Tauri nie była uruchamiana.

## BLOKADY

- Zarzuty 3, 6, 7 i ng-city-limit-hint / ng-sum-easy: poza allowlistą tego tematu. Wymagają osobnych tematów (techTreeView.ts; empireOverlayHud.ts, k05b-jednostki.ts; cityAttackChoice.ts; locales/pl + web).
- Trailery commita: dispatch wskazuje `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto wariantu z atrybucji systemowej `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz tego samego `Claude-Session`, tak jak w 73285dfb5. Decyzja orkiestratora, czy przepisać.
- Zakres „przeoczonych błędów” (100 próbkowanych w Evaluatorze, 2 przeoczone) nie został ponownie wylosowany przez Obronę; to zadanie Evaluatora.

## RUNDY

5/5 (limit). Poprawki wykonano w rundzie 5 zgodnie z dispatchem. Evaluator r5 napisał, że poprawka ustaleń 1–2 to runda 6 (LIMIT-5-EXCEEDED). Czy to przekracza limit, rozstrzyga orkiestrator lub właściciel, nie Obrona. Ostatni werdykt: Evaluator r5 PASS-WITH-NOTES.

## NASTĘPNY KROK

Evaluator na commicie końcowym (sprawdzić nowe linie locales/en, tsv i zarzuty 1, 2, 4), potem Final Control. Orkiestrator: decyzja o limicie rund oraz osobne tematy dla zarzutów 3, 5 (ng-city-limit-hint, ng-sum-easy), 6 i 7.

DEPLOY/PUSH: NIE WYKONANO
