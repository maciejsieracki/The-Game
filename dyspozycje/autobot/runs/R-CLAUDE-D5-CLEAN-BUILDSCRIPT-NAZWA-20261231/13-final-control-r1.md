STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-NAZWA-20261231
GOAL: Wykrywanie procesu build-script w tools/clean-test-binaries.test.sh łapie obie nazwy (build-script-build i build_script_build), bez osłabiania asercji; K2 = 85 ok / 0 FAIL / 0 SKIP, mutacje 15/15; K3 = brak szumu "No such file" w diagnostyce; shellcheck 0.9 i >=0.11 czysto; git diff --check czysto.
ZMIANY/COMMIT: Zakres zmian względem bazy 14f628afb0 (merge-base = baza): tools/clean-test-binaries.test.sh (+8/-5 linii, tylko komentarze, etykieta testu, regex build_script_alive i przekierowanie stderr), dyspozycje/autobot/runs/R-CLAUDE-D5-CLEAN-BUILDSCRIPT-NAZWA-20261231/00-dispatch.md (25 linii). Zakres mieści się w allowliście. Brak zmian w gra/ i w tools/clean-test-binaries.sh. Commit ocenianego stanu: 994fd7ff5d9a3e09f831266735bc6d9fa5263ef4 (gałąź claude-wip/d5-cb2). Nie commitowano niczego w ramach tej roli.
TESTY: (środowisko: root, Ubuntu 24.04, cargo 1.97.0, shellcheck 0.9.0 systemowy oraz 0.11.0 z wheel shellcheck-py 0.11.0.1)
  - tools/clean-test-binaries.test.sh: "== wynik: 85 ok, 0 FAIL, 0 SKIP" (rc 0, ok 13 s)
  - --mutations: "mutacje: zabitych 15 z 15" (rc 0)
  - Test dyskryminacji (kopia testu z regexem cofniętym do build-script-build, linia 125): nadal "85 ok, 0 FAIL, 0 SKIP". Wniosek: prawdziwy cargo build z tego toolchainu nie rozróżnia obu nazw, a w suicie nie ma testu odtwarzającego nazwę z podkreśleniami.
  - Sonda regexu grep -Eq 'build[-_]script[-_]build': dopasowuje build-script-build, build_script_build, build_script_build-1a2b3c, out/build_script_build; nie dopasowuje foo.
  - cargo build -v (świeży crate, cargo 1.97): w wyjściu występują zarówno build-script-build, jak i build_script_build.
  - shellcheck -S style tools/clean-test-binaries.sh tools/clean-test-binaries.test.sh: rc 0 (0.9.0 i 0.11.0).
  - git diff --check 14f628afb0 994fd7ff5d: rc 0.
  - bash -n tools/clean-test-binaries.test.sh: ok.
  - K3 (stderr): cmd `tr '\0' ' ' </proc/999999/cmdline` bez przekierowania wypisuje "bash: line 1: /proc/999999/cmdline: No such file or directory"; z 2>/dev/null przed "<" (linie 125, 136) — brak komunikatu.

