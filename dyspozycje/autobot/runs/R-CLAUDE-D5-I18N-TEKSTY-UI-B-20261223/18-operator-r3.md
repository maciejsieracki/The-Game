# 18-operator-r3 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst jest bajt w bajt taki jak przed zmianą.

Baza: HEAD gałęzi `claude-wip/d5-teksty-ui-b` przed rundą = `03eae9c73` (obrona r2). Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-ui-b`. SHA końcowego commita: pole `commit` wyniku (ten plik jest w tym commicie, więc jego treść nie zawiera SHA).

## Ustalenia Final Control r2 — odpowiedzi

1. **Złoto — wykonane, z odstępstwem od dosłownej poprawki.** Zamiast zmiany `locales/pl/common.ftl:40` na „Złoto (surowiec)” dodano dedykowany klucz `stock-resource-zloto` (PL „Złoto (surowiec)”, EN „Gold (resource)”) w `locales/{pl,en}/common.ftl`. Powód: `tile-resource-zloto` nie jest używany tylko przez etykiety magazynu. `src/ui/hexTileYieldSection.ts:37–41` (`named(t, 'tile-resource', key)`) i `:105`, `:144` budują z niego linię plonów kafelka („+N Złoto/t”). Zmiana wartości PL tego klucza zmieniłaby PL tekst na kafelku, czyli naruszyłaby GOAL (PL bajt w bajt). `src/ui/cityPanel/k04-stock.ts` `stockResourceText`: najpierw `stock-resource-<slug>`, potem `tile-resource-<slug>`, potem etykieta DTO. Pozostałe 8 kluczy magazynu zgodne z magazynem silnika (sprawdzone): `rust-port/engine/data/derived/building-cost-params.json` → magazyn.etykiety: drewno „Drewno”, kamien „Kamień”, glina „Glina”, ruda „Ruda”, ruda_zelaza „Ruda żelaza”, ruda_cyny „Ruda cyny”, sol „Sól”, kon „Koń” — wszystkie równe PL wartościom `tile-resource-*` (`locales/pl/common.ftl:33–41`). Zarzut „sol, kon do potwierdzenia” zamknięty. Dla `braz`, `zelazo`, `cegla`, `ceramika`, `stal`, `wegiel` brak klucza → etykieta DTO (jak dotąd).
   Teza r2 „zgodność PL zweryfikowana dla Złoto (terrain_map.rs:193–197, turn_economy_wire.rs:342)” była fałszywa (wskazane pliki to tabele plonów). Odnotowane.

2. **Przegląd źródła (b) — częściowy, pełna lista pól zapisana jako nie zbadana.** `15-przeglad-dto-r3.tsv`, blok A: wszystkie **203** pola tekstowe DTO z `src/viewmodel/types.ts` (AST, typy `string`, `string | null`, `string[]`, `Record<_, string>`); każde z miejscem użycia (grep) i klasą:
   - a (pole nieczytane w src): **11**;
   - b (zweryfikowane): **1** (`powerHudLabelPl` → `mocLabel`, `data-power-label-moc`, `data.ftl:9`);
   - nie-zbadana: **191** — uzasadnienie: ścieżka rysowania nie prześledzona w tej rundzie; grep dla części pól trafia w linie z wywołaniem tłumaczenia, ale nie wykazano, że tłumaczy właśnie to pole (klasa wstępna z grep nie jest dowodem); pozycja 24.
   Blok B: przegląd r2 zachowany. Blok C — jawnie nie zbadane (pozycja 24): komunikaty mostu w logach (`console.*`), teksty z Rusta w widoku, pola obiektów zagnieżdżonych poza typem tekstowym.

3. **Dokumentacja allow.json — cztery wpisy opisane (bez usuwania).** Plik `tools/i18n-visible-text.allow.json` nie zmieniony w tej rundzie.
   - „Standardowy” (allow.json:249): klasa **a** (wartość danych rozmiaru mapy, klucz wejściowy zapytań i silnika). Miejsca użycia: `src/ui/newGameFlow.ts:838, 856, 1286, 2249, 2251, 2498`. Widoczna nazwa w EN idzie przez `data-setting-map_size-opt-standardowy` (`locales/en/data.ftl:19`, „Standard”).
   - „casus belli” (allow.json:291): klasa **a**, wzorzec klasyfikatora zdarzeń, `src/ui/sidePanelEventTabs.ts:63`; nie jest rysowany.
   - „pokoj zawarty” (allow.json:300): klasa **a**, wzorzec klasyfikatora, `src/ui/sidePanelEventTabs.ts:62`.
   - „wypowiada wojn” (allow.json:310): klasa **a**, wzorzec klasyfikatora, `src/ui/sidePanelEventTabs.ts:61`.

4. **K6 — asercje PL-bajt i ponowna mutacja — wykonane.** `tools/dom-harness/i18n-panels-entry.ts` + `i18n-panels.mjs`: nowe pola sceny `plExpect` (fragment musi wystąpić dosłownie w PL przed przełączeniem i po powrocie na PL) oraz `enExpect` (węzeł tekstu EN po odczycie modułu, dokładne dopasowanie):
   - `diplomacy-placeholder`: PL „Hunowie”, „Chińczycy”, „Grecy”, „Egipcjanie”;
   - `army-status-badges`: PL „w garnizonie”, „ufortyfikowana w polu”, „uśpiona”, „auto-eksploracja”;
   - `stock-resource-labels`: PL „−3 Drewno · −2 Kamień · −1 Złoto (surowiec)” (scena rozszerzona o `zloto`);
   - `army-list-autoexplore` (nowa scena, `createArmyListHud` z `src/ui/armyListHud.ts`): PL „auto-eksploracja”, EN węzeł „auto-exploring”.
   Literały PL odpowiadają wartościom sprzed zmiany (base 5c99618 i etykiety DTO). Wyjątki „stale” (pozycja 23): 64 → 71 (+7 dla listy armii, tekst etykiet surowców zaktualizowany). `untranslated`: 0.
   Mutacje (`harness:i18n:mutate`, M1–M12): wszystkie CZERWONE. Nowe/zmienione: **M10** (usunięty lookup `tile-resource` w `stockResourceText`) — czerwień w EN („−1 Gold (resource)”, „Drewno”); **M11** (usunięty lookup `stock-resource-zloto`) — czerwień na PL-bajt („…−1 Złoto (surowiec)” nie występuje); **M12** (cofnięte `alhd-auto-eksploracja` w `armyListHud.ts`) — czerwień „brak węzła tekstu „auto-exploring””. M12 początkowo przechodził, bo detektor PL pomija tokeny z myślnikiem (`IDENT_TOKEN` w `wordsOf`, ta sama luka co r2 pkt 6) i podciąg „auto-exploring” trafiał w tytuł wiersza; dlatego dodano dokładne dopasowanie węzła EN. Luka detektora (tokeny z myślnikiem) pozostaje — opisana, nie naprawiana w tej rundzie.

5. **Klasyfikacja „Buduj” — przeklasyfikowane.** `src/ui/cityPanel/k05b-karty.ts:203` i `:620` → klasa **a-nieosiagalne-harness** (w `11-inwentaryzacja-r3.tsv`). Dowód: łańcuch `k05b-host.ts:545 → h().rules.appendBuildActionButtons` nie ma implementacji w src; `setK05bHost` wołany tylko z `src/controller/k08cWiring.ts:134`; `k08cWiring.ts` importowany tylko przez `src/controller/cityPanelWiring.ts`; `cityPanelWiring.ts` nie jest importowany przez `src/main.ts` ani żaden moduł src (wzmianka w `cityPanelGuards.ts` jest komentarzem), tylko przez `tools/dom-harness/run-k09b-wiring.mjs`, `gen-k09b-k06b-delegates.mjs`, `mutate-k09b.mjs`. Rzeczywiste rysowanie „Buduj” w produkcji idzie przez `k04b-queue.ts:126` i `k02-units.ts:237` (klasa b, bez zmian).

6. **Skaner i liczenie inwentaryzacji — korekta.** Twierdzenie r2 „562 = 561 ze skanu + 1 ręczny” było niepoprawne: nie da się tego odtworzyć. Polecenie i wynik na tym drzewie:
   `cd src-tauri/frontend-v2 && node tools/i18n-visible-text-scan.mjs <wyjście.tsv>` → `wierszy=554 unikalnych(plik,tekst)=421`; powody: diakryt 93, slowo-pl 462, spojnik 12, zgodny-z-PL 155, bez-znakow 50.
   Inwentaryzacja `11-inwentaryzacja-r3.tsv` = **563 wiersze** = 538 (wiersze skanera dopasowane 1:1 po plik+linia+tekst) + 16 (literały HTML z `sceneTimingReport.ts` ×12, `perfReport.ts` ×1, `defensywny` ×3: ten sam literał, inwentaryzacja zapisuje go z podwójnymi cudzysłowami CSV, skaner bez) + 9 (teksty przeniesione do Fluent, nieobecne w skanerze). Klasy: a 456, a-nieosiagalne-harness 2, b 96, c 9.
   Nowa klasa c wykryta w tej rundzie: `src/ui/armyListHud.ts:33` — literał „auto-eksploracja” w plakietce `ARMY_STATUS_BADGE`, widoczny w EN (używany w `sideListBadgeHtml`, `armyListHud.ts:221`). Przeniesiony do `t('alhd-auto-eksploracja')` (PL „auto-eksploracja”, EN „auto-exploring”, `locales/{pl,en}/ui-panels3.ftl`). Twierdzenie r2 „pozostałe c: 0” było fałszywe; r2 nie zinwentaryzował tego wiersza.

7. Zarzuty 1, 3, 7 r2 — bez zmian (zweryfikowane w rundzie 2 i potwierdzone w tej rundzie).

## Zmiany (allowlista)

- `locales/pl/common.ftl`, `locales/en/common.ftl`: +1 klucz `stock-resource-zloto` każdy (PL „Złoto (surowiec)”, EN „Gold (resource)”).
- `locales/pl/ui-panels3.ftl`, `locales/en/ui-panels3.ftl`: +1 klucz `alhd-auto-eksploracja` każdy (PL „auto-eksploracja”, EN „auto-exploring”).
- `src-tauri/frontend-v2/src/ui/cityPanel/k04-stock.ts`: `stockResourceText` — dwa poziomy klucza (zarzut 1).
- `src-tauri/frontend-v2/src/ui/armyListHud.ts`: jedna linia `autoExplore` → `get text() { return t('alhd-auto-eksploracja'); }`. Plik przypięty w `tools/repin-ui3-manifest.json`; `verify-repin-ui3-copies niezgodnych=0`, bez zmiany sha w pin-manifest.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts`: pola `plExpect`/`enExpect`; scena `army-list-autoexplore`; `zloto` w `stock-resource-labels`.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.mjs`: asercje PL-bajt i EN-węzeł.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json`: stale 64 → 71; tekst wyjątku stock zaktualizowany.
- `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs`: M10 przepisana, M11 i M12 nowe.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/`: `11-inwentaryzacja-r3.tsv` (563 wiersze), `15-przeglad-dto-r3.tsv` (blok A 203 pól), `18-operator-r3.md` (ten plik).
- Nie dotykano: `gra/`, Rust, workflow, `tools/pin-manifest.json`, `tools/repin-*.json`, `WERSJE.md`, `allow.json`, `git add -A` (pliki dodawane jawnie).

## Testy (po zmianach)

| bramka | wynik |
|---|---|
| `npm run typecheck` | rc 0 |
| `npm run check` | rc 0 (`verify-repin-ui3-copies niezgodnych=0`, `verify-repin-r4-exclusions niezgodnych=0`) |
| `npm run test:i18n` | rc 0, pass 7, fail 0 |
| `npm run harness:i18n` | PASS; wyjątki użyte 71 (stale 71, untranslated 0); klucze en=4719 pl=4615; użyte w src 4474, brak w en 0, brak w pl 0; wall 2122 ms, CPU 1616 ms |
| `npm run harness:newgame` | rc 0; oczekiwane=124, nieoczekiwane=0 |
| `node --test` (38 plików *.test.mjs/ts w src i tools) | 281/281 |
| `tools/i18n-visible-text.test.mjs` | w 281/281 |
| `npm run harness:i18n:mutate` | M1–M12 wszystkie CZERWONE (12/12) |
| `git diff --check` | rc 0 |
| cargo | nie uruchamiano (brak zmian w Rust); brak `.target` do usunięcia |

Przed rundą (dla porównania): harness PASS, 64 stale, klucze en=4717 pl=4613.

## BLOKADY i decyzje dla Evaluatora

1. Odstępstwo od pkt 1 (klucz `stock-resource-zloto` zamiast zmiany `tile-resource-zloto`): uzasadnione w pkt 1 powyżej (PL linii plonów kafelka). Decyzja Evaluatora, czy akceptować.
2. Pozycja 24 (DTO/silnik): 191 pól `nie-zbadana` z bloku A, komunikaty mostu w logach, teksty z Rusta w widoku. Wymaga osobnego przeglądu; nie blokuje zamknięcia klas a/b/c widocznych na sprawdzonych ekranach.
3. Pozycja 23 (odświeżanie widoków): stale 71 — panel dyplomacji (17), plakietki armii (3), lista armii (7 nowych), etykiety surowców kosztu (1). Wymaga wpięcia w `main.ts` (`refreshTranslatedViews`), poza allowlistą.
4. Luka detektora PL (tokeny z myślnikiem, np. „auto-eksploracja”) — obejście przez `enExpect`; ogólna poprawka detektora poza zakresem tej rundy.
5. K7 (CI na gałęzi): NIE WYKONANO — push i CI wyłącznie przez dział.
6. Trailer commitu: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`, reguła atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wariantu z reguły sesji (jak w r2) plus linii `Claude-Session`; do rozstrzygnięcia przez Evaluatora.

