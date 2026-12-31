STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SHELLCHECK-APT-20261231
GOAL: Bramka shellcheck-sledzone zielona na shellcheck >= 0.11 (SC2337 w .github/scripts/apt-install.sh:33) bez wyłączania reguły i bez zmiany zachowania.
ZMIANY/COMMIT: Stan zweryfikowany: 7d06f14f31029dd4f5ccb2f0d9ad04207ba4a010 (HEAD claude-wip/d5-sc-apt), kod naprawy a9862b0f25c693699573a6b2cdc41a7aca926db3. Baza deklarowana w dispatchu: 443661c2e7c705c67b912a42d15be1e29c83122b (merge-base = baza). Zakres diff vs baza: 4 pliki, +86/-1: .github/scripts/apt-install.sh (1 linia zmieniona), 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md (katalog runu, w allowliście). Kod poza apt-install.sh nie zmieniony; gra/ nietknięte; WERSJE.md nietknięte. FC nie commitował ani nie zmieniał kodu.
TESTY:
Zakres pomiaru: worktree detached na 7d06f14f31, usunięty po pomiarach. Wszystkie polecenia wykonane z katalogu worktree.

Tabela kryteriów końca (K1-K3 z dispatchu):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: shellcheck 0.9.0 bez uwag na plikach ze skryptu shellcheck-sledzone.sh | `bash .github/scripts/shellcheck-sledzone.sh` -> `shellcheck-sledzone: 10 file(s)`, rc=0; `git ls-files -- '.github/*.sh' 'tools/*.sh' \| xargs shellcheck` (shellcheck 0.9.0, system) -> brak wyjścia, rc=0 | spełnione |
| K1b: shellcheck >= 0.11 (0.12.0, pip shellcheck-py w venv w scratchpad) bez uwag | `git ls-files ... \| xargs <venv>/bin/shellcheck` (0.12.0) -> brak wyjścia, rc=0; kontrola: ten sam shellcheck 0.12.0 na bazie 443661c2e7 (apt-install.sh) -> SC2337 w linii 33, rc=1 (czerwień potwierdzona) | spełnione |
| K2a: apt-install.test.sh zielony | `bash .github/scripts/apt-install.test.sh` -> `apt-install: all tests pass`, rc=0 | spełnione |
| K2b: test obu gałęzi warunku (jest / nie ma innego mirrora) | Czytanie testu: przypadki `fast`, `slow-update`, `slow-download` (dwa mirrory, azure usunięty i inny mirror zachowany) oraz `only one mirror` (jeden mirror, plik nietknięty, brak instalacji). Wszystkie asercje zielone (K2a) | spełnione |
| K2c: mutacja czerwieni | Mutacja A (kopia skryptu, usunięta linia 34 `sed -i`): test rc=1, FAIL na `fast`, `slow-update`, `slow-download` (uwaga: usunięcie linii daje błąd składni `then`/`fi`, status 2; czerwień prawdziwa, ale nie czysto semantyczna). Mutacja B (kopia, linia 33 `grep -q '://'` -> `grep -q 'NEVER'`): test rc=1, FAIL `slow-update: azure dropped`, `slow-download: azure dropped` | spełnione |
| K3: git diff --check | `git diff --check 443661c2e7 7d06f14f31` -> brak wyjścia, rc=0 | spełnione |
| Równoważność zachowania old vs new (zarzut 5) | Warunek stary `[ -f f ] && grep -v ... f \| grep -q '://'` vs nowy `[ -f f ] && grep -q '://' < <(grep -v ... f)` na 7 plikach (m1 azure-only, m2 azure+inny, m3 tylko inny, m4 pusty, m5 bez URL, m6 azure z inną ścieżką, m7 200 000 linii z innym mirrorem) i na nieistniejącym pliku: identyczne wyniki (T/F) we wszystkich 8 przypadkach; m7 20 uruchomień każdej wersji: 20x T | spełnione (potwierdza brak zmiany zachowania; wyścigu SIGPIPE nie udało się wywołać empirycznie, ale SC2337 jest regułą statyczną i jest potwierdzona na bazie) |

