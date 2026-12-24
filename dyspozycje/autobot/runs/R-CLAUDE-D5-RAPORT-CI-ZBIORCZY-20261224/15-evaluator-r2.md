STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224
GOAL: Jeden dokument stanu CI portu Rust, w którym każda liczba pochodzi z odczytanego przebiegu, oraz narzędzie, które odświeża liczby jednym poleceniem.
ZMIANY/COMMIT: Oceniany commit 959438a84 (gałąź claude-wip/d5-raport-ci). Diff od bazy a622add18: 10 plików, wszystkie w allowliście (tools/ci-raport.mjs, tools/ci-raport.test.mjs, tools/ci-raport-fixtures/runs.json, tools/ci-raport-fixtures/jobs.json, dyspozycje/autobot/workflow/STAN-CI.md, runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/ 00/10/12/14 i ci-raport-wynik-337.md). Brak zmian w gra/, workflow, rejestrze. Evaluator nie zmieniał kodu i nie commitował. Ten raport został zapisany jako untracked obok 11-evaluator-r1.md, bez commita.
TESTY:
- node --test tools/ci-raport.test.mjs (worktree oceny, 959438a84): 21 z 21 zielonych, 0 czerwonych.
- node tools/i18n/check-new-code-en.mjs --base a622add18bbcbc5e5ff925ee5d8f6b949bfe4869: rc 0, mode=warn, 19 trafień. Trafienia to polskie napisy wyniku narzędzia (ci-raport.mjs:38-39, 269-332) i asercje na nich w testach; nie blokują, nie zgłaszam.
- git diff --check a622add18..959438a84: rc 0.
- Dane testowe: runs.json ma tylko id, name, status, conclusion, run_number, head_sha, created_at; jobs.json ma tylko id, name, status, conclusion, started_at, completed_at, labels, steps (step.*). Brak autorów, e-maili i nazw runnerów. Trafienia "@" to checkout@v4.
- Narzędzie na żywo, tylko GET (rust-port-wip/civ3-claude-20261220, --runs 337, --json, 06:22-06:25Z): okno przesunęło się, bo doszły nowe przebiegi (najstarszy 2026-12-20T15:29:28Z, total_count gałęzi 347). Wynik na żywo nie jest dowodem dla migawki 05:43:08Z; użyty tylko do sprawdzenia mechaniki i kosztu.
- K1/K2 zgodnie z kodem i testami: paginacja runs i jobs przez total_count (per_page=100), odczyt tylko przez gh api -X GET, bez zależności npm; mediana bez anulowanych jobów; przebieg w toku pominięty i liczony osobno; brak danych jako słowa.
- Tabela (a): w każdym z 19 wierszy Zielone + Czerwone + Anulowane = Przebiegi. Wynik narzędzia: zielone 170 + czerwone 112 + anulowane 54 = 336 zakończonych, 1 w toku.
- Lista (c): 112 wierszy w ci-raport-wynik-337.md i 112 w STAN-CI.md, zbiory id runów identyczne, bez duplikatów.
- Workflow (b): 11 plików .github/workflows/*.yml w 73626cdcf, zgodnie z listą. Wyzwalacze paths zgodne z opisem, z uwagami w ustaleniach 4. cancel-in-progress: true w 10 z 11 (code-language warunkowo), więc "większość" jest prawdziwe.
- Naprawy (c) sprawdzone w API i git (job-level tam, gdzie run-level nie wystarcza):
  - run nr 232 (51204991640) success @6798df89f; git diff 6798df89f^ 6798df89f -- rust-port src-tauri jest pusty.
  - run nr 257 (51239214930) success @9a160a6d9, który zawiera 7ecb8c18f (sort_center w gpu/draw.rs).
  - run nr 916 (50860350753) success @43e94b86a (Native i Public parity success), zawiera 7848400e9 (krok autocrlf).
  - run nr 949 (51320021151) success @88949756d; run nr 50 Rust lint (51473768213) success @4ef5487d8.
  - run nr 142 (50868284120): run-level failure, ale job "MSRV 1.87 build and tests (feature gpu)" success. Zarzut "tak" dla MSRV jest trafny.
- Log joba 158241816640 (obrona zarzut 3): 4 trafienia E0063 sort_center, potwierdzone.
- Przebieg 51510160188 (nr 1010): created 04:34:11Z, completed 06:09:07Z. Był w toku przy odczycie 05:43Z, zgodnie z (c).
- Nie uruchamiano cargo ani npm (zmiany tylko Node i dokumenty). Nie uruchamiano rerunów, nie pisano do GitHuba.
BLOKADY:
- Brak blokad technicznych po stronie Evaluatora.
- Ustalenia 1-4 dotyczą kryteriów K3 i K4 i wymagają poprawki w tym samym ID przed Final Control. Nie wymagają decyzji właściciela, o ile definicja "pełnego pusha" zostanie zapisana wprost (ustalenie 1).
- Przyczyny nieustalone C10 i C11 (w tym 36 przebiegów rust-renderer bez jobów) są opisane uczciwie i nie są wadą.
RUNDY: 2/5
NASTĘPNY KROK: Operator, runda 3/5, ten sam ID i gałąź claude-wip/d5-raport-ci: poprawić ustalenia 1-5 (plik:linia i poprawka przy każdym). Potem Evaluator runda 3, Final Control. Integracja i READY_FOR_DEPLOY poza tym etapem.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (defenseNeeded=true)

1. STAN-CI.md:212-215 (sekcja d), kryterium K3(d). Kryterium wymaga "suma minut maszyn na jeden pełny push, osobno Linux i Windows". Dokument podaje sumę median po workflow ze wszystkich workflow, a sam pisze, że to nie jest koszt pusha (linia 213 i 215). Odstępstwo jest ujawnione, ale nie zgłoszone jako DECISION_REQUIRED i nie spełnia kryterium. Istotna wada liczbowa: Tauri Windows x64 (tauri-windows.yml) ma jeden przebieg (50624195667, nr 3, job "Unsigned MSI and NSIS installers", windows-2022, 23:44). Workflow uruchamia się tylko ręcznie albo przy pushu na autobot/real24-staging (73626cdcf:.github/workflows/tauri-windows.yml). Nie jest częścią pusha do rust-port-wip, a jego próbka trafia do mediany Windows (tools/ci-raport.mjs:187-190). To około 1424 s, czyli ok. 23,7 min z 71,6 min (ok. jedna trzecia). Poprawka: policzyć koszt tylko dla workflow, które uruchamia push na gałąź przy pełnym zestawie zmienionych ścieżek (z on.push.paths w 73626cdcf), napisać tę regułę w (d) i pokazać Tauri Windows x64 osobno z uzasadnieniem. Jeśli definicja wymaga wyboru właściciela, oznaczyć ją DECISION_REQUIRED i nie podawać sumy jako wartości K3(d).

2. STAN-CI.md:70 (sekcja c, akapit o próbie), kryterium K4. Liczby "total_count gałęzi w API to 337", "zapytanie created=<2026-12-20T09:40:49Z zwraca total_count 0" i "na żywo (06:11Z) ... 347 przebiegów i 113 czerwonych" nie mają numeru przebiegu ani zapisanego wyniku w runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/. ci-raport-wynik-337.md nie zawiera total_count, a w commicie nie ma odpowiedzi API. Ten sam problem jest w 10-operator-r1.md:27. Poprawka: zapisać w runs/<ID>/ plik z dokładną komendą, czasem odczytu i surowymi polami (total_count, najstarszy i najnowszy created_at), a w STAN-CI.md odwołać się do tego pliku. Alternatywnie usunąć liczby, których nie da się wskazać.

3. STAN-CI.md:11, kryterium K4. "Pomiar z 2026-12-24 (Final Control, jeden odczyt): 2 min 59 s" ma jedyne źródło w 13-final-control-r1.md, a ten plik jest nieśledzony w worktree wt-raport-ci. W commicie 959438a84 w runs/<ID>/ są tylko 00, 10, 12, 14 i ci-raport-wynik-337.md. Poprawka: zapisać pomiar (polecenie, czas, wynik) jako plik w runs/<ID>/ i go commitować, albo usunąć 2 min 59 s i zostawić pomiar 3 min 42,7 s z 10-operator-r1.md, który jest w commicie.

4. STAN-CI.md:56-66, kryterium K3(b). Kryterium wymaga "jedno zdanie" na workflow. Pozycje mają 2-3 zdania (np. linie 56, 62, 65). Dodatkowo pozycja Frontend v2 (linia 60) nie wymienia własnego pliku .github/workflows/frontend-v2.yml, choć jest w paths:. Poprawka: jedno zdanie na workflow, z własnym plikiem w wyzwalaczu.

5. tools/ci-raport.mjs:187-190, nit (zasada "brak danych, nie zero"). Przebieg bez danych o jobach trafia do mediany kosztu jako próbka zerowa. Na żywo workflow ".github/workflows/rust-renderer.yml" (czerwone przebiegi bez jobów) ma runsUsed 36 i linux 0. Obecnie suma nie zmienia się, bo mediana wynosi 0, ale reguła jest łamana. Poprawka: pomijać w workflowCosts przebiegi bez jobów i dodać test w tools/ci-raport.test.mjs: czerwony przebieg bez jobów nie wpływa na medianę kosztu.

UWAGI NIEBLOKUJĄCE (bez wpływu na werdykt)
- Komentarz do ustalenia 1: mediany kosztu są liczone z przebiegów wszystkich statusów zakończonych (poza anulowanymi), co zaniża koszt przebiegów wczesnych porażek. Dokument to już nazywa (linia 214), więc nie jest to osobna wada.
- Pomiar live z 06:22-06:25Z pokazuje, że liczby migawki 05:43Z są punktowe. Dokument to zaznacza w (c), co jest poprawne.
