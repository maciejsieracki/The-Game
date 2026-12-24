# 20-obrona-r3 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku czytanego przez kroki frontend-v2.yml uruchamia ten workflow, a test pilnuje tego na przyszłość (obrona r3 po ocenie 19-evaluator-r3.md; baza 923b262f23123d8b6a303abc6d334e797825e249).
ZMIANY/COMMIT: commit w worktree tematu `/tmp/claude-0/s/978716030049/scratchpad/wt-frontend-sciezki`, gałąź `claude-wip/d5-frontend-sciezki` (SHA: pole `commit` wyniku). Allowlista:
- `.github/workflows/frontend-v2.yml`: usunięty wpis `tools/cargo-locked-check.mjs` z `paths` push i pull_request (wcześniej linie 15 i 44); komentarz nagłówka (linie 3-5) zmieniony na zmierzony zakres.
- `tools/bramki-przed-push.map.json`: usunięty wzorzec `tools/cargo-locked-check.mjs` z reguły frontend-v2.yml (wcześniej linia 274); 26 wzorców = 26 wpisów paths.
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs` i `check-frontend-ci-paths.probe-hooks.mjs`: zapis każdej ścieżki raz na proces node (Set) zamiast przy każdym wywołaniu fs / każdym module (odpowiedź 2).
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.exceptions.json`: +2 wpisy wyjątków (`path.resolve(file)` w probe.mjs; nowy plik wpisu `fileURLToPath(url)` w probe-hooks.mjs), z powodem; wymagane, bo skaner oznaczył te wywołania jako nierozstrzygnięte (czerwony test „real repo”, pkt 6 w pliku testów).
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: usunięte dwie asercje (`parseTriggerPaths(text).push/pull_request.includes(CARGO)`) z testu „objection F1 (r3): the real workflow runs the probe…”; asercje sprawdzały obecność wpisu, który nie jest odczytywany (odpowiedź 1). Reszta testu (wiring probe'a) bez zmian.
- Raport: `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/20-obrona-r3.md`.
Nie zmieniono: `gra/`, pozostałe workflow, istniejące testy frontendu, kroki Playwright, pinów weba. Nie dotykano plików untracked `15-evaluator-r2.md` i `19-evaluator-r3.md` (nie są w commicie). Nie uruchamiano cargo, więc `.target` nie powstał.

## ODPOWIEDZI NA ZARZUTY (runda 3)

1. PRZYJMUJĘ — wpis `tools/cargo-locked-check.mjs` usunięty z obu list `paths` i z reguły mapy. Dowody:
   - `grep -n cargo-locked-check .github/workflows/frontend-v2.yml` → 0 trafień; wcześniej :15 (pull_request) i :44 (push).
   - `tools/bramki-przed-push.map.json`: w regule frontend-v2.yml (`wzorce` od linii ~254) brak `tools/cargo-locked-check.mjs`; pozostają tylko wpisy cargo-locked poza tą regułą (linie 42-43 bramka, 218 reguła cargo-locked.yml).
   - Komentarz nagłówka `frontend-v2.yml:3-5` mówi teraz: zakres to pliki czytane przez kroki, mierzony statycznym skanem wszystkich kroków (`src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs`) i dynamicznym probe'em kroku testów (`--dynamic`).
   - Skaner nie ma kontroli nadmiaru wpisów: `check-frontend-ci-paths.mjs:744` sprawdza tylko, że odczyty są pokryte przez paths. Usunięcie nie zmienia wyniku skanera (wynik: `reads outside frontend-v2: 153`, `check-frontend-ci-paths: ok`).
   - Wpływ na uruchomienia: 0 (odczyty bez zmian). Probe: w logu tylko 6 wierszy `/tmp/ci-paths-*/tools/cargo-locked-check.mjs`, czyli kopie fixture w katalogach tymczasowych poza repo, nie odczyty repo.
   - Paths push i pull_request identyczne: 26 globów w każdym (diff sekcji `^      - `: pusty).
   - Test: `node --test tools/check-frontend-ci-paths.test.mjs` 49/49 (po usunięciu dwóch asercji o cargo; bez tej zmiany jedna asercja była czerwona, bo wpis był usunięty, a test wymagał jego obecności).
   - Test: `node --test tools/bramki-przed-push.test.mjs` 46/46.
   - Fixtury `check-frontend-ci-paths.test.mjs` z ciągiem `cargo-locked-check` (linie 492-493, 508, 561, 618, 687-688) zostały, to dane testowe.
   - Lokalny gate frontend-v2 nie będzie już uruchamiany przy zmianie samego `tools/cargo-locked-check.mjs`; zgodnie z CI (ta zmiana też nie uruchamia workflow).

2. PRZYJMUJĘ — probe zapisuje ścieżkę raz na proces node. Zmiany:
   - `src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs:23` `const seen = new Set();`, `:30-31` `if (seen.has(abs)) return; seen.add(abs);`, zapis dopiero po tym (`appendFileSync` przy ścieżce nowej w procesie).
   - `src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe-hooks.mjs:8` `const seen = new Set();`, `:17-18` ten sam wzorzec dla modułów ESM.
   - Pomiar na tej maszynie (ten sam krok testów, 74 pliki, 702 testy, jeden przebieg każdego wariantu, równoległe tematy działały; wyniki testów: pass 701, fail 0, skipped 1 w obu):
     - log: ok. 94 MB (zmierzone w r3 przez Evaluatora) → 8 374 149 B, 67 942 wierszy (9 495 unikalnych ścieżek);
     - bez probe: real 1m38s, user 2m12s; z probe: real 2m25s, user 2m40s.
   - Wniosek dla nita: deduplikacja zmniejszyła log ponad 11 razy, ale narzutu CPU nie obniżyła w sposób mierzalny (narzut user: r3 +22% (2m04→2m31), tu +21% (2m12→2m40)). Real time jest zaszumiony przez inne tematy. Przyczyna narzutu CPU nie jest zbadana; najpewniej to rejestracja hooka ESM i wrapper fs w każdym z procesów potomnych testów, a nie zapis linii. Nie podejmuję tego w tej rundzie.
   - Dynamiczna kontrola na nowym logu: `node tools/check-frontend-ci-paths.mjs --dynamic <log>` → `dynamic reads outside frontend-v2: 153; not covered by paths: 0`, exit 0 (zgodnie z 153 statycznymi).
   - Efekt uboczny deduplikacji (naprawiony): skaner oznaczył nowe bezpośrednie wywołania `path.resolve(file)` (probe.mjs) i `fileURLToPath(url)` (probe-hooks.mjs) jako nierozstrzygnięte; test „real repo” był czerwony (`exceptions.json`: 443 → 445 wpisów, 80 → 81 plików; każdy powód ≥40 znaków; cel `none`, bo to konwersje ścieżek bez otwarcia pliku).

3. PRZYJMUJĘ — odstępstwo jest jawne i zostaje do akceptacji przez FC, bez zmiany kodu. Odstępstwo: `.github/workflows/frontend-v2.yml:122-125`, `env:` w kroku „Testy frontend-v2” (`CI_PATHS_PROBE_LOG`, `NODE_OPTIONS=--import=./tools/check-frontend-ci-paths.probe.mjs`). Uzasadnienie: NODE_OPTIONS musi być w kroku, który uruchamia `node --test`, a log w kroku, który go czyta (`:144`). Ten krok już istnieje i jest krokiem testów tego tematu. Nie dopisuję wyjątku do allowlisty samodzielnie; akceptacja należy do FC.

## TESTY

Po wszystkich zmianach (ten sam worktree, ten sam HEAD przed commitem):
- `node --test tools/check-frontend-ci-paths.test.mjs` (w src-tauri/frontend-v2): tests 49, pass 49, fail 0 (przed poprawką: 49, pass 46 → 3 fail, potem 1 fail; po poprawkach 49/49).
- `node --test tools/bramki-przed-push.test.mjs` (w korzeniu): tests 46, pass 46, fail 0.
- `node tools/check-frontend-ci-paths.mjs` (skaner statyczny): files scanned 452, reads outside frontend-v2 153, check-frontend-ci-paths: ok, exit 0.
- Pełny krok testów (find src tools -name '*.test.mjs'; 74 pliki) z probe: tests 702, pass 701, fail 0, skipped 1.
- Dynamiczny check na logu z tego przebiegu: 153 odczyty poza frontend-v2, 0 niepokrytych, exit 0.
- `actionlint -no-color .github/workflows/*.yml`: exit 0.
- `node tools/cargo-locked-check.mjs`: workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0, exit 0.
- `git diff --check` (worktree): exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode warn --base 290eb9f81`: 0 trafień, mode=warn, exit 0.
- `npm run typecheck` (src-tauri/frontend-v2): exit 0.
- `npm run check` (src-tauri/frontend-v2): exit 0 (verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0; verify-port-completeness bez_wpisu=0).
- Cargo nie uruchamiano; `.target` nie powstał (brak do usunięcia). Tymczasowy log pomiaru usunięty.
- Nie uruchamiano natywnej aplikacji Tauri; nie pushowano; nie tworzono PR.

## BLOKADY

1. Odstępstwo od allowlisty (odpowiedź 3): `env` w kroku „Testy frontend-v2”, `frontend-v2.yml:122-125`. Do akceptacji przez FC, bez zmiany kodu.
2. Zmiana `NODE_OPTIONS` w kroku testów zwiększa narzut CPU o ok. 21% (pomiar powyżej); deduplikacja go nie usunęła. Przyczyna nie zbadana.
3. Dowód F6 (przebieg CI po pushu): NIE WYKONANO, po pushu przez dział. Nie jest powodem DECISION_REQUIRED.
4. Trailer commita: zastosowano `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Powód: atrybucja sesji nakazuje Claude Haiku 5.5; ta sama praktyka jest w commicie r3 i została zaakceptowana w ocenie r3 (19-evaluator-r3.md, BLOKADY pkt 5). Drugi trailer `Claude-Session` bez zmian.

## RUNDY

3/5 (obrona r3). Brak LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Final Control r3 (ta sama gałąź, ten sam ID, baza 923b262f2 → nowy commit obrony): ocena odpowiedzi 1-3, w tym akceptacja odstępstwa z allowlisty (BLOKADY pkt 1). Integracja i ewentualny push CI tylko po READY_FOR_DEPLOY i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
