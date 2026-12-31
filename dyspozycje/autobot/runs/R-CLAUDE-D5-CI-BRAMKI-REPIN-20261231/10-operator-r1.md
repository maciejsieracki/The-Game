STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-BRAMKI-REPIN-20261231
GOAL: Poz. 129: ustalić, które skrypty verify/selftest repin (src-tauri/frontend-v2/tools) są poza `npm run check` i poza workflow; wpiąć te, które przechodzą; czerwone opisać z przyczyną.

ZMIANY/COMMIT:
- Allowlista: src-tauri/frontend-v2/{package.json,tools/**}, .github/workflows/frontend-v2.yml, katalog runu.
- Zmieniono (2 pliki kodu):
  1. src-tauri/frontend-v2/tools/selftest-verify-repin-ui3d.mjs: selftest był czerwony przed zmianą (EXIT 2: kopia robocza nie zawierała i18n-overlay.mjs/port-web-diff.mjs ani locales/ ani node_modules; ERR_MODULE_NOT_FOUND, potem brak locales/pl). Poprawka: kopia robocza ma głębokość repo (<kopia>/src-tauri/frontend-v2 + <kopia>/locales), kopiowane są wszystkie pliki najwyższego poziomu tools/ (zamiast stałej listy TOOL_FILES), node_modules i locales to dowiązania do prawdziwego repo (tylko odczyt). Liczba przypadków i treść mutacji bez zmian (10 przypadków N1-N10).
  2. .github/workflows/frontend-v2.yml: nowy krok "Selftest weryfikatora repin ui3d (mutacje)" po kroku "Bramki statyczne (npm run check)". Eksportuje pin repin-ui3-9b019a7d (web-pins.sh sha + git archive gra/src gra/data, ten sam wzorzec co krok harnesów repin) i uruchamia `npm run verify:repin-ui3d:self-test -- --web-dir <pin>`. Poza `npm run check`, bo selftest wymaga --web-dir (nie zmieniono skryptu check).
- Nie zmieniano: gra/, package.json (skrypty bez zmian), żadnego weryfikatora (verify-repin-render3-scope.mjs i jego JSON-ów nie zostały zmienione, bo czerwień jest decyzją planu, patrz BLOKADY).
- Commit: SHA w polu commit wyniku; commit zawiera te dwa pliki i ten raport. Dodano też `node_modules` w worktree tematu (npm ci, nieśledzone przez git).

KLASYFIKACJA (K1) — skrypty verify/selftest repin:
| skrypt | przed | po |
|---|---|---|
| tools/verify-repin-ui2-copies.mjs | npm run check | bez zmian (w check) |
| tools/verify-repin-ui3-copies.mjs | npm run check; tools/verify-repin-ui3-copies.test.mjs w workflow (find *.test.mjs) | bez zmian |
| tools/verify-repin-r4-exclusions.mjs | npm run check; .test.mjs w workflow | bez zmian |
| tools/verify-port-completeness.mjs (strażnik portu, nie repin z nazwy) | npm run check; .test.mjs w workflow | bez zmian |
| tools/selftest-verify-repin-ui3d.mjs (npm verify:repin-ui3d:self-test) | POZA check i POZA workflow; CZERWONY (EXIT 2) | NAPRAWIONY i WPIĘTY (krok workflow), 10/10 wykryte, EXIT 0 |
| tools/verify-repin-render3-scope.mjs (npm verify:repin-render3) | POZA check i POZA workflow; CZERWONY (EXIT 1, 2 FAIL) | POZA, czerwony, opisany niżej |
| verify:repin-render3:mutate (--self-test) | POZA; CZERWONY (EXIT 2, baseline nieczysty) | POZA, czerwony (zależy od baseline render3) |
| tools/dom-harness/verify-repin-ui3e-fixture.mjs (npm harness:repin-ui3e:verify) | POZA workflow; poza zakresem tej rundy (fixture harnessu, nie bramka weryfikatora) | bez zmian, do decyzji kolejnej rundy |

Czerwone, nie wpięte — przyczyna:
- verify-repin-render3-scope: C3 / L3 (status ODLOZONA w tools/repin-render3-scope.json, absentDir rust-port/renderer/src, absentPatterns "smallPartLod") daje 2 FAIL: rust-port/renderer/src/gpu/part_lod.rs (linie 1, 8, 25, 31: komentarze-odwołania do smallPartLod.ts) i rust-port/renderer/src/gpu/token_signs.rs:174 (komentarz do smallPartLod.ts:103-131). Dwie możliwe przyczyny, nierozstrzygalne z tego tematu: (a) status L3 w planie jest nieaktualny (kod portu rzeczywiście ma część logiki LOD), albo (b) wzorzec absentPatterns jest zbyt szeroki i łapie komentarze. Każda wymaga zmiany planu/manifestu (status L3 lub wzorzec), czyli decyzji właściciela planu, nie naprawy w tym temacie. Nie zmieniano weryfikatora ani JSON-u, żeby uzyskać zielony wynik.

TESTY (dokładne wyniki):
- PRZED (baseline 31236b43b4 + dispatch 8eba5f7cc6):
  - `npm run check`: rc=0, real 23.0 s, user 22.0 s.
  - `npm run verify:repin-render3`: rc=1, 2 FAIL (C3 L3, jw.), real 0.47 s.
  - `npm run verify:repin-render3:mutate`: rc=2 (self-test wymaga czystego baseline).
  - `npm run verify:repin-ui3d:self-test`: rc=2 (bez --web-dir: Użycie).
  - ui3d selftest z --web-dir (pin 9b019a7d8, git archive gra/src gra/data): rc=2, KONTROLA NIEZALICZONA (ERR_MODULE_NOT_FOUND i18n-overlay.mjs; potem brak locales/pl), real 0.14 s.
- PO:
  - ui3d selftest z --web-dir: rc=0, KONTROLA EXIT=0 (kopii=11, źródło_sprawdzone=11, niezgodnych=0); WYKRYTE N1..N10 (EXIT=1 każdy z właściwym prefiksem: PORT-D src/ui/hud.ts:18 blok, PORT-D minimapHud.ts, PORT-D hud.ts rewizja/markerów/edycja #0/źródło weba, DISJ, DUP, DEPS(ui3d), SHA); "przypadków=10 wykrytych=10 przeżyło=0". Czas: real 31.3 s, user 22.4 s (zob. uwaga o współbieżności).
  - `npm run check`: rc=0, real 26.8 s, user 24.3 s (różnica ~+3 s to szum: na 4 rdzeniach biegną inne tematy; zawartość check bez zmian).
  - `node --test tools/*.test.mjs`: tests 208, pass 203, fail 0, skipped 5, rc=0; real 93 s, user 139 s.
  - actionlint .github/workflows/frontend-v2.yml: rc=0.
  - git diff --check: rc=0.
  - Mutacja czerwieni rodzaju "verify" (K2): w tools/repin-r4-exclusions.json pole webBytes 50321 -> 50322 => verify-repin-r4-exclusions rc=1 („WEB src/ui/buildModeHud.ts: źródło … ≠ ledger”, „PIN … webSha256 sekcji ≠ ledger”, niezgodnych=2); plik przywrócony z kopii, ponowny przebieg rc=0.
  - Mutacja czerwieni rodzaju "selftest": 10/10 wbudowanych mutacji ui3d czerwieni weryfikator (patrz wyżej).
- Nie uruchamiano: cargo (brak zmian w Rust; CARGO_TARGET_DIR nie utworzony, nic do usunięcia), natywnej aplikacji Tauri, npm run build/dev w gra/, harnesów przeglądarkowych (Chromium).
- Pomiary czasu: na współdzielonych 4 rdzeniach (inne tematy równolegle), porównywać tylko rząd wielkości.

BLOKADY:
- Krok workflow "Selftest weryfikatora repin ui3d" nie był uruchomiony w CI (brak pushu, zakaz). Lokalnie zweryfikowany tym samym poleceniem i pinem. Limit timeout-minutes: 5 jest szacunkiem (lokalnie 31 s wall), do potwierdzenia na runnerze.
- Strażnik ścieżek CI (tools/check-frontend-ci-paths.mjs) i strażnik pinów (tools/check-web-pins-ci.mjs): nowy krok czyta locales/ przez dowiązanie (objęte paths `locales/**`) i używa pinu repin-ui3-9b019a7d (już w zestawie tego joba). Nie uruchomiono ich na prawdziwym logu probe z CI; testy .test.mjs tych strażników przeszły lokalnie.
- Czerwony verify-repin-render3-scope: wymaga decyzji właściciela planu (patrz KLASYFIKACJA); nie wpięty.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator r1 (haiku/medium) weryfikuje allowliście, dowody PRZED/PO i decyzję o render3; potem Final Control; integracja i ewentualny PR/push poza tym tematem (zakaz w dispatchu).
DEPLOY/PUSH: NIE WYKONANO
