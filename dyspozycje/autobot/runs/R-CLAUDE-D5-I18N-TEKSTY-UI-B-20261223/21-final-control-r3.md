# 21-final-control-r3 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL (zawężony zgodnie z dispatchem, bo K1 nie jest zamknięte): W trybie EN na ekranach sprawdzonych w harnessie `harness:i18n` nie ma widocznych polskich tekstów interfejsu poza listą wyjątków „stale” (71); w trybie PL każdy tekst bajt w bajt jak przed zmianą. Niesprawdzone: pozostałe widoki, treść zdarzeń silnika, komunikaty mostu w logach, teksty z Rusta w widoku, 191 pól DTO z bloku A, blok C.

Zakres: commit `b8ffdf4bc6547b517f7bd5b188b1f7efc9d3c2dd`, merge-base z bazą 5c99618 = 5c99618 (zakres bezpośredni). Świeży worktree `/tmp/claude-0/s/978716030049/scratchpad/fc-18N-TEKSTY-UI-B-20261223-r3` (detached, usunięty po raporcie). 31 plików zmienionych, wszystkie w allowliście. Brak zmian w `gra/`, Rust, `WERSJE.md`, `tools/pin-manifest.json`, `tools/repin-*.json`.

ZMIANY/COMMIT: brak zmian przez Final Control. Zmiany tematu: locales pl/en (common, ui-b4, ui-panels3), src-tauri/frontend-v2/src/ui (armyListHud.ts, cityPanel/k04-stock.ts, k04b-queue.ts, k04b-stock.ts, diplomacyPanel.ts, sideListHud.css.ts), tools/dom-harness (i18n-panels-entry.ts, exceptions.json, mutate, i18n-panels.mjs), tools/i18n-visible-text* (lib, scan, allow.json, test), raporty runs/.

TESTY (pomiar na b8ffdf4, worktree świeży, `npm ci` rc 0):
- `git diff --check 5c99618..HEAD` rc 0; `git diff --check` w worktree rc 0
- `npm run typecheck` rc 0
- `npm run check` rc 0 (verify-repin-ui3-copies niezgodnych=0, wyłączeń 287; verify-repin-r4-exclusions niezgodnych=0, wyłączeń 946)
- `npm run test:i18n` rc 0
- `npm run harness:i18n` PASS; wyjątki użyte 71 (stale 71, untranslated 0); klucze en=4725 pl=4621
- `npm run harness:newgame` rc 0; oczekiwane=124, nieoczekiwane=0
- `node --test` (38 plików *.test.mjs/ts w src i tools) 281/281, fail 0
- `npm run harness:i18n:mutate`: 13/13 CZERWONE (M1–M13); M13 pierwszy błąd „−1 Brąz” w EN
- Cargo: nie dotyczy (brak zmian w Rust).
- Skrypt PL: 15/15 kluczy etykiet DTO (`rust-port/engine/data/derived/building-cost-params.json`, `etykiety`) rozwiązuje się w PL do wartości identycznej z DTO.

BLOKADY: K1 niespełnione (191 z 203 pól DTO nie-zbadana, blok C nie zbadany, treść zdarzeń silnika nie zbadana). K6 niespełnione w literze (4 zmienione wywołania bez przypadku harnessu). K7 nie wykonano (push i CI przez dział).

