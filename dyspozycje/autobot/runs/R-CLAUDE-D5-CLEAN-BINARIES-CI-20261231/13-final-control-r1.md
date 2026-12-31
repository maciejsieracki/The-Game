STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BINARIES-CI-20261231
GOAL: Naprawić czerwony krok CI "Test clean-test-binaries.sh (as root)" (run 52967370443, baza 99b3709d27) bez wyłączania i osłabiania testów. Final Control: niezależna weryfikacja stanu f5abe78f6cc9baa5ddb05bbc215648a6d293ef55 (gałąź claude-wip/d5-clean-ci) i rozstrzygnięcie zarzutów 1-3.
ZMIANY/COMMIT: Stan zweryfikowany: f5abe78f6cc9baa5ddb05bbc215648a6d293ef55 (HEAD gałęzi claude-wip/d5-clean-ci). Merge-base z bazą 99b3709d27 zgodny. Zakres diffu względem bazy (allowlista): .github/workflows/tools-testy.yml (+12/-3), tools/clean-test-binaries.test.sh (+27/-3), plus katalog runu (00-dispatch.md, 10-operator-r1.md). Commity: 9b2d4a3763 (napraw test na 26.04), f5abe78f6c (przekazywanie CARGO/RUST przez sudo, aktualne czasy). Zmian w gra/ brak. Ten raport: nowy, nieśledzony plik w dyspozycje/autobot/runs/R-CLAUDE-D5-CLEAN-BINARIES-CI-20261231/, bez commita.
TESTY: Pomiary wykonane w świeżym worktree (git worktree add --detach na f5abe78f6c, usunięty po bramkach wraz z .target).
  - Test jako root, bez zmiennych runnera: `bash tools/clean-test-binaries.test.sh` -> "== wynik: 85 ok, 0 FAIL, 0 SKIP", rc=0. Czas: real 24,9 s, user 7,6 s, sys 1,5 s; obciążenie maszyny ok. 8,7 na 4 rdzeniach (inne tematy równolegle), więc nie jest to porównywalne z 14,1 s / 17,2 s z komentarza.
  - Test `--mutations`: "mutacje: zabitych 15 z 15", rc=0, czas real 4 min 2 s.
  - Krok workflow odtworzony 1:1 pod env -i (PATH, HOME=/root, CARGO_HOME, RUSTUP_HOME, RUSTUP_TOOLCHAIN, CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, pusty RUSTFLAGS): mapfile + `sudo env "PATH=$PATH" "HOME=$HOME" "${rustenv[@]}" bash tools/clean-test-binaries.test.sh` -> 85 ok, 0 FAIL, 0 SKIP, brak SKIP w logu.
  - Przekazywanie zmiennych przez sudo (sudo 1.9.15p5): env -i z RUSTUP_TOOLCHAIN=stable, RUSTFLAGS=-Dwarnings, CARGO_TARGET_DIR=/x/t, CARGO_HOME, RUSTUP_HOME, HOME, plus FOO_SECRET_X. Nowa forma przekazała 5 zmiennych CARGO/RUST i HOME; FOO_SECRET_X nie przeszedł (zamierzone). Stara forma `sudo -E` przekazała te same zmienne plus FOO_SECRET_X. Pusta tablica rustenv (brak zmiennych) z `set -euo pipefail` nie daje błędu (n=0, ok).
  - Symulacja przyczyny multicall (C, scratchpad, nie uutils): binarka wybierająca applet z argv[0] o nazwie held-... kończy się "unknown applet", rc=1. Kopia bash o nazwie held-... uruchamia się i blokuje na read (test rc=1 po timeoutcie 1 s, zgodnie z oczekiwaniem). Mechanizm poprawki (bash zamiast /bin/sleep) jest niezależny od coreutils.
  - actionlint .github/workflows/tools-testy.yml: rc=0. shellcheck tools/clean-test-binaries.test.sh: rc=0. shellcheck -x tools/clean-test-binaries.sh: rc=0. git diff --check 99b3709d27 HEAD: rc=0.
  - tools/*.test.mjs (21 plików, node --test): wszystkie rc=0. Pliki sprawdzające treść kroku: test-sh-uruchomione.test.mjs (7/7 pass, w tym mutacja kroku "bash tools/clean-test-binaries.test.sh" -> wykrycie), workflows-node24.test.mjs (9/9), ci-persist-credentials.test.mjs (11/11).
  - Nie uruchomiono: natywnej aplikacji Tauri (zakaz), npm run build/dev w gra/ (zakaz), rerun CI.
BLOKADY: Brak blokad wykonawczych. Ograniczenia pomiaru opisane w K4 poniżej.
RUNDY: 1/10. Zarzuty rozstrzygnięte w tej rundzie (orzeczenie: 1 NAPRAW, 2 NAPRAW, 3 DO DECYZJI CZŁOWIEKA). Brak dopisków rund w dispatchu poza rundą 1.

## Zarzuty

1. NAPRAW (nit dokumentacyjny, wprowadzony w f5abe78f6c). Stare liczby 23,5 / 24,0 / 16,3 s zostały usunięte z komentarza nad krokiem w .github/workflows/tools-testy.yml (zweryfikowane w diffie). Nowe liczby 14,1 s (ewaluator) i 17,2 s (operator) są przytoczone jako pomiar z innych przebiegów; Final Control ich nie odtworzył (własny pomiar w innych warunkach obciążenia: 24,9 s wall). Nie wpływa na bramki. Uwaga na przyszłość: komentarz podaje warunki pomiaru, więc jest czytelny; długość jednej linii komentarza przekracza 120 znaków (kosmetyka).

2. NAPRAW (wada wykryta przez zarzut, poprawiona w f5abe78f6c). Pierwotna forma `sudo -E env` nie jest obsługiwana przez sudo-rs (Ubuntu 26.04). Nowa forma przekazuje HOME i wszystkie zmienne CARGO*/RUST* z runnera przez `env` uruchamiany po sudo. Potwierdzone na sudo 1.9.15p5: zmienne docierają do `env` jako root, a test pod env -i przechodzi 85/0/0. Zachowanie identyczne na sudo-rs nie jest sprawdzone (patrz K4). Przekazywanie zmiennych z `env -0` nie wypisuje wartości do logu (brak set -x).

