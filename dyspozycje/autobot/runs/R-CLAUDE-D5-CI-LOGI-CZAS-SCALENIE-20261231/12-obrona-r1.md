# 12-obrona-r1 — R-CLAUDE-D5-CI-LOGI-CZAS-SCALENIE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-CZAS-SCALENIE-20261231
GOAL: scalić -fc (logi testów, 1072f86eeb) z czasem silnika (baza a325efa147, joby linux-slow i windows-slow) w .github/workflows/rust-engine.yml bez konfliktu; w tej rundzie usunąć duplikaty wolnych celów z jobów linux i windows wskazane przez Evaluatora r1 (11-evaluator-r1.md), tak aby zbiór poleceń cargo był jak na gałęzi czas.
ZMIANY/COMMIT: commit ccaed21d99f33e3739be1c88f74890011839b5a3 (gałąź claude-wip/d5-logiczas, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-logiczas, parent 0cef9e834f). Pliki (allowlista, `git add` konkretnych plików): .github/workflows/rust-engine.yml (−34 linie: kroki "Slow engine targets" i "Clippy (slow targets)" z jobów linux i windows wraz z komentarzami, zduplikowany komentarz "Wolne cele" przed windows-slow, nadmiarowe puste linie); rust-port/engine/tests/suite_guard.rs (+48: reguła "slow step poza SLOW_JOBS", fixture guard_rejects_slow_step_copy_in_main_jobs, test real_tree_runs_slow_steps_only_in_slow_jobs); tools/bramki-przed-push.test.mjs (test K2 wrapper dla joba windows: 7 → 5 poleceń, nazwa zaktualizowana). Brak zmian w gra/ (git diff 06d6f097f3 HEAD -- gra/ puste). Pliki 10-operator-r1.md i 11-evaluator-r1.md pozostają nieścieżkowane, jak w rundzie 1; raport 12-obrona-r1.md też nie jest commitowany.
TESTY (po poprawce, worktree, CARGO_TARGET_DIR prywatny, usunięty po bramkach):
- Przed poprawką (wg Evaluatora r1): suite_guard 36/36 zielone na 0cef9e834f mimo duplikatów.
- Po poprawce: `cargo test --locked --test suite_guard` w rust-port/engine: 38 passed, 0 failed, rc=0 (dwa nowe testy).
- Kontrola nowej reguły na starym drzewie: podmiana rust-engine.yml na wersję 0cef9e834f (w pamięci, plik przywrócony i porównany cmp) → real_tree_runs_slow_steps_only_in_slow_jobs i real_tree_is_fully_registered padają, z komunikatem "slow step 'Slow engine targets' in main job linux; slow steps run only in the slow jobs [\"linux-slow\", \"windows-slow\"]".
- `node tools/ci-logi-guard.mjs --root .`: ok (14 workflows, 34 jobs), rc=0.
- `actionlint .github/workflows/*.yml`: rc=0.
- `node tools/rust-testy-po-lint.mjs --root .`: jobs=34 test-steps-after-lint=10 violations=0, rc=0.
- `node tools/ci-persist-credentials.mjs`: 0 violation(s).
- `node --test tools/*.test.mjs`: tests 764, pass 764, fail 0, rc=0 (w tym bramki-przed-push, test K2 windows na 5 poleceniach).
- `git diff --check`: czysto.
- `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220`: rc=0, 0 CONFLICT (K4).
- Zbiór poleceń: liczba wierszy cargo/node/actionlint w rust-engine.yml wynosi 27 na bazie a325efa147 i 27 w nowym pliku; różnica w diffie to wyłącznie owinięcie w run-logged.sh w jobach windows (windows-all-targets, windows-parity, windows-slow, windows-bench-release) i usunięte duplikaty. Linie linux i linux-slow/windows-slow bez zmian względem czas.
- Nie uruchamiano CI, pushu, natywnej aplikacji Tauri ani npm (zmiany nie dotykają frontendu).

BLOKADY: brak blokad technicznych.

## Odpowiedzi na zarzuty Evaluatora r1

1. PRZYJMUJĘ — zarzut trafny. Usunięto z jobu linux kroki "Slow engine targets" (run-logged.sh engine-slow) i "Clippy (slow targets)" wraz z komentarzami; z jobu windows kroki "Slow engine targets" (windows-slow, shell: bash) i "Clippy (slow targets)" wraz z komentarzami. Dowód: `git diff 0cef9e834f ccaed21d99 -- .github/workflows/rust-engine.yml` pokazuje 4 usunięte bloki kroków (linie 105-120 i 262-278 wersji 0cef9e834f). Po poprawce `grep -nE "Slow|Clippy \(slow"` w rust-engine.yml zwraca tylko nazwy jobów linux-slow/windows-slow oraz ich kroki. Joby linux-slow (l.~275) i windows-slow (l.~334) nietknięte. Wynik `ci-logi-guard` rc=0, `actionlint` rc=0.

