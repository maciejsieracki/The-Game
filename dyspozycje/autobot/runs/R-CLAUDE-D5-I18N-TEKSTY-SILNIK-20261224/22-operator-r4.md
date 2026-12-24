# 22 — Operator r4 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Wiadomo na podstawie pomiaru, które teksty silnika pokazują się po polsku w wersji angielskiej, a te, które da się przetłumaczyć po stronie UI, są przetłumaczone.
RUNDA: 4/5 (dopisek „runda 4”, punkty Q1–Q4 z 00-dispatch.md; baza rundy: commit 270f3ff63, gałąź claude-wip/d5-teksty-silnik, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-silnik)

## ZMIANY / COMMIT

Commit na gałęzi lokalnej claude-wip/d5-teksty-silnik, bez push. Pełny SHA jest w polu `commit` odpowiedzi strukturalnej.
Trailery commita: zgodnie z atrybucją systemową (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linia `Claude-Session`), a nie dosłowną linią z dispatchu. Ta sama decyzja co w r3.

Allowlista (zmienione pliki):
- `locales/en/data.ftl` — Q1: trzy wartości EN poprawione; Q2: nowy klucz `data-city-state`.
- `src-tauri/frontend-v2/src/ui/engineTextKeys.ts` — Q2: wspólne helpery `civNameKey`, `civNameDisplay(tryT, …)`, `cityStateDisplay(tryT, …)`.
- `src-tauri/frontend-v2/src/ui/newGameFlow.ts` — Q2: lokalna `civDisplayName` zastąpiona wspólnym helperem (definicja jednolinijkowa + import; bez kopii).
- `src-tauri/frontend-v2/src/ui/rivalsPanel.ts` — Q2: `localizeOwnerLabel`, tłumaczenie `label` i `startPlan.aiOwners[].displayName`; parametr `tryT` (opcjonalny, domyślnie bez tłumaczeń); poprawiony opis nagłówka.
- `src-tauri/frontend-v2/src/ui/rivalsPanel.test.mjs` (nowy) — Q3: 7 testów.
- `src-tauri/frontend-v2/src/main.ts` — dwa wywołania `renderRivalsPanel` przekazują `tryT`.
- `src-tauri/frontend-v2/src/controller/saveLoad.test.mjs` — regex wiringu `main.ts` (jedna linia, zgodnie z nowym wywołaniem).
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs` — Q4: obsługa pozycji spoza inwentarza (`--spoza`), dopisywanie do tabeli.
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.spoza-inwentarza.json` (nowy) — Q4: rivalsPanel (2 pola), CivOption.religia.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts`, `i18n-panels.mjs` — scena rivals dostaje prawdziwe `tryT`; regex wiringu.
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json` — wpis `src/ui/newGameFlow.ts` (portDomUI3B): sha256/bytes nowej postaci; onlyPort 504 → 505 (dwa stare wyjątki zastąpione trzema nowymi, klasy I18N-TEKSTY-SILNIKA / I18N-DANE-CYWILIZACJI); wylaczeniaRazem 667 → 668.
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs` — dwie liczby w asercjach M4/M8 (504 → 505).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224/11-inwentaryzacja-r4.tsv` (nowy; wynik narzędzia po zmianach) i `22-operator-r4.md` (ten raport).

Nie zmieniano: `gra/`, Rust, workflow, `WERSJE.md`, `sld-overwrite-1`, `bmhd-technologia`, klucze z pozycji 29, `i18n-dto-text-fields.klasy.json`, `locales/pl/*`.

