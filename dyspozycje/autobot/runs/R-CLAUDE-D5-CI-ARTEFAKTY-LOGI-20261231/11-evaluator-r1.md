# 11-evaluator-r1 — R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231
GOAL: Poz. 167: przy czerwonym jobie zapisywać log testów jako artefakt (dziś trzeba czytać cały log joba).
ZMIANY/COMMIT: ocenany commit 01198e56a43d164c1f9dbeadb8f335f9ce8b5f76 (raport Operatora); kod w a516d44b769b18813d6e6c9604ebd4ad4dc46dbc. Baza 0f451c4675 jest przodkiem. Diff względem bazy: 15 plików, wszystkie w allowliście (.github/workflows/**, .github/scripts/**, tools/**, katalog runu). Brak zmian w gra/, src/, rust-port/, WERSJE.md, Cargo.lock. Evaluator nie commitował i nie poprawiał kodu.
TESTY (świeży worktree detached na 01198e56, usunięty po ocenie):
  - node tools/ci-logi-guard.mjs: ok (14 workflow, 32 joby), rc=0.
  - node --test tools/ci-logi.test.mjs: 9/9 pass.
  - node --test tools/bramki-przed-push.test.mjs tools/rust-lint-coverage.test.mjs: 298/298 pass.
  - actionlint .github/workflows/*.yml: rc=0.
  - shellcheck .github/scripts/run-logged.sh: rc=0.
  - git diff --check 0f451c4675 HEAD: OK.
  - Tryb pliku .github/scripts/run-logged.sh: 100755 (OK).
  - Pin akcji upload-artifact: b7c566a772e6b6bfb58ed0dc250532a479d7789f # v6, ten sam SHA co w pozostałych workflow repo (OK).
  - Cargo, npm run build/dev i natywna aplikacja Tauri: nie uruchamiano (zmiana bez kodu Rust; zakaz w dispatchu). CI na GitHub: nie uruchamiano (zakaz rerunów dla agentów).
BLOKADY:
  1. Realny artefakt na runnerze GitHub nie jest zweryfikowany (jak w blokadzie 1 Operatora); wymaga czerwonego joba po integracji.
  2. Defekt K2 (ustalenie 1) blokuje krok Windows: testy engine na windows-latest nie wykonają się poprawnie, dopóki nie zostanie naprawiony.
RUNDY: 1/10 (FAIL; poprawka wraca do Operatora, potem Evaluator i Final Control, to samo ID i gałąź)
NASTĘPNY KROK: Operator poprawia ustalenie 1 (i opcjonalnie 2–3) w gałęzi claude-wip/d5-logi; następnie Evaluator runda 2/10.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [ważne] .github/workflows/rust-engine.yml:252, 258, 266, 283 (job `windows`, kroki windows-parity, windows-all-targets, windows-slow, windows-bench-release). Każdy krok wywołuje `${{ github.workspace }}/.github/scripts/run-logged.sh ...` bez `shell: bash`. Job `windows` ma w `defaults` tylko `run.working-directory` (linia 197–199), więc na `runs-on: windows-latest` domyślną powłoką jest pwsh. Pwsh nie uruchomi skryptu bash bez shebang/interpretera, więc cztery kroki testów Windows nie wykonają testów (a job zawsze czerwony). Repo ma już konwencję: kroki bash w tym samym jobie mają jawne `shell: bash` (linie 210, 221, 245). Oczekiwana poprawka: dodać `shell: bash` do czterech kroków. Guard (tools/ci-logi-guard.mjs) też powinien to egzekwować: dla owiniętej linii w jobie z `runs-on: windows-*` wymagany `shell: bash` w tym samym kroku; dodać test syntetyczny w tools/ci-logi.test.mjs. Uwaga: pwsh zachowuje się tak także przy poprawnym `${{ github.workspace }}` (ścieżka z backslashami); samo wywołanie `bash` z `shell:` jest tu rozwiązaniem właściwym.

2. [nit] .github/scripts/run-logged.sh:34–35. Dispatch K2 wymaga „tee, z pipefail, kod wyjścia zachowany”. Skrypt nie ustawia `set -o pipefail`, tylko zwraca `${PIPESTATUS[0]}`, co zachowuje kod wyjścia poprawnie. Oczekiwana poprawka: albo dopisać `set -o pipefail` (zgodnie z dosłownym brzmieniem K2), albo odnotować w komentarzu nagłówka, że kod wyjścia pochodzi z PIPESTATUS[0].

3. [nit, zakres] tools/ci-logi-guard.mjs (EXEMPT_FILES): cały plik rust-renderer.yml i tools-testy.yml jest wyłączony z reguł 1 i 2. rust-renderer.yml:160 ma niezawinięte `cargo test ... | tee`, a rust-renderer.yml:519–520 ma upload `if: always()` (nie `failure()`). Oba zachowania są sprzed zmiany (plików nie ruszano w diffie), więc nie są regresją, ale K1 („lista jobów z testami”) i K2 („upload tylko przy failure()”) nie są spełnione dla tych jobów. Oczekiwana poprawka: albo objąć je regułami, albo jawnie odnotować w raporcie zakres wyjątku wraz z numerami linii (obecnie uzasadnienie w EXEMPT_FILES jest ogólne).

4. [nit, pre-existing] tauri-gpu3d.yml: job ignorowane (`node tools/ignorowane-testy.mjs --uruchom`) nie jest owinięty; Operator to zgłosił w blokadzie 2. Zgodne z zakresem, bez zmiany wymagane.

## Zgodność z dispatchem (co sprawdzono)
- K1: lista jobów z testami zgodna z raportem Operatora (21 testów + 20 harnessów w zakresie; 4 wiersze w plikach wyłączonych). Zastrzeżenie: ustalenie 3.
- K2: upload przy `failure()`, SHA przypięty, ostatni krok joba (guard reguła 2 to sprawdza). Defekt: ustalenie 1 (wrapper nie działa na Windows); ustalenie 2 (pipefail).
- K3: tools/ci-logi.test.mjs 9/9; zmienione asercje w bramki-przed-push i rust-lint-coverage tylko dodają prefiks wrappera (unwrapLogged, TEST_RUN_LINE), logika testów bez zmian; 298/298 pass. rust-testy-po-lint: nie uruchomiono lokalnie (wymaga pełnego zestawu narzędzi CI; Operator podał 0 naruszeń) — niezweryfikowane przeze mnie.
- Atrybucja commitu Co-Authored-By (Haiku 5.5) zgodna z aktywnym ustawieniem sesji, nie z wariantem dispatchu; bez zastrzeżenia.
