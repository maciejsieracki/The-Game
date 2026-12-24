# 23-evaluator-r4 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst bajt w bajt jak przed zmianą (dispatch, bez zmian).
ZMIANY/COMMIT: oceniany commit aed6d5ff9fe00e6dba0a91573f123c89ddba1502 (claude-wip/d5-teksty-ui-b), baza 5c99618085850e45c80cb586928b6dd54aaa44e0. Diff: 35 plików, +4106/−107. Wszystkie ścieżki w allowliście. Brak zmian w gra/, Rust, WERSJE.md, pin-manifest.json, repin-*.json. Nie commitowano.
TESTY:
- git diff --check (baza..HEAD): rc 0
- npm run typecheck: rc 0
- npm run check: rc 0 (verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions plików=12 wyłączeń=946 niezgodnych=0)
- npm run test:i18n: rc 0 (7/7)
- npm run harness:i18n: PASS; wyjątki użyte 83 (stale 83, untranslated 0); brak w en 0; brak w pl 0
- npm run harness:newgame: rc 0; oczekiwane=124, nieoczekiwane=0
- node --test (38 plików *.test.* w src i tools): 281/281, fail 0
- npm run harness:i18n:mutate: 17/17 CZERWONE (M1–M17)
- cargo: nie dotyczy (brak zmian w Rust); nie uruchamiano
Sprawdzenia własne: osiągalność z src/main.ts (skrypt 22-osiagalnosc-r4-skrypt.py, 76 modułów) zgodna z raportem r4; liczby TSV zgodne (572 wiersze: a 488, a-nieosiagalne-harness 4, b 65, c 15; osiągalne 145 = 115 a + 25 b + 5 c). PL: 15 wpisów magazyn.etykiety z rust-port/engine/data/derived/building-cost-params.json zgodnych z wartościami PL kluczy stock-resource-*/tile-resource-* (15/15); PL w sideListHud, armyListHud, diplomacyPanel bez zmian względem bazy.
BLOKADY: K1 nie spełnione (ustalenie 1 i 2); K2 nieprawdziwe jako napisane (ustalenie 3); ustalenia 4 i 6 wymagają decyzji lub poprawki zakresu. Brak blokady technicznej.
RUNDY: 4/5 (po r5 limit: LIMIT-5-EXCEEDED przy kolejnym FAIL)
NASTĘPNY KROK: Operator r5 (ostatnia runda) — poprawki ustaleń 2–5 i 7–8 oraz dokończenie K1 albo jawna decyzja właściciela w sprawie zawężonego K1 (ustalenie 1). Potem Evaluator r5 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [K1, ważne] Inwentaryzacja strony DTO niekompletna. `dyspozycje/.../15-przeglad-dto-r3.tsv`: 222 wiersze, z tego ok. 205 ze statusem „NIE ZBADANA”, „NIE ZMIENIONE” lub „pozycja 24” (operator r4 pkt 3 podaje 191 z 203 pól). Blok C i treść zdarzeń silnika nie zbadane. Oczekiwana poprawka: dokończyć przegląd pól DTO albo zgłosić K1 jako DECISION_REQUIRED z wyraźną akceptacją zawężonego kryterium przez właściciela. Samo „PASS-WITH-NOTES” nie zamyka K1.

2. [K1, ważne] Brakuje wierszy DTO dla 9 z 15 etykiet magazynu. `rust-port/engine/data/derived/building-cost-params.json` (`magazyn.etykiety`): Drewno, Kamień, Glina, Ruda, Ruda żelaza, Ruda cyny, Sól, Koń, Złoto (surowiec) nie mają wierszy w `11-inwentaryzacja-r4.tsv` jako źródło DTO (są tylko wiersze :40–47 dla Cegła, Ceramika, Brąz, Żelazo, Stal, Węgiel). Kod po zmianie obsługuje te etykiety przez `stockResourceText` (`src-tauri/frontend-v2/src/ui/cityPanel/k04-stock.ts:77`), ale inwentaryzacja nie dokumentuje ich jako klasy c. Oczekiwana poprawka: dopisać te wiersze (klasa c, miejsce użycia, sposób tłumaczenia).

