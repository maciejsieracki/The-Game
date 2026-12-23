# 20-obrona-r3 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst jest bajt w bajt taki jak przed zmianą.
(Proponowane zawężenie, zarzut 3: zob. niżej. Do akceptacji Evaluatora. Bez akceptacji GOAL pozostaje jak wyżej i K1 jest otwarte.)

Baza commita obrony: `08713fff342cba4b7573da16d2824d4bf78b6943` (ocena r3). Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-ui-b`, gałąź `claude-wip/d5-teksty-ui-b`. SHA końcowego commita: pole `commit` wyniku (ten plik jest w tym commicie, więc nie zawiera własnego SHA).

## Odpowiedzi na zarzuty

**1. PRZYJMUJĘ.** Białe znaki w nagłówkach bloków: `15-przeglad-dto-r3.tsv:2`, `:206`, `:220` (`== BLOK A…`, `== BLOK B…`, `== BLOK C…`). Poprawka: usunięte końcowe tabulatory/spacje w tych trzech liniach (`sed`, tylko te linie). Dowód: przed poprawką `git diff --check 5c99618..08713fff3` → `…15-przeglad-dto-r3.tsv:2: trailing whitespace` (rc 2); po poprawce `git diff --check` rc 0 i `git diff --check` dla zakresu `5c99618…HEAD` rc 0 (wynik w sekcji Testy). Tabela testów w `18-operator-r3.md` skorygowana w dopisku „Korekty po obronie r3” (pozycja nie jest kasowana, bo to zapis rundy).

**2. PRZYJMUJĘ.** Potwierdzone: `src-tauri/frontend-v2/src/ui/cityPanel/k04-stock.ts:76–81` — `stockResourceText` nie ma klucza dla `braz, zelazo, cegla, ceramika, stal, wegiel`, więc w EN wraca etykieta DTO. Zweryfikowane w silniku: `rust-port/engine/data/derived/building-cost-params.json:40–47` (`magazyn.etykiety`: Cegła, Ceramika, Brąz, Żelazo, Stal, Węgiel).
Poprawka:
- `locales/pl/common.ftl:43–48`: `stock-resource-braz = Brąz`, `-zelazo = Żelazo`, `-cegla = Cegła`, `-ceramika = Ceramika`, `-stal = Stal`, `-wegiel = Węgiel` (PL dokładnie jak DTO).
- `locales/en/common.ftl:41–46`: `Bronze`, `Iron`, `Brick`, `Pottery`, `Steel`, `Coal` (brytyjska pisownia).
- `tools/dom-harness/i18n-panels-entry.ts`, scena `stock-resource-labels`: wejście rozszerzone o sześć surowców; `plExpect` = `−3 Drewno · −2 Kamień · −1 Złoto (surowiec) · −1 Brąz · −2 Żelazo · −1 Cegła · −1 Ceramika · −1 Stal · −4 Węgiel`; nowe `enExpect` = `−3 Wood · −2 Stone · −1 Gold (resource) · −1 Bronze · −2 Iron · −1 Brick · −1 Pottery · −1 Steel · −4 Coal` (dokładny węzeł tekstu).
- `tools/dom-harness/mutate-i18n-panels.mjs`: mutacja **M13** (usunięty `stock-resource-braz = Bronze` z kopii `locales/en`). Wynik: CZERWONA, pierwszy błąd: `stock-resource-labels: polski tekst w EN po odczycie modułu, bez wyjątku: „−3 Wood · −2 Stone · −1 Gold (resource) · −1 Brąz · …”.`
- `tools/dom-harness/i18n-panels.exceptions.json`: tekst wyjątku „stale” dla tej sceny zaktualizowany do nowego PL (liczba wyjątków bez zmian: 71).
- Inwentaryzacja: sześć wierszy klasy c (`rust-port/engine/data/derived/building-cost-params.json:40,41,42,43,44,47`), z miejscami użycia (`formatResourceUpkeepSummary` k04-stock.ts:94 ← k04d-gospodarka.ts:113; `buildingStockCostChipsHtml` k04-stock.ts:108–111; k04b-stock.ts:38,101; k04b-queue.ts:131).
Skutek uboczny (nie był w zarzucie, zgłaszam): nowe PL słowo „Stal” sprawia, że skaner (`tools/i18n-visible-text.test.mjs`) wykrywa dwa techniczne slugi `'stal'`: `src/ui/cityPanel/k01a-fundament.ts:636` (lista kluczy surowców) i `src/ui/cityPanel/k05b-chipy.ts:126` (mapa etykieta→slug). `node --test` padł 280/281 na teście „converted files keep no visible Polish literal outside the allow list”. Naprawa: `stal` dopisany do `tools/i18n-visible-text.allow.json` w obu plikach (klasa a: identyfikator), dwa wiersze klasy a w inwentaryzacji (`k01a-fundament.ts:636`, `k05b-chipy.ts:126`). Po naprawie `node --test` 281/281. Format JSON allow.json zachowany (round-trip identyczny przed edycją).

**3. PRZYJMUJĘ CZĘŚCIOWO — K1 NIE jest zamknięte.**
Zrobione w tej rundzie:
- (c) Etykiety magazynu z DTO: wiersze dodane (sześć klas c, pkt 2) plus `Brąz`/`Żelazo` z innych ścieżek już były. Brak wierszy dla Cegła/Węgiel/Stal/Ceramika zamknięty.
- Dodatkowo: wiersz `newGameFlow.ts:2498` (`Standardowy`) był pominięty w r3; dopisany (klasa a, pkt 5).
- Dodatkowo: dwa wiersze `stal` (skutek naprawy pkt 2, klasa a).
- (d) Treść zdarzeń: NIE zbadana w tej rundzie. `sidePanelEventTabs.ts:61–63` (`DIPLO_PHRASE_RE`: „wypowiada wojn”, „pokoj zawarty”, „casus belli” itd.) dopasowuje treść zdarzeń silnika. Allow-list klasyfikuje wzorce jako a (wzorzec klasyfikatora, poprawnie), ale tekst zdarzenia wyświetlany w EN nie został prześledzony. Zapisane jako pozycja 24.
Niezrobione (dalej nie-zbadane, jawnie):
- Blok A `15-przeglad-dto-r3.tsv`: 191 z 203 pól DTO klasa „nie-zbadana” (pozycja 24). 11 pól klasy a, 1 pole klasy b (`powerHudLabelPl`), bez zmian.
- Blok C: komunikaty mostu w `console.*`, teksty z Rusta w widoku, pola zagnieżdżone — nie zbadane.
- Treść zdarzeń (d) — jak wyżej.
Proponowane zawężenie GOAL (zarzut dopuszcza je wprost): „W trybie EN na ekranach sprawdzonych w harnessie `harness:i18n` (sceny: alpha-civ, start-language-switch, session-settings, found-first-city, rivals, hud-bottom-bar, city-list, city-exit-footer, city-section-title, city-build-list, city-build-list-rival, new-game-flow, diplomacy-placeholder, army-status-badges, stock-resource-labels, army-list-autoexplore) nie ma widocznych polskich tekstów interfejsu poza listą wyjątków; w trybie PL tekst bajt w bajt jak przed zmianą. Ekrany niesprawdzone: wszystkie pozostałe widoki, w tym treść zdarzeń silnika, komunikaty mostu w logach, teksty z Rusta w widoku i 191 pól DTO z bloku A.” Akceptacja zawężenia należy do Evaluatora. Jeśli Evaluator jej nie przyjmie, wymagany jest pełny przegląd 191 pól, poza zakresem tej rundy.

**4. PRZYJMUJĘ.** Potwierdzone: brak uzasadnienia miejsca rysowania (plik:linia) i brak próby 20 wierszy. Liczba: dokładnie **52** wiersze z uzasadnieniem `b: valueLabel / i18nValues KEYS` (nie 55; 56 wierszy ma w uzasadnieniu słowo valueLabel, ale tylko 52 ma dokładnie tę formułę). Zamiast reguły zbiorczej sprawdzono wszystkie 52 (mechanicznie: okno ±6 linii + ręczne ścieżki przez `valueLabel(` w `src/`, lista 145 wywołań):
- 26 zostaje klasą **b** z miejscem rysowania `plik:linia`, np. `diplomacyPanel.ts:109–113` → `diplomacyPanel.ts:136` (TIER_LABEL); `entityCards/buildingAdapter.ts:87` → `:90`; `k01a-fundament.ts:721` → `:726`; `techTreeView.ts:143–145` → `:1075`; `k01b-dto.ts:109/111` → `empireDetailPanel.ts:1608/1598`; `k01b-t.ts:197` → `k05b-podzial.ts:196`; `k05b-host.ts:389` → `k05b-podzial.ts:197`; `k08d-deps.ts:148` → `k08d-handel.ts:91`; `k01a-fundament.ts:668` → `k01b-f.ts:94,111,130`; `k-ui3e-web.ts:37` → `k07b-p1.ts:437,441`; `k-ui3e-web.ts:50` → `k06b-jednostki.ts:318`; `k01a-fundament.ts:142` → `k03-cards.ts:443`; `sciencePicker.ts:506` → `sciencePicker.ts:1385–1387`.
- 26 przeklasyfikowano na **a** (identyfikator, klucz, nazwa funkcji, stała nieużywana, lub tekst rysowany innym kluczem): np. `diplomacyAudience.ts:1372` (klucz kategorii; etykieta `GOODS_CAT_LABELS` → `tx('dae-surowce')`, :1367); `hud.ts:1447/1482` (klucz `act`); `diplomacyTradeBasket.ts:1647,1771,2226,2232,2639` (klucz typu/pola); `empirePanelSectionMap.ts:29,88,147` (klucz sekcji); `techTreeView.ts:115` (stała `EPOCH_ORDER` bez odwołań w pliku); `k06b-jednostki.ts:27` (stała `PULA_LBL` nieczytana, tekst przez `t('k06b-jednostki-ulepszenia-pula')`, :108); `k06b-deps.ts:54` i `k07b-deps.ts:30` (nazwy funkcji na listach).
- Wiersze `k06b-kolejki.ts:439/447` (literał „Buduj”/„Ulepsz”) — klasa **a-nieosiagalne-harness** (patrz pkt 6).
Wszystkie zmiany w `11-inwentaryzacja-r3.tsv`. Liczby po zmianie: a 488, a-nieosiagalne-harness 4, b 65, c 15 (572 wiersze).

**5. PRZYJMUJĘ.** Potwierdzone (`18-operator-r3.md` pkt 3 vs `11-inwentaryzacja-r3.tsv`: a vs b). Rozdzielone per linia; rysowanie nazwy idzie przez wartość ustawienia, a nie przez literał:
- `newGameFlow.ts:838`, `:856` — `mapRow.opts[idx] ?? 'Standardowy'` → argument zapytań silnika (`miastaPanstwaMenuForMapLabel`, `civTypesMenuForMapLabel`) → **a** (fallback/klucz).
- `newGameFlow.ts:1286` — `mapSizeMenuLabel` (klucz zapytania, :1293; porównanie `newGameCatalog.ts:498`) → **a**.
- `newGameFlow.ts:2249`, `:2251` — argument `defaultMiastaPanstwaFromMapLabel` / klucz domyślnego → **a**.
- `newGameFlow.ts:2498` — `get('map_size', 'Standardowy')` w `currentQueryInput` → **a**; wiersz dopisany do inwentaryzacji (wcześniej go brakowało).
- Rysowanie: `newGameFlow.ts:2351` `settingOptionText('map_size', p.mapSize)` → `data-setting-map_size-opt-standardowy` (`locales/en/data.ftl:19`). Ta ścieżka nie zawiera literału „Standardowy” w kodzie; wpis allow.json pozostaje z klasą a.

**6. PRZYJMUJĘ.** Potwierdzone: `appendBuildActionButtonsK04b` (`k04b-queue.ts:97`) nie ma wywołań w `src/` ani `src/controller/` (grep: jedyne trafienia to definicja i `tools/dom-harness/run-k04b-units.mjs:358`). Nie jest więc ścieżką produkcyjną. Poprawna ścieżka dla literału: `k06b-kolejki.ts:439/447` → `appendBuildableItemRow` (:96–119) → `dep('appendBuildActionButtons')` (`k06b-deps.ts:21–25`, rzuca „brak delegatu” bez `setK06bDeps`) → `k05b-host.ts:536–545` → `h().rules.appendBuildActionButtons` (`k05b-host.ts:344–347`, rzuca bez `setK05bHost`). `setK06bDeps` wołane tylko w `cityPanelWiring.ts:193` i `k08cWiring.ts:154`; `setK05bHost` tylko w `k08cWiring.ts:134`; `cityPanelWiring.ts` nie jest importowany przez żaden moduł `src/` (importuje go tylko `tools/dom-harness`). Klasyfikacja „nieosiągalne” pozostaje, zmienia się dowód. Wiersze `k05b-karty.ts:203/:620` i `k06b-kolejki.ts:439/447` oznaczone `a-nieosiagalne-harness` z tym łańcuchem. Dodatkowo skorygowane: `k02-units.ts:237` nie dostaje literału „Buduj” (jedyny wywołujący `appendDisabledBuildActionButtons`, `k06b-kolejki.ts:311`, podaje `t('k06b-kolejki-buduj')`).

**7. PRZYJMUJĘ (nit).** `armyStatusBadge` (`sideListHud.css.ts:116`) nie ma wywołań produkcyjnych: jedyni wywołujący to scena harnessu (`tools/dom-harness/i18n-panels-entry.ts:331`) i narzędzie `tools/dom-harness/run-level1a.mjs:694`. Produkcyjna plakietka to `ARMY_STATUS_BADGE` w `armyListHud.ts:29–33` (`alhd-*`). Uzasadnienia czterech wierszy (`sideListHud.css.ts:121–123` i `:122` auto-eksploracja) przepisane z tą informacją; klasa c pozostaje (tekst był PL przed r2). Skorygowano także uzasadnienie wyjątków „stale” w `i18n-panels.exceptions.json` (plakietka armii rysowana przez `ARMY_STATUS_BADGE` w produkcji, nie przez `armyStatusBadge`). Liczba wyjątków bez zmian.

## Zmiany (allowlista)

- `locales/pl/common.ftl`, `locales/en/common.ftl`: +6 kluczy `stock-resource-*` każdy.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts`: scena `stock-resource-labels` (wejście, `plExpect`, `enExpect`).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json`: tekst wyjątku sceny stock (nowy PL), opisy uzasadnień armii i stock; liczba wyjątków 71 bez zmian.
- `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs`: mutacja M13.
- `src-tauri/frontend-v2/tools/i18n-visible-text.allow.json`: `stal` w `k01a-fundament.ts` i `k05b-chipy.ts`.
- `dyspozycje/…/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/`: `11-inwentaryzacja-r3.tsv` (572 wiersze), `15-przeglad-dto-r3.tsv` (tylko końcowe spacje usunięte), `18-operator-r3.md` (dopisek korekt), `20-obrona-r3.md` (ten plik).
- Nie dotykano: `gra/`, Rust, workflow, `src/**` (kod TypeScript bez zmian w tej rundzie), `tools/pin-manifest.json`, `tools/repin-*.json`, `WERSJE.md`, `19-evaluator-r3.md` (plik Evaluatora, nie w commicie). Pliki dodawane jawnie (`git add <ścieżki>`), bez `git add -A`.

## Testy (po zmianach, worktree obrony)

| bramka | wynik |
|---|---|
| `npm run typecheck` | rc 0 |
| `npm run check` | rc 0 (`verify-repin-ui3-copies niezgodnych=0`, `verify-repin-r4-exclusions niezgodnych=0`) |
| `npm run test:i18n` | rc 0 |
| `npm run harness:i18n` | WYNIK: PASS; wyjątki użyte 71 (stale 71, untranslated 0); klucze en=4725 pl=4621 (tylko en=104, bez zmian względem bazy); detektor: wykryte 4855, niewykryte 84 |
| `npm run harness:newgame` | rc 0; oczekiwane=124, nieoczekiwane=0 |
| `node --test` (src i tools) | 281/281 (po dopisaniu `stal` do allow.json; przed tym 280/281) |
| `npm run harness:i18n:mutate` | M1–M13: 13/13 CZERWONE (oczekiwane), rc 0 |
| `git diff --check` (worktree) | rc 0 |
| `git diff --check 5c99618…HEAD` | rc 0 (sprawdzone po commicie) |
| cargo | nie uruchamiano (brak zmian w Rust); brak katalogu `.target` do usunięcia |

Uwaga: wiersze `klucze en/pl` rosną o 6 (en 4719→4725, pl 4615→4621); różnica 104 między językami istnieje w bazie.

## BLOKADY i decyzje dla Evaluatora

1. Zawężenie GOAL (zarzut 3): do akceptacji Evaluatora. Bez akceptacji wymagany pełny przegląd 191 pól DTO, blok C i treści zdarzeń. K1 zostaje otwarte w każdym wariancie do tego czasu.
2. Pozycja 24: 191 pól DTO nie-zbadana, blok C, treść zdarzeń silnika, komunikaty mostu w logach, teksty z Rusta w widoku.
3. Pozycja 23 (odświeżanie widoków): stale 71 — wpięcie w `main.ts` (`refreshTranslatedViews`) poza allowlistą; bez zmian.
4. Luka detektora PL (tokeny z myślnikiem, np. „auto-eksploracja”) — obejście przez `enExpect`; poprawka ogólna poza zakresem.
5. Trailer commitu: dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`, reguła atrybucji sesji podaje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. W commicie użyto wariantu z reguły sesji, z linią `Claude-Session`. Rozstrzyga orkiestrator (jak w r3).
6. K7 (CI na gałęzi): NIE WYKONANO — push i CI wyłącznie przez dział.

## Kryteria końca (stan po obronie)

- K1: NIE zamknięte (zarzut 3). Klasy a/b/c kompletne dla wierszy skanera i listy allow.json; blok A (191 pól) i treść zdarzeń nie.
- K2: klasa c przeniesiona do Fluent, także sześć surowców magazynu (r4). Wpisy c usunięte z allow.json.
- K3: etykiety surowców tłumaczone po stronie UI (`stockResourceText`); tekst silnika poza zakresem zbadania (pozycja 24).
- K4: stale 71, wymienione w pozycji 23.
- K5: bramki zielone; liczby wyłączeń bez podnoszenia (71, 287 wyłączeń ui3, 946 r4 — bez zmian).
- K6: harness rozszerzony o scenę stock (PL-bajt i EN-węzeł), mutacja M13 czerwona.
- K7: NIE WYKONANO.

## Po commicie

Zakres `git diff --check 5c99618…HEAD`: po commicie rc 0; `git show --check` dla tego commita także rc 0.

NASTĘPNY KROK: Evaluator (runda 4): ocena odpowiedzi 1–7, akceptacja zawężenia GOAL (zarzut 3), zamknięcie pozycji 24 lub jej jawne zachowanie. Potem Final Control i integracja po osobnej autoryzacji.

RUNDY: 3/5 (obrona r3; następny etap: Evaluator r4)
DEPLOY/PUSH: NIE WYKONANO
