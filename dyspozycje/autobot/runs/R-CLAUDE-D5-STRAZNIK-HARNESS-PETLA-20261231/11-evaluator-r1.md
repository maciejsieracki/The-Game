# 11-evaluator-r1 — R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA-20261231
GOAL: Poz. 128. Strażnik check-dom-harness-ci.mjs ma rozpoznawać pętlę shellową w workflow, która uruchamia harness przez zmienną pętli; wyjątki zostają tylko dla harnessów faktycznie poza CI. Oceniany commit: 03180a0117acc81880616a5134fe7a0f714f2ddc (gałąź claude-wip/d5-petla), kod w c319a164de, baza e1fd0a42ab.
ZMIANY/COMMIT: Ocena bez zmian w repo. Diff względem bazy e1fd0a42ab poza katalogiem runu: src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs (+16/−2), check-dom-harness-ci.test.mjs (+42), dom-harness-ci-exceptions.json (−4). Wszystkie w allowliście (src-tauri/frontend-v2/tools/**). Poza nią w diffie tylko pliki runu (00-dispatch.md, 10-operator-r1.md). Brak zmian w gra/, workflow, src/, Rust. Weryfikacja w świeżym worktree --detach na 03180a0117 (usunięty po ocenie).
TESTY:
- K1 (strażnik rozpoznaje pętlę): `node tools/check-dom-harness-ci.mjs --list` (świeży worktree, head) → exit 0, „harness files reached from CI: 37; run-*.mjs outside CI with an entry: 40”. Baza e1fd0a42ab → „reached from CI: 28; outside CI with an entry: 44”. Różnica zbiorów: dochodzą run-repin-ui2c/3b/3c/3d oraz importy baseline-compare.mjs, k4-dom-expand.mjs, pix-gate.mjs, pix-text-divergence.mjs, plural-variants.mjs (+9 razem, zgodnie z raportem operatora); żadnych innych zmian pokrycia.
- K1 mutacja (oceniającego, na pliku roboczym świeżego worktree, przywrócone z kopii, `git diff --stat` na workflow pusty po przywróceniu): w frontend-v2.yml linia `for h in run-repin-ui2c run-repin-ui3b run-repin-ui3c run-repin-ui3d; do` zamieniona na `for h in run-noop; do` → exit 1, 4 błędy „not run by CI and without an entry in dom-harness-ci-exceptions.json” dla run-repin-ui2c.mjs, run-repin-ui3b.mjs, run-repin-ui3c.mjs, run-repin-ui3d.mjs. Strażnik wykrywa utratę pętli.
- K1 testy: `node --test tools/check-dom-harness-ci.test.mjs` → 19/19 pass, 0 fail. `node --test tools/check-frontend-ci-paths.test.mjs` → pass (test czyta workflow; niezmieniany).
- K2 (wyjątki tylko poza CI): 40 wpisów; `node tools/check-dom-harness-ci.mjs` nie zgłasza „stale exception” (żaden wpis nie dotyczy pliku pokrytego CI). Usunięte 4 wpisy repin są pokryte (potwierdzone w zbiorze covered). Ręczny grep nazw 40 wpisów po .github/: jedyne trafienie to run-newgame.mjs jako podciąg nazwy run-newgame-current.mjs w opisie pinu w .github/scripts/web-pins.tsv (linia newgame-86d510c), to nie jest uruchomienie run-newgame.mjs → nie narusza K2.
- K3: `node tools/i18n/check-new-code-en.mjs --mode error --base e1fd0a42ab` → exit 0, 0 trafień, 58 linii w zakresie w 2 plikach. `actionlint .github/workflows/frontend-v2.yml` → exit 0. `git diff --check e1fd0a42ab 03180a0117` → exit 0.
- Nie uruchamiano: npm ci / build / dev frontend-v2 (strażnik czyta pliki i działa na czystym node), cargo (brak zmian Rust, katalog .target nie powstał), natywnej aplikacji Tauri, rerunów CI, push, merge, PR. Katalog .target w wt-petla nie istnieje.
- Zgodność z raportem operatora (10-operator-r1.md): liczby 28→37, 44→40, testy 19/19, actionlint, i18n, diff --check — zweryfikowane niezależnie i zgodne. Mutacja operatora była w pamięci; oceniający powtórzył ją na pliku roboczym z przywróceniem.
BLOKADY: brak.
UWAGI (nie wymagają poprawki w tym temacie, nie są FAIL):
1. check-dom-harness-ci.mjs:24-26 (FOR_LOOP_RE) — ciało pętli liczy się jako uruchomienie, gdy zawiera `dom-harness/$h.mjs` gdziekolwiek, także w `echo`, nie tylko jako wywołanie `node`. Ta sama klasa luki co istniejący DIRECT_RE (samo wspomnienie ścieżki daje pokrycie). Kierunek błędu: fałszywe pokrycie, nie fałszywy alarm. Kandydat na osobny temat (ewentualnie wymagać `node` przed ścieżką).
2. check-dom-harness-ci.mjs:93 — filtr komentarzy usuwa tylko linie zaczynające się od `#`; komentarz w tym samym wierszu po poleceniu nie jest usuwany. Nie wpływa na obecny workflow (zweryfikowane: loop w frontend-v2.yml:356 jest kodem).
3. FOR_LOOP_RE wymaga `;` przed `do` w tej samej linii. Pętla z `do` w osobnej linii nie zostanie rozpoznana → błąd „not run by CI” (kierunek bezpieczny).
4. Commit c319a164de: trailer Co-Authored-By ustawiony na `Claude Haiku 5.5` zamiast `Claude` z dispatchu — zgodne z bieżącą regułą atrybucji sesji, odnotowane w raporcie operatora; bez wpływu na treść.
5. Poz. 128 w ZADANIA-DZIALOW.md nie jest aktualizowana w tym temacie (poza allowlistą). Do zrobienia przez integrację.
RUNDY: 1/10
NASTĘPNY KROK: Final Control (bramka: K1-K3 zielone na 03180a0117; uwagi 1-3 jako ewentualne tematy kolejne, nie blokują). Integracja i merge poza tematem.
DEPLOY/PUSH: NIE WYKONANO
