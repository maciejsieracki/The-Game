# 15-evaluator-r2 — R-CLAUDE-D5-TESTY-DATA-STREFA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231
GOAL: Poz. 198: testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca).
OCENIANY COMMIT: 2bf59b164c5b554b3d1645b567a832e566381438 (gałąź claude-wip/d5-tdat), baza rundy b55d7bb768 (wip).

## ZMIANY/COMMIT

- Zakres diffu rundy (`git diff --stat b55d7bb768 2bf59b164c`): 4 pliki, wszystkie w katalogu runu: `00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md`. 211 linii dodanych, 0 usuniętych. Zero zmian w `gra/`, w testach, w kodzie, w `WERSJE.md`. Allowlista zachowana.
- Uwaga o bazie: dispatch podaje BAZA `910c15ff53`; `git diff 910c15ff53 2bf59b164c` to 181 plików, bo gałąź była zrebasowana na wip `b55d7bb768` (operator r1/r2 to opisuje). Względem faktycznej bazy rebase zakres jest czysty. Baza w dispatchu nie została zaktualizowana; nie jest to wada kodu.
- Obrona r1 i operator r2 są spójne z artefaktami: `0c0a988037` jest przodkiem `2bf59b164c` (`git merge-base --is-ancestor` = tak).
- Worktree oceny `scratchpad/eval-STY-DATA-STREFA-20261231-r2` (detach na 2bf59b164c) usunięty po pomiarach. Brak zmian w repo poza plikiem tego raportu.

## WERYFIKACJA WŁASNA (worktree oceny, npm ci --ignore-scripts w src-tauri/frontend-v2)

- Inwentarz: `find tools src-tauri/frontend-v2/{src,tools} -name '*.test.mjs' -o -name '*.test.sh'` bez node_modules = 136 (zgodnie z operatorem r2, ustalenie 1 FC).
- Perf-report: `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72` zawiera `Data: \d{1,2}\.\d{1,2}\.\d{4}`. Zgodne.
- Normalne warunki (zegar rzeczywisty, TZ=UTC, LANG=C): 136/136 rc 0.
- Pełny zestaw 136 plików, fałszywa data 2027-01-01 00:00Z, TZ=Pacific/Kiritimati, LANG=pl_PL.UTF-8: 136/136 rc 0 (ostrzeżenie bash `cannot change locale`, locale niezainstalowane w sandboxie; patrz BLOKADY).
- Pięć plików dat-zależnych (`saveSlots`, `perf-report-pl-en`, `formatPlOdmiana`, `tools/i18n/locale-format`, `tools/ci-raport`; `clean-test-binaries.test.sh` dołączony) x 9 kombinacji dat/stref (daty 2027-01-01 00:00Z, 2026-12-31 23:59Z, 2027-01-28 23:59Z; strefy UTC, Pacific/Kiritimati, America/Adak; LANG=C): 54/54 rc 0.
- Mutacja (kopia, przywrócona z kopii zapasowej, `git status` czysty): regex w linii 72 cofnięty do `\d{2}` → rc 1 przy 2027-01-01 00:00Z UTC, rc 0 przy 2027-01-28 23:59Z UTC. Potwierdza, że test jest czerwony tylko w dniach 1-9 i że poprawka jest w kodzie.
- Flake `src-tauri/frontend-v2/src/main.mapState.test.mjs` (zgłoszony przez FC pod kD): 3/3 rc 0 przy 2027-01-28 23:59Z UTC, pojedynczo. Nie odtworzono pod obciążeniem.
- Artefakty operatora w `scratchpad/tdat/` (pomiar sprzed rundy): `base.tsv` 133 rc 0, `missing3-base.tsv` 3 rc 0, `full-matrix.tsv` 1197 wierszy (mtime 05:09, w oknie 04:28-05:09 po rebase) rc 0, `missing3-matrix.tsv` 27 rc 0, `kAkD.tsv` 4 rc 0, `dt-matrix.tsv` 60 rc 0, `dt-matrix2.tsv` 180 rc 0, `flake-kD.tsv` 5 rc 0. Wszystkie rc != 0: 0.

## TESTY

