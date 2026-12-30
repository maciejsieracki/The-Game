STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225
GOAL: Bramka języka kodu (`i18n-kod-en`) na tipie wip kończy się w kilka sekund i nie zgłasza linii, których uruchamiający nie dodał; na gałęzi z własnymi zmianami wykrywa to samo co dziś.
ZMIANY/COMMIT: gałąź claude-wip/d5-kod-en-wip, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-wip, baza 3e286d8291. Commit: patrz pole `commit` wyniku (pełny SHA). Allowlista: tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, tools/bramki-przed-push.map.json (tylko pole "powod" wpisu code-language.yml), katalog runu (12-obrona-r1.md). Nie zmieniano: gra/, workflow, tools/bramki-przed-push.mjs, progi, reguły językowe. Plik 11-evaluator-r1.md nie jest częścią commita (nie jest mój).

Zakres zmian:
- tools/i18n/check-new-code-en.mjs, runCli: usunięto `if (!opts.ownBranch) { opts.ownBranch = currentBranchOf(opts.repo); }` oraz funkcję `currentBranchOf` (jedyne użycie było w runCli, sprawdzone grepem). Own branch pochodzi teraz wyłącznie z --own-branch albo LANG_LINT_OWN_BRANCH (parseArgs, bez zmian).
- Komentarze poprawione: nagłówek (linie 44, 53-56, 47-52) oraz przy runCli (linie ~1434-1440).
- tools/i18n/check-new-code-en.test.mjs: test B7 przepisany na kandydatów zdalnych (jak w bramce z mapy); komentarz testu "zero base on the wip branch itself" (linia 1020) poprawiony; nowy test "H3 local branch named like the wip branch at the wip tip, no --own-branch: no own lines, wip is the base".
- tools/bramki-przed-push.map.json, wpis code-language.yml, pole "powod": zdanie o --own-branch zastąpione prawdziwym opisem; JSON sprawdzony (JSON.parse).

Dlaczego B7 musiało się zmienić: B7 zakładało wyprowadzanie own branch z bieżącej gałęzi. Po jego usunięciu test padał (`B7 local run`: actual afe21cd4…, expected b79bda0c…), bo kandydat refs/heads/<gałąź> leżący na HEAD staje się bazą zerową (0 commitów do HEAD). Bramka z mapy nie przekazuje wzorców refs/heads, tylko refs/remotes/origin/rust-port-wip/civ3-*, więc ten efekt nie dotyczy ani lokalnej bramki, ani CI. Test przepisano na wzorzec zdalny; wynik (baza = poprzedni tip, 1 własny commit) bez zmian.

TESTY:
- Test nowy przed poprawką: skrypt z HEAD 3e286d8291 podmieniono tymczasowo w worktree (`git show HEAD:tools/i18n/check-new-code-en.mjs`), uruchomiono `node --test --test-name-pattern="H3 local branch named" tools/i18n/check-new-code-en.test.mjs`: `not ok 1`, fail 1. Poprawiony skrypt przywrócono z kopii; `git diff --stat` potwierdza wersję poprawioną.
- Po poprawce, `node --test tools/i18n/check-new-code-en.test.mjs`: tests 116, pass 116, fail 0.
- `node --test tools/bramki-przed-push.test.mjs`: tests 65, pass 65, fail 0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 487/487, fail 0, rc 0 (wynik zapisany w scratchpad: kod-en-r1-suite.txt; uruchomiony przed korektą komentarza w teście linia 1020, która nie zmienia kodu; po niej ponownie pass 116/116).
- Bramka z mapy (`node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side`) na HEAD 3e286d8291 (dział po scaleniu wip, odpowiednik P4 Ewaluatora): rc 0, 0 trafień, real 0,47 s / user 0,38 s, "own commits 4; merges not linted 1". Wynik bez zmiany względem P4 Ewaluatora (0,42 s, 0 trafień, rc 0).
- `git diff --check`: czysto. Jedno ostrzeżenie (nie blokuje, z poprzedniej rundy): tools/i18n/check-new-code-en.test.mjs:1680, słowo "sprawdz" w linii asercji testu H4.
- actionlint: nie dotyczy (workflow nie zmieniony). cargo: nie dotyczy.
- NIE WYKONANO: pomiar P1/P2/P3 na realnym tipie wip po poprawce (zob. BLOKADY).

KRYTERIA:
- H3: spełnione na poziomie testów (nowy test: 0 trafień, baza = tip wip, nota "no own lines") i pomiaru P4 (0,47 s). Pomiar P2 na realnym tipie po poprawce wymaga Ewaluatora (BLOKADY).
- H4: test "H4 merge head without any wip ref" przechodzi w 116/116, bez zmian kodu scaleń.
- H5: CI nie zmienia zachowania. .github/workflows/code-language.yml:70 ustawia OWN_BRANCH z github.head_ref || github.ref_name, linia 82 podaje `--own-branch "$OWN_BRANCH"`, więc w CI ścieżka wyprowadzania z bieżącej gałęzi nigdy nie była używana. Testy z jawnym --own-branch ("H3 push of the wip branch itself", "merge head made on the wip branch itself") przechodzą bez zmian.
- H6: mutacje nie były powtarzane w tej rundzie (poza zakresem trzech zarzutów); testy mutacyjne w pliku testów przechodzą.
- H7: pełny zestaw 487/487, diff --check czysty.

BLOKADY:
- Pomiar P2 na realnym tipie wip (gałąź o nazwie wip z HEAD na tipie, bez --own-branch) po poprawce NIE został wykonany. Przygotowanie tego układu wymaga `git worktree add` i `git checkout -b` w repozytorium współdzielonym; to polecenie zostało odrzucone przez tryb auto (klasyfikator bezpieczeństwa). Nie ponawiałem go innymi sposobami. Stan sprawdzony tylko do odczytu: nie powstał worktree p-wip-r1 ani nowa gałąź. Gałąź rust-port-wip/civ3-claude-20261220 już istniała (reflog z 2026-12-25), nie została zmieniona. Zachowanie P2 pokrywa test na fixture (red przed, green po), nie pomiar na realnym tipie.
- Który tip mierzyć: lokalny ref origin/rust-port-wip/civ3-claude-20261220 wskazuje 6db6401526, a ostatni fetch tej gałęzi (FETCH_HEAD) to 8d8cccf419 (baza dopisku działu). Ewaluator powinien mierzyć aktualny stan zdalny (8d8cccf419) i, dla porównania, 6db6401526.

ODPOWIEDZI NA ZARZUTY: patrz pole `odpowiedzi` (ta sama treść).

RUNDY: 1/5 (obrona). Ewaluacja rundy 2 nie wykonana. Ostatni werdykt Ewaluatora: FAIL (11-evaluator-r1.md).
NASTĘPNY KROK: Evaluator, runda 2/5, ten sam ID i gałąź: P1, P2, P3, P4 na realnym tipie (8d8cccf419, także 6db6401526), test "H3 local branch named like the wip branch…" i "B7" w nowej wersji, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
