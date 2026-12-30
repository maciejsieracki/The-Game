STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-TOOLS-20261230
GOAL: Każdy plik tools/**/*.test.mjs biegnie w CI przy zmianie, która może go zepsuć, a nowy plik testu wchodzi do CI sam.
ZMIANY/COMMIT: branch claude-wip/d5-testy-tools, baza f690d5664b. Commit rundy 2: dd0ed6a12595cbce901c1b6dc06784b9f785f4ba (poprawka do 94b7086b82; amend przed przekazaniem, bo pierwsza wersja miała polskie znaki w nowym komentarzu, które blokuje KOD-EN). Zmienione pliki (allowlista + powtórki z uzasadnieniem): NOWY .github/workflows/tools-testy.yml (nagłówek: powody; komentarz pomiaru przy timeout-minutes: 5); usunięte powtórki w msrv.yml, cargo-locked.yml, rust-lint.yml, rust-engine.yml, rust-renderer.yml, tauri-windows-check.yml. Nie zmieniono: tools/bramki-przed-push.map.json, żadnego *.test.mjs, frontend-v2.yml, code-language.yml, tauri-gpu3d.yml, gra/, WERSJE.md. Raporty 10/11/12 (runda 1) i 14 są niezacommitowane (konwencja runu).

USTALENIA FINAL CONTROL (runda 1) - ODPOWIEDŹ:
  1. J5 (powtórki): wariant (a) dla 7 pozycji, wariant (b) z uzasadnieniem dla 4 pozycji.
     Usunięte (job tools-testy pokrywa w całości: te same pliki, ubuntu bez przypiętego toolchaina, bez sond, wyzwalacze nadzbiorem, bo nowy job nie ma paths):
       - msrv.yml:68 krok "Guard tests" (msrv-spojnosc.test.mjs); krok "Guard on repository" zostaje.
       - cargo-locked.yml:51 linia msrv-spojnosc.test.mjs w "Guard self-test"; repo-guard zostaje.
       - rust-lint.yml:62 krok "Testy strażnika" (rust-lint-coverage.test.mjs).
       - rust-engine.yml:247 krok "Guard tests" (rust-testy-po-lint.test.mjs).
       - rust-renderer.yml:231 krok "Web pin of build-web.sh is the listed pin" (web-compare-pin.test.mjs) wraz z komentarzem.
       - rust-renderer.yml:491 krok "Guard tests" w jobie guard (rust-testy-po-lint.test.mjs).
       - tauri-windows-check.yml:136 krok "Shared direct dependency versions self-test" (cargo-lock-wersje.test.mjs; job na ubuntu-latest).
     Zostawione z powodem (zapisane w nagłówku tools-testy.yml, linie 20-32):
       - code-language.yml:42 i :47 (check-new-code-en, bramki-przed-push): blokująca bramka KOD-EN w jobie z fetch-depth: 0 (code-language.yml:39), a nowy job robi płytki checkout; ponadto dispatch wyłącza check-new-code-en (poz. 97, równoległy temat) z dotykania. Nie usuwano.
       - cargo-locked.yml:50 (cargo-locked-check.test.mjs): test woła cargo; cargo-locked.yml używa przypiętego Rust 1.100.1 (linia 44), nowy job używa domyślnego cargo runnera. Wynik nie jest ten sam, więc nie usuwano.
       - frontend-v2.yml:154 (check-web-pins-ci.test.mjs z NODE_OPTIONS READ_PROBE/WEB_PINS_PROBE): sonda zapisuje do CI_WEB_PINS_PROBE_LOG (frontend-v2.yml:116-118), a kolejny krok tego samego joba ją sprawdza; nowy job sondy nie ma. Nie usuwano.
     Dla każdej pozycji Final Control wybrał (a) albo (b); żadna pozycja nie została usunięta bez uzasadnienia.
  2. J6 (nit): dodany komentarz nad timeout-minutes: 5 w tools-testy.yml: 5 min to około 6-12 razy zmierzony przebieg (20-45 s wall, 16-17 s CPU, płytki klon; pomiary rund 1 i 2).