Odstępstwa od dispatchu (świadome):
1. Klucz sufiksu miasta-państwa nazwany `data-city-state`, nie `city-state`. Harness `harness:i18n` (K2, `MESSAGE_IDS`) traktuje każdy token DOM zgodny z kluczem z myślnikiem jako surowy identyfikator. Gołe `city-state` zawiodło scenę `diplomacy-placeholder` (angielski tekst sceny zawiera to słowo). Konwencja `data-*` jest zgodna z resztą `data.ftl`.
2. `tryT` jest przekazywany jako parametr, a nie importowany w `rivalsPanel.ts`. `src/i18n/index.ts` używa `import.meta.glob`, a `controller/saveLoad.test.mjs` importuje `rivalsPanel.ts` bezpośrednio w node. Import zepsułby ten test.
3. Zmiany w `main.ts`, harnessie i manifeście wynikają z Q2 (wywołanie z `tryT`) i z gałęzi bramek; nie są rozszerzeniem zakresu.

## Q1 — błędy tłumaczenia (zrobione)

- `data-matrix-param-walka_atak_obleczenie` = „Combat · attack · siege” (było: encirclement).
- `data-matrix-param-walka_obrona_obleczenie` = „Combat · defence · siege” (było: encirclement).
- `data-civ-religion-kult_slonca_inti` = „Cult of the Sun (Inti)” (było: Cult of the Sun Inti).
- Literówki w danych PL nie poprawiano (zgodność z webem). Źródło „obleczenie” (oblężenie): `rust-port/engine/src/domain/civ_bonuses.rs:34` (`CAT_OBLEZENIE`) i `:60` (`CEL_OBLEZENIE`), `rust-port/engine/data/derived/civ-bonus-matrix-specs.json:44` i `:79`; etykieta PL w macierzy: „Walka · atak · obleczenie”. Wpisano na listę K3 dla D3/D6 (pkt 5 poniżej).

## Q2 — rivalsPanel (trzeci panel z tekstem z silnika)

Etykieta właściciela składana przez silnik (`playable_owner_labels.rs`, separator U+00B7 ze spacjami i sufiks z `display-names-params.json`), np. „Sparta · Grecy · miasto-państwo”, oraz fallback `startPlan.aiOwners[].displayName`:
- część będąca nazwą cywilizacji → `data-civ-name-<slug>` przez wspólny helper `civNameDisplay` (ten sam klucz i ta sama funkcja co w kreatorze, bez kopiowania);
- ostatnia część „miasto-państwo” (tylko gdy `isCityState`) → `data-city-state` = „city-state”;
- nazwa miasta właściciela i każda nieznana część zostają bez zmian; kolejność, separator i wielkość części bez zmian;
- PL: brak kluczy, więc etykieta jest znak w znak jak z silnika.
- Tłumaczenie etykiety odbywa się po ustaleniu nazw miast właściciela, więc nazwa miasta nigdy nie jest tłumaczona (np. miasto „Egipt” przy cywilizacji „Grecy” zostaje „Egipt”, a „Grecy” staje się „Greeks”).
- Etykieta bez separatora jest tłumaczona tylko wtedy, gdy sama jest nazwą cywilizacji. Każdy inny tekst bez separatora zostaje z silnika.
- Opis na górze `rivalsPanel.ts` poprawiony (front nie używa już wyłącznie `label` 1:1).

## Q3 — test (`src/ui/rivalsPanel.test.mjs`, 7/7)

- EN: „Sparta · Greeks · city-state”; „Ateny · Nieznana · city-state” (nieznana cywilizacja zostaje); „Tylkojedna” (bez separatora, nie cywilizacja) zostaje; miasto „Egipt” zostaje; displayName „Grecy” → „Greeks — AI rival”; po przełączeniu języka na PL i z powrotem panel się przerysowuje.
- PL: „Sparta · Grecy · miasto-państwo”, „Grecy — rywal AI” — znak w znak.
- Mutacje (plik kopiowany, mutowany, testowany, przywracany z kopii; `cmp` potwierdza identyczność):
  - M1 — `civNameDisplay` pominięte (`return part;`): 5 z 7 testów czerwieni;
  - M2 — `cityStateDisplay` pominięte: 3 z 7 czerwieni;
  - M3 — wykluczenie nazwy miasta usunięte: 1 z 7 czerwieni (przypadek „Egipt”).

