STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231
GOAL: Wszystkie śledzone skrypty *.sh z .github/ i tools/ przechodzą shellcheck w CI; nowy skrypt jest obejmowany automatycznie.
ZMIANY/COMMIT: oceniany commit 62ddadf362d9c38b263785f6ae7032b65283f732 (gałąź claude-wip/d5-shellcheck). Diff względem bazy 58adcf5e2ec743bfd2f44864f6b59b5ca8e78e8a: .github/scripts/shellcheck-sledzone.sh (nowy), .github/workflows/actionlint.yml, tools/bramki-przed-push.map.json, dyspozycje/autobot/runs/R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231/10-operator-r1.md (nowy). Zakres diffu mieści się w allowliście (katalog runu, .github, mapa bramek). Brak zmian w gra/. Brak zmian w tools/*.test.* ani w testach *.test.sh. Brak poprawek kodu skryptów (zgodnie z raportem operatora wszystkie 9 plików były czyste przed zmianą).
TESTY:
- K1 (spis, zweryfikowane): git ls-files daje 10 śledzonych *.sh w .github/ i tools/ (7 w .github/scripts, 3 w tools/), w tym nowy shellcheck-sledzone.sh. Poza zakresem: dyspozycje/ (większość), rust-port/, src-tauri/frontend-v2/tools/native-harness/, gra-robocza/tools/. Liczby poza zakresem nie przeliczałem ponownie co do sztuki; decyzje "nie obejmować" są zgodne z dispatchem.
- K2: shellcheck 0.9.0 na zakresie .github/ + tools/ (wrapper shellcheck-sledzone.sh): rc 0, "10 file(s)". Testy skryptów: apt-install.test.sh rc 0, web-pins.test.sh rc 0, tools/clean-test-binaries.test.sh rc 0. Brak wyłączeń reguł w kodzie (zgodnie z K2).
- K3: lista z `git ls-files -- '.github/*.sh' 'tools/*.sh'` (potwierdzone, pathspec obejmuje podkatalogi). actionlint.yml: paths push/pull_request rozszerzone o "tools/**/*.sh" (potwierdzone w diffie). Mutacja (własna, w świeżym worktree): plik tools/zz-mutacja.sh z błędami SC2086/SC2115, git add (śledzony) → shellcheck-sledzone.sh rc=1 (czerwono, spełnione). Ten sam plik niezaśledzony (untracked) → rc=0, pominięty bez ostrzeżenia. Zachowanie zgodne z założeniem ls-files (w CI checkout PR jest śledzony), ale nowy plik lokalnie bez git add nie jest kontrolowany; należy to opisać w komentarzu skryptu lub raporcie (uwaga, nie blokada). Mutacji nie ma w trwałym artefakcie testowym, tylko w raporcie operatora.
- K4 actionlint -no-color (cały repo): rc 0.
- K4 node --test tools/*.test.mjs tools/i18n/*.test.mjs: 715 tests, 715 pass, 0 fail, rc 0 (zgodne z raportem operatora).
- K4 git diff --check 58adcf5e2e..HEAD: rc 0.
- K4 KOD-EN: node tools/i18n/check-new-code-en.mjs --base 58adcf5e2ec743bfd2f44864f6b59b5ca8e78e8a: rc 1, 3 hity (błąd, tryb error). Raport operatora podaje "rc 0 (0 hit, 0 warning)" — to jest NIEZGODNE z pomiarem ewaluatora.
BLOKADY:
- K4 nie jest spełnione: bramka KOD-EN (wymagana dispatchem K4) kończy się błędem na nowych liniach dodanych tym commitem, w .github/workflows/actionlint.yml:
  - linia 80: komentarz w bloku K3 ("lista skryptów z git ls-files ..."), polskie znaki w słowie "skryptów",
  - linia 81: komentarz w bloku K3 ("nowy śledzony skrypt .sh ..."), polskie znaki w słowie "śledzony",
  - linia 82: nazwa kroku "- name: Shellcheck wszystkich śledzonych skryptów .github i tools", polskie znaki w słowie "śledzonych".
  Polskie znaki w nowych liniach są blokujące w trybie error; dopuszczenie wymagałoby "i18n-allow: <powód>" na linii albo wpisu w tools/i18n/kod-en-dopuszczenia.tsv, co dla komentarzy/nazw kroków nie jest przewidziane (wg komunikatu bramki, komentarze i nazwy testów nie mają dopuszczenia).
- Dodatkowo: operator w 10-operator-r1.md zapisał KOD-EN jako rc 0, co nie zgadza się z pomiarem; raport wymaga korekty.
RUNDY: 1/10 (werdykt FAIL; limit 5 rund na poziomie Operatora nie został przekroczony)
NASTĘPNY KROK: Operator (ta sama runda ID, ten sam temat) — przepisać trzy nowe linie w actionlint.yml (komentarze i nazwa kroku) na angielski, np. "Shellcheck all tracked scripts under .github and tools" (bez polskich znaków), zrobić nowy commit, poprawić w 10-operator-r1.md wynik KOD-EN i zapisać realny wynik; następnie ponowna weryfikacja Evaluatorem (w tym KOD-EN rc 0, actionlint, shellcheck-sledzone, node --test). Zalecana, niewymagana zmiana: w komentarzu shellcheck-sledzone.sh lub w raporcie zaznaczyć, że plik untracked nie jest kontrolowany lokalnie. Final Control i integracja dopiero po zielonym KOD-EN. Orkiestrator decyduje o integracji.
DEPLOY/PUSH: NIE WYKONANO

Uwagi procesowe: ten raport zapisano w /home/user/The-Game/dyspozycje/autobot/runs/R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231/ (katalog nie istniał w głównym checkoucie, utworzono go tylko na potrzeby tego pliku, niezacommitowany). Worktree ewaluacji eval-LLCHECK-SKRYPTY-20261231-r1 usunięto po pomiarach. Worktree tematu wt-shellcheck nie był modyfikowany.
