# 27-evaluator-r5 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na ekranach sprawdzonych w harnessie `harness:i18n` nie ma widocznych polskich tekstów interfejsu poza jawną listą wyjątków „stale” (pozycja 23); w trybie PL każdy tekst bajt w bajt jak przed zmianą. Ocena: stan kodu commita `7b0a85c1ecab43e5f4d6373a6ff482dee160ca04` (gałąź `claude-wip/d5-teksty-ui-b`), baza `5c99618085850e45c80cb586928b6dd54aaa44e0`.

## Zakres i izolacja

- Świeży worktree `--detach 7b0a85c1e` (usunięty na końcu). `npm ci` w `src-tauri/frontend-v2` tylko w tym worktree. Cargo nie uruchamiano (brak zmian w Rust), katalog `.target` nie powstał.
- Diff względem bazy: 52 pliki, +4904 / −124. Wszystkie ścieżki mieszczą się w allowliście dispatchu i decyzjach działu:
  - `dyspozycje/…/runs/<ID>/` (raporty),
  - `locales/{pl,en}/{common,ui-b4,ui-panels3}.ftl` (tylko dopisane klucze; w PL dopisane wartości są bajt w bajt literałami sprzed zmiany),
  - `src-tauri/frontend-v2/src/**` (podmiana literałów na `t`/`tryT`/`tx`, import, helper `stockResourceText` i test `k04-stock.test.mjs`, patrz DECYZJA-3),
  - `src-tauri/frontend-v2/tools/i18n-*` (skaner rozbity na `-lib`/`-scan`, test, allow.json), `tools/dom-harness/**`, `tools/repin-r4-exclusions.json`, `tools/repin-ui3-manifest.json`, `tools/verify-repin-r4-exclusions.test.mjs` (DECYZJA-4).
- Poza zakresem nie zmieniono: `gra/`, Rust, `WERSJE.md`, `tools/pin-manifest.json`, `src/` dotyczącego okna 3D. `git diff --check` na zakresie: rc 0.

## Bramki (świeży worktree, mój bieg)

| bramka | wynik |
|---|---|
| `npm run typecheck` | rc 0 |
| `npm run check` | rc 0; `verify-repin-r4-exclusions`: wyłączeń=948, niezgodnych=0 |
| `npm run test:i18n` | rc 0 |
| `npm run harness:i18n` | WYNIK: PASS; 22 sceny; wyjątki użyte 86 (stale 86, untranslated 0) |
| `npm run harness:newgame` | rc 0; oczekiwane=124, known_bug=6, nieoczekiwane=0 |
| `node --test` (39 plików `*.test.mjs` w src i tools) | 283/283 pass, fail 0 |
| `npm run harness:i18n:mutate` | 20/20 CZERWONE (M1–M20), każda z oczekiwanym komunikatem |
| `git diff --check` (zakres) | rc 0 |

Czasy nie są porównywalne z innymi tematami (4 rdzenie wspólne). harness:i18n: wall 10761 ms, CPU 2243 ms.

## Kryteria końca (mój pomiar)

- K1: `11-inwentaryzacja-r4.tsv` ma 584 wiersze danych: a 488, a-nieosiagalne-harness 4, b 65, c 27 (suma 584). Liczby zgodne z raportem operatora. Pełny przegląd pól DTO pozostaje poza tematem (D5-43), zgodnie z DECYZJA-1; raport operatora wymienia niezbadane pola (191 z 203).
- K2: wszystkie 27 wierszy klasy c przeniesione. Sprawdzone: `diplomacyPanel.ts:207–210` (EN: Huns, Chinese, Greeks, Egyptians), `sideListHud.css.ts:121–124` i `armyListHud.ts:33` (EN: in garrison, fortified in the field, asleep, auto-exploring), etykiety magazynu z DTO (15 kluczy z `rust-port/engine/data/derived/building-cost-params.json` `magazyn.etykiety`: każdy ma klucz EN `tile-resource-<klucz>` albo `stock-resource-<klucz>`; sprawdzone skryptem). Klucze PL dla nowych wpisów mają wartości identyczne z dawnymi literałami. Nie znalazłem klasy c w `tools/i18n-visible-text.allow.json`: nowe wpisy (`stal`, `Standardowy`, `casus belli`, `pokoj zawarty`, `wypowiada wojn`) mają klasę a w inwentaryzacji i miejsce użycia (np. `sidePanelEventTabs.ts:61–63` to wzorce klasyfikatora, nie rysowany tekst; `newGameFlow.ts:838,856,1286,2249,2251,2498` to fallbacki wartości, rysowana nazwa idzie przez `settingOptionText`).
- K3: teksty silnika: etykiety surowców tłumaczone po stronie UI (bez zmiany DTO i silnika). Teksty zdarzeń silnika rysowane w `sidePanelEventTabs.ts` nie są zbadane (pozycja D5-43), co jest jawnie napisane w inwentaryzacji.
- K4: 86 wyjątków „stale” w `i18n-panels.exceptions.json` (wszystkie z polem `reason` ≥20 znaków, bez duplikatów). Zgodnie z DECYZJA-2 i DECYZJA-5.
- K5: bramki zielone. Licznik wyłączeń 946→948 z uzasadnieniem (dwa importy). Zmiana sha/bytes `empireDetailPanel.ts` i `buildingAdapter.ts` w `repin-*` wynika z tych importów.
- K6: sceny dla każdego przeniesionego ekranu (diplomacy-placeholder, army-status-badges, army-list-autoexplore, stock-resource-labels, stock-cost-chips, city-resource-strip, recruit-resource-strip, queue-missing-stock-title, stock-resource-k05a, stock-resource-empire, stock-resource-building-card). Mutacje M1–M20 czerwone. Mutacja z pliku `k04-stock.ts` pokazana na zrzucie (poniżej).
- K7: NIE WYKONANO (push i CI wyłącznie przez dział). Zgodnie z dispatchem.