## Q4 — pozycje spoza inwentarza

Narzędzie nie widzi typów lokalnych paneli ani pól typu `unknown`. Dodano `tools/i18n-dto-text-fields.spoza-inwentarza.json` (wpis: dto, pole, typ, plik, wzorzec linii, klasa, dowód). Narzędzie sprawdza, czy wzorzec nadal występuje (wpis nieaktualny = exit 1), i dopisuje wiersze oznaczone „[poza inwentarzem]”:
- `RivalsState.ownerLabels[].label` — klasa d (`ui/rivalsPanel.ts:22`);
- `RivalsState.startPlan.aiOwners[].displayName` — klasa d (`ui/rivalsPanel.ts:25`);
- `CivOption.religia` — klasa d (`ui/newGameFlow.ts:140`).

Tabela `11-inwentaryzacja-r4.tsv`: 296 wierszy z klasą (293 z inwentarza + 3 spoza); a=25, b=4, c=7, d=13, e=0, f=247; zero wierszy bez klasy. Tool summary: `classes: a=25 b=4 c=7 d=13 e=0 f=247 (sum 296, of which out of inventory: 3)`.

## Kryteria — stan

- K1 SPEŁNIONE: tabela TSV z klasami, e=0, narzędzie w `tools/`.
- K2 SPEŁNIONE: klasa d (13 pozycji), PL bez zmian (testy).
- K3 SPEŁNIONE: lista poniżej, z dopisaną literówką.
- K4 SPEŁNIONE: brak klucza = tekst z danych (test `rivalsPanel.test.mjs` i `i18n-engine-values.test.mjs`).
- K5 SPEŁNIONE: mutacje M1–M3 (panel rywali) oraz wcześniejsze mutacje kreatora i panelu heksa.
- K6 SPEŁNIONE: bramki poniżej.
- K7 NIE WYKONANO: brak pushu (poza zakresem agenta).
- L1 SPEŁNIONE: reguła klasy f bez zmian; pozycje spoza inwentarza są weryfikowane wzorcem linii.
- L2 CZĘŚCIOWO (ograniczenie, nie naprawiano w tej rundzie): dostępy `raw['klucz']` na typach `Record`/`unknown` nie są widoczne narzędziu. Opisane w r3, zakres r4 to Q1–Q4.
- L3 SPEŁNIONE: wartości z prawdziwych danych silnika.
- L4 SPEŁNIONE: klasa d przetłumaczona, PL bez zmian.
- L5 SPEŁNIONE: trzy panele z testami i mutacjami (kreator, panel heksa, lista rywali).

## Lista K3 — zdania składane i błędy danych (dla D3/D6)

1. `CivMatrixCellDto.statusReasonPl` — szablony z `{parametr}` (`UNWIRED.domyslny`, `BLOCKED.grupa_walka_zablokowana`); `rust-port/engine/src/domain/civ_matrix.rs:1162`. Propozycja: `statusReasonKey` + `statusReasonArgs` w DTO.
2. `CivMatrixProfileDto.blockedReasonPl` — szablony z `{cywilizacja}`, `{parametr}`; `civ_matrix.rs:1480`. Propozycja: kod blokady + argumenty w DTO.
3. Etykieta właściciela (`ownerLabels[].label`) — składana przez silnik (`playable_owner_labels.rs:59–136`). Front tłumaczy części (r4). Propozycja dla D3/D6: DTO z częściami (kod cywilizacji, nazwa miasta, flaga miasta-państwa) zamiast złożonego napisu PL.
4. `startPlan.aiOwners[].displayName` — zamknięte w r4 (klasa d, `data-civ-name-*`).
5. (nowe) Literówka danych PL „obleczenie” (oblężenie): `civ_bonuses.rs:34`, `:60`; `civ-bonus-matrix-specs.json:44`, `:79`; etykieta PL „Walka · atak · obleczenie”. Nie poprawiano w UI (zgodność z webem). Decyzja D3/D6 (korekta danych silnika/weba).
6. Z r3 bez zmian: `blockedReasonPl` i szablony zdań z `{parametr}` (pkt 1–2).