2. PRZYJMUJĘ — zarzut trafny. tools/bramki-przed-push.test.mjs, test "K2 wrapper (review r2, finding 1): the Windows job of rust-engine.yml keeps its 5 main checks behind bash ../../run-logged.sh (slow targets run only in windows-slow)": asercja ma 5 poleceń (parity_suite, all-targets, clippy --all-targets, bench --no-run, bench run --release), usunięte dwa duplikaty `suite_slow`/`clippy suite_slow`. Dowód: `node --test tools/*.test.mjs` → 764/764 zielone, rc=0.

3. PRZYJMUJĘ — zarzut trafny (potwierdzony przez Evaluatora: suite_guard 36/36 na drzewie z duplikatem). Dodano w rust-port/engine/tests/suite_guard.rs w funkcji check (po pętli r.stems, l.~272-287 nowej wersji) regułę: `if slow_step && !SLOW_JOBS.contains(&run.job.as_str())` → problem "slow step '...' in main job X; slow steps run only in the slow jobs [...]". Fixture: guard_rejects_slow_step_copy_in_main_jobs (dodaje do with_slow_target() kroki "Slow engine targets" i "Clippy (slow targets)" w linux i windows; asercja na komunikat dla obu OS). Asercja na prawdziwym drzewie: real_tree_runs_slow_steps_only_in_slow_jobs (czyta rust-engine.yml, sprawdza, że żaden krok z "slow" w nazwie nie leży poza SLOW_JOBS) oraz istniejące real_tree_is_fully_registered (teraz też łapie duplikat). Dowód: cargo test suite_guard 38/38 zielone; na starym pliku 0cef9e834f oba testy realnego drzewa padają (patrz TESTY). Plik sformatowany rustfmt --check (rc=0 po formatowaniu).

4. PRZYJMUJĘ z interpretacją — zarzut trafny w części dotyczącej duplikatu. Był zduplikowany blok komentarza "# Wolne cele (test = false: suite_slow i p6_d4_relief_seeds) ..." (l.299-301 i l.360-362 wersji 0cef9e834f): pierwszy jest nagłówkiem jobu linux-slow, drugi wisiał po jego końcu, przed pustymi liniami, bez własnego jobu. Usunięto drugi blok oraz nadmiarowe puste linie (przed windows-slow i przed guard). Zostaje jeden komentarz nagłówkowy przed linux-slow, opisujący oba joby slow (jak w Evaluatorze: "jeden komentarz" dla pary jobów). Jeżeli Evaluator oczekuje osobnego komentarza wyłącznie przed windows-slow, to jest to kosmetyka do decyzji (patrz niżej), nie wpływa na działanie. Dowód: `awk` sprawdzający podwójne puste linie w rust-engine.yml: brak wyników; `grep -n "Wolne cele"`: jedno trafienie (l.272).

## Notatki i decyzje

- Notatka (nie blokuje): komentarz "Wolne cele" dotyczy obu jobów slow; jeśli właściciel woli komentarz przy każdym jobie, to nowa drobna zmiana tekstu, a nie zmiana zachowania CI.
- Notatka: po usunięciu duplikatów kroki slow w jobach linux/windows znikają; ich komentarze o "każdym uruchomieniu, także po porażce kroku wyżej" zostały tylko w jobach slow (dziedziczą reguły rust-testy-po-lint). Warunek kroku slow w jobach slow pozostaje `(success() || failure()) && steps.rust.outcome == 'success'`, co potwierdza ci-logi-guard i rust-testy-po-lint.
- Nie mierzono czasu CI (CI nie uruchamiano). Liczba wykonań slow spada z dwóch na jedno na system.
- Dyspozycja K3 wymagała porównania liczby sprawdzeń bramki-przed-push z sumą obu gałęzi: po poprawce bramka ma 5 poleceń w windows i nadal przechodzi jej test; pełnego zliczenia sum osobno nie robiono ponownie.

NASTĘPNY KROK: Evaluator r2 (ten sam ID, commit ccaed21d99) weryfikuje diff 0cef9e834f..ccaed21d99 i odpowiedzi 1-4; potem Final Control. Integracja i push wyłącznie przez orkiestratora.

RUNDY: 2/10 (runda 1 zakończona FAIL przez Evaluatora; ta runda to Obrona r1)
DEPLOY/PUSH: NIE WYKONANO
