> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 15-evaluator-r2 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst jest bajt w bajt taki jak przed zmianą.

Ocena: commit d79e95185734bf42c2304514b9024e5dfe5a485e (baza 5c99618085850e45c80cb586928b6dd54aaa44e0). Świeży worktree na ocenianym commicie, `npm ci` w src-tauri/frontend-v2, worktree usunięty po ocenie.

## ZMIANY / ZAKRES

- Diff: 16 plików, wszystkie w allowliście dispatchu (locales/pl|en/ui-b4.ftl, src/ui/diplomacyPanel.ts, src/ui/sideListHud.css.ts, tools/i18n-*, tools/dom-harness/*, runs/). Brak zmian w gra/, Rust, WERSJE.md, pin-manifest.json i repin-*.json.
- PL: diff locales/pl zawiera wyłącznie dopiski kluczy. Osiem wartości PL (Hunowie, Chińczycy, Grecy, Egipcjanie, w garnizonie, ufortyfikowana w polu, uśpiona, auto-eksploracja) jest bajt w bajt jak przed zmianą.
- EN: pisownia brytyjska, klucze bez duplikatów w locales.
- allow.json: usunięto Chińczycy i Grecy (klasa c). Dodano 11 wpisów z reguły bez-znakow (patrz pkt 4).

## TESTY (ocenione przeze mnie, świeży worktree)

- npm run typecheck: RC 0.
- npm run check: RC 0 (verify-pin-copies 426 bez niezgodności; repin-r4-exclusions 946 wyłączeń, 0 niezgodnych).
- npm run test:i18n: RC 0 (7/7).
- npm run harness:i18n: PASS, 63 stale (43 dawnych + 20 nowych), 0 untranslated. Scena diplomacy-placeholder: 17 tekstów, 17 zmienionych w EN, 17 polskich bez odczytu. Scena army-status-badges: 4 teksty, 4 zmienione, 3 polskie bez odczytu.
- npm run harness:newgame: RC 0 (oczekiwane=124, nieoczekiwane=0).
- node --test z listą 38 plików *.test.mjs/ts z src i tools: 281/281, 0 fail. Uwaga: `node --test src tools` (katalogi jako ścieżki) daje błąd wywołania, nie błąd kodu.
- harness:i18n:mutate: M1–M9 wszystkie CZERWONE (w tym M8 i M9, wykrywane po ponownym odczycie modułu).
- git diff --check 5c99618..d79e951: RC 2, „new blank line at EOF” w tools/i18n-visible-text-lib.mjs:89. BRAMKA NIEZALICZONA.

## BLOKADY / USTALENIA

1. [BRAMKA] tools/i18n-visible-text-lib.mjs:89 — pusty wiersz na końcu pliku. Raport operatora twierdzi „czysty”. Poprawka: usunąć pusty wiersz, potem git diff --check RC 0.
2. [K3, „Drewno”] src/ui/cityPanel/k04-stock.ts:76 (`stockLabels[k] ?? k`; podobnie k04b-queue.ts:131, k04d-gospodarka.ts:113/125). Źródło: DTO (atrapa src/controller/cityPanelK05a.ts:53). Istnieje klucz UI: locales/en/common.ftl:31 `tile-resource-drewno = Wood`. K3 wymaga tłumaczenia po stronie UI, gdy klucz istnieje. Poprawka: tłumaczyć przez `tile-resource-<id>` z fallbackiem, albo udokumentować w TSV i raporcie, dlaczego klucz nie pokrywa wszystkich id.
3. [K3, „Moc”] src/ui/power-labels.ts:9 i :25–27. mocLabel() tłumaczy przez `data-power-label-moc` (locales/en/data.ftl:9 = „Power”), używane w src/ui/hud.ts:1548, empireDetailPanel.ts:3911/3942, powerOverlayHud.ts:177. Klasa to b, a BLOKADA 1 raportu jest błędna. Poprawka: skorygować klasę w TSV i raporcie.
4. [K2, allowlista] tools/i18n-visible-text.allow.json:180–181 („fill low”, „fill warn”), :233 („top left”), :240 („Multiplayer”), :265–266 („nb back”, „nb next”) — klasa nie-polski; :246 („Dostepna”) — klasa a-martwe. K2 dopuszcza w allow.json tylko powody a albo b. Poprawka: jawna lista technicznych tokenów w tools/i18n-visible-text-lib.mjs z uzasadnieniem zamiast wpisów allow.json; „Dostepna” usunąć razem z martwym polem (src/ui/newGameFlow.ts:697–699).
5. [K6, treść raportu] tools/dom-harness/i18n-panels.exceptions.json:220–314 (diplomacy-placeholder, 17) i :315–… (army-status-badges, 3). Po przełączeniu języka przy otwartym panelu przetłumaczone teksty zostają po polsku; EN pojawia się dopiero po ponownym odczycie. Raport pisze „EN bez polskiego tekstu po odświeżeniu” i oznacza K6 jako ✔ — prawda tylko po ponownym odczycie. Poprawka: opisać to wprost w raporcie i wpisać do pozycji 23 (K4). Podpięcie do refreshTranslatedViews w src/main.ts jest poza allowlistą.
6. [K1, klasa b bez odbiorcy] src/ui/cityPanel/k05b-karty.ts:203 i :620 („Buduj”) — ścieżka przez h().rules.appendBuildActionButtons (k05b-host.ts:545 → src/controller/cityPanelK06bDelegates.ts:35) nieprześledzona. src/ui/scienceHubSnapshotLogic.ts:53 i :69 — hubEpochLabel służy tylko do porównania (ln 94–107), nie do wyświetlania: klasa a, nie b. Również formatPl.ts i src/ui/newGameFlow.ts:697–699 bez wskazania odbiorcy. Poprawka: podać plik:linia odbiorcy albo przeklasyfikować.
7. [K1, klasy niestandardowe] Klasy „a-atrapa-MOCK” (25), „a-nieosiagalne” (63), „a-martwe” (9) — dispatch zna a/b/c. Dowód z repo zamyka BLOKADY 2–3 bez decyzji właściciela: createMockTransport nie jest wołany poza re-eksportem w src/controller/index.ts; src/main.ts:121 przy braku Tauri pokazuje tylko ekran „boot-rust-unavailable”; createMockNewGameQueries (src/controller/newGameQueries.ts:221) używany tylko w tools/dom-harness/i18n-panels-entry.ts. Poprawka: przypisać do a („tylko harness/test”) z dowodem; grepem potwierdzić newGameCatalog.ts (382/473/537) oraz perfReport.ts / sceneTimingReport.ts.
8. [K1, źródło (b): teksty z silnika] Dispatch wymaga przeglądu kodów i komunikatów DTO pokazywanych wprost. Raport nie dokumentuje takiego przeglądu poza pkt 2–3, więc „K1 dla obu źródeł ✔” jest niepełne. Poprawka: dopisać przegląd z wierszami TSV albo jawnie zapisać brak przeglądu z uzasadnieniem.

## OCENA KRYTERIÓW

- K1: tabela kompletna co do liczby wierszy (562, zgodnie z sumą klas), ale klasy niezgodne z dispatchem (pkt 6–8).
- K2: 8 tekstów klasy c przeniesionych poprawnie (PL bez zmian, EN dodany); allow.json niezgodny w części wpisów (pkt 4).
- K3: niespełnione dla „Drewno” (pkt 2) i błędnie opisane dla „Moc” (pkt 3).
- K4: 43 + 20 wyjątków stale; wymaga doprecyzowania w raporcie (pkt 5).
- K5: bramki bajtowe zielone; podniesienia liczb uzasadnione, z zastrzeżeniem pkt 4 (klasy).
- K6: sceny dla dwóch ekranów istnieją; mutacje M8/M9 czerwone; opis EN wymaga korekty (pkt 5).
- K7: NIE WYKONANO (zgodnie z dispatchem).

## BRAK DEPLOY / PUSH

DEPLOY/PUSH: NIE WYKONANO (ewaluator nie pushuje, nie merguje, nie tworzy PR, nie zmienia gra/).

RUNDY: 2/5. Ostatni werdykt: FAIL (bramka git diff --check, K3, allowlista, opis K6, K1).

NASTĘPNY KROK: Operator, runda 3/5, z tym samym ID: poprawki pkt 1–8. Po poprawkach ponowna ocena Evaluatora (runda 3) od nowa na świeżym commicie, z ponownym git diff --check i pełnymi bramkami.

DEPLOY/PUSH: NIE WYKONANO
