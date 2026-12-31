# 13-final-control-r1 — R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231
GOAL: Wszystkie śledzone skrypty *.sh z .github/ i tools/ przechodzą shellcheck w CI; nowy skrypt jest obejmowany automatycznie (dispatch, GOAL).
ZMIANY/COMMIT: Brak zmian przez Final Control (tylko odczyt, świeży worktree na 990730aa591cf7c16b4164cc443307ab4fb765d6, usunięty po pomiarach). Badany stan: 990730aa591cf7c16b4164cc443307ab4fb765d6 (gałąź claude-wip/d5-shellcheck). Zakres względem bazy 58adcf5e2ec743bfd2f44864f6b59b5ca8e78e8a (merge-base = baza): A .github/scripts/shellcheck-sledzone.sh; M .github/workflows/actionlint.yml; M tools/bramki-przed-push.map.json; A katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1). Allowlista (.github/workflows, .github/scripts/*.sh, tools/*.sh, mapa bramek, tools/ test, katalog runu) nie jest przekroczona. Brak zmian w gra/ i rust-port/ w zakresie tematu.
TESTY: patrz tabela K1 poniżej.
BLOKADY: Brak blokad wymagających poprawki przed integracją. Kryteria, których nie da się zmierzyć przez Final Control, wymienione osobno pod tabelą.
RUNDY: 1/10
NASTĘPNY KROK: Integracja orkiestratora (bez deployu i push). Przed integracją tylko odnotować uwagi 3 i 4 jako wykonane (patrz niżej).
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1–K4 z dispatchu; brak dopisków rund zmieniających kryteria)

Pomiary na 990730aa591cf7c16b4164cc443307ab4fb765d6, worktree /tmp/claude-0/s/978716030049/scratchpad/fc-LLCHECK-SKRYPTY-20261231-r1.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis śledzonych *.sh w repo | `git ls-files '*.sh' \| wc -l` = 129 (w tym 10 w zakresie .github/ i tools/: `git ls-files -- '.github/*.sh' 'tools/*.sh'`) | spełnione (spis wykonany) |
| K1: wynik shellcheck przed | Pliki zakresu bez nowego skryptu (9 szt.) nie zmieniły się względem bazy (`git diff --name-only 58adcf5e2e HEAD -- .github tools \| grep '\.sh$'` = tylko shellcheck-sledzone.sh), więc wynik "przed" = wynik "po". `xargs shellcheck` na 9 plikach: rc 0. Przed poprawką (62ddadf) nie było kroku dla 6 skryptów, tylko 3 w actionlint.yml. | spełnione |
| K1: decyzja obejmować czy nie i dlaczego dla skryptów w gra/ i rust-port/ | Nie mierzalne przez Final Control (wymaga czytania treści raportu operatora; katalog raportów nie był czytany). Mierzalne jest tylko to, że poza zakresem jest 119 skryptów (129 - 10). | nie mierzalne, patrz sekcja "Nie mierzalne" |
| K2: poprawki bez zmiany zachowania | Żaden *.sh zakresu nie został zmodyfikowany (diff vs baza: tylko nowy skrypt). `bash .github/scripts/apt-install.test.sh` rc 0; `bash .github/scripts/web-pins.test.sh` rc 0; `bash tools/clean-test-binaries.test.sh` rc 0. | spełnione |
| K2: wyłączenia reguł tylko w linii, z powodem | `git grep -n 'shellcheck disable' -- .github tools`: 3 wystąpienia (fmt-check-batches.sh:15 SC2086; clean-test-binaries.test.sh:21 SC2016 z powodem; clean-test-binaries.test.sh:261 SC2086). Żadne nie jest dodane w tym łańcuchu zmian (diff vs baza nie dotyczy tych plików). Wyłączenia na cały plik: brak. | spełnione (wyłączenia sprzed zmiany; SC2086 bez powodu w linii, patrz uwaga N2) |
| K3: lista wyznaczana z git ls-files | shellcheck-sledzone.sh:9 `mapfile -t skrypty < <(git ls-files -- '.github/*.sh' 'tools/*.sh')`; uruchomienie: "shellcheck-sledzone: 10 file(s)", rc 0. | spełnione |
| K3: mutacja (nowy skrypt z błędem = czerwono) | Test w worktree: plik tools/zz-mutacja.sh z błędami shellcheck, `git add -N` (śledzony intent-to-add): skrypt zwraca rc 1 (oczekiwane != 0). Po teście plik usunięty, `git status --short` czysty. | spełnione |
| K3: paths workflow obejmują te pliki | actionlint.yml:16-17 i :20-21: `.github/**` oraz `tools/**/*.sh` w push i pull_request. Krok: actionlint.yml:84 `bash .github/scripts/shellcheck-sledzone.sh`. | spełnione |
| K4: shellcheck | `bash .github/scripts/shellcheck-sledzone.sh` rc 0 (10 plików). | spełnione |
| K4: actionlint | `actionlint -no-color` rc 0 (actionlint 1.7.12). | spełnione |
| K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs | `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 715 pass, 0 fail, rc 0 (16 plików). | spełnione |
| K4: testy *.test.sh | apt-install.test.sh rc 0; web-pins.test.sh rc 0; clean-test-binaries.test.sh rc 0. | spełnione |
| K4: KOD-EN --base 58adcf5e2e | `node tools/i18n/check-new-code-en.mjs --base 58adcf5e2ec743bfd2f44864f6b59b5ca8e78e8a`: "new-code-en: 0 hit(s); 0 warning(s); 28 in-scope added line(s) in 2 file(s)", rc 0. | spełnione |
| K4: git diff --check | `git diff --check 58adcf5e2e HEAD`: rc 0, bez wyjścia. | spełnione |

### Nie mierzalne przez Final Control (osobno, z powodem)
- K1, decyzja "obejmować czy nie i dlaczego" dla skryptów poza zakresem (119 plików w gra/, rust-port/, dyspozycje/, src-tauri/, gra-robocza/): wymaga przeczytania treści raportu operatora, którego FC nie czyta zgodnie z zasadą zakresu. Do potwierdzenia przez orkiestratora na podstawie raportu operatora.

## Ocena zarzutów (numer = numer zarzutu z dispatchu)

1. NAPRAW (wykonane w 22b4fe7db0; zweryfikowane). Polskie znaki w actionlint.yml:80-82 zniknęły. Przy 62ddadf25 KOD-EN zgłasza 3 hity w trybie error (actionlint.yml:81 komentarz, :82 nazwa kroku; potwierdzone wypisem hitów), na 990730aa59 KOD-EN: 0 hit, 0 warning. Obecne linie 80-84 w actionlint.yml są po angielsku.
2. NAPRAW (wykonane w 990730aa59; zweryfikowane co do faktu). Aktualny pomiar KOD-EN na stanie badanym to rc 0, 0 hit, czyli wynik zgodny z tym, co raport operatora ma podawać po korekcie. Treść raportu nie była czytana zgodnie z zasadą zakresu, więc sam tekst korekty nie został zweryfikowany przez FC; zmiana w commicie 990730aa59 dotyczy pliku raportu operatora (`git show --stat` potwierdza, że commit go dotyka).
3. NAPRAW (wykonane w 22b4fe7db0; zweryfikowane). Komentarz w shellcheck-sledzone.sh przed linią mapfile (wiersze 8-9) opisuje, że nieśledzony skrypt jest pomijany bez ostrzeżenia. Test: plik nieśledzony z błędem nie zmienia liczby "10 file(s)" i nie daje rc != 0. Ograniczenie jest świadomie przyjęte, bo CI sprawdza śledzony PR.
4. ODDAL w części dotyczącej historii, NAPRAW w części raportu. `git ls-files -- '.github/*.sh' 'tools/*.sh'` daje 10 plików na 990730aa59 (9 istniejących + nowy). Commit message 62ddadf ("9 śledzonych plików") był prawdziwy dla zakresu przed dodaniem skryptu; przepisywanie historii nie jest wymagane. Raport operatora ma być ujednolicony do 10, co według obrony zostało zrobione w 990730aa59 (nie zweryfikowano treści raportu, patrz pkt 2).

## Uwagi (nie blokują integracji; defenseNeeded = false)
- N1. Brak blokady dla zakresu: nowy skrypt bez `git add` jest pomijany (zgodnie z pkt 3). Wpis jest świadomy i opisany w skrypcie.
- N2. Pre-istniejące `# shellcheck disable=SC2086` w fmt-check-batches.sh:15 i clean-test-binaries.test.sh:261 nie mają powodu w tej samej linii. Nie są dodane przez ten temat, więc nie są blokadą K2. Ewentualna poprawka poza tematem.
- N3. Zakres pathspec `tools/*.sh` w skrypcie jest płaski, a paths w workflow `tools/**/*.sh` jest szersze. Obecnie w tools/ nie ma zagnieżdżonych *.sh, więc wynik jest identyczny. Brak działania do naprawy.
- N4. Map gate `shellcheck-sledzone` w tools/bramki-przed-push.map.json: JSON parsuje się poprawnie (`node JSON.parse` ok).

## Procedura
- Worktree FC: detach na 990730aa591cf7c16b4164cc443307ab4fb765d6; przy teście K3 użyto tymczasowego pliku w worktree, usuniętego przed końcem; po pracy worktree usunięty (`git worktree remove`).
- Nie uruchamiano natywnej aplikacji Tauri, nie użyto cargo (zmiana nie dotyka Rust), nie zmieniono gra/, nie pushowano, nie tworzono PR.
- Pomiary KOD-EN "przed" wykonano na 62ddadf przez checkout w worktree; rc tej komendy nie zostało odczytane bezpośrednio (wynik zmierzony przez potok), zweryfikowano liczbę hitów (3).