3. DO DECYZJI CZŁOWIEKA (ograniczenie środowiskowe, bez wady kodu). Przyczyna multicall na uutils nie została odtworzona na prawdziwym coreutils 26.04: maszyna FC to Ubuntu 24.04 z GNU coreutils 9.4 (/bin/sleep), a przyczyna sudo-rs nie została odtworzona (dostępne jest tylko sudo 1.9.15p5). Mechanizm obu poprawek został potwierdzony symulacją i na sudo 1.9.15p5. Poprawka nie zależy od wersji coreutils (kopia bash), więc ryzyko regresji na 26.04 jest niskie, ale potwierdzenie wymaga reruna CI na ubuntu26 po push (decyzja o push należy do właściciela, nie do agentów). Bez zmiany kodu.

## Kryteria końca (K1-K4) z dispatchu, pomiar na f5abe78f6c

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: przyczyny potwierdzone odtworzeniem | multicall: symulacja binarki zależnej od argv[0] (`held-...` -> "unknown applet", rc=1), kopia bash działa pod tą nazwą. sudo: `env -i` z CARGO/RUST/HOME przez `sudo env` (sudo 1.9.15p5) pokazuje przekazanie zmiennych. | spełnione z zastrzeżeniem: multicall tylko symulacją (dozwolone przez "np." w kryterium), sudo-rs nie odtworzone (patrz K4) |
| K2: test jako root 0 FAIL, 0 SKIP; --mutations wszystkie zabite | `bash tools/clean-test-binaries.test.sh` -> 85 ok, 0 FAIL, 0 SKIP, rc=0; `--mutations` -> zabitych 15 z 15, rc=0; krok workflow pod env -i -> 85/0/0 | spełnione |
| K3: tools/*.test.mjs zielone, actionlint, shellcheck, git diff --check | node --test na 21 plikach tools/*.test.mjs: wszystkie rc=0 (w tym test-sh-uruchomione 7/7, workflows-node24 9/9, ci-persist-credentials 11/11); actionlint rc=0; shellcheck (test i clean-test-binaries.sh) rc=0; git diff --check 99b3709d27 HEAD rc=0 | spełnione |
| K4: opis, czego bez runnera 26.04 nie zmierzono | patrz lista niżej | spełnione (kryterium opisowe) |

Kryteria niemierzalne na tym stanie (wymienione osobno, z powodem):
- Zachowanie prawdziwego uutils (coreutils multicall) na Ubuntu 26.04: maszyna FC ma GNU coreutils 9.4 na Ubuntu 24.04, brak runnera 26.04.
- Zachowanie sudo-rs (Ubuntu 26.04) przy przekazywaniu env przez `sudo env`: dostępne tylko sudo 1.9.15p5.
- Czas kroku na GitHub runnerze: nie mierzony (pomiary są z sandboxa; komentarz w workflow to podaje z warunkami).
- Zielony rerun CI "Tools tests" na ubuntu26 po push: nie wykonano (zakaz agentów, wymaga push i decyzji właściciela).
- Liczby 14,1 s i 17,2 s z komentarza: nie odtworzone przez FC (inne warunki obciążenia).

## Werdykt

PASS-WITH-NOTES. Stan f5abe78f6c spełnia GOAL na poziomie lokalnym: test na root 85/0/0, mutacje 15/15, actionlint/shellcheck/diff-check czyste, wszystkie testy node zielone. Zarzuty 1 i 2 są zaadresowane w kodzie lub dokumentacji. Zarzut 3 wymaga decyzji właściciela o tym, czy przed push zaakceptować brak potwierdzenia na 26.04. Uwagi nie wymagają poprawki przed integracją, więc defenseNeeded=false. Warunek domknięcia: zielony rerun CI na ubuntu26 po push (poza zakresem agentów).

NASTĘPNY KROK: Orchestrator: decyzja właściciela w sprawie zarzutu 3 i autoryzacja push; po push rerun "Tools tests" na ubuntu26 jako warunek READY_FOR_DEPLOY (integracja wg obiegu, bez deployu w tej rundzie).
DEPLOY/PUSH: NIE WYKONANO
