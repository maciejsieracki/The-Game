STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-TOOLS-20261230
GOAL: Każdy plik tools/**/*.test.mjs biegnie w CI przy zmianie, która może go zepsuć, a nowy plik testu wchodzi do CI sam.
ZMIANY/COMMIT: oceniany commit 3ca5c556cfbbd364bdd202236fac96dbde0e7182 (gałąź claude-wip/d5-testy-tools), baza f690d5664bb2f57d88b780124c50a45bcef35382.
  Zakres diffu (git diff --name-status baza..3ca5c556): A .github/workflows/tools-testy.yml; M tools/bramki-przed-push.map.json (+4 linie, wpis tools-testy.yml); A dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-TOOLS-20261230/00-dispatch.md. Zgodne z allowlistą. Nie zmieniono żadnego *.test.mjs, istniejącego workflow, gra/, WERSJE.md, tauri-gpu3d.yml, code-language.yml, check-new-code-en. Raport 10-operator-r1.md jest niezacommitowany w worktree operatora (poza diffem commita), zgodnie z konwencją runu.
  Ocena: diff nie wykracza poza allowlistę. Commity 2a7183bc61 i 3ca5c556cf są poprawkami wykrytymi w mutacji C (pusty plik testowy); w ocenianym commicie mutacja C jest czerwona.

