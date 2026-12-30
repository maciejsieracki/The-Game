STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-TOOLS-20261230
GOAL: Każdy plik tools/**/*.test.mjs (i tools/i18n/*.test.mjs) biegnie w CI przy zmianie, która może go zepsuć, a nowy plik testu wchodzi do CI sam.
ZMIANY/COMMIT: oceniany commit dd0ed6a12595cbce901c1b6dc06784b9f785f4ba (gałąź claude-wip/d5-testy-tools), baza f690d5664bb2f57d88b780124c50a45bcef35382. Diff: 9 plików. NOWY .github/workflows/tools-testy.yml; tools/bramki-przed-push.map.json (+4, wpis tools-testy.yml); usunięte powtórki w msrv.yml, cargo-locked.yml, rust-lint.yml, rust-engine.yml, rust-renderer.yml, tauri-windows-check.yml; dispatch w katalogu runu. Allowlista zachowana: jeden nowy workflow, usunięcia powtórek w innych workflow z uzasadnieniem w nagłówku tools-testy.yml:12-24 (dopuszczone przez J5). Nie zmieniono gra/, tauri-gpu3d.yml, code-language.yml, check-new-code-en, żadnego *.test.mjs, WERSJE.md.
  Wszystkie 6 usuniętych kroków miało wyzwalacze z paths (nadzbiór ma nowy job bez paths), a w bazie biegły na ubuntu-latest po Checkout+Setup Node (rust-renderer web-compare: po instalacji Rust; test web-compare-pin czyta tylko pliki, nie używa cargo). Pokrycie usuniętych powtórek potwierdzone.

TESTY (własny świeży worktree --detach dd0ed6a125, usunięty na końcu; płytki klon gałęzi do kroku CI):
- Spis: find tools -name '*.test.mjs' = 15 = git ls-files = 15. Przed zmianą 9 plików było w CI, 6 w żadnym (zgodnie z zadaniem).
- Krok "Run every tools test file" wyciągnięty z YAML i uruchomiony bash -euo pipefail w płytkim klonie: rc=0; "Test files: 15 (search and git index agree)"; "Files run: 15 of 15. Tests: 483, pass: 483, skipped: 0, todo: 0"; 20,5 s wall, 15,0 s user.
- J8: node --test tools/*.test.mjs tools/i18n/*.test.mjs: rc=0; # tests 483; # pass 483; # fail 0; # skipped 0; # todo 0; # cancelled 0.
- actionlint 1.7.12 na całym .github/workflows: rc=0.
- check-new-code-en --mode error --base f690d5664bb2f57d88b780124c50a45bcef35382: rc=0, 0 trafień blokujących; 1 ostrzeżenie (nie blokuje): "wersj" w nazwie pliku cargo-lock-wersje.test.mjs w komentarzu tools-testy.yml:24.
- git diff --check f690d5664b..dd0ed6a1: rc=0.
- Mutacje J7 (kopia pliku, cofnięcie, git status czysty po każdej):
  M1: tauri-windows-check.yml:117 bez --all-targets: krok rc=1; tools/tauri-windows-check.test.mjs pass 30, fail 23. Czerwono.
  M2: nowy śledzony plik tools/zz-mut-m2.test.mjs z błędem: rc=1, "::error::Tools test failed: tools/zz-mut-m2.test.mjs", Files run 16 of 16. Czerwono.
  M3: nowy śledzony pusty plik: rc=1, "Tools test file registers no tests (nothing ran)". Czerwono.
  M4: nowe pliki z test.todo i test.skip: rc=0, pominięcie i todo nazwane w logu ("skipped in tools/zz-skip.test.mjs: ok 2 - zz-skip # SKIP", "todo in tools/zz-todo.test.mjs: ok 1 - zz-todo-only # TODO"); Tests 486 = pass 484 + skipped 1 + todo 1. Zielono z założenia (jawne statusy, nazwane).
- Zgodność z raportami: 14-operator-r2.md (483, 15 of 15, 22,3 s wall) i 11-evaluator-r1.md zgodne z moimi wynikami. Operator wykonał mutację tylko na cargo-lock-wersje.test.mjs; ja dodatkowo M1-M3. Ustalenia 1-2 z rundy 1 (todo bez nazwy w logu, komentarz "about a minute") są naprawione w 94b7086b82 i dd0ed6a1.
- Duplikaty zostawione (J5, z uzasadnieniem w nagłówku, zweryfikowane w plikach): code-language.yml:42 i :47 (fetch-depth: 0 w :39), cargo-locked.yml:50 (cargo pod przypiętym Rust 1.100.1), frontend-v2.yml:154 (READ_PROBE / WEB_PINS_PROBE).

ZAPISY POZA COMMITEM: raporty 10-operator-r1.md, 11, 12 i 14 są nieśledzone w worktree tematu (konwencja runu). Spis J1 (plik:linia, czas, odczyty) jest w 10-operator-r1.md:10-27, nie w commicie. Nie traktuję tego jako wady commita.

BLOKADY: brak blokad technicznych. Poza repo: nazwa joba "Tools tests (node --test, every tools/**/*.test.mjs)" do wymaganych kontroli po stronie właściciela. Ryzyko resztkowe (zapisane w rundzie 1): cargo-locked-check.test.mjs w cargo-locked.yml wymaga dostępu do crates.io.

UWAGI BEZ POPRAWKI W TYM TEMACIE:
- tools/clean-test-binaries.test.sh (bash, poza wzorcem *.test.mjs) nie jest w żadnym workflow. Poza GOAL; decyzja właściciela, czy objąć go osobnym tematem.
- Pliki *.test.mjs poza tools/ (np. src-tauri/frontend-v2/src/*.test.mjs) poza zakresem GOAL.

RUNDY: 2/5.

USTALENIA DO OBRONY (poprawka komentarza, bez zmiany zachowania joba):
1. .github/workflows/tools-testy.yml:50-51 — komentarz podaje "about 6-12 times the measured run (20-45 s wall, 16-17 s CPU". Przy 300 s limicie i przebiegach 20-45 s wychodzi 6,7-15 razy. Zmierzony CPU w logach to 15,0-16,5 s (ocena 15,0 s, operator 15,6 s i 16,5 s). Oczekiwana poprawka: "about 7-15 times" i "15-17 s CPU" (albo własne liczby z tego samego pomiaru). Nit.

NASTĘPNY KROK: Obrona r2 poprawia komentarz tools-testy.yml:50-51 (ustalenie 1); sprawdzić actionlint i git diff --check; przy zmianie wyłącznie komentarza przekazać do Final Control bez ponownej oceny Evaluatora. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
