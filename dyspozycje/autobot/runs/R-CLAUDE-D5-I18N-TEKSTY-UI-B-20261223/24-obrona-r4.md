# 24-obrona-r4 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na ekranach sprawdzonych w harnessie `harness:i18n` nie ma widocznych polskich tekstów interfejsu poza listą wyjątków „stale” (83, pozycja 23); w trybie PL każdy tekst bajt w bajt jak przed zmianą (dispatch, bez zmian).
ZMIANY/COMMIT: baza rundy aed6d5ff9 (claude-wip/d5-teksty-ui-b); commit obrony r4: pole `commit` wyniku (ten raport jest w tym commicie, więc nie podaje własnego SHA). Allowlista: `src-tauri/frontend-v2/src/**` (podmiana literałów i przekierowanie wywołań przez helper), `locales/{pl,en}/ui-b4.ftl`, `tools/dom-harness/**`, `tools/repin-*.json`, `tools/pin-manifest.json` (bez zmian), raporty w runs/<ID>/. Bez gra/, Rust, WERSJE.md, allow.json.
Zmienione pliki:
- `src/ui/cityPanel/k04-stock.ts:80–86` — `stockResourceText`: w PL zwraca etykietę z DTO (`getLanguage() === 'pl'`, jak w bazie); klucze `tile-`/`stock-resource-*` tylko dla innych języków (zarzut 4).
- `src/ui/cityPanel/k04-stock.test.mjs` (nowy) — 2 testy PL/EN dla helpera.
- `src/ui/cityPanel/k05a-fundament.ts:135` — `stockResourceLabel` przez `stockResourceText` (zarzut 3).
- `src/ui/empireDetailPanel.ts:62` (+import) i `src/ui/entityCards/buildingAdapter.ts:198` (+import) — przez `stockResourceText` (zarzut 3).
- `src/ui/sideListHud.css.ts:122–125` — klucze `alhd-*` zamiast `slh-*` (zarzut 5).
- `locales/{pl,en}/ui-b4.ftl` — usunięty blok `slh-*` (komentarz + 4 klucze; −5 linii na plik) (zarzut 5).
- `tools/dom-harness/mutate-i18n-panels.mjs` — M9 na `tx('alhd-uspiona')`; M10 i M11 przepisane na nowe linie helpera (zarzut 4).
- `tools/dom-harness/i18n-panels.exceptions.json` — 12 powodów „Rozmiar wpisu:” zastąpionych opisem przyczyny (zarzut 7).
- `tools/repin-r4-exclusions.json` — `empireDetailPanel.ts` 146→147 wyłączeń (importy 26→27; linia katalogu zamieniona), `buildingAdapter.ts` 82→83 (importy 17→18); sha/bajty portu zaktualizowane (zarzut 3, sekcja podniesienia licznika z uzasadnieniem: +2 linie importu `stockResourceText`).
- `tools/repin-ui3-manifest.json` — `portDomUI3C` / `empireDetailPanel.ts`: sha256 `dece8d89…e6a300`, bajty 278200 (sha portu po odwróceniu nakładki).
- `tools/verify-repin-r4-exclusions.test.mjs` — asercja liczby wyłączeń 946→948 (+2 importy, jw.).
- `dyspozycje/.../11-inwentaryzacja-r4.tsv` — 584 wiersze danych (a 488, b 65, a-nieosiagalne-harness 4, c 27; było c 15): wiersze 574–582 (9 etykiet magazynu z DTO), 583–585 (3 miejsca wywołań etykiety z DTO), wiersze sideListHud 505–507 i 563 (linie 122–125), wiersze k04-stock 566–571 i 15 zaktualizowane do nowych linii, wiersz 51 (visibleMapSvg) — uzasadnienie.
- `dyspozycje/.../24-proba-klasa-a-r4.tsv` (nowy) — próba 20 wierszy klasy a + rozstrzygnięcie dwóch wierszy z zarzutu 9.

TESTY (worktree, stan końcowy; wszystkie wyniki na tym samym drzewie):
- `git diff --check`: rc 0.
- `npm run typecheck`: rc 0.
- `npm run check`: rc 0 (verify-pin-copies niezgodnych=0; verify-repin-ui2 niezgodnych=0; verify-repin-ui3 niezgodnych=0; verify-repin-r4-exclusions wyłączeń=948, niezgodnych=0).
- `npm run test:i18n`: 7/7.
- `node --test` na 39 plikach `*.test.*` w src i tools: 283/283 (281 z bazy r4 + 2 nowe w k04-stock.test.mjs; asercja 946→948 w verify-repin-r4-exclusions.test.mjs).
- `npm run harness:i18n`: PASS; wyjątki użyte 83 (stale 83, untranslated 0); klucze en=4721 pl=4617.
- `npm run harness:newgame`: rc 0; oczekiwane=124, nieoczekiwane=0.
- `npm run harness:i18n:mutate`: 17/17 czerwone (M1–M17).
- Mutacja gałęzi PL w `k04-stock.ts` (klucze przed DTO): `k04-stock.test.mjs` czerwony (1 fail); plik przywrócony, `cmp` identyczny.
- cargo: nie dotyczy (brak zmian w Rust); brak katalogu `.target` do usunięcia.
- K7 (CI na gałęzi): NIE WYKONANO (push tylko przez dział).