## Tabela kryteriów końca (pomiar na b8ffdf4)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: inwentaryzacja kompletna dla obu źródeł, liczby per klasa | `awk` na `15-przeglad-dto-r3.tsv`, blok A (wiersze 2–205): 203 pola = 11 a + 1 b + 191 nie-zbadana. Blok C (3 wiersze) nie-zbadane. `11-inwentaryzacja-r3.tsv`: 572 wiersze, a 488, a-nieosiagalne-harness 4, b 65, c 15 | niespełnione |
| K2: klasa c przeniesiona do Fluent (PL jak dotąd, EN dodane), wpisy c usunięte z allow.json, reszta z powodem a/b | 9 literałów c w src (diplomacyPanel.ts:207–210, sideListHud.css.ts:121–123, armyListHud.ts:33): cytowany literał nieobecny (grep w cudzysłowie: brak; armyListHud.ts:33 używa `t('alhd-auto-eksploracja')`). 6 wierszy DTO (building-cost-params.json:40–47): 15/15 kluczy PL = DTO. Chińczycy i Grecy usunięte z allow.json (diff) | spełnione |
| K3: teksty silnika tłumaczone po stronie UI tam, gdzie jest klucz; DTO i wartości-klucze bez zmian | Etykiety surowców: tłumaczone w UI (`stockResourceText`). building-cost-params.json poza diffem. Treść zdarzeń (sidePanelEventTabs.ts:61–63) i 191 pól: nie zbadane | niespełnione (częściowo; pozycja 24) |
| K4: „stale” jako osobna pozycja 23 z listą, bez naprawy | stale: 43 w 5c99618, 71 w HEAD. 71 = 43 + 28 (scena diplomacy-placeholder 17, army-list-autoexplore 7, army-status-badges 3, stock-resource-labels 1; liczone z `i18n-panels.exceptions.json` po scenach). Lista w 18-operator-r3 pkt 3 i 20-obrona-r3 | spełnione jako lista (dispatch podaje 43, aktualnie 71) |
| K5: bramki zielone; każde podniesienie liczników z klasą i uzasadnieniem | Wszystkie bramki z tabeli TESTY zielone. allow.json: 237 → 241 wpisów netto (+stal ×2, +Standardowy, +casus belli, +pokoj zawarty, +wypowiada wojn; −Chińczycy, −Grecy); każdy nowy wpis ma wiersz klasy a w inwentaryzacji. Stale +28 opisane w pozycji 23 | spełnione z zastrzeżeniem (sumy netto nie podano w raporcie) |
| K6: przypadek harnessu dla każdego ekranu z przeniesionym tekstem; EN bez PL; PL bez zmian; mutacja czerwona | Sceny: diplomacy-placeholder, army-status-badges, army-list-autoexplore, stock-resource-labels; M1–M13 czerwone. Bez przypadku: k04-stock.ts:108–111 (buildingStockCostChipsHtml), k04b-stock.ts:38 i :101 (strip surowców), k04b-queue.ts:131 (komunikat „brakuje w magazynie”); scena stock pokrywa tylko formatResourceUpkeepSummary (k04-stock.ts:94) | niespełnione w literze (4 zmienione wywołania bez przypadku) |
| K7: przebieg CI na gałęzi | Nie wykonywano; push i CI wyłącznie przez dział | nie mierzalne w tej rundzie (wymienione osobno) |
| Reguła przeciw samooszukiwaniu: b z miejscem rysowania plik:linia | `awk` na inwentaryzacji: 65/65 wierszy b zawiera plik:linia miejsca rysowania | spełnione |
| Reguła: EN bez PL tylko na ekranach sprawdzonych; lista ekranów niesprawdzonych | Lista w 20-obrona-r3 pkt 3 (zawężony GOAL) | spełnione, z zastrzeżeniem z pozycji 2 |
| Dopisek r2 pkt 3: sprawdzić, czy nazwy cywilizacji mają już klucze | `grep` locales: przed zmianą brak kluczy dpl-hunowie/chinczycy/grecy/egipcjanie | spełnione |
| Dopisek r2 pkt 4: bramka łapie kandydatów bez polskich znaków | `i18n-visible-text-scan.mjs:49` (powód `bez-znakow`); nowy test „plain Polish names without diacritics…”; node --test 281/281 | spełnione |
| Granice: bez gra/, Rust, WERSJE.md, pin/repin | `git diff --name-only 5c99618..HEAD`: 31 plików, wszystkie w allowliście | spełnione |
| Dopisek r2: klasa c > ok. 80 → pełne ekrany | c = 15 | nie dotyczy |

