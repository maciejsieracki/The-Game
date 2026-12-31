# 10-operator-r1 — R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA-20261231
GOAL: Poz. 128. Harnessy ui2c/3b/3c/3d biegną pętlą w frontend-v2.yml, a są na liście wyjątków; strażnik check-dom-harness-ci.mjs nie widzi wywołania z pętli. Naprawić strażnika, usunąć zbędne wyjątki. Jeśli strażnika nie ma na bazie, zgłosić.
ZMIANY/COMMIT: commit c319a164de253ca3c19c199ac42b25baadb2130a na gałęzi claude-wip/d5-petla (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-petla), baza e1fd0a42ab. Allowlista (src-tauri/frontend-v2/tools/**, katalog runu) zachowana; zmienione pliki:
- src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs (+16/−2): stała FOR_LOOP_RE i WORD_RE; pętla shellowa w workflow jest korzeniem CI, gdy ciało pętli uruchamia `dom-harness/$zmienna.mjs`; linie komentarza YAML (`#`) pomijane przed skanem.
- src-tauri/frontend-v2/tools/check-dom-harness-ci.test.mjs (+42): 4 nowe testy.
- src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (−4): usunięte wpisy run-repin-ui2c, run-repin-ui3b, run-repin-ui3c, run-repin-ui3d.
Brak zmian w gra/, src/, locales/, Rust, Cargo, workflow (.github/workflows/frontend-v2.yml nie na allowliście, nietknięty), ZADANIA-DZIALOW.md (poz. 128 nie aktualizowana, poza allowlistą).
Plik runu 10-operator-r1.md dodany w commicie (drugi commit tematu, ten sam gałąź).

Stan bazy (weryfikacja GOAL): strażnik istnieje na bazie e1fd0a42ab (wprowadzony w R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224), więc punkt „zgłosić brak strażnika” nie dotyczy. Przyczyna: w frontend-v2.yml (krok „Harnesy repin”, linie 354-359) pętla `for h in run-repin-ui2c run-repin-ui3b run-repin-ui3c run-repin-ui3d; do node "tools/dom-harness/$h.mjs" ...` nie zawiera literału `dom-harness/<plik>.mjs`, więc DIRECT_RE i npm-run nie widziały wywołania.

POMIAR PRZED (baza e1fd0a42ab, ta sama maszyna, równoległe tematy na rdzeniach):
- `node tools/check-dom-harness-ci.mjs --list`: exit 0, „reached from CI: 28; outside CI with an entry: 44”; real 0,066 s, user 0,061 s.
- `node --test tools/check-dom-harness-ci.test.mjs`: 15/15 pass; real 0,145 s, user 0,139 s.
- Wyjątki: 44 wpisy; w tym 4 repin z pokryciem CI (ui2c, ui3b, ui3c, ui3d).

ZMIANY (K1: strażnik rozpoznaje pętlę; K2: wyjątki tylko poza CI):
- Pętla rozpoznawana tylko, gdy ciało pętli odwołuje się do zmiennej pętli w ścieżce harnessu; słowa z listy `in` stają się korzeniami CI.
- Usunięcie czterech wpisów: K2 spełnione, bo strażnik kwalifikuje je jako pokryte (wpis dla pokrytego pliku to „stale exception” = błąd).

POMIAR PO (commit c319a164de):
- `node tools/check-dom-harness-ci.mjs --list`: exit 0, „harness files reached from CI: 37; run-*.mjs outside CI with an entry: 40”; real 0,142 s, user 0,079 s (szum przy równoległych tematach; kod strażnika nieznacznie większy, koszt pomijalny).
- Pokrycie 28 → 37: dochodzą 4 harnessy repin oraz ich importy (baseline-compare.mjs, k4-dom-expand.mjs, pix-gate.mjs, pix-text-divergence.mjs, plural-variants.mjs). Zbiór pokrycia zweryfikowany diffem przed/po: żadnych innych plików.
- `node --test tools/check-dom-harness-ci.test.mjs`: 19/19 pass, 0 fail; real 0,269 s, user 0,156 s.
- `node --test tools/check-frontend-ci-paths.test.mjs`: 11/11 pass (test czyta pliki workflow; nie zmieniany).

TESTY:
- K1, test z mutacją (w pamięci, bez zapisu na dysk): w realnym tekście workflow zamieniono linię `for h in run-repin-ui2c ...` na `for h in run-noop; do` → strażnik zgłasza 4 błędy „not run by CI and without an entry” dla run-repin-ui2c/3b/3c/3d (przed mutacją: 0 błędów). Nowe testy: pętla z zmienną pokrywa (LOOP_WORKFLOW); pętla bez odwołania przez zmienną nie pokrywa; pętla w komentarzu YAML nie pokrywa; realne repo: cztery harnessy pokryte i bez wyjątku.
- K2: `node tools/check-dom-harness-ci.mjs` exit 0; brak wpisów „stale exception”.
- K3: `node --test` (frontend-v2 guard): 19/19; `tools/i18n/check-new-code-en.mjs --mode error --base e1fd0a42ab` na commitcie: exit 0, 0 trafień, 58 linii w zakresie w 2 plikach (kod strażnika i test; dispatch przewidywał wykonanie); `actionlint .github/workflows/frontend-v2.yml`: exit 0 (plik niezmieniony); `git diff --check e1fd0a42ab HEAD`: exit 0.
- Nie uruchamiano: npm ci / npm run build/dev w frontend-v2 (nie są potrzebne do strażnika, który czyta pliki i działa na czystym node); cargo nie uruchamiano (brak zmian Rust), więc katalog .target nie powstał (żaden do usunięcia).
- Brak uruchomienia natywnej aplikacji Tauri i brak rerunów CI (zgodnie z granicami).

BLOKADY: brak. Uwaga: w sesji zamieniono nagłówek commitu Co-Authored-By z dispatchu (`Claude <noreply@anthropic.com>`) na linię z reguł harnessu sesji (`Claude Haiku 5.5 <noreply@anthropic.com>`); Claude-Session bez zmian.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (bramka: K1-K3 na commitcie c319a164de, wykonać `node --test tools/check-dom-harness-ci.test.mjs`, `node tools/check-dom-harness-ci.mjs --list`, mutację z raportu, actionlint, git diff --check). Integracja i merge poza tematem.
DEPLOY/PUSH: NIE WYKONANO