- Ocena: K3 (zielono w normalnych warunkach i w kombinacjach, które czerwieniły) SPEŁNIONE. Czerwony przypadek (perf-report, dni 1 miesiąca) został zweryfikowany ponownie i jest zielony w kodzie ocenianego commita.
- K2 (naprawa testu bez osłabiania asercji): brak nowej zmiany w tym temacie; poprawka istnieje w `0c0a988037` (hkbm). Zgodnie z dispatchem ("nie dubluj") zamknięcie jako POMIAR z odwołaniem do tego SHA jest poprawne.
- K1 (pomiar data x strefa x locale): CZĘŚCIOWO. Pomiar daty i strefy dla pełnego zestawu jest rzetelny. Wymiar locale nie jest zmierzony (patrz ustalenia 2 i 3).
- Cargo: nie uruchamiano, brak zmian w Rust. Natywna aplikacja Tauri: nie uruchamiano. Przeglądarka: nie używano.

## BLOKADY

- Locale pl_PL.UTF-8 i en_US.UTF-8 niezainstalowane w sandboxie (`locale -a`: C, C.utf8, POSIX). Wymiar locale w kA, kB, kD jest fikcyjny, bash wykonuje testy w locale C. DO DECYZJI CZŁOWIEKA (środowisko): `locale-gen pl_PL.UTF-8 en_US.UTF-8` na hoście testowym.
- Fałszywa data to preload `Date` (`fakeclock.mjs`), nie `faketime`; nie obejmuje `performance.now()` ani `setTimeout`.
- Brak push, merge, PR, deployu, zmian w `gra/`.

## USTALENIA

1. `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/14-operator-r2.md`, sekcja ZMIANY/COMMIT i ustalenie 3 odpowiedzi na FC: flake `src-tauri/frontend-v2/src/main.mapState.test.mjs:194-199` (helper `until()`, budżet 400 x 5 ms) jest czerwony pod kD w warunkach FC (1 czerwień, 3/3 ponowienia zielone), a operator wypisał go z tematu jako "proponowany ID R-CLAUDE-D5-FLAKE-MAPSTATE-20261231" bez rejestracji i bez odtworzenia pod obciążeniem (5/5 pojedynczo). Oczekiwana poprawka: w raporcie tematu wpisać ten test do listy czerwonych z plik:linia i statusem "zgłoszony, nieodtworzony w izolacji, odtworzenie pod obciążeniem nie wykonane"; albo wykonać 3-5 przebiegów pod równoległym obciążeniem (jak FC) i dopisać wynik. Bez tego K1 ("lista czerwonych z plik:linia") jest niekompletny. Ta ocena nie potwierdza czerwieni (tylko ponownie potwierdza zielone w izolacji).
2. `14-operator-r2.md` (ZMIANY/COMMIT, punkt o kA–kD): zapis "Wynik: 4 x rc 0" przy etykietach "pl_PL.UTF-8" i "en_US.UTF-8" sugeruje pokrycie locale, którego nie ma (`setlocale: cannot change locale`). Oczekiwana korekta: w sekcji ZMIANY/COMMIT i TESTY dopisać wprost, że kA, kB i kD wykonano w locale C i że wymiar locale NIE został zmierzony; to samo dla macierzy 5 plików x 36 kombinacji (`dt-matrix2.tsv`, `dt-matrix.tsv`).
3. `14-operator-r2.md`, ustalenie 5 odpowiedzi na FC: pełna macierz 136 x 36 (daty x strefy x locale) nie została zmierzona, a zakres został zawężony przez sam operator ("osobna decyzja zakresu"). Dispatch nie przewiduje takiej decyzji jako DECISION_REQUIRED (dopuszcza ją tylko dla limitu rund, uprawnień, środowiska i progu). Oczekiwana korekta: albo zmierzyć pełną macierz, albo w BLOKADACH jawnie napisać "K1 częściowe: zmierzono 136 x 9 (data x strefa, LANG=C) i kA–kD; NIE zmierzono 136 x locale", bez sformułowania "pomiar K1 kompletny".
4. Ocena ogólna: zakres diffu, inwentarz 136, poprawka perf-report i wynik K3 są zgodne z artefaktami. Ustalenia 1-3 dotyczą kompletności raportu, nie zielonego wyniku testów.

## RUNDY

2/10. Runda 1: PASS-WITH-NOTES. Runda 2 (ta ocena): PASS-WITH-NOTES, defenseNeeded = tak (ustalenia 1-3 do uzupełnienia w raporcie, bez zmian w kodzie lub testach).

## NASTĘPNY KROK

Obrona r2 (operator ma uzupełnić raport: ustalenia 1-3, bez zmian w testach i kodzie). Potem Final Control. Decyzja właściciela: `locale-gen` na hoście testowym (BLOKADA) i zakres pełnej macierzy locale (ustalenie 3). Integracja i push tylko po osobnej decyzji po READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
