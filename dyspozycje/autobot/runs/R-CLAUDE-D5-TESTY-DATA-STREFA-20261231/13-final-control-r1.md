STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231
GOAL: Poz. 198: testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca).
ZMIANY/COMMIT: Brak zmian kodu i testów. Gałąź claude-wip/d5-tdat @ c92b69ce6184ed1cb9bcc037200e43b2960ecdee zmienia wyłącznie katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md); merge-base z 910c15ff53 to 910c15ff53, względem 910c15 różnice są wyłącznie od wip (180 plików), nie od tematu. Poza zakresem allowlisty: nic. Worktree FC (detached, c92b69ce61) usunięty po pomiarach, gałąź nietknięta, brak pushu, merge i PR.
TESTY: Pomiar na worktree c92b69ce61 (npm ci w src-tauri/frontend-v2, bez cargo). Każdy plik uruchomiony osobno przez `node --test`, sh przez `bash`; daty sztuczne przez preload --import (Date), TZ i LANG/LC_ALL jako zmienne środowiska. Wyniki: base (system, 2027-01-01 UTC): 136/136 zielone. kA (2026-12-31T23:59Z, Pacific/Kiritimati, pl_PL.UTF-8): 136/136. kB (2027-01-01T00:00Z, America/Adak, C): 136/136. kC (2026-12-28T12:00Z, UTC, en_US.UTF-8): 136/136. kD (2027-01-01T12:00Z, Pacific/Kiritimati, C): 135/136, jedna czerwień: src-tauri/frontend-v2/src/main.mapState.test.mjs (plik, bez linii; 14 subtestów ok, rc=1 na poziomie pliku, 8,6 s). Ponowienie tego pliku pod kD: 3/3 zielone; base: 2/2 zielone. Plik nie używa Date, TZ ani locale (grep: brak), timing w helperze until() (src-tauri/frontend-v2/src/main.mapState.test.mjs:193-199, 400 x 5 ms) - flake pod obciążeniem (4 rdzenie współdzielone), nie defekt dat/strefy. Sh tools/clean-test-binaries.test.sh: 85 ok, 0 FAIL, 0 SKIP w base, kA, kB, kC, kD. Mutacja poz. 198: w kopii perf-report-pl-en.test.mjs:72 regex \d{1,2} cofnięty do \d{2} pod kA daje rc=1 (3 pass, 1 fail); oryginał przywrócony z kopii, git status czysty.
Inwentarz (zarzut 1): *.test.mjs w tools/** = 27; w src-tauri/frontend-v2/{src,tools}/** = 108; razem 135. *.test.sh w zakresie = 1 (tools/clean-test-binaries.test.sh). Razem 136, nie 133. Macierz dla 136 plików x 9 = 1224 (nie 1197). Teza "*.test.sh brak" jest fałszywa.
BLOKADY: (a) Locale pl_PL.UTF-8 i en_US.UTF-8 nie są zainstalowane w sandboxie (locale -a: C, C.utf8, POSIX); zmienne LANG/LC_ALL są ustawiane, ale locale nie są wygenerowane; pokrycie locale jest częściowe (zarzut 3 potwierdzony). (b) Pełna macierz z K1 (dzień 1 i 28 x miesiąc 1 i 12 x 23:59 i 00:00 x 3 TZ x 3 LANG) nie była mierzona w całości: zmierzono 4 kombinacje wybrane tak, by pokryć każdą wartość z listy co najmniej raz, plus base. (c) Brak wyjścia poza sandbox (brak prawdziwej zmiany systemowego czasu, użyty preload Date).
RUNDY: 1/10 (FC r1). Werdykt jednorazowy; brak limitu.
NASTĘPNY KROK: Obrona r2 lub orkiestrator: (1) sprawdzić, czy 10-operator-r1.md w c92b69ce61 ma 136/136 i macierz 1224 (FC nie czytał katalogu raportów, zgodnie z zakazem; stan potwierdzono po stronie commita: c92b69ce61 zmienia ten plik); (2) zapisać poz. 198 jako POMIAR z odwołaniem do 0c0a988037, bez twierdzenia o własnej naprawie w tej gałęzi; (3) odnotować flake main.mapState.test.mjs jako osobny temat (poza 198); (4) locale: decyzja człowieka, czy doinstalować pl_PL/en_US w środowisku.

## Zarzuty (numer = numer zarzutu)

1. NAPRAW. Teza prawdziwa w zakresie faktów repo: inwentarz to 135 mjs + 1 sh = 136, nie 133; "*.test.sh brak" jest błędem. Macierz: 136 x 9 = 1224. Wynik clean-test-binaries.test.sh: 85 ok, 0 FAIL, 0 SKIP w base i kA-kD. Poprawka w raporcie operatora (10-operator-r1.md) wymaga weryfikacji tekstu przez obronę/orkiestratora (FC nie otwierał katalogu raportów).
2. NAPRAW (w raporcie, nie w kodzie). Teza prawdziwa: czerwień perf-report-pl-en.test.mjs:72 (regex dnia i miesiąca) była naprawiona przez 0c0a988037 (ancestor c92b69ce61; w HEAD regex w linii 72 to \d{1,2}). Gałąź d5-tdat nie wnosi żadnej poprawki testu. Poz. 198 ma być zamknięta jako pomiar z odwołaniem do 0c0a988037. Dowód, że regex jest istotny: mutacja do \d{2} pod kA daje rc=1.
3. DO DECYZJI CZŁOWIEKA. Teza prawdziwa (locale pl_PL.UTF-8 i en_US.UTF-8 niezainstalowane; locale -a). Naprawa wymaga zmiany środowiska sandboxa (generowanie locale), nie zmiany testów; nie jest to wada commita.

## Tabela kryteriów końca (K1-K3 z dispatchu; brak dopisków rund w pliku 00-dispatch.md)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: testy node pod sztucznymi datami, TZ i LANG (tools/** i src-tauri/frontend-v2 src+tools) | 136 plików, `node --test` każdego pliku, preload Date (FAKE_NOW), TZ, LANG/LC_ALL. base 136/136; kA (2026-12-31T23:59Z, Kiritimati, pl_PL) 136/136; kB (2027-01-01T00:00Z, Adak, C) 136/136; kC (2026-12-28T12:00Z, UTC, en_US) 136/136; kD (2027-01-01T12:00Z, Kiritimati, C) 135/136. Lista czerwonych: src-tauri/frontend-v2/src/main.mapState.test.mjs (plik; flake, nie data/strefa; 3/3 ponowień zielone). Żadnej czerwieni wywołanej datą, strefą ani locale. | Częściowo spełnione: pomierzono 4 kombinacje plus base, nie pełną macierz (dzień 1 i 28, miesiąc 1 i 12, 23:59 i 00:00, 3 TZ, 3 LANG). Locale pl_PL i en_US niezainstalowane. |
| K2: napraw testy (nie produkt), bez osłabiania asercji; mutacja czerwieni | Gałąź: git diff 4ceb06b6c5^..c92b69ce61 tylko katalog runu; zero zmian testów. perf-report: 0c0a988037 jest przodkiem HEAD i regex w HEAD to \d{1,2}. Mutacja do \d{2} w kopii, kA: rc=1; przywrócenie z kopii, git status czysty. | Spełnione poza gałęzią (0c0a988037), niespełnione na gałęzi (brak zmian). Zgodnie z GOAL "nie dubluj": poprawne jako pomiar. |
| K3: testy zielone w normalnych warunkach i w kombinacjach, które czerwieniły | base 136/136; kA-kC 136/136; kD 135/136 w jednym przebiegu (flake main.mapState), 3/3 ponowienia zielone; sh 85 ok 0 FAIL w każdym przebiegu. | Spełnione z zastrzeżeniem (jeden niepowtórzony flake pod kD). |

Kryteria niemierzalne: brak. Pełna macierz z K1 nie została zmierzona z powodu czasu (każdy przebieg ok. 10 min na 4 rdzeniach współdzielonych z innymi tematami) i dlatego K1 jest częściowe; nie jest to brak pomiaru, tylko jego zakres.

## Werdykt

FAIL (defenseNeeded=true). Powód: zarzut 1 potwierdza fałszywą tezę w raporcie operatora (133 i brak .test.sh). Obrona twierdzi, że korektę wprowadzono w c92b69ce61 (zmiana 10-operator-r1.md, +7/-3), lecz FC nie czytał katalogu raportów, więc tekstu nie zweryfikowano. Jeśli 10-operator-r1.md zawiera 136/136, macierz 1224 i zarzut 2 jako pomiar z odwołaniem do 0c0a988037, zarzuty 1-2 są zamknięte. Zarzut 3 to decyzja człowieka (środowisko). Kod testów nie wymaga poprawki: żadna czerwień z dat, stref ani locale nie została wykryta.

Ustalenia do naprawy (dla Obrony r2):
1. 10-operator-r1.md: 133 -> 136 plików (135 mjs + 1 sh), 1197 -> 1224, wpis wyniku tools/clean-test-binaries.test.sh (85 ok, 0 FAIL, 0 SKIP; normalnie i w kA-kD).
2. Poz. 198 zamknąć jako POMIAR z odwołaniem do 0c0a988037 (perf-report-pl-en.test.mjs:72 regex), bez twierdzenia o własnej naprawie w d5-tdat.
3. Zapisać flake src-tauri/frontend-v2/src/main.mapState.test.mjs (helper until() 400 x 5 ms, 193-199) jako osobny temat, poza 198.
4. Locale pl_PL.UTF-8 i en_US.UTF-8: decyzja człowieka, czy doinstalować w środowisku.

DEPLOY/PUSH: NIE WYKONANO. Nie pushowano, nie mergowano, nie tworzono PR, gra/ nietknięte, nie uruchamiano natywnej aplikacji Tauri, nie użyto cargo (brak CARGO_TARGET_DIR do usunięcia).