TESTY (własny świeży worktree --detach 3ca5c556, usunięty na końcu; oraz płytki klon gałęzi claude-wip/d5-testy-tools):
  - Spis plików: find tools -name '*.test.mjs' = 15; git ls-files = 15; zgodne. Plik .test.sh (tools/clean-test-binaries.test.sh) poza wzorcem, zgodnie z zleceniem.
  - Odtworzenie kroku workflow (run: z tools-testy.yml, linie 44-101, bez wcięcia) w świeżym klonie --depth 1, bash --noprofile --norc -eo pipefail: rc=0, "Test files: 15 (search and git index agree)", "Files run: 15 of 15. Tests: 483, pass: 483, skipped: 0", 23.1 s wall, 15.9 s user, 6.7 s sys. Liczby na plik zgodne z raportem operatora (65/9/18/21/9/24/22/112/24/35/29/53/28/3/31).
  - J8 dosłownie: node --test tools/*.test.mjs tools/i18n/*.test.mjs: rc=0, # tests 483, # pass 483, # fail 0, # skipped 0, # todo 0, # cancelled 0.
  - actionlint 1.7.12: tools-testy.yml rc=0; cały .github/workflows rc=0.
  - git diff --check f690d5664b..3ca5c556: rc=0.
  - tools/bramki-przed-push.map.json: poprawny JSON; bramki-przed-push.test.mjs 65/65 (w kroku).
  - check-new-code-en --mode error --base f690d5664b: 0 trafień, 101 linii w 1 pliku, rc=0.
  - Mutacje (w klonie, każda cofnięta kopią pliku):
    A. tauri-windows-check.yml:117 bez --all-targets: krok CZERWONY, rc=1, tools/tauri-windows-check.test.mjs pass 30 fail 23 (zgodnie z operatorem).
    B. nowy tools/zz-mutB.test.mjs z błędem: CZERWONY rc=1, "Tools test failed".
    C. nowy pusty tools/i18n/zz-mutC.test.mjs: CZERWONY rc=1, "registers no tests (nothing ran)".
    D. nowy plik z test.skip: ZIELONY, pominięcie nazwane: "skipped in tools/zz-mutD.test.mjs: ok 1 - zz skip # SKIP", skipped=1.
    F. nowy plik z test.todo (dodatkowy przypadek, nie w raporcie operatora): ZIELONY, tests=1 pass=0 fail=0 skipped=0, NIE nazwany w logu. Patrz finding 1.
    Po mutacjach klon wrócił do stanu commita (git status czysty, cmp przywróconego pliku).
  - Uwaga do liczenia: w podsumowaniu "Tests: 487, pass: 484, skipped: 1" (mutacje B i F) różnica 2 nie jest wyjaśniona w logu.

CI — weryfikacja inwentarza J1 (git grep w f690d5664b, poza tools-testy):
  Już w CI (9 plików), zgodnie z raportem operatora: bramki-przed-push (code-language.yml:47), check-new-code-en (code-language.yml:42), cargo-lock-wersje (tauri-windows-check.yml:136), cargo-locked-check (cargo-locked.yml:50), check-web-pins-ci (frontend-v2.yml:154, working-directory "."), msrv-spojnosc (msrv.yml:68, cargo-locked.yml:51), rust-lint-coverage (rust-lint.yml:62), rust-testy-po-lint (rust-engine.yml:247, rust-renderer.yml:491), web-compare-pin (rust-renderer.yml:231).
  Brak w CI (6 plików), zgodnie z raportem: check-web-compare-high, ci-raport, gpu3d-czasy, tauri-windows-check, web-compare-lokalnie, web-compare-podsumowanie.
  Sprawdzone i wykluczone: frontend-v2.yml:130-143 ma krok "find src tools -name '*.test.mjs'", ale job ma defaults.run.working-directory: src-tauri/frontend-v2 (linia 89), więc szuka w src-tauri/frontend-v2/tools, nie w tools/ repo. To nie jest powtórka i nie zmienia inwentarza.

BLOKADY: brak blokad technicznych. Zależności zewnętrzne (poza repo, nie blokują): nazwa joba do wymaganych kontroli (branch protection) po stronie właściciela.

RUNDY: 1/5. Ocena pierwsza, brak poprawek w kodzie (zgodnie z zakazem Evaluatora).

NASTĘPNY KROK: ustalenia 1-2 (małe poprawki w tools-testy.yml) do Obrony przed Final Control; po poprawce ponowna ocena w tym samym ID. Bez poprawek w tej rundzie z ustaleń 1-2: wpisać je jako pozycje do osobnego tematu.

ZAPIS NIEBLOKUJĄCYCH UWAG (nie są ustaleniami do poprawki):
  - cargo-locked-check.test.mjs (18 testów) wywołuje cargo generate-lockfile i cargo odpisuje "Updating crates.io index": nowy job wymaga dostępu do crates.io na każdym push i PR. Operator zapisał to jako "prawdopodobnie"; potwierdzone. Job używa domyślnego cargo runnera (u mnie 1.97.0), a nie przypiętego 1.100.1 z cargo-locked.yml:43. Test przechodzi, ale zależy od sieci i wersji cargo; to ryzyko, nie defekt.
  - tools-testy.yml ma wyzwalacze push (bez filtra gałęzi) i pull_request, więc dla gałęzi PR w tym samym repo job biegnie dwa razy na push. Tak samo robią code-language.yml i frontend-v2.yml; zgodne z resztą repo.
  - Plik *.test.js poza wzorcem (mutacja E operatora): znane ryzyko resztkowe zgodne ze zleceniem.

FINDINGS (do Obrony):
  1. .github/workflows/tools-testy.yml:67-74 — pliki z test.todo są zielone bez nazwy w logu. Node raportuje "# todo", a krok liczy tylko "# skipped" i nazywa tylko pominięcia (linie 72-74). Plik zawierający tylko test.todo daje tests=1 pass=0 fail=0 skipped=0 i przechodzi (mutacja F). Różnica w sumie (Tests 487 vs pass 484 + skipped 1) nie jest wyjaśniona. Oczekiwana poprawka: dodać parsowanie "# todo" (awk jak przy skip, linie 67-70), nazwać testy todo w logu (grep '# TODO', jak przy SKIP), i uznać za czerwień, gdy pass+fail+skip+todo != tests albo gdy "# cancelled" > 0. Treść testów i progów bez zmian.
  2. .github/workflows/tools-testy.yml:8-9 — komentarz "The job runs in about a minute" nie zgadza się z pomiarami: 23.1 s wall (ocena, płytki klon) i 24-45 s (operator). Oczekiwana poprawka: wpisać zmierzony zakres, np. "about 25-45 seconds", albo pomiar z CI, jeśli będzie dostępny. Komentarz po angielsku, zgodnie z zleceniem.

Werdykt: zakres, inwentarz CI, liczby testów, mutacje A-D i pokrycie J2-J8 zgadzają się z raportem operatora. Ustalenia 1-2 są drobne i nie zmieniają zachowania joba w zielonym przebiegu. Dlatego PASS-WITH-NOTES z defenseNeeded=true tylko do poprawki komentarza i obsługi todo.

DEPLOY/PUSH: NIE WYKONANO