NASTĘPNY KROK: Evaluator (runda 3) ocenia odstępstwo pkt 1 oraz korektę liczenia pkt 6 (563 zamiast 562), klasę „Buduj” (pkt 5), nową klasę c w armyListHud (pkt 6) i bramki M10–M12. Po zamknięciu: K7 przez dział, potem integracja po osobnej autoryzacji.

RUNDY: 3/5

DEPLOY/PUSH: NIE WYKONANO

## Korekty po obronie r3 (20-obrona-r3.md, zarzuty Evaluatora 1–7)

Ta sekcja koryguje pozycje powyżej; treść pkt 1–7 wyżej nie jest kasowana (zachowana jako zapis rundy).

- **Tabela testów, `git diff --check`:** przed poprawką rc 2 (białe znaki w `15-przeglad-dto-r3.tsv`:2, :206, :220 — nagłówki bloków). Po poprawce rc 0 (także `git diff --check 5c99618..HEAD` na commicie obrony). Wpis „rc 0” w tabeli powyżej był błędny.
- **Pkt 3 „Standardowy”:** rozdzielone per linia. Wszystkie sześć miejsc (`newGameFlow.ts:838, 856, 1286, 2249, 2251, 2498`) to fallback wartości lub klucz wejściowy zapytań silnika → klasa **a**. Rysowanie nazwy rozmiaru mapy idzie przez `settingOptionText('map_size', p.mapSize)` w `newGameFlow.ts:2351` (wartość ustawienia, nie literał) → `data-setting-map_size-opt-standardowy`. W inwentaryzacji wiersz 2498 dopisany (wcześniej go brakowało).
- **Pkt 5 „Buduj”:** `k04b-queue.ts:126` NIE jest produkcyjnym miejscem rysowania: `appendBuildActionButtonsK04b` (k04b-queue.ts:97) nie ma wywołań w `src/` ani w `src/controller/`. Łańcuch produkcyjny dla literału to `k06b-kolejki.ts:439/447` → `appendBuildableItemRow` (k06b-kolejki.ts:96-119) → `dep('appendBuildActionButtons')` (k06b-deps.ts:21-25, rzuca bez `setK06bDeps`) → `k05b-host.ts:536-545` → `h().rules` (k05b-host.ts:344-347, rzuca bez `setK05bHost`). `setK06bDeps` jest wołane tylko w `cityPanelWiring.ts:193` i `k08cWiring.ts:154`; `setK05bHost` tylko w `k08cWiring.ts:134`; `cityPanelWiring.ts` nie jest importowany przez żaden moduł `src/` (tylko `tools/dom-harness`). Klasa „a-nieosiagalne-harness” pozostaje, teraz także dla `k06b-kolejki.ts:439/447`. Wpisy `k05b-karty.ts:203/:620` i `k02-units.ts:237` (w uzasadnieniu) skorygowane w `11-inwentaryzacja-r3.tsv`.
- **Liczba wierszy „b: valueLabel / i18nValues KEYS”:** dokładnie **52** (nie 55). Dla każdego wiersza sprawdzono miejsce rysowania: 26 zostało klasą b z miejscem `plik:linia`, 26 przeklasyfikowano na a (identyfikator, klucz sekcji/akcji/typu, nazwa funkcji, stała nieużywana). Szczegóły w `11-inwentaryzacja-r3.tsv` i w 20-obrona-r3.md, pkt 4.
- **Klasa c dla etykiet magazynu:** dopisano wiersze dla `Cegła`, `Ceramika`, `Brąz`, `Żelazo`, `Stal`, `Węgiel` (źródło: `rust-port/engine/data/derived/building-cost-params.json:40-47`). Dodano klucze `stock-resource-*` (zarzut 2).
- **Liczby po obronie:** inwentaryzacja 572 wiersze (a 488, a-nieosiagalne-harness 4, b 65, c 15); pozostałe liczby z sekcji „Testy” są nadal aktualne, poza `node --test`, które po obronie daje 281/281 (test `converted files keep no visible Polish literal` wymagał wpisu `stal` w allow.json, zob. 20-obrona-r3.md, zarzut 2 — skutek uboczny).
- **K1 nadal NIE zamknięte** (191 pól DTO nie-zbadana, blok C, treść zdarzeń). Zob. 20-obrona-r3.md, zarzut 3.
