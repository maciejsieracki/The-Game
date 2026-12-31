STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.
ZMIANY/COMMIT: ocenione 6bdba9de7462d5e3e835e5e05156ca463565efbd (merge wip c96410eb3a do 32d6295a3f). Diff względem drugiego rodzica (wip) = 32 pliki: rust-port/engine/tests/suites/* (g01-g12 + generate.py, test_generate.py, README.md, slow.rs), tests/suite_guard.rs, rust-port/engine/Cargo.toml, .github/workflows/rust-engine.yml, tools/bramki-przed-push.map.json (poza allowlistą, dopisek działu), dyspozycje/autobot/workflow/DZIALY.md (poza allowlistą, dopisek działu), runs/<ID>/. Żaden plik tests/*.rs poza suites nie zmieniony. Względem pierwszego rodzica (32d6295a3f) diff obejmuje 1335 plików spoza allowlisty; to zawartość wip wnoszona scaleniem, zgodnie z dopiskiem. Gałąź topicu wskazuje obecnie acafca15a2 (tylko dopisek w 00-dispatch.md); w worktree wtg jest niezacommitowana zmiana rust-port/engine/Cargo.toml identyczna z wyjściem generatora (blob a5920929b6), nie commitowałem jej.

TESTY (własny świeży worktree na 6bdba9de, usunięty po ocenie; target prywatny, usunięty):
- generate.py --check: FAIL. Cargo.toml jest nieaktualny: komentarz `# slow target: test = false, so cargo test --all-targets skips it; own CI step` stoi nad `[[test]] name = "p6_d4_deposit_stats"` zamiast nad `[[test]] name = "p6_d4_relief_seeds"`. Wygenerowany blok różni się wyłącznie położeniem tej linii.
- test_generate.py (unittest, 14 testów): OK.
- cargo +1.100.1 test --locked --test suite_guard: 35/35 OK (w tym 25 testów guard_rejects_* z mutacjami, real_tree_is_fully_registered).
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: OK. clippy --test suite_slow --test p6_d4_relief_seeds -D warnings: OK.
- cargo +1.100.1 fmt --all -- --check: OK.
- actionlint .github/workflows/rust-engine.yml: OK.
- node tools/bramki-przed-push.test.mjs: 66/66 OK; map JSON parsuje się.
- node tools/cargo-locked-check.mjs: naruszeń=0.
- node tools/i18n/check-new-code-en.mjs --base c96410eb3a: 0 trafień.
- git diff --check (6bdba9de vs c96410eb3a): czysto.
- G1 (probe na kopii, usunięty): dodanie jednego pliku tests/zz_probe_eval_x.rs zmienia 1 plik g*.rs (g07.rs) i nie zmienia README; Cargo.toml zmienia się wyłącznie przez opisany wyżej nieaktualny komentarz.
- G3 (lista testów przed/po, `cargo test --all-targets -- --list` + `--test suite_slow --test p6_d4_relief_seeds`, przed = c96410eb3a, po = 6bdba9de): wszystkie 5994 nazwy z wip są w wyniku po scaleniu (0 brakujących po mapowaniu prefiksu pliku); po scaleniu +28 nazw, wszystkie z nowych testów suite_guard.rs; testy #[ignore]: 8 przed, 8 po, te same nazwy.
- Pełny przebieg testów silnika NIE WYKONANY lokalnie (kosztowny; zgodnie z dopiskiem działu przebieg zrobi CI). G2 (próba konfliktu dwóch gałęzi) NIE WYKONANA w tej rundzie.
- G6 (czas) i G8 (CI po pushu): NIE WYKONANO w tej rundzie; nie są przedmiotem oceny lokalnej.
- Uwaga o zakresie: scalenie niesie wkład wip (1335 plików spoza allowlisty względem pierwszego rodzica); nie oceniałem jakości tej zawartości poza testami i bramkami wymienionymi wyżej.

BLOKADY: brak blokad infrastrukturalnych. Defekt blokujący bramkę: generate.py --check (ustalenie 1).

RUNDY: 4/5 (ocena r4). Limit 5 nie przekroczony.

FINDINGS (plik:linia, oczekiwana poprawka):
1. rust-port/engine/Cargo.toml:~84 (komentarz) i ~88-91 (blok p6_d4_relief_seeds): komentarz `# slow target: ...` jest o dwie pozycje za wysoko, przy p6_d4_deposit_stats. Oczekiwana poprawka: uruchomić `python3 tests/suites/generate.py` w rust-port/engine (wynik: komentarz tuż nad `[[test]] name = "p6_d4_relief_seeds"`), sprawdzić `python3 tests/suites/generate.py --check` = OK, zacommitować. Ta sama zmiana już leży niezacommitowana w worktree wtg.
2. (nit) .github/workflows/rust-engine.yml, komentarze przy kroku „Slow engine targets” (ok. linii 103-105 i 233-235): jedna linia komentarza przekracza ~120 znaków; zawinąć. Bez wpływu na działanie.
3. (nit) .github/workflows/rust-engine.yml, krok „Slow engine targets” ma `if: always() && !cancelled()`: po nieudanym buildzie ponawia `cargo test` na tym samym buildzie i pada ponownie. Zgodne z G4 („zawsze”), ale warto to świadomie odnotować w meldunku o integracji albo zawęzić warunek.

NASTĘPNY KROK: Operator r5 (ten sam temat, to samo ID) usuwa ustalenie 1 przez przegenerowanie Cargo.toml i commituje; Evaluator r5 powtarza generate.py --check, suite_guard i clippy. Dopiero po zielonym generate.py --check zaliczane są pozostałe bramki. Pomiar G6 i przebieg CI po pushu pozostają zadaniem działu zgodnie z DZIALY/dopiskiem.

DEPLOY/PUSH: NIE WYKONANO