3. [K2, ważne] Te same etykiety DTO nadal wyświetlane surowo, po polsku w EN, poza zakresem K2. Nie są przeniesione ani wymienione w inwentaryzacji:
   - `src-tauri/frontend-v2/src/ui/cityPanel/k05a-fundament.ts:134` (`dtoOwn(dto?.stockResourceLabelByKey, key) ?? engRules.stockResourceLabel(key)`) oraz `:148–149`; wywołania: `k05b-chipy.ts:118,174,175`, `k05b-karty.ts:500`, `k05a-fundament.ts:550,563`, `k01b-r.ts:250,251,290,297`, `k06b-jednostki.ts:336`.
   - `src-tauri/frontend-v2/src/ui/empireDetailPanel.ts:62` (`staticCatalog().labels.stockResourceLabels[key] ?? key`); wywołania `:1032`, `:1098`, `:2857`.
   - `src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:197` (`rules.resourceLabels[k] ?? k`); wywołania `:178`, `:307`.
   Ten sam wpis DTO „Brąz” jest „Bronze” w `k04b-stock.ts:101`, a „Brąz” w `k05b-chipy`. Wszystkie te moduły są nieosiągalne z `src/main.ts` (sprawdzone skryptem), więc skutek na żywej aplikacji dziś nie występuje. Oczekiwana poprawka: kierować je przez `stockResourceText` (eksport z `k04-stock.ts`) albo równoważny helper, dopisać wiersze do inwentaryzacji i do harnessu albo jawny wyjątek z uzasadnieniem. Do tego czasu zdanie „K2: spełnione” w `22-operator-r4.md` jest nieprawdziwe.

4. [zakres i PL, ważne] Zmiana typu wykraczająca poza allowlistę. `src-tauri/frontend-v2/src/ui/cityPanel/k04-stock.ts:77–81`: nowy helper `stockResourceText` ustala kolejność: klucz `tile-resource-<slug>`, potem `stock-resource-<slug>`, dopiero na końcu etykieta DTO. Dispatch pozwala w `src/**` wyłącznie na „podmianę literałów na t()/tryT i import”. Logika wyboru źródła tekstu wykracza poza to. Ponadto w trybie PL klucze mają pierwszeństwo przed danymi DTO: obecna zgodność bajtowa (15/15) wynika tylko z tego, że wartości PL kluczy są równe etykietom DTO. Zmiana etykiety w silniku zostanie po cichu zignorowana w PL. Oczekiwana poprawka: klucze `stock-resource-*` (i użycie `tile-resource-*` w tej ścieżce) tylko dla języka innego niż PL, albo wyjątek zakresu zgłoszony właścicielowi jako DECISION_REQUIRED.

5. [spójność EN, nit/ważne] Dwa angielskie terminy dla tego samego stanu i zduplikowane klucze. `src-tauri/frontend-v2/src/ui/sideListHud.css.ts:122–125` używa `slh-*`; `src-tauri/frontend-v2/src/ui/armyListHud.ts:30–33` używa `alhd-*`. „uśpiona” to w EN „sentried” (`locales/en/ui-b4.ftl`, `slh-usniona`) albo „asleep” (`locales/en/ui-panels3.ftl`, `alhd-uspiona`). Trzy klucze `slh-*` (w garnizonie, ufortyfikowana w polu, auto-eksploracja) duplikują `alhd-*` z identycznym PL i EN. Oczekiwana poprawka: użyć `alhd-w-garnizonie`, `alhd-ufortyfikowana-w-polu`, `alhd-uspiona`, `alhd-auto-eksploracja` w `sideListHud.css.ts:122–125` i usunąć `slh-*` z `locales/{pl,en}/ui-b4.ftl` (ok. linie 49–56). Wpływ dziś utajony: `armyStatusBadge` nie ma wywołań produkcyjnych (r4 pkt 2).

