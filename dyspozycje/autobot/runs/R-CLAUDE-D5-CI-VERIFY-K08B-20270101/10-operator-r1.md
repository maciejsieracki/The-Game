STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-VERIFY-K08B-20270101
GOAL: Poz. 212: wpiąć verify-k08b-copies (4 partie: rail, title, owned, purchase) w CI (frontend-v2), tak by rozjazd kopii czerwienił CI. Baza = claude-d5-k8bv-fc (naprawiona bramka, jeszcze nie na wip).
ZMIANY/COMMIT: 4251c80c75af68cd96fb9266300db0e419958046 (gałąź claude-wip/d5-civk, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-civk). Baza dispatchu e48ea4ddc0 (baz. commit dispatchu baad2a9f23 = tylko 00-dispatch.md). Zakres 4251c80c75 vs e48ea4ddc0, 2 pliki, w allowliście (.github/**, tools/**):
- .github/workflows/frontend-v2.yml: w kroku "K-series harnesses B (jsdom, pin repin-ui3-9b019a7d)" cztery linie run-logged.sh verify-k08b-copies-{rail,title,owned,purchase} node tools/dom-harness/verify-k08b-copies.mjs --pin-dir "$pin_dir" --batch <partia> || {...; k_rc=1; }, po dom-k08c-owned-purchase-pin, przed dom-k04c-units; komentarz nad krokiem (3 linie). Pin: web-pins.sh sha repin-ui3-9b019a7d (= 9b019a7d8, K08B_PIN), ten sam pin_dir co harnessy K08B; bez nowego pinu, bez zmiany progów.
- tools/bramki-przed-push.map.json: (a) gate frontend-v2-harnesy-kb: w bash -c cztery polecenia verify-k08b-copies po run-k08c-owned-purchase-pin, w kolejności kroku CI; (b) frontend-v2.yml.rozbieznosci: cztery wpisy wzorzec "verify-k08b-copies.mjs --pin-dir \"$pin_dir\" --batch <partia>" z powodem (argv kroku CI z run-logged.sh nie pasuje do bash -c).
Kopie src-tauri/frontend-v2/src/ui/cityPanel/k08b-*.ts NIE zmienione (przywrócone po kontroli negatywnej, cmp OK). gra/, src/controller, Rust, skrypty verify/gen nietknięte. git status czysty poza tym commitem.

TESTY:
PRZED (baza e48ea4dd, pin 9b019a7d8 z git archive gra/src gra/data):
- verify-k08b-copies --pin-dir <9b> --batch rail|title|owned|purchase → OK ×4 (0,37–0,40 s wall, ~0,45 s user każdy)
- verify-k08b-copies --pin-dir <edb8fb56> --batch rail → 24 różnic (EXIT 1); --batch owned → 16 różnic (stan znany z K08B, zamierzona czerwień przy złym pinie)
- npm ci w src-tauri/frontend-v2 worktree: 60 pakietów, OK. Cargo: nie uruchamiano, CARGO_TARGET_DIR nie tworzony (brak bramki cargo w tym temacie).

ZMIANY: 2 pliki, jak wyżej.

PO (commit 4251c80c75):
- Bramka lokalna frontend-v2-harnesy-kb (polecenie z mapy, bash -c, pod sondami NODE_OPTIONS jak w CI): EXIT 0, 50,2 s wall / 29,7 s user (inne tematy biegną równolegle na 4 rdzeniach). W logu: verify-k08b-copies: OK ×4 (fails: 0 w każdej partii); run-k08b-rail/title/title-pin, run-k08c-*, run-k01b, run-k02-styles, run-k05a-units zielone jak w bazie; web-pins guard: every pin named by a git call is listed for job frontend-v2; check-frontend-ci-paths: 57 plików spoza frontend-v2, 0 niepokrytych.
- Kontrola negatywna (K2), ta sama komenda co w CI: do pierwszego bloku // pin 9b019a7d8 w k08b-rail.ts dopisano ` /*X*/` → `node tools/dom-harness/verify-k08b-copies.mjs --pin-dir <9b> --batch rail` → "verify-k08b-copies: 1 różnic", 1 linia FAIL, EXIT 1 (krok CI dom-k08b... → run-logged verify-k08b-copies-rail czerwony, k_rc=1). Plik przywrócony z kopii (cmp OK), ponownie OK. Uwaga: dopisanie znaku POZA blokiem markera nie czerwieni bramki (verify sprawdza tylko zawartość bloków) — to zachowanie zastanej bramki, bez zmiany.
- Kontrola pinu: --pin-dir edb8fb56 nadal daje 24 (rail) i 16 (owned) różnic po zmianie (bramka nie osłabiona).
- node --test tools/*.test.mjs: tests 805, pass 805, fail 0, skipped 0, cancelled 0 (38 s wall).
- node --test tools/bramki-przed-push.test.mjs: 87/87 (przed zmianą map: 86/87, test K2 czerwony na brakującym wpisie rozbieznosci — naprawione).
- node --test tools/check-dom-harness-ci.test.mjs tools/check-frontend-ci-paths.test.mjs tools/dom-harness-run-helpers.test.mjs: tests 40, pass 40.
- node tools/ci-logi-guard.mjs: ok (14 workflows, 34 jobs). node src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs: ok (harness files reached from CI: 63).
- actionlint -no-color: 0 błędów.
- git diff --check e48ea4ddc0 HEAD: czysto (bez wyjścia, rc=0).
- Bramka języka: node tools/i18n/check-new-code-en.mjs --mode error --base e48ea4ddc0 --head HEAD → "new-code-en: 0 hit(s); 0 warning(s); 6 in-scope added line(s) in 1 file(s)", rc=0.
- Nie uruchamiano CI, natywnej aplikacji Tauri, push/merge/PR.

BLOKADY: brak techniczna. Ograniczenie zakresu (nie blokada): bramka verify-k08b-copies sprawdza tylko zawartość bloków z markerem // pin, więc zmiana poza nimi przechodzi — zgodnie z obecnym kontraktem skryptu, nie zmieniano go (allowlista tools/** to dopuszcza, ale temat wymaga bez zmiany progów i kopii).

RUNDY: 1/10

NASTĘPNY KROK: Evaluator (runda 1) weryfikuje commit 4251c80c75 względem K1–K3 i dispatchu; Final Control po Evaluatorze; integracja orkiestratora (claude-d5-k8bv-fc → wip) i osobna bramka deploy/push poza tym tematem. Uwagi dla orkiestratora: (1) trailery commita — dispatch wymagał "Co-Authored-By: Claude <noreply@anthropic.com>", użyto linii z bieżących instrukcji systemowych sesji ("Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>") + Claude-Session; do rozstrzygnięcia przez orkiestratora, jeśli ma być dosłownie jak w dispatchu. (2) Nagłówki komentarzy "pin edb8fb56" w k08b-*.ts i gen-k08b-port.mjs (z poprzedniej rundy, DO DECYZJI) nie zostały ruszone.

DEPLOY/PUSH: NIE WYKONANO