TESTY:
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs (worktree, przed commitem): rc=0, # tests 483, # pass 483, # fail 0, # skipped 0, # todo 0, # cancelled 0. Log: /tmp/claude-0/s/978716030049/scratchpad/d5r2-all.log.
  - Krok workflow tools-testy.yml w świeżym klonie --depth 1 gałęzi (commit dd0ed6a1, po amend): rc=0, "Test files: 15 (search and git index agree)", "Files run: 15 of 15. Tests: 483, pass: 483, skipped: 0, todo: 0". Czas 22.3 s wall, 15.6 s user. Log: /tmp/claude-0/s/978716030049/scratchpad/d5r2-step2.log.
  - J7 (mutacja w świeżym klonie, plik cofnięty kopią): dopisany błędny test do tools/cargo-lock-wersje.test.mjs -> krok CZERWONY, rc=1, "::error::Tools test failed: tools/cargo-lock-wersje.test.mjs", Tests 475, pass 474. Po cofnięciu kopią git status czysty. Mutacja pokazuje, że powtórka usunięta z tauri-windows-check.yml:136 jest pokryta przez tools-testy. Pozostałe usunięte kroki nie miały osobnej mutacji w tej rundzie; ich pokrycie opiera się na inwentarzu wejść testów (round 1: same odczyty repo, bez toolchaina) i na tym, że wszystkie 15 plików biegnie w kroku.
  - actionlint 1.7.12 (cały .github/workflows): rc=0.
  - Repo-guardy (msrv-spojnosc, cargo-locked-check, rust-lint-coverage, rust-testy-po-lint, cargo-lock-wersje): rc=0 każdy (po usunięciu kroków test-only).
  - check-new-code-en --mode error --base f690d5664bb2f57d88b780124c50a45bcef35382 na commicie dd0ed6a1: rc=0, 0 trafień (przed amend: 1 trafienie, polskie znaki w komentarzu tools-testy.yml:20, usunięte; ostrzeżenie "wersj" w nazwie pliku cargo-lock-wersje.test.mjs, nie blokuje).
  - git diff --check f690d5664b..HEAD: rc=0.
  - Liczba plików w zakresie: find tools -name '*.test.mjs' = 15 = git ls-files = 15.

BLOKADY: brak blokad technicznych. Poza repo (bez zmian w tej rundzie): nazwa joba "Tools tests (node --test, every tools/**/*.test.mjs)" do wymaganych kontroli (branch protection) po stronie właściciela.

UWAGI DLA ORKIESTRATORA:
  - Commit usuwa część pozycji D5-86 (msrv/renderer dubel: msrv.yml:68, cargo-locked.yml:51) i D5-93 (rust-testy-po-lint w rust-renderer.yml:491) w zakresie pokrytym przez tools-testy. Pozycje w rejestrze są jeszcze "oczekuje"; ich właściciel może zamknąć je tym commitem albo sprawdzić, czy zostało coś poza tym.
  - Trailer Co-Authored-By: w commicie to Claude Haiku 5.5 <noreply@anthropic.com> (zgodnie z atrybucją z sesji), a nie "Claude <noreply@anthropic.com>" z tekstu zlecenia; tekst zlecenia pochodzi z wiadomości skryptu, a atrybucja z instrukcji sesji.
  - Ryzyko resztkowe bez zmian: plik *.test.js poza wzorcem; cargo-locked-check wymaga dostępu do crates.io (potwierdzone w rundzie 1, pozostaje w cargo-locked.yml).

RUNDY: 2/5 (runda 2: poprawka ustaleń 1-2 Final Control, pomiar, mutacja J7, amend poprawki KOD-EN).

NASTĘPNY KROK: Evaluator (runda 2) na commicie dd0ed6a12595cbce901c1b6dc06784b9f785f4ba: sprawdzić cztery pozycje zostawione (b) z uzasadnieniem w nagłówku, siedem usuniętych powtórek i komentarz timeoutu; potem Obrona/Final Control. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