TABELA KRYTERIÓW KOŃCOWYCH (K1-K3 z dispatchu; dopisków rund brak, katalog runu zawiera tylko 00-dispatch.md):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 wykrywanie obu nazw | sonda regexu linia 125 (build[-_]script[-_]build) dopasowuje obie nazwy; cargo -v pokazuje obie nazwy | spełnione |
| K1 wykrywanie w diagnostyce i stop_cargo | diag_cargo_tree (linie 131-137) i stop_cargo (linie 140-160) nie filtrują po nazwie (PID-y i wzorce ścieżek CARGO_PATS); grep po clean-test-binaries.sh: 0 trafień na build-script/build_script | spełnione |
| K1 odtworzenie (proces z podkreśleniami lub test build_script_alive na atrapie) | suita z regexem cofniętym do build-script-build nadal 85 ok / 0 FAIL; w repo nie ma testu na nazwę z podkreśleniami ani atrapy | niespełnione w suicie, patrz zarzut 3 (DO DECYZJI CZŁOWIEKA) |
| K2 test jako root 85/0/0 | id -u = 0; "== wynik: 85 ok, 0 FAIL, 0 SKIP" | spełnione |
| K2 mutacje 15/15 | "mutacje: zabitych 15 z 15" | spełnione |
| K2 asercja nieosłabiona | diff nie zmienia warunków check (linia 446: [ "$bs" -eq 1 ] bez zmian), zmienia się tylko etykieta; regex w build_script_alive jest rozszerzony, nie złagodzony | spełnione |
| K3 brak szumu "/proc/N/cmdline: No such file" | stara forma wypisuje błąd bash, nowa (linia 125, 136) jest cicha | spełnione |
| shellcheck 0.9 i >=0.11 | oba rc 0 na obu plikach | spełnione |
| git diff --check | rc 0 | spełnione |
| zakres = allowlista | git diff --stat: tylko tools/clean-test-binaries.test.sh oraz katalog runu | spełnione |

Kryteria niemierzalne: brak.

BLOKADY: Brak blokad technicznych. Kryterium K1 "odtworzenie" nie jest spełnione w suicie (patrz zarzut 3) i wymaga decyzji właściciela, bo punkt K1 ("test funkcji build_script_alive na atrapie") koliduje z K2 (stała liczba 85).

ODPOWIEDZI NA ZARZUTY (brak odpowiedzi autora; każdy zarzut oceniany jako przyjęty do weryfikacji, §3c pkt 2):
1. Teza: "komentarze tools/clean-test-binaries.test.sh:104 i :108 mówią wyłącznie o build-script-build". Stan 994fd7ff5d: linia 104 brzmi "build-script-build albo build_script_build", linia 108 "build-script-build (lub build_script_build)". Teza fałszywa dla ocenianego stanu. Werdykt: ODDAL. Nit.
2. Teza: "etykieta testu w linii 446 pozostała przy starej nazwie". Stan 994fd7ff5d: etykieta to "prawdziwy cargo build: proces build-script (build-script-build albo build_script_build) wystartowal". Teza fałszywa. Werdykt: ODDAL. Nit.
3. Teza: "brak stałego testu regresji dla build_script_build i brak mutacji cofającej regex". Teza prawdziwa w części dotyczącej mutacji i testu (lista 15 mutacji nie zawiera mutacji regexu; cofnięcie regexu nie zmienia wyniku 85/0/0, co potwierdzono pomiarem). Konflikt w dispatchu: K1 dopuszcza test na atrapie, K2 wymaga 85 ok. Dodanie testu zmieni liczbę na 86, więc to decyzja właściciela. Werdykt: DO DECYZJI CZŁOWIEKA. Nie jest to defekt działania; regex został zweryfikowany ręcznie i przez prawdziwy cargo, ale nie ma automatycznego testu regresji.

WERDYKT PER ZARZUT: 1 ODDAL; 2 ODDAL; 3 DO DECYZJI CZŁOWIEKA.

RUNDY: 1/10 (werdykt FC; limit nieosiągnięty)
NASTĘPNY KROK: Decyzja właściciela w sprawie zarzutu 3 (dodać test na atrapie build_script_alive, co da 86 ok, czy zaakceptować 85/0/0 z obecnym pokryciem). Po decyzji: integracja przez orkiestratora (Final Control nie integruje). Brak zmian wymaganych w kodzie do integracji z przyczyn zarzutów 1 i 2.
DEPLOY/PUSH: NIE WYKONANO

Uwagi: worktree fc-ILDSCRIPT-NAZWA-20261231-r1 usunięty; katalog .target usunięty; nie pushowano, nie mergowano, nie tworzono PR, gra/ nietknięta, natywnej aplikacji Tauri nie uruchamiano.
