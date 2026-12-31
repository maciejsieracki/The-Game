STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225
GOAL: Bramka języka kodu (`i18n-kod-en`) na tipie wip kończy się w kilka sekund i nie zgłasza linii, których uruchamiający nie dodał; na gałęzi z własnymi zmianami wykrywa to samo co dziś.
ZMIANY/COMMIT: gałąź claude-wip/d5-kod-en-wip, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-wip, baza cd62edb57e (tip przed rundą 2). Commit: patrz pole `commit` wyniku (pełny SHA). Allowlista: tools/i18n/check-new-code-en.test.mjs (tylko komentarz w linii 999-1000, bez zmian kodu), katalog runu (14-operator-r2.md). Nie zmieniano: gra/, workflow, progi, reguły językowe, kod tools/i18n/check-new-code-en.mjs. `git diff --stat`: 1 plik, 2 insertions, 1 deletion; wszystkie zmienione linie to komentarze `//`.

Poprawka z ustaleń Final Control (runda 1):
1. tools/i18n/check-new-code-en.test.mjs:999 — zdanie "The own-branch flag no longer changes the base." zastąpione zdaniem zgodnym z kodem: "The own-branch flag changes the base only when a candidate named like it sits at head (see the H3 tests)." Zdanie jest w komentarzu testu R6-2 (linie 999-1000). Potwierdzenie w kodzie: tools/i18n/check-new-code-en.mjs:631 i :682 (kandydat pomijany/wybierany wg ownBranch tylko, gdy leży na HEAD), testy H3 od linii 1627.

Korekta tezy odpowiedzi 1 (12-obrona-r1.md) o wyniku grepa: poprzednia odpowiedź deklarowała grep bez trafień. Był on nieprawdziwy, bo `grep -rn "no longer changes" tools/i18n tools/bramki-przed-push.map.json` trafiał w linię 999 (przed poprawką: 1 trafienie, rc 0). Po poprawce: 0 trafień (rc 1). Pozostałe frazy "no longer changes which commits are counted" (check-new-code-en.mjs ok. 1435-1437) i zdanie w map.json (wpis code-language.yml, pole "powod") nie zawierają już tej formy: sprawdzone odczytem.

TESTY (przed → po, wszystkie po poprawce):
- `node --test tools/i18n/check-new-code-en.test.mjs`: tests 116, pass 116, fail 0 (wynik po zmianie).
- `grep -rn "no longer changes" tools/i18n tools/bramki-przed-push.map.json`: przed 1 trafienie (linia 999), po 0 trafień (rc 1).
- `node --check tools/i18n/check-new-code-en.test.mjs`: OK.
- `git diff --check`: OK (bez wyjścia).
- Bramka `node tools/i18n/check-new-code-en.mjs --base 8e2d54576378891c1c77c1586ab45aee17df3bd4 --fallback-base origin/main`: rc 0, "new-code-en: 0 hit(s); 1 warning(s); 2352 in-scope added line(s) in 25 file(s) checked; own commits 5; merges not linted 1; merged-in not counted 0; mode=error". Jedno ostrzeżenie (nie blokuje) dotyczy linii 1708 tools/i18n/check-new-code-en.test.mjs ("sprawdz" w literale regex, z wcześniejszej rundy, nie z tej zmiany); nie zmieniano, bo to poza zakresem rundy 2 i nie wpływa na wynik.
- Czas bramki: real 0,20 s, user 0,15 s (wip-tip z HEAD: nie dotyczy, bo bramka uruchomiona z bazą 8e2d5457 na tym worktree).
- Cargo: nie dotyczy (zmiana wyłącznie w JS/komentarzu); katalog CARGO_TARGET_DIR nie został utworzony. npm ci: nie dotyczy.
- Natywna aplikacja Tauri, git push, PR, merge do wip: nie wykonywano.

BLOKADY: brak blokad technicznych. Dwa punkty z ustaleń rundy 1 nie są realizowane w tej rundzie, zgodnie z zadaniem:
- Ustalenie 2 (DO DECYZJI CZŁOWIEKA, nie blokuje wg GOAL): mutacja "rozwiązanie konfliktu" (ręczna linia z polską literą w merge HEAD) nie czerwieni ani przed, ani po zmianie (rc 0, nota "lines written by hand to resolve a conflict in the head merge are not checked"). Luka istniejąca, nie regresja; domknięcie wymaga zmiany reguły językowej, poza zakresem tematu. Widoczne także w bieżącym uruchomieniu: "merges not linted 1".
- Ustalenie 3 (UWAGA dla człowieka, zamierzona zmiana CI): nowa gałąź z zerową bazą, której HEAD = tip wip, z --own-branch o innej nazwie: przed zmianą 17981 trafień (rc 1), po zmianie 0 trafień (rc 0, nota z SHA). Wynika z H3 i GOAL; H5 wymienia nową gałąź z zerową bazą jako bez zmian, więc wymaga świadomego przyjęcia przez właściciela. Operator nie przyjmuje tej zmiany w imieniu człowieka.

RUNDY: 2/5 (runda 1: Operator, Evaluator, Obrona; runda 2: poprawka komentarza, ta odpowiedź)
NASTĘPNY KROK: Evaluator (runda 2) na tym samym ID i gałęzi, potem Final Control. Ustalenie 3 wymaga decyzji właściciela przed READY_FOR_DEPLOY; ustalenie 2 do decyzji właściciela (poza GOAL).
DEPLOY/PUSH: NIE WYKONANO
