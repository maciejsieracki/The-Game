STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-BRAMKI-REPIN-20261231
GOAL: Poz. 129: ustalić, które skrypty verify/selftest repin są poza `npm run check` i poza workflow; wpiąć te, które przechodzą; czerwone opisać z przyczyną.

ZMIANY/COMMIT: ocena commita 418c0728bd (claude-wip/d5-repinb), baza 31236b43b4. Evaluator nic nie zmienił i nie commitował.
- Diff względem bazy (cały, 4 pliki): .github/workflows/frontend-v2.yml (+16); src-tauri/frontend-v2/tools/selftest-verify-repin-ui3d.mjs (+14/-6); katalog runu (00-dispatch.md, 10-operator-r1.md). Zakres mieści się w allowliście. Nie ma zmian w gra/, package.json ani w weryfikatorach/JSON-ach.
- Krok workflow (linie 165-179): pin repin-ui3-9b019a7d jest w web-pins.tsv dla frontend-v2 (linia 6); sha = 9b019a7d89090c7491a4c2ad75278a7a60d42a90; wzorzec eksportu zgodny z krokiem harnesów repin (linie 365-366). actionlint rc=0.
- Selftest: mutacje działają wyłącznie na kopiach (mkCopy + rmSync). Dowiązania node_modules i locales są usuwane przez rmSync bez podążania za linkiem: po przebiegach selftestu node_modules w worktree zostało (49 wpisów), locales/ nadal istnieje.

KLASYFIKACJA (K1): zweryfikowana. Lista skryptów z tools/ (repin) i package.json: verify-repin-ui2-copies, verify-repin-ui3-copies (+test), verify-repin-r4-exclusions (+test) są w `npm run check`; verify-repin-render3-scope (i :mutate) oraz harness:repin-ui3e:verify są poza check i poza workflow; selftest-verify-repin-ui3d wpięty w krok workflow. Nie znaleziono innego skryptu verify/selftest repin poza tą listą.

TESTY (wyniki Evaluatora, własny świeży worktree na 418c0728bd, npm ci w src-tauri/frontend-v2):
- `npm run verify:repin-ui3d:self-test -- --web-dir <git archive 9b019a7d8 gra/src gra/data>`: rc=0; KONTROLA EXIT=0 (kopii=11, źródło_sprawdzone=11, niezgodnych=0); WYKRYTE N1..N10 (każde z właściwym prefiksem); przypadków=10 wykrytych=10 przeżyło=0. real 27.3 s, user 19.2 s.
- `npm run check`: rc=0, real 25.5 s, user 20.7 s.
- `node --test tools/*.test.mjs`: tests 208, pass 203, fail 0, skipped 5 (zgodnie z raportem Operatora).
- `actionlint .github/workflows/frontend-v2.yml`: rc=0.
- `git diff --check 31236b43b4 418c0728bd`: rc=0.
- Mutacja czerwieni rodzaju "verify" (K2): webBytes 50321 -> 50322 w tools/repin-r4-exclusions.json => verify-repin-r4-exclusions rc=1 (WEB src/ui/buildModeHud.ts: 80abf00fb678/50321 ≠ ledger 80abf00fb678/50322; PIN webSha256 sekcji ≠ ledger; niezgodnych=2). Plik przywrócony, ponowny przebieg rc=0, git status czysty.
- verify-repin-render3-scope: rc=1, 2 FAIL (C3 L3 ODLOZONA, ale rust-port/renderer/src/gpu/part_lod.rs i rust-port/renderer/src/gpu/token_signs.rs zawierają "smallPartLod") — zgodne z raportem Operatora.
- Nie uruchamiano cargo, natywnej aplikacji Tauri, npm run build/dev w gra/ ani harnesów przeglądarkowych. Brak katalogu CARGO_TARGET_DIR do usunięcia.

BLOKADY:
- Krok "Selftest weryfikatora repin ui3d (mutacje)" nie był uruchomiony na runnerze CI (zakaz pushu). Lokalnie 27 s wall; timeout-minutes: 5 jest rozsądny, ale do potwierdzenia po pierwszym przebiegu CI.
- verify-repin-render3-scope (czerwony, 2 FAIL) nie jest wpięty. Przyczyna (a) przeterminowany status L3 w tools/repin-render3-scope.json albo (b) zbyt szeroki absentPatterns "smallPartLod" łapiący komentarze. Rozstrzygnięcie wymaga decyzji właściciela planu/manifestu, nie zmiany w tym temacie. Ocena: decyzja poprawnie oznaczona jako poza zakresem; nie jest to wada commita.
- Strażniki CI (check-frontend-ci-paths, check-web-pins-ci) nie były uruchamiane na prawdziwym logu probe z CI; ich testy .test.mjs przechodzą lokalnie (wchodzą w node --test).

ZALECENIA (bez wpływu na werdykt):
- Wpis w raporcie Operatora "Mutacja czerwieni rodzaju selftest" opiera się na tych samych 10 mutacjach co weryfikator; to wystarcza dla K2, ale nie jest osobnym dowodem czerwieni samego selftestu.

RUNDY: 1/10
NASTĘPNY KROK: Final Control r1 (werdykt PASS-WITH-NOTES, bez wymaganych poprawek); decyzja właściciela planu w sprawie verify-repin-render3-scope poza tym tematem; integracja i ewentualny PR/push wyłącznie po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
