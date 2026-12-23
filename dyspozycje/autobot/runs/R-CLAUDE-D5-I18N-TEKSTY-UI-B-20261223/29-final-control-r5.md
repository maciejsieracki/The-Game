# 29-final-control-r5 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
RUNDA: 5/5 (ostatnia; brak kolejnej rundy, uwagi do tekstu raportów podano jako noty, bez FAIL)
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst bajt w bajt jak przed zmianą.
Ocena GOAL: spełniony w zakresie sprawdzonych ekranów (harness i odtworzenie FC). Ekrany niesprawdzone wymienione niżej.

## ZMIANY/COMMIT

- Badany stan: e91ee58f166ffde2d256455d65e7f407f47f74ba (gałąź claude-wip/d5-teksty-ui-b), świeży worktree FC, usunięty na końcu.
- merge-base z bazą 5c99618085850e45c80cb586928b6dd54aaa44e0 = baza.
- Zakres względem bazy: 53 pliki, +4960 / −124. Wszystkie w allowliście: locales/, src-tauri/frontend-v2/src/**, tools/i18n-*, tools/dom-harness/**, tools/repin-*.json, tools/verify-repin-r4-exclusions.test.mjs (DECYZJA-4), runs/.
- gra/: 0 linii diffu. WERSJE.md: 0 linii. Pliki Rust: 0. `git diff --check` względem bazy: RC=0.
- Ostatni commit e91ee58f1 zmienia tylko runs/ (28-obrona-r5.md, 3 wiersze 11-inwentaryzacja-r4.tsv). `git diff 7b0a85c1e HEAD -- src-tauri/frontend-v2/src src-tauri/frontend-v2/tools locales gra` = 0 linii, czyli kod nie został zmieniony w tej rundzie.

## TESTY (świeży worktree, `npm ci` RC=0; bez cargo, bez build, bez natywnego Tauri)

- `npm run typecheck`: RC=0.
- `npm run check`: RC=0. verify-pin-copies niezgodnych=0; verify-repin-r4-exclusions wyłączeń=948, niezgodnych=0; verify-repin-ui3-copies niezgodnych=0.
- `npm run test:i18n`: 7/7 pass.
- `npm run harness:i18n`: WYNIK PASS, RC=0. Wyjątki użyte 86 (stale 86, untranslated 0). Klucze en=4721, pl=4617; tylko en=104 (data.ftl, zamierzone wg nagłówka pliku).
- `npm run harness:newgame`: RC=0, nieoczekiwane=0. KNOWN_BUG=6 (oznaczone w harnessie, nie nowe).
- `node --test` na 39 plikach *.test.mjs (src i tools): tests 283, pass 283, fail 0.
- `npm run harness:i18n:mutate`: 20/20 CZERWONY (M1–M20), 0 zielonych.
- Odtworzenie FC (DECYZJA-6), niezależnie od Evaluatora: sceny `diplomacy-placeholder` i `stock-resource-labels` w EN, renderowane z kodu w jsdom, zrzut w Chromium (Playwright z /opt/node-tools). Brak polskich fragmentów. enExpect sceny stock-resource-labels spełnione jako dokładny węzeł tekstu: „−3 Wood · −2 Stone · −1 Gold (resource) · −1 Bronze · −2 Iron · −1 Brick · −1 Pottery · −1 Steel · −4 Coal”. Scena diplomacy: Huns, Chinese, Greeks, Egyptians, Sparta · city-state.
  - Pliki: /tmp/claude-0/s/978716030049/scratchpad/fc-r5-indep/indep-stock-resource-labels-en.png i /tmp/claude-0/s/978716030049/scratchpad/fc-r5-indep/indep-diplomacy-placeholder-en.png
- Obejrzane PNG Evaluatora (/tmp/claude-0/s/978716030049/scratchpad/teksty-ui-b-zrzuty/): stock-resource-labels-en.png, army-status-badges-en.png, diplomacy-placeholder-en.png. W EN brak polskich słów. Zrzut army-status-badges nie ma odstępów między plakietkami (nota 1.1). Czarny kwadrat 56×56 px w lewym górnym rogu diplomacy-placeholder-en.png (nota 1.3); w odtworzeniu FC go nie ma.

## BLOKADY

- Brak blokad FC.
- K7 (przebieg CI na gałęzi): nie wykonywano, wymaga pushu przez dział.
- PNG z DECYZJI-6 (22 zrzuty i 1 zrzut mutacji) są poza repo w scratchpadzie. W runs/ nie ma żadnego pliku .png. Dołączenie należy do działu.

## RUNDY

5/5. Ostatni werdykt: PASS-WITH-NOTES. Decyzja wymagana: trailer (zarzut 1.7).

## K1–K7 I KRYTERIA DODATKOWE (pomiar na e91ee58f1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela inwentaryzacji kompletna, liczby per klasa (zawężenie DECYZJA-1) | `awk` po kolumnie 6 w 11-inwentaryzacja-r4.tsv: 584 wiersze danych = a 488 + a-nieosiagalne-harness 4 + b 65 + c 27 | spełnione w zawężeniu. Niezbadane pola DTO (ok. 191 z 203) poza zakresem, wymienione jako D5-43 (zadanie #42, pending) |
| K2 klasa c przeniesiona do Fluent, wpisy c usunięte z allow.json | 27 wierszy klasy c, wszystkie allow=nie. Diff allow.json usuwa „Chińczycy”, „Grecy”. 12 c przez t()/tryT: diplomacy 4, sideListHud 4, armyListHud 1, etykiety surowców 3 (k05a, empireDetailPanel, buildingAdapter). 15 c z silnika (rust-port/engine/data/derived/building-cost-params.json): każda ma klucz EN (tile-resource-* lub stock-resource-*), 15/15. Dodane 7 kluczy stock-resource-* w PL i EN. | spełnione |
| K3 teksty silnika: tłumaczenie po stronie UI, bez zmian DTO/silnika | `git diff` na rust-port/ pusty. 15 etykiet silnika tłumaczonych w UI przez stockResourceText. Pozostałe pola DTO nie przeglądane | spełnione w zawężeniu. Pełny przegląd DTO niespełniony poza zakresem, wymienić (D5-43) |
| K4 pozycja 23 nie naprawiana, wymieniona | harness: stale 86, untranslated 0. Zadanie #24 (D5-23) pending. main.ts bez zmian | spełnione. Liczba 86 wynika z DECYZJI-2 i DECYZJI-5 działu, nie z oceny FC |
| K5 bramki bajtowe i liczniki zielone, podniesienia z uzasadnieniem | check RC=0. repin-r4 946→948 z komentarzem w teście (DECYZJA-3, DECYZJA-4) | spełnione |
| K6 harness rozszerzony (EN bez PL, PL bez zmian), mutacja czerwona | harness:i18n: 22 sceny. mutate 20/20 CZERWONY. Pokrycie zmienionych modułów: armyListHud (army-list-autoexplore), sideListHud (army-status-badges), diplomacyPanel (diplomacy-placeholder), k04-stock (stock-cost-chips, stock-resource-labels), k04b-stock (city-resource-strip, recruit-resource-strip), k04b-queue (queue-missing-stock-title), k05a (stock-resource-k05a), empireDetailPanel (stock-resource-empire), buildingAdapter (stock-resource-building-card) | spełnione |
| K7 przebieg CI na gałęzi | nie wykonywano (wymaga pushu przez dział) | nie mierzalne w tej sesji. Oznaczone w dispatchu jako NIE WYKONANO |
| GOAL, PL bajt w bajt | harness plExpect PASS. Ścieżki PL zwracają dotychczasowe wartości (`stockLabels[k] ?? k`, literał PL przez klucz Fluent w pl). Nie porównano renderu PL base vs HEAD | spełnione na poziomie kodu i harnessu. Pełne porównanie renderów niewykonane |
| DECYZJA-6 dowód z przeglądarki | FC odtworzył 2 sceny (powyżej), obejrzał 3 PNG Evaluatora | spełnione w części FC. Dołączenie PNG do runs/ otwarte (dział) |

Kryteria niemierzalne w tej sesji, wymienione osobno: K7 (CI po pushu) i pełny przegląd pól DTO (D5-43, zakres poza tematem).

## ZARZUTY — WERDYKTY

| nr | zarzut | ustalenie FC (pomiar) | werdykt |
|---|---|---|---|
| 1 | brak ustaleń FAIL w kodzie r5 | diff src/tools/locales/gra 7b0a85c1e..HEAD = 0 linii; zmiany tylko w runs/ | ODDAL |
| 1.1 | zrzut armyStatusBadge bez CSS; produkcyjna plakietka to ARMY_STATUS_BADGE | Potwierdzone. `armyStatusBadge` nie ma wywołań w src poza komentarzami (tylko harness). Produkcja: armyListHud.ts:29 (ARMY_STATUS_BADGE), użycie armyListHud.ts:207 | ODDAL (nota: brak odstępów na zrzucie) |
| 1.2 | tooltipy title niewidoczne na zrzutach | Potwierdzone. Harness sprawdza `title:` w DOM (i18n-panels-entry.ts:415–418, chip.title) | ODDAL |
| 1.3 | czarny kwadrat w rogu zrzutu to artefakt stagingu | Potwierdzone na PNG: kwadrat 56×56 px w lewym górnym rogu, poza panelem. W odtworzeniu FC go nie ma | ODDAL |
| 1.4 | 76 plików osiągalnych; k05a, empireDetailPanel, buildingAdapter nieosiągalne z main.ts | Liczba 76 zgadza się (BFS importów od src/main.ts, regex). Trzy wymienione moduły potwierdzone. Dodatkowo nieosiągalne i zmienione: k04-stock.ts, k04b-stock.ts, k04b-queue.ts, diplomacyPanel.ts. Nieosiągalne, niezmienione: k01a-fundament.ts, k05b-chipy.ts. Raport musi wymienić wszystkie zmienione moduły nieosiągalne jako niewidoczne dziś w aplikacji | NAPRAW (tekst raportu, bez zmiany kodu; nota, nie FAIL w rundzie 5/5) |
| 1.5 | stockResourceText dla undefined (k05a-fundament.ts:135) | Potwierdzone. k05a:134–135 wywołuje stockResourceText z `{[key]: X}`, a k04-stock.ts:81 zwraca `?? key`. Różnica tylko dla wartości spoza typu string. Dla wartości z kontraktu PL bajt w bajt | ODDAL (nota) |
| 1.6 | pozycja 23, 86 wyjątków stale, D5-43, K7 | Potwierdzone. harness: stale 86, untranslated 0. Zadania #24 (D5-23) i #42 (D5-43) pending. K7 nie wykonano | ODDAL |
| 1.7 | konflikt trailera Co-Authored-By (dispatch vs reguła sesji) | e91ee58f1 ma trailer Co-Authored-By: Claude Haiku 5.5 i Claude-Session, zgodny z regułą sesji. 00-dispatch.md w HEAD nie zawiera Co-Authored-By, więc przesłanka „dispatch każe” nie wynika z tego pliku | DO DECYZJI CZŁOWIEKA |
| 1.8 | 25-final-control-r4.md „nieśledzony” w zapisie 26 | Potwierdzone. `git ls-files` pokazuje 25 jako śledzony. Zapis w 26 był błędny. Korektę zadeklarowano w 28; treści 28 nie czytano (katalog raportów poza zakresem FC) | NAPRAW (tekst raportu, nota) |

## NOTY (bez FAIL, do przekazania przy integracji)

1. PNG z DECYZJI-6 nie są w runs/. Dział ma je dołączyć (w scratchpadzie: 22 zrzuty i 1 zrzut mutacji).
2. Lista modułów nieosiągalnych w raporcie 28 jest niepełna (patrz 1.4). Wykaz zmienionych nieosiągalnych: k05a-fundament.ts, empireDetailPanel.ts, entityCards/buildingAdapter.ts, cityPanel/k04-stock.ts, cityPanel/k04b-stock.ts, cityPanel/k04b-queue.ts, diplomacyPanel.ts. Wykrywanie regexem, nie kompilatorem TS.
3. Ekrany EN niesprawdzone: wszystkie poza 22 scenami harnessu, w tym przepływ nowej gry w EN (harness:newgame działa w PL). Fallback „Standardowy” w newGameFlow.ts (linie 838, 856, 1286, 2249, 2251, 2498) jest klasy a z uzasadnieniem w TSV. Nie zweryfikowano go w EN, bo używany jest tylko przy braku opcji.
4. Wpisy allowlisty dodane w tym temacie („casus belli”, „pokoj zawarty”, „wypowiada wojn”, „stal”, „Standardowy”) mają klasę a: wzorce klasyfikatora zdarzeń (sidePanelEventTabs.ts:61–63) lub klucze logiki. Nie są rysowanym tekstem.
5. Pełne porównanie renderów PL base vs HEAD nie zostało wykonane. Bajtowa zgodność PL wynika z kodu i z harness plExpect.

## NASTĘPNY KROK

Dział: (a) decyzja w sprawie trailera (1.7); (b) dołączenie PNG do runs/ (DECYZJA-6); (c) korekta listy nieosiągalnych modułów w raporcie 28 (1.4) i potwierdzenie korekty z 26 (1.8). Integracja przez orkiestratora po tych krokach. Push i CI (K7) tylko po osobnej autoryzacji działu.

DEPLOY/PUSH: NIE WYKONANO