## Odpowiedzi na zarzuty

1. NAPRAW. Białe znaki usunięte z `15-przeglad-dto-r3.tsv` (wiersze 2, 206, 220 to nagłówki bloków A/B/C). `git diff --check` rc 0 w obu zakresach. Korekta tabeli testów dopisana w 18-operator-r3 („Korekty po obronie r3”).
2. NAPRAW. `stock-resource-*` dodane w `locales/pl/common.ftl:43–48` (PL = DTO) i `locales/en/common.ftl:41–46`. Scena `stock-resource-labels` rozszerzona (plExpect/enExpect), M13 czerwona (pierwszy błąd „−1 Brąz” w EN). Zakres przypadków dla innych wywołań stock: patrz pozycja 1 poniżej (K6).
3. DO DECYZJI CZŁOWIEKA. Częściowo naprawione: 52 wiersze poprawione, wiersz 2498 dopisany, stal dopisany. Nie naprawione: 191 z 203 pól DTO (blok A), blok C, treść zdarzeń. Zawężenie GOAL wprost do listy ekranów z listą niesprawdzonych spełnia warunek dispatchu, więc K1 pozostaje otwarte, a GOAL jest zawężony. Czy zawężony zakres jest akceptowalny dla integracji, albo czy wymagany jest pełny przegląd 191 pól, rozstrzyga człowiek.
4. NAPRAW. Zweryfikowano: dokładnie 52 wiersze z frazą „valueLabel / i18nValues KEYS” w 08713fff3 (wszystkie b). Obecnie 26 zostaje b z plik:linia (np. diplomacyPanel.ts:136, buildingAdapter.ts:90, k01a-fundament.ts:726, techTreeView.ts:1075), 24 a i 2 a-nieosiagalne-harness. Spot-check: EPOCH_ORDER (techTreeView.ts:115) bez odwołań poza definicją; PULA_LBL (k06b-jednostki.ts:27) używana tylko w komentarzu i w `t('k06b-jednostki-ulepszenia-pula')`.
5. NAPRAW. Zweryfikowano: newGameFlow.ts 838, 856, 1286, 2249, 2251, 2498 to klasa a. Rysowanie: `settingOptionText('map_size', p.mapSize)` (newGameFlow.ts:2351), klucz EN `data-setting-map_size-opt-standardowy = Standard` (locales/en/data.ftl:19). Obie inwentaryzacje ujednolicone.
6. NAPRAW. Zweryfikowano: `appendBuildActionButtonsK04b` (k04b-queue.ts:97) nie ma wywołań w src. `setK06bDeps(` wołane tylko w cityPanelWiring.ts:193 i k08cWiring.ts:154 (oraz w harnessie). `cityPanelWiring` nie jest importowany przez żaden moduł src (grep importów). Korekta uzasadnienia w 18/20 i w wierszach k05b-karty.ts:203/:620, k06b-kolejki.ts:439/:447. Zastrzeżenie: patrz pozycja 2 poniżej (sformułowanie „produkcyjny”).
7. NAPRAW (nit). Zweryfikowano: `armyStatusBadge` (sideListHud.css.ts:116) nie ma wywołań w src poza harnessem. Produkcyjna plakietka to ARMY_STATUS_BADGE (armyListHud.ts:29–33). Uzasadnienia wierszy 121–123 i 122 poprawione.

## Ustalenia

