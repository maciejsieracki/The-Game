# 13-final-control-r1 — R-CLAUDE-D5-CI-TEST-CZYSZCZENIA-BINAREK-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TEST-CZYSZCZENIA-BINAREK-20261231
GOAL: Test tools/clean-test-binaries.test.sh biegnie w CI (i lokalnej bramce); żaden inny *.test.sh w repo nie zostaje bez uruchomienia.
ZMIANY/COMMIT: stan oceniany 7fcba3712567e53123711cf789f7b68c37ae9cce (gałąź claude-wip/d5-czysc). Zakres względem bazy de3673eb04c4abdf6e799c340f52ddadcf8215ff (merge-base = baza, 0 commitów poza bazą nie wchodzi): 6 plików, 267 linii dodanych, 0 usuniętych. Allowlista: .github/workflows/tools-testy.yml (dozwolone), tools/bramki-przed-push.map.json (dozwolone), tools/test-sh-uruchomione.test.mjs (dozwolone, tools/), katalog runu dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TEST-CZYSZCZENIA-BINAREK-20261231/ (00-dispatch, 10-operator-r1, 12-obrona-r1; dozwolone). Poza allowlistą: brak. tools/clean-test-binaries.sh i tools/clean-test-binaries.test.sh NIE zmienione (diff pusty). gra/: nietknięte. Ten raport jest jedynym nowym plikiem (katalog runu zapisany w głównym checkoutcie, bez commita).
TESTY: patrz tabela K1 niżej oraz sekcja „Zarzuty”.
BLOKADY: brak. Nie uruchamiano natywnej aplikacji Tauri; nie pushowano, nie mergowano, nie tworzono PR; gra/ nie zmieniana.
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (po zgodzie na merge do wip); bez deployu i pusha. Uwagi poniżej nie blokują integracji.
DEPLOY/PUSH: NIE WYKONANO

## Środowisko pomiarów
- Świeży worktree: /tmp/claude-0/s/978716030049/scratchpad/fc-ZCZENIA-BINAREK-20261231-r1 (detached, 7fcba37125), usunięty po pomiarach (`git worktree remove --force`, `prune`).
- Cargo: CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-czysc-fc-target, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0; katalog usunięty po bramce.
- Uruchomienia jako root (uid 0), obciążenie maszyny load average 7.18 na starcie pomiaru.
- Nie czytano katalogu raportów poprzednich etapów (zgodnie z dispatchem); tezy zweryfikowano na kodzie i wynikach poleceń.

## Tabela kryteriów końca (K1 i kryteria z dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis wszystkich *.test.sh i kto je uruchamia | `git ls-files \| grep -E '(^\|/)[^/]+\.test\.sh$'` → 3 pliki: `.github/scripts/apt-install.test.sh` (actionlint.yml:83 + bramka apt-install), `.github/scripts/web-pins.test.sh` (frontend-v2.yml:155 + bramka web-pins), `tools/clean-test-binaries.test.sh` (tools-testy.yml:159, nowy krok CI + bramka clean-test-binaries-testy). Brak *.test.sh bez uruchomienia. | spełnione |
| K1: wynik lokalny każdego nieuruchamianego | Nieuruchamianych plików: 0, więc brak wyników do dołączenia. | spełnione |
| K2: uruchomienie w istniejącym workflow (tools-testy.yml) i w mapie bramek | Krok „Test clean-test-binaries.sh (as root; a SKIP fails the step)” w tools-testy.yml (linia 154–163); wpis `clean-test-binaries-testy` w mapie. Test wykonany jako root: `bash tools/clean-test-binaries.test.sh` → exit 0, `== wynik: 85 ok, 0 FAIL, 0 SKIP`. | spełnione |
| K2: wymagania runnera opisane | Komentarz w tools-testy.yml nad krokiem wymienia: bash, flock, setpriv, passwordless sudo, cargo dla T10d. Sprawdzone w sandboksie: flock, setpriv, sudo, cargo obecne; `nobody` (65534) obecny (T12 zaliczone, nie SKIP). | spełnione |
| K3: strażnik `*.test.sh` bez uruchomienia = czerwono | `node --test tools/test-sh-uruchomione.test.mjs` na HEAD: 7/7 ok. Mutacja realna: nowy plik `tools/zz-new-unrun.test.sh` (git add -N) → test 1 „shell tests that no gate runs: tools/zz-new-unrun.test.sh” CZERWONY (plik usunięty po pomiarze). | spełnione |
| K3: mutacja usunięcia kroku CI = czerwono | Mutacja realna: linia 159 tools-testy.yml zastąpiona przez `echo removed` → test 2 „shell tests that no workflow step runs: tools/clean-test-binaries.test.sh” CZERWONY (test 3 też czerwony, patrz zarzut 1). Plik przywrócony `git checkout`. | spełnione |
| K4: actionlint | `actionlint` (cały katalog .github/workflows) → exit 0; `actionlint .github/workflows/tools-testy.yml` → exit 0. | spełnione |
| K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → tests 722, pass 722, fail 0, skipped 0, exit 0. | spełnione |
| K4: shellcheck (jeśli dostępny) | shellcheck dostępny (/usr/bin/shellcheck): `shellcheck tools/clean-test-binaries.test.sh` → exit 0. | spełnione |
| K4: KOD-EN --base de3673… | `node tools/i18n/check-new-code-en.mjs --mode error --base de3673eb04c4abdf6e799c340f52ddadcf8215ff --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side` → „0 hit(s); 0 warning(s); 165 in-scope added line(s) in 2 file(s) checked”, exit 0. | spełnione |
| K4: git diff --check | `git diff --check de3673…...HEAD` → exit 0, brak wyjścia. | spełnione |
| Reguła przeciw samooszukiwaniu: skrypt kończący się 0 bez asercji | clean-test-binaries.test.sh kończy się `[ "$FAIL" -eq 0 ]`, a wynik „85 ok” to liczba realnie wykonanych `check`. Uwaga: SKIP nie zmienia exit code skryptu (zob. zarzut 3); krok CI wymusza zero SKIP przez grep. | spełnione (z uwagą 3) |
| Test biegnie w CI (cel GOAL) | Krok w tools-testy.yml, job bez paths-filter (`on:` push/pull_request), `timeout-minutes: 5`. Guard test 2 wymusza linię uruchomienia w .github/workflows dla KNOWN_TEST_SH. | spełnione |
| Granice: brak zmian w gra/, brak WERSJE.md, brak git add -A | `git diff --name-only de3673…HEAD` → tylko pliki z allowlisty; brak zmian w gra/. | spełnione |

