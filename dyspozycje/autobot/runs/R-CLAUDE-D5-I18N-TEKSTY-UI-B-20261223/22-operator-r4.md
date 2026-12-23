# 22-operator-r4 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL (zawężony, bez zmian względem 20-obrona-r3 linia 35; akceptacja po stronie człowieka, pozycja 3): W trybie EN na ekranach sprawdzonych w harnessie `harness:i18n` nie ma widocznych polskich tekstów interfejsu poza listą wyjątków „stale” (83, pozycja 23); w trybie PL każdy tekst bajt w bajt jak przed zmianą. Niesprawdzone: pozostałe widoki, treść zdarzeń silnika, komunikaty mostu w logach, teksty z Rusta w widoku, 191 pól DTO z bloku A, blok C. Uwaga r4 (pozycja 2): większość wierszy inwentaryzacji leży w modułach nieosiągalnych z `src/main.ts`.

Baza rundy: HEAD gałęzi `claude-wip/d5-teksty-ui-b` przed rundą = `b8ffdf4bc` (obrona r3). Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-ui-b`. SHA końcowego commita: pole `commit` wyniku (ten plik jest w tym commicie, więc nie zawiera własnego SHA).

## Zakres rundy

Zmieniono wyłącznie:
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts` (4 nowe sceny, wspólna mapa etykiet DTO);
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json` (12 nowych wpisów „stale” z uzasadnieniem);
- `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs` (mutacje M14–M17);
- `dyspozycje/…/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/`: `11-inwentaryzacja-r4.tsv` (nowy, = r3 + kolumna `osiagalny_z_main` + uzasadnienia z pkt 6), `22-osiagalnosc-r4.tsv`, `22-osiagalnosc-r4-skrypt.py`, `22-operator-r4.md`.

Nie dotykano: `src/` (kod produkcyjny bez zmian w tej rundzie), `locales/`, `tools/i18n-visible-text.allow.json`, `tools/pin-manifest.json`, `tools/repin-*.json`, `gra/`, Rust, `WERSJE.md`, workflow. Pliki `19-evaluator-r3.md` i `21-final-control-r3.md` pozostają nieśledzone i nie są częścią commita.

## Odpowiedzi na ustalenia Final Control r3 (21-final-control-r3.md)

**1. [important, K6] — NAPRAW.** Dodano przypadki harnessu dla czterech zmienionych wywołań:
- `stock-cost-chips`: `buildingStockCostChipsHtml` (k04-stock.ts:108–111, bez kontekstu miasta); PL „1 Brąz”, „2 Cegła”, „4 Węgiel”; EN „1 Bronze”, „2 Brick”, „4 Coal”.
- `city-resource-strip`: `appendCityResourceStockStripK04b` (k04b-stock.ts:38), atrybut `title` chipu; PL „title: Brąz”, „title: Żelazo”; EN „title: Bronze”, „title: Iron”.
- `recruit-resource-strip`: `appendRecruitMilitaryResourceStripK04b` (k04b-stock.ts:101), epoka i `title`; PL „Epoka Brąz”, „title: Żelazo — pula państwa”; EN „Era Bronze”, „title: Iron — state pool”.
- `queue-missing-stock-title`: `appendBuildActionButtonsK04b` (k04b-queue.ts:131), tytuł przycisku przy brakach; PL „title: Brakuje w magazynie: 2 Brąz, 1 Żelazo”; EN „title: Missing from storage: 2 Bronze, 1 Iron”.

Każda scena ma `plExpect` (fragment PL, sprawdzany przed przełączeniem i po powrocie na PL) i `enExpect` (dokładny węzeł lub atrybut EN po ponownym odczycie). Wspólna mapa `STOCK_LABELS_DTO` (etykiety z `building-cost-params.json`, magazyn.etykiety) jest też używana przez istniejącą scenę `stock-resource-labels`; treść tej sceny bez zmian.

Mutacje (każda cofa jedno wywołanie do etykiety DTO `stockLabels[k] ?? k`):
- M14 `k04-stock.ts` (buildingStockCostChipsHtml) — CZERWONA, pierwszy błąd: „po przełączeniu na EN żaden tekst się nie zmienił (K2)”;
- M15 `k04b-stock.ts:38` (pasek miasta) — CZERWONA, ten sam typ błędu;
- M16 `k04b-stock.ts:101` (pasek rekrutacji) — CZERWONA, pierwszy błąd: „polski tekst w EN po odczycie modułu: „title: Brąz — state pool””;
- M17 `k04b-queue.ts:131` (tytuł przycisku) — CZERWONA, pierwszy błąd: „polski tekst w EN po odczycie modułu: „title: Missing from storage: 2 Brąz, 1 Żelazo””.

Skutek uboczny (zgłaszam): w czterech nowych scenach 12 tekstów jest nadal po polsku po samym przełączeniu na EN, przed ponownym odczytem (sprawdzenie „stale”). Sceny nie mają wpięcia odświeżania w `main.ts` (`appWiring` pusty), a moduły nie są osiągalne z `src/main.ts` (pkt 2). Dodano 12 wpisów „stale” z uzasadnieniem (pozycja 23): 71 → 83. Po ponownym odczycie w EN nie ma polskiego tekstu ani „untranslated”.

**2. [important, dokumentacja] — NAPRAW.** Osiągalność z wejścia aplikacji policzona statycznie (`22-osiagalnosc-r4-skrypt.py`, kopia w runs/):
- wejście: `index.html` → `<script type="module" src="/src/main.ts">`; graf importów statycznych i dynamicznych `import()` w `src/**`, rozwiązywanie ścieżek względnych (`.ts`, `.js`, `index`);
- wynik: 76 modułów (zgodnie z Final Control). Analiza statyczna, bez uruchomienia bundle; importy o nazwie wyliczanej w runtime nie są wykrywane.

Wynik dla inwentaryzacji (`11-inwentaryzacja-r4.tsv`, kolumna `osiagalny_z_main`; plik zbiorczy `22-osiagalnosc-r4.tsv`):
- wiersze w plikach osiągalnych: 145 z 572 (19 plików): a 115, b 25, c 5;
- wiersze w plikach nieosiągalnych: 427 (66 plików): a 373, a-nieosiagalne-harness 4, b 40, c 10.
- Osiągalne z main (wybór): `ui/formatPl.ts` (11 b), `ui/newGameFlow.ts` (10 b), `controller/foundFirstCity.ts` (3 b), `controller/saveLoad.ts` (1 b), `ui/armyListHud.ts`, `ui/sideListHud.css.ts`.
- Nieosiągalne z main: wszystkie `ui/cityPanel/*` z inwentaryzacji (w tym k01a-fundament, k02-units, k04-stock, k04b-stock, k04b-queue, k05b-karty, k05b-chipy, k05b-host, k06b-kolejki, k06b-jednostki, k06b-deps), `controller/cityPanelWiring.ts`, `controller/k08cWiring.ts`, `ui/cityUxFrame.ts`, `ui/sidePanelEventTabs.ts`, `ui/diplomacyPanel.ts`.
- Osiągalność na poziomie funkcji: `sideListHud.css.ts` jest osiągalny z main, ale `armyStatusBadge` (wiersze :121–123, :122) nie ma wywołań produkcyjnych (r3 pkt 7). Te wiersze są nieosiągalne także na poziomie funkcji.

Korekty sformułowań (poprzednie raporty pozostają zapisem rundy):
- r2 pkt 2 i 6 oraz r3 (18-operator-r3 pkt 5, 20-obrona-r3 pkt 6) nazywały ścieżki k04/k04b/k05b/k06b „osiągalnymi” lub „produkcyjnymi”. Poprawnie: są to ścieżki wywołań w kodzie, osiągalne tylko z harnessu; NIE są osiągalne z wejścia aplikacji (`src/main.ts`).
- „osiągalny” w 20-obrona-r3 pkt 6 odnosi się do wywołań w `src/`, nie do grafu aplikacji.
- Wniosek o `k04b-queue.ts:126` (r3 pkt 5: wywołanie nieprodukcyjne) pozostaje prawdziwy i jest uzupełniony tym ustaleniem.
- GOAL nie rozszerzono: pozostaje ograniczony do scen harnessu.

**3. [decyzja, DO DECYZJI CZŁOWIEKA] — NIE ZMIENIANO.** Operator nie rozstrzyga. K1 pozostaje NIE zamknięte: 191 z 203 pól DTO (blok A), blok C i treść zdarzeń nie zbadane. Pkt 2 dodaje argument do decyzji: większość inwentaryzacji (427/572 wierszy) jest poza grafem `src/main.ts`, więc zawężony GOAL i zakres sprawdzonych scen wymagają świadomej akceptacji.

**4. [nit] — LEGENDA.** Klasy w `11-inwentaryzacja-r4.tsv`:
- `a` — identyfikator, klucz, wartość wewnętrzna, nazwa funkcji lub wzorzec klasyfikatora; tekst nie jest rysowany jako tekst interfejsu (wzorce zdarzeń: patrz pkt 6);
- `a-nieosiagalne-harness` — klasa techniczna spoza schematu a/b/c: literał rysowany w funkcji, której łańcuch wywołań kończy się w delegacie bez implementacji produkcyjnej (`k05b-karty.ts:203, :620`; `k06b-kolejki.ts:439, :447`; łańcuch w 18-operator-r3 pkt 5 i 18-operator-r3 „Korekty”). W zakresie liczy się jak `a`, ale jest odnotowana osobno; wszystkie cztery wiersze leżą w plikach nieosiągalnych z `src/main.ts`;
- `b` — tłumaczony w chwili rysowania; miejsce `plik:linia` podane w wierszu;
- `c` — widoczny po polsku w EN; przeniesiony do Fluent albo opisany w pozycji 23/24.
- „nie-zbadana” (pozycja 24) jest statusem zakresu, nie klasą; występuje tylko w `15-przeglad-dto-r3.tsv`.

**5. [nit, K5] — SUMY OD BAZY 5c99618.**
- `tools/i18n-visible-text.allow.json`: 237 → 241 netto (+4). Dodane 6: `stal` ×2 (`k01a-fundament.ts:636`, `k05b-chipy.ts:126`), `Standardowy` (`newGameFlow.ts:2498`), `casus belli`, `pokoj zawarty`, `wypowiada wojn` (`sidePanelEventTabs.ts:61–63`). Usunięte 2: `Chińczycy`, `Grecy` (`diplomacyPanel.ts:207–210`).
- Wyjątki „stale” harnessu: 43 → 83 netto (+40). Z tego +28 w r2–r3 (diplomacy-placeholder 17, army-list-autoexplore 7, army-status-badges 3, stock-resource-labels 1) i +12 w r4 (pkt 1).
- Zdanie „bez podnoszenia” z 20-obrona-r3 dotyczy tylko r3. W r4 stale podniesiono o 12, każdy wpis ma `reason` i klasę (pozycja 23).

**6. [nit] — UZASADNIENIA KLASY a.**
- Zrobione: 26 wierszy `src/ui/sidePanelEventTabs.ts` (linie 50, 55, 56, 61, 62, 63, 68, 69, 70, 71; wzorce `DIPLO_PROPOSAL_RE`, `SHORTAGE_RE`, `DIPLO_PHRASE_RE`, `IMPORTANT_RE`). Uzasadnienie: wzorzec klasyfikatora zdarzeń, nierysowany; dopasowuje tekst zdarzenia silnika (title+subtitle), który jest rysowany i nie jest zbadany → pozycja 24. Klasa `a` utrzymana, bo sam wzorzec nie jest tekstem interfejsu; zbadanie treści przeniesione do pozycji 24. Liczby klas bez zmian.
- Niezrobione (otwarte, nit): pozostałe 462 wiersze klasy `a` nadal mają uzasadnienie generyczne „identyfikator/wartość/klucz (kontekst: …)”. Miejsce użycia jest podane w każdym wierszu, ale reguła zbiorcza nie została sprawdzona próbą 20 wierszy. Nie zamykam tej pozycji.

**7. [nit, K4] — POZYCJA 23 (odświeżanie widoków, wyjątki „stale”).** Dispatch podawał 43 (stan 5c99618). Stan r4: 83.
- Stan bazowy 43: hud-bottom-bar 7, city-list 15, city-exit-footer 3, city-section-title 2, city-build-list 4, city-build-list-rival 4, new-game-flow 8.
- Dodane w r2–r3 (28): diplomacy-placeholder 17, army-list-autoexplore 7, army-status-badges 3, stock-resource-labels 1.
- Dodane w r4 (12): stock-cost-chips 3, city-resource-strip 4, recruit-resource-strip 3, queue-missing-stock-title 2.
- Każdy wpis: scena, tekst i uzasadnienie w `i18n-panels.exceptions.json`. Brak wpięcia odświeżania w `main.ts` dla wszystkich tych scen. Nie naprawiano (zgodnie z dispatchem).

## Inwentaryzacja r4

`11-inwentaryzacja-r4.tsv`: 572 wiersze (bez zmiany liczby), klasy: a 488, a-nieosiagalne-harness 4, b 65, c 15. Zmiany względem r3: kolumna `osiagalny_z_main` (tak/nie) oraz uzasadnienia 26 wierszy klasy a z pkt 6. Plik r3 pozostaje bez zmian jako zapis rundy.

## Testy (worktree po zmianach, `b8ffdf4bc` + zmiany r4)

| bramka | wynik |
|---|---|
| `npm run typecheck` | rc 0 |
| `npm run check` | rc 0 (`verify-repin-ui3-copies niezgodnych=0`; `verify-repin-r4-exclusions plików=12 wyłączeń=946 niezgodnych=0`) |
| `npm run test:i18n` | rc 0 |
| `npm run harness:i18n` | PASS; wyjątki użyte 83 (stale 83, untranslated 0); klucze en=4725 pl=4621; cztery nowe sceny OK |
| `npm run harness:newgame` | rc 0; oczekiwane=124, nieoczekiwane=0 |
| `node --test` (src i tools) | 281/281, fail 0 |
| `npm run harness:i18n:mutate` | M1–M17: 17/17 CZERWONE (w tym nowe M14–M17), rc 0 |
| `git diff --check` | sprawdzone po commicie (zakres rundy) |
| cargo | nie dotyczy (brak zmian w Rust); brak katalogu `.target` do usunięcia |

Uwaga: harness:i18n uruchomiono po ostatniej zmianie wyjątków; testy node i bramki npm uruchomiono na tym samym stanie drzewa.

## Zmiany (allowlista)

- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts` (allowlista: `tools/dom-harness/**`)
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json`
- `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs`
- `dyspozycje/…/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/`: `11-inwentaryzacja-r4.tsv`, `22-osiagalnosc-r4.tsv`, `22-osiagalnosc-r4-skrypt.py`, `22-operator-r4.md`

## BLOKADY i decyzje

1. K1 — decyzja człowieka (pkt 3): zaakceptować zawężony GOAL albo nakazać pełny przegląd 191 pól, bloku C i treści zdarzeń.
2. K7 (CI na gałęzi) — NIE WYKONANO: push i CI wyłącznie przez dział.
3. Pozycja 24 — 191 pól DTO nie-zbadana, blok C, treść zdarzeń silnika, komunikaty mostu, teksty z Rusta w widoku.
4. Pozycja 23 — 83 wyjątki „stale” (wpięcie odświeżania w `main.ts` poza allowlistą).
5. Osiągalność (pkt 2) — 427 z 572 wierszy poza grafem `src/main.ts`.
6. Trailer commita: dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`; reguła atrybucji sesji podaje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wariantu sesji i linii `Claude-Session` (jak w r2 i r3). Rozstrzyga orkiestrator.

## Kryteria końca (stan po r4)

- K1: NIE zamknięte (pkt 3).
- K2: spełnione (bez zmian w r4).
- K3: częściowo; tekst silnika poza zakresem zbadania (pozycja 24).
- K4: spełnione jako lista: 83 wyjątki „stale”, pozycja 23.
- K5: bramki zielone; podniesienia z klasą i uzasadnieniem: allow.json netto +4 (pkt 5), stale +12 w r4 (pkt 1).
- K6: spełnione w literze dla czterech wywołań (cztery sceny i mutacje M14–M17); ekrany poza harnessem wymienione w pkt 2.
- K7: NIE WYKONANO.

## Następny krok

Evaluator r4: ocena pkt 1–7 i wpisu w pkt 6 („Niezrobione”). Decyzja człowieka: pkt 3 (zawężony GOAL albo pełny przegląd K1). Dopiero potem Final Control r4 i integracja po osobnej autoryzacji.

RUNDY: 4/5
NASTĘPNY KROK: Evaluator r4 → Final Control r4; decyzja człowieka w sprawie K1 (pozycja 3).
DEPLOY/PUSH: NIE WYKONANO