1. [important, K6, defenseNeeded] Brak przypadku harnessu dla zmienionych wywołań stock: k04-stock.ts:108–111 (buildingStockCostChipsHtml), k04b-stock.ts:38 (appendCityResourceStockStripK04b, `chip.title`), k04b-stock.ts:101 (appendRecruitMilitaryResourceStripK04b), k04b-queue.ts:131 (komunikat „brakuje w magazynie”). Te wywołania zmieniły wynik EN (stockResourceText zamiast `stockLabels[k] ?? k`), a scena `stock-resource-labels` (tools/dom-harness/i18n-panels-entry.ts:341–360) pokrywa tylko formatResourceUpkeepSummary. Poprawka: dodać przypadki EN/PL i mutację dla buildingStockCostChipsHtml oraz co najmniej jednego stripa, albo jawnie wpisać te ekrany do listy niesprawdzonych w GOAL i w pozycji 23/24.
2. [important, dokumentacja, defenseNeeded] Osiągalność z wejścia aplikacji. Statyczny graf importów od `index.html` → `src/main.ts` (skrypt na importach statycznych i `import()`) daje 76 modułów. Żaden moduł `src/ui/cityPanel/*`, `src/controller/cityPanelWiring.ts`, `k08cWiring.ts`, `cityUxFrame.ts` nie jest w tym grafie. Odpowiedzi 2 i 6 oraz 18/20 nazywają ścieżki k04/k05/k06 „osiągalnymi” i „produkcyjnymi”. Są to ścieżki kodu, nie ścieżki aplikacji. Poprawka: w inwentaryzacji lub raporcie dopisać, które moduły są osiągalne z `src/main.ts`; sprostować „produkcyjny” i „osiągalny”; GOAL pozostaje ograniczony do scen harnessu. Zastrzeżenie: analiza statyczna, bez uruchomienia bundle.
3. [decyzja, DO DECYZJI CZŁOWIEKA] Zakres K1: zaakceptować zawężony GOAL (20-obrona-r3, linia 35) albo nakazać pełny przegląd 191 pól bloku A, bloku C i treści zdarzeń (sidePanelEventTabs.ts:61–63). Nie jest to poprawka kodu.
4. [nit] Klasa `a-nieosiagalne-harness` (4 wiersze: k05b-karty.ts:203, :620; k06b-kolejki.ts:439, :447) wykracza poza schemat a/b/c z dispatchu. Opisać w legendzie albo sprowadzić do a z adnotacją.
5. [nit, K5] Podniesienia liczników od bazy: allow.json 237 → 241 netto i stale 43 → 71. Oba są opisane w 14-operator-r2 i 18-operator-r3 oraz w wierszach inwentaryzacji. W 20-obrona-r3 zdanie „bez podnoszenia” dotyczy tylko r4. Dopisać w raporcie sumę od bazy.
6. [nit] Uzasadnienia klasy a są często generyczne („identyfikator/wartość/klucz (kontekst: …)”). Dotyczy to też wzorców DIPLO_PHRASE_RE (sidePanelEventTabs.ts:61–63): są to wzorce dopasowujące treść zdarzeń silnika, nie identyfikatory. Doprecyzować uzasadnienie i odnieść je do pozycji 24.
7. [nit] Dispatch K4 podaje 43 wyjątki „stale”; bieżąca liczba to 71 (+28 opisanych). Zapisać to w pozycji 23 wprost.

## Werdykt

PASS-WITH-NOTES, defenseNeeded=true. Kod zmian K2 i K5 jest poprawny i zmierzony: bramki zielone, mutacje czerwone, PL bajt w bajt dla wszystkich kluczy DTO. Do zamknięcia w kolejnej rundzie (Obrona r4): pozycja 1 (K6) i pozycja 2 (sformułowania osiągalności). Pozycja 3 wymaga decyzji człowieka przed integracją. K1 pozostaje otwarte. Nie zamykać K1 bez zaakceptowania zawężenia.

RUNDY: 3/5 (Final Control r3).
NASTĘPNY KROK: Obrona r4 (przypadki harnessu dla k04-stock/k04b-stock/k04b-queue i korekta osiągalności); potem Evaluator r4; decyzja człowieka o zawężonym GOAL (K1). Integracja dopiero po tym.
DEPLOY/PUSH: NIE WYKONANO.
