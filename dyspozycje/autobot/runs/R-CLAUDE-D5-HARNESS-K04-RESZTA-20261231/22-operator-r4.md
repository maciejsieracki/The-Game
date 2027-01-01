STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231
GOAL: Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda. Runda 4 (dopisek r4): scalenie origin/rust-port-wip/civ3-claude-20261220 do gałęzi tematu, bramka języka check-new-code-en.mjs na 0 trafień (--base = merge-base 4351c79dff), zachowanie harnessów K-series i bramek bez zmian.
ZMIANY/COMMIT:
- Gałąź: claude-wip/d5-k04r, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04r (worktree tematu, nie usunięto).
- 339a068891: merge --no-ff origin/rust-port-wip/civ3-claude-20261220 (konflikt tylko w tools/bramki-przed-push.map.json, obie strony zachowane: wzorzec run-k04b-units z gałęzi tematu oraz wpisy k08a/k08c/k09 z wip; duplikaty wzorców (k08a-units, k08c-wiring, k08c-podzial-pin, k08d, k08e, k09a-deps, k09a-wiring, k09b-wiring) zostawiono w wersji wip; JSON poprawny, 51 wzorców).
- 049e1721bb: naprawa trafień bramki języka (11 trafień, 2 pliki): komentarze i komunikaty po angielsku w run-k04b-units.mjs (klucz różnicy założonej 'epoka 9 (brak nazwy)' → 'era 9 (no name)', wiersz BLAD ods.noDead po angielsku); w k-odstepstwa.mjs komentarz nad wpisami po angielsku, dwa literały rejestru (PODGLĄD — czeka hak getResourceAccess; Zakup wymaga obsługi przez silnik) zostawione bez zmian tekstu i oznaczone `// i18n-allow: registry text (REJESTR-RUST.md:4233), compared verbatim`. Porównanie harnessu nie zmienione (pin „Epoka Epoka 9”, port „Epoka 9”).
- Poza allowlistą: brak zmian. Nie zmieniono gra/, locales/, i18n-web-divergence.json, k-odstepstwa.mjs (poza komentarzem/oznaczeniem i18n-allow), i18n-ticket-number.test.mjs.
- Uwaga dotycząca trailerów: dispatch podaje „Co-Authored-By: Claude <noreply@anthropic.com>”; zastosowano wiersz z nagłówka sesji „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” (ta sama decyzja co w r2 i r3), drugi wiersz Claude-Session bez zmian.
- Commit raportu: osobny, po 049e1721bb (SHA w polu commit wyniku).
- Node_modules: npm ci w src-tauri/frontend-v2 worktree tematu (60 pakietów, nie w git). Cargo nie uruchamiano (brak zmian w Rust), katalog CARGO_TARGET_DIR nie powstał. Pin tymczasowy (git archive edb8fb56115e9dec0a58614dfb23ca6173d60c9a gra/src gra/data) usunięty po pomiarach.
- Nie pushowano, nie mergowano do wip, nie tworzono PR, nie uruchomiono natywnej aplikacji Tauri.

TESTY (wszystkie polecenia na 049e1721bb):
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 4351c79dff361649d31a0840b4367a1a96ca32cd --head HEAD --mode error --repo .` → PRZED (HEAD 339a068891 z kodem r3 bez poprawek): 11 trafień, 1 ostrzeżenie (k-odstepstwa.mjs:44,46,47; run-k04b-units.mjs:26,181-185,187,197,493). PO: „new-code-en: 0 hit(s); 0 warning(s); 1109 in-scope added line(s) in 21 file(s) checked; own commits 11; merges not linted 1; merged-in not counted 61; allowed 3; mode=error”, rc=0.
- Uwaga do pomiaru: przy zakresie od merge-base liczba linii w zakresie obejmuje zawartość scalonego wip; linie z wip nie są liczone jako własne (merged-in not counted 61), więc 0 trafień dotyczy wyłącznie linii tematu.
- run-k04b-units (pin edb8fb56, --pin-dir): rc=0, PRZYPADKI=98 OK=97 ROZNICA=0 ROZNICA_ZALOZONA=1 (czas pomiaru nie porównywany: równoległe tematy na 4 rdzeniach).
- mutate-k04b-units (--pin-dir): MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0, rc=0 (w tym potential-uses-active → EXIT 1).
- node tools/check-dom-harness-ci.mjs (src-tauri/frontend-v2): ok; harness files reached from CI: 62; run-*.mjs poza CI z wpisem: 19; rc=0.
- node --test tools/dom-harness/k-odstepstwa.test.mjs tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
- node --test tools/bramki-przed-push.test.mjs tools/bramki-dlugie.test.mjs (root): pass 95, fail 0.
- node --test tools/*.test.mjs (root, 26 plików): tests 802, pass 802, fail 0, skipped 0.
- node --test tools/*.test.mjs tools/dom-harness/*.test.mjs (src-tauri/frontend-v2): tests 332, pass 327, fail 0, skipped 5 (jak w r3).
- npm run check (src-tauri/frontend-v2): rc=0; verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0; verify-port-completeness bez_wpisu=0.
- actionlint .github/workflows/frontend-v2.yml: rc=0.
- git diff --check HEAD: czysto. git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220: rc=0 (brak konfliktów po scaleniu).
- Nie wykonano: pełnego zestawu run-k04-units, run-k04-units-b2, run-k04c/d oraz wszystkich harnesów K08/K09 z nowo scalonego wip (poza zakresem tego runu; są w CI i nie zmieniono ich kodu, ale nie były uruchamiane w tej rundzie). Jeśli Evaluator wymaga, uruchomić je z pinem edb8fb56.

BLOKADY:
- Brak twardych blokad.
- NOTE 1: trailer Co-Authored-By (patrz ZMIANY) — odstępstwo od dosłownego dispatchu, zgodne z nagłówkiem sesji.
- NOTE 2: wpisy ods.noDead w run-k04c/d i k08* używają nadal polskich komunikatów („wpisy tabeli odstępstw użyte…”). Nie są to linie tego tematu i nie są liczone w bramce (merged-in not counted), więc nie zmieniono ich.
- NOTE 3: różnica „Epoka Epoka 9” vs „Epoka 9” pozostaje jawna jako różnica założona (ROZNICA_ZALOZONA) wg dopisku r3; bez zmian w rejestrze i w k-odstepstwa.

RUNDY: 4/10 (runda 4 zużyta; rundy 5-10 dostępne).
NASTĘPNY KROK: Evaluator (haiku/medium wg dispatchu) sprawdza: scalenie 339a068891 (rozwiązanie konfliktu w bramki-przed-push.map.json), poprawki języka 049e1721bb, wynik bramki 0 trafień, komplet testów powyżej; potem Obrona/Final Control. Integracja do wip, PR i deploy: NIE WYKONANO (poza tym tematem).
DEPLOY/PUSH: NIE WYKONANO