Kryteria niemierzalne w tej rundzie (wymienione osobno):
- Zgłoszenie o rust-testy-po-lint (dispatch: violations=0, testy 32/32 na e42bc9cf78) — nie uruchamiano: dispatch nakazuje tego nie ruszać, a diff nie dotyka kodu Rust (zweryfikowane diffem: brak zmian poza 4 plikami z allowlisty). Pomiar niewykonany z powodu zakresu tematu.
- Bramki Cargo (CARGO_TARGET_DIR itp.) — nie uruchamiano, bo zmiana nie dotyka Rust; nic do usunięcia po bramkach.

BLOKADY: Brak blokad technicznych. Nie czytałem katalogu raportów (zgodnie z zasadą), więc tez zarzutów 2 i 3 o treści pól 10-operator-r1.md zweryfikowałem tylko w zakresie faktów dostępnych w repo (pełny SHA i baza dispatchu), nie w treści samego raportu.
RUNDY: 1/10

Rozstrzygnięcie zarzutów (bez wskazania autora; zarzut bez odpowiedzi = PRZYJMUJĘ, brak odpowiedzi w tej rundzie):
1. Brak wymaganych poprawek kodu: ODDAL. Potwierdzone: K1-K3 spełnione na 7d06f14f31; jedyna zmiana kodu (linia 33) jest poprawna i równoważna zachowaniu.
2. Brak pełnego SHA commita w ZMIANY/COMMIT 10-operator-r1.md: NAPRAW (nieblokujące, bez zmiany kodu). Pełny SHA naprawy to a9862b0f25c693699573a6b2cdc41a7aca926db3 (rev-parse zweryfikowany); wpisać w raporcie integracji.
3. Baza ec817fdea3 w ZMIANY/COMMIT 10-operator-r1.md vs 443661c2e7 w dispatchu: NAPRAW (nieblokujące, nazewnictwo). Faktycznie: ec817fdea3 to commit dispatchu (`D5 sc-apt: dispatch`), baza tematu to 443661c2e7 (merge-base potwierdzony). Diff vs 443661c2e7 zawiera kod (1 linia apt-install.sh) oraz pliki katalogu runu, nie "tylko allowlistę" w sensie samego kodu; doprecyzować w raporcie integracji.
4. Mutacje sed i grep raportowane jako czerwone, zweryfikowana tylko mutacja warunku: ODDAL (zarzut jako wada nie zachodzi). Dowód uzupełniony w tej rundzie FC: obie mutacje (usunięcie sed, zmiana wzorca warunku) dają rc=1 z FAIL. Uwaga: mutacja sed daje błąd składni (status 2), więc czerwień jest prawdziwa, ale nie czysto semantyczna.
5. Zmiana linii 33 usuwa wyścig SIGPIPE, zachowanie identyczne: ODDAL (opis zgodny z faktami). Potwierdzone: SC2337 na bazie (shellcheck 0.12.0), brak zmiany wyniku warunku na 8 wariantach wejścia, w tym na pliku 200 000 linii.

PASS/FAIL per zarzut: brak zarzutu, który wymaga poprawki kodu przed integracją.

Ustalenia nieblokujące dla raportu integracji (nie wymagają kolejnej rundy):
- Pełny SHA naprawy a9862b0f25c693699573a6b2cdc41a7aca926db3 i baza 443661c2e7c705c67b912a42d15be1e29c83122b wpisać w raporcie integracji (zarzuty 2 i 3).
- Przy integracji zweryfikować ponownie `bash .github/scripts/shellcheck-sledzone.sh` i `bash .github/scripts/apt-install.test.sh` na docelowym SHA.

NASTĘPNY KROK: Integracja orkiestratora (GPT-5.6 Luna Medium wg CLAUDE.md, obieg ścieżki A) po ustaleniu merge-gate poza tym raportem; FC nie integruje, nie pushuje, nie mergeuje.
DEPLOY/PUSH: NIE WYKONANO