6. [GOAL, decyzja właściciela] Wyjątki „stale” obejmują dokładnie to, co temat przeniósł. `tools/dom-harness/i18n-panels.exceptions.json`: 40 nowych wpisów (r2–r4) obejmuje: diplomacy-placeholder (17, w tym „Hunowie”, „Chińczycy”, „Grecy”, „Egipcjanie”), army-status-badges (3), army-list-autoexplore (7, w tym tytuł „Zaznacz Alpha — w auto-eksploracji”), stock-cost-chips (3), city-resource-strip (4), recruit-resource-strip (3), queue-missing-stock-title (2), stock-resource-labels (1). Dla każdego przeniesionego tekstu harness dowodzi poprawnego EN dopiero po ponownym odczycie, nie w chwili przełączenia języka. Operator zgłosił to poprawnie jako pozycję 23, a powód to brak wpięcia odświeżania w `src/main.ts`, czyli poza „podmianą literałów”. Formalnie mieści się w K4/K5, ale to decyzja właściciela: akceptacja pozycji 23 albo rozszerzenie zakresu o wpięcie w `main.ts`.

7. [nit, jakość wyjątków] Powody w `i18n-panels.exceptions.json` dla stock-cost-chips, city-resource-strip, recruit-resource-strip, queue-missing-stock-title (i „Buduj”) zaczynają się od „Rozmiar wpisu:”, co nie opisuje przyczyny (prawdopodobnie błąd wklejenia). Oczekiwana poprawka: poprawić tekst powodu.

8. [nit, inwentaryzacja] `11-inwentaryzacja-r4.tsv` podaje `sideListHud.css.ts:121–123` i `:122` (auto-eksploracja); w kodzie są linie 122–125. Oczekiwana poprawka: poprawić numery linii.

9. [nit, proces] Reguła zbiorcza dla 462 wierszy klasy a bez indywidualnego uzasadnienia nie ma udokumentowanej próby 20 wierszy (operator r4 pkt 6). Moja próba (20 wierszy klasy a, seed 42, porównanie z kodem bazowym): 18 potwierdzonych jako identyfikator, klucz, wzorzec, atrapa lub kod dev-only; 2 (`src/controller/cameraFocusPanels.ts:61,63` — „Gory”, „Morze” jako klucze MINIMAP_TERRAIN) nie prześledziłem do miejsca rysowania (minimapHud.ts:269 używa ich jako klucza koloru). Nie zmienia to werdyktu. Oczekiwana poprawka: udokumentować próbę 20 wierszy w raporcie operatora albo w TSV.

## Ocena kryteriów
- K1: NIE spełnione (ustalenia 1–2).
- K2: NIE spełnione jako napisane (ustalenie 3); dla sześciu przeniesionych tekstów z DTO, tj. klas c w `building-cost-params.json:40–47`, i dla pięciu z `sideListHud`/`armyListHud`/`diplomacyPanel` przeniesienie jest wykonane.
- K3: częściowe (pozycja 24), zgodnie z raportem operatora.
- K4: spełnione jako lista 83 wyjątków (ustalenie 6 to decyzja).
- K5: spełnione (bramki zielone, liczby z klasą i uzasadnieniem), z nitem 7.
- K6: spełnione w literze (4 nowe sceny, mutacje M14–M17 czerwone); zastrzeżenie: ustalenie 6.
- K7: NIE WYKONANO (poza zakresem; zgodnie z dispatchem).

## Decyzje dla właściciela
- Zawężony K1 (ustalenie 1–2): dokończyć przegląd albo zaakceptować zawężenie.
- Pozycja 23 (ustalenie 6): akceptacja 40 nowych wyjątków „stale” albo rozszerzenie zakresu o `main.ts`.
- Helper `stockResourceText` (ustalenie 4): zgoda na wyjątek zakresu albo cofnięcie logiki do podmiany literałów.