## Bramki (K6) — wyniki na końcowym drzewie

Uruchomione po ostatniej zmianie kodu (sekwencja `gates-r4/run.sh`, logi w `/tmp/claude-0/s/978716030049/scratchpad/gates-r4/`):
- `npm run typecheck`: RC=0.
- `npm run typecheck:harness`: RC=0.
- `npm run test:i18n`: RC=0.
- `npm run check`: RC=0 (w tym `verify-repin-ui3-copies` niezgodnych=0, `verify-repin-r4-exclusions` 2211 wyłączeń, `verify-port-completeness` bez wpisu=0).
- `node --test` (zestaw `find src tools -name '*.test.mjs'`): 501/501 (494 wcześniej + 7 nowych), RC=0.
- `npm run harness:i18n`: WYNIK PASS (wyjątki użyte 79, stale 79, untranslated 0).
- `npm run harness:newgame`: oczekiwane 141, known_bug 6, nieoczekiwane 0, nieaktualne 0 (jak w r3).
- `npm run harness:mapa-duza`: RC=0.
- `tools/i18n/check-new-code-en.mjs --base 8db48a40c`: RC=0 (tryb warn). Ostrzeżenia dotyczą polskich komentarzy z r3 w `engineTextKeys.ts` (poza zakresem r4) oraz literałów w testach. Dopiski r4 napisane po angielsku.
- `git diff --check`: RC=0.
- Repin (uruchamiane z `--web-dir` i `--src`; same `npm run harness:repin-*` bez argumentów kończą się błędem użycia — przyczyna: brak parametrów, nie regresja):
  - `repin-ui2c`, web `9b019a7d8` (pin z nagłówka harnessu): base 0 różnic, head 0 różnic, fixture identyczna.
  - `repin-ui2c`, web `86d510c66`: base 557, head 557, RC=1 w obu, fixture identyczna. Liczba bezwzględna nie zmienia się względem bazy.
  - `repin-ui3c`, web `86d510c66` + UI-3 z `9b019a7d8` (nakładka `repin-ui2-overlay.mjs`): base 0, head 0, fixture identyczna.
  - `repin-ui3d`, web `9b019a7d8`: base 0, head 0, fixture identyczna.
  - `repin-ui3b`, web `9b019a7d8`: base 37, head 37; logi identyczne (poza linią Chromium), fixture identyczna; zbiór 37 różnic taki sam jak w bazie.
- Logi i fixtury: `/tmp/claude-0/s/978716030049/scratchpad/ui3b/` (pliki `out-*-base.json`, `out-*-head.json`, `repin-summary.txt`).

## Testy szczegółowo

- `src/ui/rivalsPanel.test.mjs`: 7/7.
- `src/controller/saveLoad.test.mjs`: 13/13.
- `tools/i18n-dto-text-fields.test.mjs`: 4/4.
- `tools/i18n-engine-values.test.mjs` i `tools/dom-harness/i18n-dto-marker.test.mjs`: 11/11.
- `tools/verify-repin-ui3-copies.test.mjs`: 25/25.

## BLOKADY

Brak blokad technicznych. Notatki:
- K7 (CI po pushu) nie wykonane; brak pushu.
- L2: ograniczenie narzędzia dla dostępów `raw['klucz']` pozostaje (poza zakresem r4).
- Lista K3 wymaga decyzji D3/D6 (poza tym tematem).

## RUNDY

4/5. Q1–Q4 zrobione; nic nie wymaga decyzji właściciela.

## NASTĘPNY KROK

Evaluator (runda 4) → Final Control → integracja przez orkiestratora po Final Control. Deploy i push tylko po osobnej autoryzacji po READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
