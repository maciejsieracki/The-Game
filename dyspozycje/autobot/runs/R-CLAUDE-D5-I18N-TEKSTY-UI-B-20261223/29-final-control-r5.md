# 29 — Final Control r5 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst jest bajt w bajt taki jak przed zmianą.

ZMIANY/COMMIT: Oceniany stan 10658f2a1c89b5f52226aefe69fd06f923a45678 (gałąź claude-wip/d5-teksty-ui-b). Baza 5c99618085850e45c80cb586928b6dd54aaa44e0 jest przodkiem stanu (merge-base = baza). Zakres base..HEAD: 78 plików, wszystkie w allowliście (poza dyspozycje/ wszystkie ścieżki to locales/(pl|en)/**, src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/i18n-*, tools/dom-harness/**, tools/repin-*.json, tools/verify-repin-r4-exclusions.test.mjs). gra/: 0 zmian. Poprawka zarzutu 1 (064368d22..10658f2a1): 2 pliki, tools/dom-harness/i18n-panels-entry.ts i raport 28-obrona-r5.md; src/ i locales/ w tej poprawce nietknięte. git diff --check base..HEAD: RC 0. FC nie commitował ani nie pushował. Worktree FC (fc-18N-TEKSTY-UI-B-20261223-r5) usunięty po ocenie. W worktree wt-teksty-ui-b plik 29-final-control-r5.md został nadpisany tym raportem (plik śledzony, niezcommitowany).

## Ocena zarzutów

1. NAPRAW. Zarzut trafny. Reprodukcja na 064368d22 (przed poprawką): `npm run typecheck:harness` RC 2, cztery błędy dokładnie w tools/dom-harness/i18n-panels-entry.ts: (516,21) TS2345, (536,29) TS2322, (536,58) TS2322, (544,28) TS2532. Na 10658f2a1: RC 0. Poprawka: jawne `throw` sceny, bez any, `!` i @ts-ignore: helper stockLabelDto (linie 148–152, użycie 545), blok stock-resource-empire (522–525), blok stock-resource-building-card (553–555).
   Odpowiedź 1 (PRZYJMUJĘ): zweryfikowana punkt po punkcie, wszystkie tezy zgodne z faktami: numery linii i błędów, RC przed i po, wyniki bramek z tabeli TESTY, zakres poprawki.

## Pomiar kryteriów końca (dispatch + dopiski rund, na 10658f2a1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 inwentaryzacja kompletna, liczby per klasa (zawężona DECYZJA-1) | Inwentaryzacja r4 w gałęzi (11-inwentaryzacja-r4.tsv, 584 wiersze): a 488, a-nieosiagalne-harness 4, b 65, c 27 (suma 584). Skaner `node tools/i18n-visible-text-scan.mjs` na HEAD: 556 wierszy; liczby per plik zgodne z inwentaryzacją, poza literałami przeniesionymi w r5 (diplomacyPanel 9→5, sideListHud.css.ts 4→0, armyListHud 3→2, empireDetailPanel 22→21, buildingAdapter 10→9, k05a-fundament 7→6). Niewyjaśniona różnica: newGameFlow.ts 69 w inwentaryzacji, 68 w skanerze (plik nie zmieniony w r5). | spełnione w zawężeniu DECYZJA-1; uwaga N3 |
| K2 klasa c do Fluent, wpisy c usunięte z allow.json, reszta z powodem a/b | 27/27 wierszy klasy c ma w_allow_json = nie; po 27 tekstach klasy c żaden literał nie zostaje w src (0 trafień skanera dla par plik+tekst). allow.json: 237 → 241 wpisów; usunięte 2 (diplomacyPanel.ts: Chińczycy, Grecy); dopisane 6, wszystkie klasy a z miejscem użycia w inwentaryzacji (sidePanelEventTabs.ts:61–63 ×3, newGameFlow.ts „Standardowy” ×1, „stal” w k01a-fundament.ts i k05b-chipy.ts). `git diff base..HEAD -- locales` bez linii usuniętych; dopiski pl/en: stock-resource-* (7), dpl-* (4), alhd-auto-eksploracja (1). EN: brytyjska pisownia (Chinese, Greeks, Egyptians, Huns, auto-exploring). | spełnione; uwaga N4 |
| K3 teksty silnika: tłumaczenie po stronie UI, dane bez zmian, reszta jako osobna pozycja | 15 z 27 wierszy klasy c pochodzi z rust-port/engine/data/derived/building-cost-params.json (etykiety surowców). Każda z 15 etykiet ma klucz EN (stock-resource-* lub tile-resource-*, slug z dataSlug): Drewno→Wood, Glina→Clay, Kamień→Stone, Koń→Horse, Ruda→Ore, Ruda cyny→Tin ore, Ruda żelaza→Iron ore, Sól→Salt, Złoto→Gold, Brąz→Bronze, Cegła→Brick, Ceramika→Pottery, Stal→Steel, Węgiel→Coal, Żelazo→Iron; „Złoto (surowiec)”→Gold (resource). Diff zmian ogranicza się do frontend-v2 i locales (zero zmian w rust-port/, engine, danych). Pozostałe pola DTO (ok. 191 z 203) poza zakresem, wskazane jako osobna pozycja I18N-TEKSTY-SILNIK (DECYZJA-1); nie sprawdzałem rejestru. | spełnione w zawężeniu; uwaga N1 |
| K4 teksty zostające po polsku przy odświeżeniu widoku: wymienić, nie naprawiać | i18n-panels.exceptions.json: sekcja stale = 86 wpisów, każdy z polem reason; untranslated = 0. Harness: „wyjątki użyte: 86 (stale: 86, untranslated: 0)”. Dispatch podawał 43; zmiana na 86 zaakceptowana przez DECYZJA-2 i DECYZJA-5. | spełnione (liczba z rozstrzygnięć działu) |
| K5 bramki bajtowe i liczniki bez podnoszenia ponad import t/tryT; podniesienia z klasą i uzasadnieniem | Porównanie base (5c99618) i HEAD, `node tools/verify-*.mjs` oraz check-no-logic-imports: jedyna zmiana licznika wyłączeń to verify-repin-r4-exclusions 946→948 (importy 26→27 w empireDetailPanel, 17→18 w buildingAdapter; asercja w verify-repin-r4-exclusions.test.mjs 946→948 z uzasadnieniem w komentarzu). check-no-logic-imports: plików 300→301 (nowy k04-stock.test.mjs). verify-pin-copies (426), verify-repin-ui2-copies (323/21), verify-repin-ui3-copies (287 i pozostałe) bez zmian. repin-ui3-manifest.json: zmieniony sha/bytes portu w wyniku zmian kodu. Gate `npm run check` RC 0. | spełnione; podniesienie 946→948 zaakceptowane DECYZJA-3/4 |
| K6 harness z przypadkiem dla każdego przeniesionego ekranu (EN bez PL, PL bez zmian); mutacja → czerwony | Zmienione moduły i sceny: sideListHud.css.ts → army-status-badges; armyListHud.ts → army-list-autoexplore; k04-stock.ts → stock-resource-labels, stock-cost-chips; k04b-stock.ts → city-resource-strip, recruit-resource-strip; k04b-queue.ts → queue-missing-stock-title; k05a-fundament.ts → stock-resource-k05a; diplomacyPanel.ts → diplomacy-placeholder; empireDetailPanel.ts → stock-resource-empire; buildingAdapter.ts → stock-resource-building-card. `npm run harness:i18n:mutate`: 20 mutacji, 20 CZERWONE (RC 0), w tym M19 i M20. PL: 22 sceny renderowane w Chromium z drzewa base i HEAD: markup PL identyczny w 22/22 (patrz TESTY). | spełnione |
| K7 przebieg CI na gałęzi po pushu | Nie mierzone: push zakazany dla FC, pomiar wymaga działu. | NIE WYKONANO (zgodnie z dispatch K7) |

## Dowód z przeglądarki (DECYZJA-6)

- Własne renderowanie FC w Chromium (Playwright 1.63.0 z /opt/node-tools, przeglądarka z /opt/pw-browsers, nic nie instalowano, DPR 2): stock-resource-building-card, stock-resource-empire, army-status-badges, EN i PL. EN: „1 Bronze + 2 Iron — from state storage”, „2 Bronze · 1 Iron”, „in garrison / fortified in the field / asleep / auto-exploring”. PL: zgodne z plExpect. FC obejrzał PNG building-card-en i army-status-badges-en: brak polskich słów w EN. Pliki: /tmp/claude-0/s/978716030049/scratchpad/fc-r5-logs/render18N/shots/ (6 PNG).
- Mutacja na zrzucie: MUTACJA-M-stock-resource-labels-en.png (dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/zrzuty-r5/) — FC obejrzał: polskie etykiety „Drewno · Kamień · Złoto (surowiec) · Brąz · Żelazo · Cegła · Ceramika · Stal · Węgiel” w EN. Dowód nietautologiczności potwierdzony.
- Ograniczenia: zrzuty są bez arkuszy CSS aplikacji, więc kontrola ucięć i nakładania napisów w realnym układzie nie jest możliwa tą drogą; natywnej aplikacji Tauri nie uruchamiano (zakaz dispatchu).
- Widoczność w aplikacji: statyczna analiza importów z src/main.ts (68 modułów, uproszczony resolver, bez uruchomienia) — osiągalne są armyListHud.ts i sideListHud.css.ts; empireDetailPanel.ts, entityCards/buildingAdapter.ts, cityPanel/k04-stock.ts, k04b-stock.ts, k04b-queue.ts, k05a-fundament.ts i diplomacyPanel.ts są z main.ts nieosiągalne. Zgodnie z DECYZJA-6 raport ma je opisać jako niewidoczne dziś w aplikacji. Treści raportu nie sprawdzałem, więc nie potwierdzam, że tak jest.

## TESTY

Wszystkie polecenia z src-tauri/frontend-v2 (Node 22.24.0, npm 10.9.9), kolejno, RC z echo:

| Krok | Polecenie | RC | Wynik |
|---|---|---|---|
| 0 | npm ci | 0 | added 53 packages (z cache, 1 s) |
| 1 | npm run test:i18n | 0 | 7/7 pass |
| 2 | node --test (lista z workflow: languageSetting, main.language, localizedError, i18n-data-coverage, i18n-overlay, i18n-visible-text, viewErrors, i18nValues) | 0 | 42/42 pass |
| 3 | node --test src/controller/cameraFocus.test.mjs | 0 | 16/16 pass |
| 4 | npm run harness:i18n | 0 | WYNIK: PASS; stale 86, untranslated 0; klucze użyte w src 4470, brak w en 0, brak w pl 0 |
| 5 | npm run typecheck:harness | 0 | po poprawce; przed poprawką RC 2 (4 błędy, patrz zarzut 1) |
| 6 | npm run harness:i18n:mutate | 0 | 20/20 CZERWONE |
| 7 | npm run typecheck | 0 | tsc --noEmit czysto |
| 8 | npm run harness:mapa-duza (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright) | 0 | clickMismatches 0, consoleErrors 0, outsideEvents 0, rc 0 |
| 9 | npm run harness:newgame (ta sama konfiguracja Playwright) | 0 | oczekiwane 124, known_bug 6, nieoczekiwane 0, nieaktualne 0 |
| 10 | npm run check | 0 | self-test 33 pos./15 neg., check-no-logic-imports 0 trafień, verify-pin-copies niezgodnych 0, verify-repin-ui2 niezgodnych 0, verify-repin-ui3 niezgodnych 0, verify-repin-r4-exclusions wyłączeń 948 niezgodnych 0 |
| 11 | git diff --check 5c99618..HEAD | 0 | brak błędów białych znaków |

Dodatkowe:
- node --test na wszystkich 39 plikach testowych w src/ i tools/: 283/283 pass, RC 0.
- Krok „Fetch web pin object (newgame)” nie był uruchamiany jako fetch: obiekt 86d510c667 jest lokalnie (`git cat-file -e ...:gra/src/ui/newGameFlow.ts` OK).
- Cargo: nie użyto, w tym temacie nie ma bramki cargo; katalog CARGO_TARGET_DIR nie powstał.
- Rendering PL: 22 sceny harnessu zrenderowane w Chromium z drzewa base (5c99618, z wersją entry z HEAD) i z HEAD: innerHTML PL identyczny w 22/22.

## BLOKADY

Brak blokad dla oceny. K7 (CI na gałęzi) wymaga pusha, którego FC nie wykonuje.

## RUNDY

5/5 (runda 5, ostatnia). Werdykt PASS-WITH-NOTES, bez wymogu kolejnej rundy. Brak LIMIT-5-EXCEEDED, bo nie ma FAIL.

## NOTY (bez wymogu poprawki przed integracją)

- N1 (K3, silnik): stockResourceText (src-tauri/frontend-v2/src/ui/cityPanel/k04-stock.ts, ok. linia 68–85) w EN przy braku klucza Fluent zwraca etykietę z DTO, która może być polska. Dziś wszystkie 15 etykiet silnika ma klucz EN, więc przecieku nie ma. Nowy surowiec bez klucza by przeciekł. Do pozycji I18N-TEKSTY-SILNIK.
- N2 (nit): src-tauri/frontend-v2/src/ui/empireDetailPanel.ts, wrapper stockResourceLabel: `stockResourceText(key, { [key]: dtoOwn(...) ?? engRules.stockResourceLabel(key) })`. Dawniej wynik undefined przechodził dalej, teraz przy obu brakujących źródłach zwraca klucz. Przy typie string osiągalne tylko teoretycznie, poza PL-bajtami.
- N3 (K1): inwentaryzacja r4 nie była regenerowana w r5. 55 z 584 odwołań plik:linia jest nieaktualnych (przesunięcia po edycjach r5); liczby per plik zgodne z zachowaniem skanera. Jedna różnica newGameFlow.ts (69/68) niewyjaśniona. Nie wpływa na bramki.
- N4 (K2): allow.json +6 wpisów klasy a (wzorce DIPLO_PHRASE_RE w sidePanelEventTabs.ts:61–63 dopasowujące tekst zdarzeń silnika, „Standardowy” jako klucz zapytania, „stal” jako identyfikator). Zgodne z regułą, ale powiększa listę wyjątków 237→241; dział powinien to wymienić w raporcie. Wzorce sidePanelEventTabs dopasowują tekst zdarzeń silnika, który jest rysowany i nie jest zbadany (pozycja 24).
- N5 (K7): ponowny pomiar CI po pushu pozostaje otwarty; poza zakresem FC.
- N6 (dowód): zrzuty bez CSS aplikacji, realny układ nie zweryfikowany; patrz sekcja Dowód z przeglądarki.
- N7 (widoczność): sześć z dziewięciu zmienionych modułów jest statycznie nieosiągalnych z main.ts; patrz sekcja Dowód z przeglądarki.

DEPLOY/PUSH: NIE WYKONANO

NASTĘPNY KROK: integracja orkiestratora po akceptacji tego raportu (bez deployu i pusha). Dział: push i pomiar CI K7 wymagają osobnej autoryzacji; zarzut 1 zamknięty jako NAPRAW.