ODPOWIEDZI NA ZARZUTY (numer odpowiedzi = numer zarzutu):

1. DO DECYZJI CZŁOWIEKA — fakty potwierdzone: w `15-przeglad-dto-r3.tsv` 191 z 203 pól bloku A ma status „NIE ZBADANA” (100 + 83 + 8 wierszy statusu w r3), a blok C i treść zdarzeń nie są zbadane. Nie zamykam K1 w tej rundzie: dokończenie przeglądu wymaga pracy wykraczającej poza ten krok. Wybór należy do właściciela: (a) akceptacja zawężonego K1 (zakres jak w 22-operator-r4 pkt 3) albo (b) polecenie pełnego przeglądu.

2. PRZYJMUJĘ — dopisano 9 wierszy klasy c dla `magazyn.etykiety` w `rust-port/engine/data/derived/building-cost-params.json`: linie 34 (Drewno), 35 (Kamień), 36 (Glina), 37 (Ruda), 38 (Ruda żelaza), 39 (Ruda cyny), 45 (Sól), 46 (Złoto (surowiec)), 48 (Koń); wiersze 574–582 inwentaryzacji. Każda etykieta ma klucz EN: `tile-resource-*` w `locales/en/common.ftl:31–39` albo `stock-resource-zloto` (:40). Miejsce użycia: `stockResourceText` (`k04-stock.ts:80–86`).

3. PRZYJMUJĘ — trzy miejsca przekierowane przez `stockResourceText`: `k05a-fundament.ts:135` (regul `stockResourceLabel`; przez `cityPanelK05a.ts` i `cityPanelK06bDelegates.ts` obejmuje k05b-chipy, k05b-karty, k01b-r, k06b-jednostki, k08cWiring), `empireDetailPanel.ts:62` (wywołania :1033, :1099, :2858), `buildingAdapter.ts:198` (wywołania :178, :307). Wiersze klasy c: 583–585. Zastrzeżenie: wszystkie trzy moduły są nieosiągalne z `src/main.ts` (22-osiagalnosc-r4.tsv), więc nie mają sceny harnessu; pokrycie to test jednostkowy helpera (PL/EN) i typecheck. Zdanie K2 w 22-operator-r4 było nieprawdziwe i je przyjmuję.

4. PRZYJMUJĘ — `k04-stock.ts:80–86`: `if (getLanguage() === 'pl') return stockLabels[key] ?? key;` przed kluczami Fluent. PL zwraca etykietę z DTO, jak w bazie, więc zmiana etykiety w silniku nie jest przesłaniana. Dowód: `k04-stock.test.mjs` „PL: etykieta z DTO bez zmian…” przechodzi; mutant z wyłączoną gałęzią PL daje czerwony test; M10/M11 w harnessie przepisane na nowe linie, 17/17 czerwone. Zmiana logiki helpera przyjęta jako część naprawy (wariant zalecany w zarzucie), zgłaszam do oceny Final Control.

5. PRZYJMUJĘ — `sideListHud.css.ts:122–125` używa `alhd-w-garnizonie`, `alhd-ufortyfikowana-w-polu`, `alhd-uspiona`, `alhd-auto-eksploracja`. Blok `slh-*` usunięty z `locales/pl/ui-b4.ftl` i `locales/en/ui-b4.ftl` (git diff: −5 linii na plik). EN „uśpiona” = „asleep”, zgodnie z armyListHud. Mutacja M9 na `tx('alhd-uspiona')`. Sha pinu `sideListHud` nie zmieniło się (usunięty przeze mnie komentarz, który zmieniał bajty), `verify-pin-copies` niezgodnych=0.

6. DO DECYZJI CZŁOWIEKA — to kwestia zakresu wyjątków, nie błąd kodu: 83 wyjątki „stale” (43 z bazy, 28 z r2–r3, 12 z r4), untranslated 0, `harness:i18n` PASS. Pozycja 23 wymaga akceptacji właściciela albo rozszerzenia zakresu o wpięcie odświeżania w `main.ts`. Nie zmieniam listy wyjątków.