## Dowód w przeglądarce (DECYZJA-6, D1)

Wykonano w prawdziwym Chromium (Playwright z `/opt/node-tools`, przeglądarka z `/opt/pw-browsers`, nic nie instalowano). Bundle esbuild z `i18n-panels-entry.ts` (wejście poza repo, bez zmian w repo), `deviceScaleFactor: 2`, przycięcie do prostokąta treści sceny.

- 22 zrzuty: 11 scen × EN/PL. Katalog: `/tmp/claude-0/s/978716030049/scratchpad/teksty-ui-b-zrzuty/`, nazwy `<scena>-en.png` / `<scena>-pl.png`. Kopie w `/tmp/claude-0/s/978716030049/scratchpad/eval-r5-shot/zrzuty/`.
- Zrzut mutacji: `/tmp/claude-0/s/978716030049/scratchpad/teksty-ui-b-zrzuty/MUTACJA-M-stock-resource-labels-en.png`. Mutacja tymczasowa: `formatResourceUpkeepSummary` w `k04-stock.ts` z powrotem na `stockLabels[k] ?? k`. Pokazuje polskie „Drewno · Kamień · Złoto (surowiec) · Brąz…” w EN. Plik przywrócony z kopii, `git status` czysty.
- Oglądnięte zrzuty (EN i PL): brak polskich napisów w zrzutach EN dla przeniesionych tekstów; brak obciętych lub nachodzących napisów w tych, które oglądałem. Diplomacy EN: „Diplomacy · PREVIEW · Sparta · city-state · Huns · HOSTILE · Chinese · NEUTRAL · Greeks · FRIENDLY · Egyptians · ALLIANCE”. Lista armii EN: „ARMIES · auto-exploring · Click an army…”. Pasek surowców EN: „−3 Wood · −2 Stone · −1 Gold (resource) · −1 Bronze · −2 Iron · −1 Brick · −1 Pottery · −1 Steel · −4 Coal”.
- Automatyczny odczyt tekstu z DOM w EN (`innerText`) nie znalazł polskich fragmentów w 11 scenach. Nie wykryto przycięcia elementów z `overflow`.

## Noty (bez FAIL, do tekstu raportów)

1. Zrzuty są z niestylowanym DOM bez arkusza aplikacji (harness nie ładuje CSS aplikacji). Odstępy między plakietkami w `army-status-badges` (np. „in garrisonfortified in the field…”) wynikają z braku CSS w zrzucie, a nie z testowanej zmiany. Ocena wizualna odstępów jest poza tym dowodem.
2. Tooltipy (`title`) etykiet surowców (`queue-missing-stock-title`, `recruit-resource-strip`, `city-resource-strip`) nie są widoczne na zrzutach. Potwierdzone są tylko w DOM przez harness.
3. Dwa wiersze ramki zrzutu: prostokąt w lewym górnym rogu (czarny kwadrat) to pusty węzeł stage harnessu, artefakt stagingu. Nie jest częścią testowanego UI.
4. Moduły `k05a-fundament`, `empireDetailPanel` (renderMassRecruitmentSection), `buildingAdapter` są nieosiągalne z `src/main.ts`. Dziś niewidoczne w aplikacji, tak jak napisał operator. Zmiana dotyczy ich kodu i harnessu, nie widoku.
5. `stockResourceLabel` w `k05a-fundament.ts:135` buduje mapę jednego klucza. Gdy zarówno DTO, jak i silnik zwrócą `undefined`, PL zwróci klucz zamiast `undefined`. Różnica praktycznie nieistotna (silnik zwraca zawsze string), nie wymaga zmiany w tym temacie.
6. Pozostałe ograniczenia są zgodne z dispatchem i jawnie opisane: pozycja 23 (86 wyjątków stale, to widoki bez odświeżania po zmianie języka), pozycja D5-43 (pola DTO i zdarzenia silnika), K7 (CI, dział).
7. Trailer commita użyty w r5: `Co-Authored-By: Claude Haiku 5.5` oraz `Claude-Session`. Zgodnie z regułą atrybucji sesji, nie blokuje.
8. `dyspozycje/…/25-final-control-r4.md` jest w historii commitów (diffstat), a operator w 26 pisał, że jest nieśledzony. Rozbieżność opisowa, bez wpływu na kod.

## Werdykt

Kod spełnia GOAL w zakresie dispatchu i decyzji działu: bramki zielone, mutacje czerwone, dowód w przeglądarce dostarczony, allowlista zachowana. Żadnej wady w zakresie tematu, która wymaga poprawki w kodzie tej rundy. STATUS: PASS-WITH-NOTES. Final Control r5 powinien obejrzeć PNG (co najmniej dwie sceny samodzielnie) zgodnie z DECYZJA-6.

RUNDY: 5/5 (ostatnia). Ostatni werdykt operatora: DECISION_REQUIRED (D1, D2, K4). Rozstrzygnięte przez DECYZJA-4, DECYZJA-5 i dowód wizualny z tej rundy (D1).
NASTĘPNY KROK: Final Control r5 (ogląda PNG, powtarza dwie sceny), potem integracja przez orkiestrator. Brak FAIL z mojej strony.
DEPLOY/PUSH: NIE WYKONANO