Kryteriów niemierzalnych: brak.

## Zarzuty

1. (tools/test-sh-uruchomione.test.mjs, realSources, gate jako pokrycie; mutacja B = 5/5 zielone) — ODDAL.
   Teza „mutacja B daje 5/5 zielone” jest fałszywa dla tego stanu. Realna mutacja linii uruchomienia w tools-testy.yml daje 2 czerwone testy (2 i 3). Test 2 (findUnrunInCi na samych .github/workflows) wymusza uruchomienie KNOWN_TEST_SH w workflow, a lokalna bramka go nie zastępuje; to dokładnie żądana poprawka, już zaimplementowana w commicie 9a15fbfa31. Akceptacja bramki lokalnej w teście 1 jest zamierzona i opisana w nagłówku pliku (linie 1–5). Uwaga nie blokująca (nit): test 3 mutuje żywy plik workflow zamiast fixturu; gdy krok CI faktycznie zniknie, test 3 zgłasza czerwono również przez własną asercję notEqual, więc sygnał jest zdublowany. Nie wymaga poprawki przed integracją.

2. (tools-testy.yml, krok clean-test-binaries, timeout 5 min, brak zmierzonego czasu) — ODDAL.
   Czas kroku zmierzony: `time bash tools/clean-test-binaries.test.sh` → real 26.9 s (user 7.0 s, sys 0.9 s), 85 ok, 0 FAIL, 0 SKIP, przy load average 7.18 na 4 rdzeniach. Mieści się w komentarzu (16–24 s w pomiarze autora przy load 5.5) i w zakresie opisanym jako 20–45 s; limit joba 300 s daje ponad 10-krotny zapas. Zimny cache: T10d buduje crate bez zależności (`cargo build --offline`) do świeżego katalogu mktemp przy każdym uruchomieniu, więc artefakty kompilacji są zawsze zimne i pomiar obejmuje zimną kompilację; cache rejestru nie jest używany. Pomiar wykonano w sandboksie (nie na runnerze GitHub), co komentarz już zaznacza. Nit: komentarz twierdzi „a cold cargo cache adds little” bez osobnego pomiaru cache rejestru; ta teza nie jest mierzona, ale nie ma wpływu na limit czasu.

3. (bramki-przed-push.map.json, wpis clean-test-binaries-testy: SKIP jako zwykły użytkownik daje exit 0) — ODDAL (nit, opcjonalnie).
   Potwierdzone: jako uid != 0 testy T12, T12b, T12c wypisują SKIP (linie 436, 460 i pokrewne), a skrypt kończy się `[ "$FAIL" -eq 0 ]`, więc exit 0. Bramka lokalna nie sprawdza SKIP, ale opis wpisu to jawnie przyznaje, a krok CI (tools-testy.yml) wymusza zero SKIP przez grep i zwraca błąd. Opcjonalne ostrzeżenie w wyjściu bramki przy SKIP nie jest wymagane przed integracją.

## Ustalenia do naprawy
Brak ustaleń wymagających poprawki przed integracją (defenseNeeded=false). Uwagi nieblokujące: nit zarzutu 1 (test 3 mutuje żywy plik), nit zarzutu 2 (teza o zimnym cache nie zmierzona), nit zarzutu 3 (SKIP lokalnie = exit 0).

## Werdykty per zarzut
- Zarzut 1: ODDAL (teza fałszywa; poprawka już w 9a15fbfa31).
- Zarzut 2: ODDAL (czas zmierzony, 26.9 s, zapas ponad 10x).
- Zarzut 3: ODDAL (nit, opcjonalnie; krok CI zabezpiecza SKIP).

## Werdykt końcowy
PASS-WITH-NOTES. Cel GOAL spełniony: tools/clean-test-binaries.test.sh biegnie w tools-testy.yml jako root i w bramce lokalnej, strażnik wykrywa brak uruchomienia w CI i w nowym pliku, wszystkie bramki K4 zielone (actionlint, 722 testy node, KOD-EN 0 trafień, diff --check, shellcheck).

Ścieżka raportu: /home/user/The-Game/dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TEST-CZYSZCZENIA-BINAREK-20261231/13-final-control-r1.md