7. PRZYJMUJĘ — 12 powodów w `i18n-panels.exceptions.json` (stock-cost-chips, city-resource-strip, recruit-resource-strip, queue-missing-stock-title) zmieniono z „Rozmiar wpisu: scena bez wpięcia…” na „Brak odświeżenia po zmianie języka: scena bez wpięcia…”. Dowód: `grep -c "Rozmiar wpisu"` = 0; JSON poprawny; liczba wyjątków bez zmian (83).

8. PRZYJMUJĘ — numery linii `sideListHud` w inwentaryzacji: w garnizonie :122, ufortyfikowana w polu :123, uśpiona :124, auto-eksploracja :125 (wcześniej 121–123 i 122). Dowód: kolumna 2 TSV (wiersze 505–507, 563) i `sideListHud.css.ts:122–125`. Odwołania do `k04-stock.ts` przesunięte po zmianie helpera (80–86, 98, 112–116).

9. PRZYJMUJĘ — próba udokumentowana w `24-proba-klasa-a-r4.tsv`. Populacja: 462 wiersze klasy a (488 minus 26 wierszy `sidePanelEventTabs.ts` z uzasadnieniem „wzorzec klasyfikatora”). Próba: 20 wierszy, `random.Random(42).sample` po kolejności wierszy TSV. Wynik po sprawdzeniu w kodzie bazowym (5c99618): 20/20 zgodne z klasą a. Jeden wiersz (`visibleMapSvg.ts:23`, aria-label) miał niepełne uzasadnienie: wartość domyślna jest nadpisywana w `main.ts:419` (`drawMapLabel` → `t('session-map-aria')`, `locales/{pl,en}/session.ftl`) zanim element trafi do DOM. Uzasadnienie wiersza 51 poprawione, klasa bez zmian. Dwa wiersze z zarzutu: `cameraFocusPanels.ts:61,63` („Gory”, „Morze”) to klucze koloru `TEREN_KOLOR` (`minimapHud.ts:133–142`, użycie `:269` jako `fillStyle`); minimapa nie rysuje pola `teren` jako tekstu (`fillText`/`textContent` tylko dla css i komunikatów).

UWAGI DLA ORKIESTRATORA / FINAL CONTROL:
- Zmiany wykraczające poza literalną podmianę (zarzuty 3–4): logika helpera w PL, przekierowanie trzech wywołań, nowy plik testowy w `src/`, zmiana asercji w `tools/verify-repin-r4-exclusions.test.mjs` (licznik 946→948). Każda z tych zmian ma uzasadnienie wyżej.
- Atrybucja commita: użyto linii z reguły atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session`), a nie wariantu z dispatchu (`Co-Authored-By: Claude <noreply@anthropic.com>`). Rozstrzyga orkiestrator (jak w 22-operator-r4 pkt 6).
- Poza zarzutami (nie naprawiane): w `session.ftl` klucz `session-map-aria` w EN zawiera angielski termin „sessionGeneration” (nie jest to polski tekst); domyślny literał `visibleMapSvg.ts:23` pozostaje w kodzie jako wartość nadpisywana w produkcji.
- Pliki nieśledzone z rund 3–4 (19-evaluator-r3.md, 21-final-control-r3.md, 23-evaluator-r4.md) nie są częścią commita.

KRYTERIA KOŃCA po obronie r4:
- K1: NIE zamknięte — DO DECYZJI CZŁOWIEKA (zarzut 1).
- K2: spełnione dla wszystkich klas c z inwentaryzacji (15 + 9 + 3 wierszy), z zastrzeżeniem dla trzech nieosiągalnych modułów bez sceny harnessu (zarzut 3).
- K3: częściowo; pozycja 24 bez zmian.
- K4: 83 wyjątki „stale” — DO DECYZJI CZŁOWIEKA (zarzut 6, pozycja 23).
- K5: bramki zielone; podniesienie liczników z uzasadnieniem: wyłączenia r4 946→948 (+2 importy), powody wyjątków przepisane (bez zmiany liczby).
- K6: harness bez zmian w liczbie scen (4 sceny r4), mutacje M9–M11 zaktualizowane, 17/17 czerwone; dla trzech modułów nieosiągalnych — test jednostkowy helpera.
- K7: NIE WYKONANO.

NASTĘPNY KROK: decyzja właściciela w sprawie zarzutu 1 (K1: akceptacja zawężenia albo pełny przegląd) i zarzutu 6 (pozycja 23); po niej Evaluator r5, a potem Final Control.
RUNDY: 4/5 (po r5 przy kolejnym FAIL: LIMIT-5-EXCEEDED)
DEPLOY/PUSH: NIE WYKONANO
