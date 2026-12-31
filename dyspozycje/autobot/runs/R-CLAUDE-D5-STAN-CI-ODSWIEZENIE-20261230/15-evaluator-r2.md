STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230
GOAL: STAN-CI.md pokazuje aktualne czasy, czerwone przebiegi i koszt CI, z datą odczytu i numerami przebiegów.
ZMIANY/COMMIT: ocena commita 8c6711dc4525f0d228d6bc47d298df4c5370b658 (gałąź claude-wip/d5-stan-ci, baza ede6ee32). Zakres diffu = 5 plików: dyspozycje/autobot/workflow/STAN-CI.md oraz katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md). Allowlista zachowana. Nic nie zmieniano poza raportem; worktree oceny usunięty.
TESTY:
- git diff --check ede6ee32..8c6711dc: rc=0.
- Liczby okien (gh api, odczyt własny, lista 817 wpisów gałęzi): okno created 2026-12-24T15:07:11Z..2026-12-30T18:11:08Z = 342 przebiegi, z tego 7 o tej samej sekundzie 15:07:11Z (4 anulowane, 3 zielone) — zgodne z pkt 3 Operatora (337 = 342 − 5). Historyczny odczyt created <=2026-12-24T05:43:08Z (od 2026-12-20T09:40:49Z): 337 = 170 zielonych / 113 czerwonych / 54 anulowane — zgodne. Luka ściśle (06:12:13Z, 15:07:11Z): 116 = 93 / 21 / 2 — zgodne. Przedział (05:43:08Z, 06:12:13Z]: 10 = 8 / 2 — zgodne. Cztery czerwone od 05:43:08Z (N4 x3, nie ustalono x1) — zgodne z listą.
- Y1, czasy jobów (sprawdzone 1:1 z gh api, completed_at − started_at): run 52789702378 bridge 802 s (13:22, zgodne); run 52791791033 Public parity 41:36, Native Windows 54:08, civ-i18n 0:56, Guard 0:42 (zgodne); run 52791791061 wszystkie 7 jobów MSRV (2:13, 3:44, 0:29, 0:39, 0:31, 1:02, 0:50) zgodne; run 52791791145 cargo check 4:28, shared deps 0:28 zgodne.
- Y2 przyczyny z logów (jobs/logs, grep): N1 run 52705425613 "Tauri handler list differs from EXPECTED_TAURI_HANDLERS" — zgodne; N2 run 51739765903 (job 159947721308) linia 6377 "check-frontend-ci-paths: read outside paths: src-tauri/src/lib.rs" — zgodne; N3 run 51622272167 "manually filling a slice" — zgodne; N4 run 51524394013 "panicked at tests/bridge_contract.rs:1626:9" — zgodne; 51610314403: brak linii error w grep — "nie ustalono" dopuszczalne przez Y2.
- Y3 arytmetyka: suma kolumny Linux tabeli (d) = 10037, Windows = 3552.5, liczba przebiegów = 276; różnice +4368 (+77%) i +345.5 (+11%) poprawne; okna poprzedniego kosztu (15:29:28Z..06:12:13Z) dają 337 przebiegów — zgodne. Pełnej reprodukcji sum per przebieg nie wykonano (koszt nie do odtworzenia bez tego samego cięcia, patrz ustalenie 4).
- Y4: git diff --check zielone; zmiany tylko w allowlist.
- Bramki kodu (cargo, npm, Tauri): nie dotyczą zmiany dokumentu; nie uruchamiano.
BLOKADY: brak blokad wykonania. Ustalenia 1-5 poniżej to wady dokumentu.
RUNDY: 2/5 wg 00-dispatch.md (zlecenie oceny podaje „Runda 2/10”; rozbieżność jak w r1, do decyzji orkiestratora). Ostatni werdykt: Evaluator r1 FAIL (wg notatki Operatora r2). Decyzja wymagana: nie.
NASTĘPNY KROK: Operator r3 (ten sam ID, ta sama gałąź) poprawia ustalenia 1-5; potem Evaluator r3 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (plik:linia — oczekiwana poprawka):

1. STAN-CI.md:76-106 (sekcja (a1), Y1) — „3 ostatnie zielone przebiegi” nie są trzema ostatnimi. W tej samej sekundzie 18:11:50Z, co przebiegi 202/200/251/31 wymienione w (a1), powstały zielone przebiegi, których (a1) nie wymienia: Bridge contract nr 207 (52810260946); Frontend v2 nr 298 (52810260870); MSRV nr 166 (52810260885); Rust lint „fmt, clippy, tests” nr 242 (52810260764); Tauri gpu3d nr 235 (52810260779). Zamiast nich (a1) podaje starsze: Bridge 198/196/192 (powinno 207/198/196), Frontend 288/285/274 (298/288/285), MSRV 156/155/153 (166/156/155), Rust lint 233/217/212 (242/233/217 — nr 212 jest czwarty), gpu3d 225/223/211 (235/225/223). Poprawka: dopisać brakujące przebiegi i czasy ich jobów (czasy są poprawne dla przebiegów już wymienionych), albo jawnie zawęzić zdanie „3 ostatnie” do przebiegów z chwili snapshotu. Liczba „37 zielonych” i „94 joby” po korekcie wymaga przeliczenia.

2. STAN-CI.md:126-146 (sekcja (c), Y2) — pominięty przebieg czerwony w próbie: 51614562233 (created 2026-12-24T15:26:30Z, conclusion „cancelled”, job „Format, clippy and tests (no GPU)” ma conclusion „failure”; id joba 159560806595 dotyczy innego przebiegu — dla tego przebiegu sprawdzić jobs API). Tabela (a) pokazuje dla tego joba 2 czerwone (zgodnie z danymi), a (c) tylko 1 (51622272167). Poprawka: dopisać wiersz do (c) z przyczyną z logu failującego kroku albo jawnie „nie ustalono”, i dodać zdanie, że przebieg anulowany z czerwonym jobem jest liczony jak czerwony w (a).

3. STAN-CI.md:17-25 i (c) — przebieg 52810260896 (Rust renderer, created 2026-12-30T18:11:50Z, conclusion „failure”) jest czerwony, nie figuruje w (a), (a1) ani (c). Tekst (linia 24) mówi, że przebiegi po 18:11:08Z są w (a) i Y1, co nie jest prawdą dla czerwonych. Poprawka: dopisać go jako „po odczycie, poza próbą” z przyczyną albo „nie ustalono”. (Nit, ale wprowadza w błąd.)

4. STAN-CI.md:309 („Dwie metody, obie z tej samej próby 337 przebiegów”) i (d) pkt 2 (linia 312) — to zdanie jest fałszywe. Odczyt --json z 18:18:00Z ma inne cięcie niż tabela (18:11:22Z): po 18:11:08Z doszło 11 przebiegów z batcha 18:11:50Z, które wchodzą do „337 najnowszych” o 18:18, a wypadają najstarsze z okna. Przeliczenie newest-337 na 18:18 daje: zielone 270 / anulowane 56 / czerwone 11, a tabela (a)/(c)/(d)-liczenie w tekście: 266 / 60 (+1 w toku) / 10. Stąd też „337 − 61 anulowanych” nie opisuje zestawu JSON. Poprawka: podać osobno zestaw i granice czasowe odczytu JSON (lub powtórzyć oba odczyty z jednego, zapisanego zbioru numerów przebiegów), usunąć „ta sama próba”, poprawić liczbę 276/61 i zaznaczyć, że koszt Y3 nie jest z tego samego zbioru co tabela.

5. STAN-CI.md:23 (Workflow na gałęzi bez wiersza w (a)) — zdanie „diag-apt.yml, diag-newgame.yml i z1-native-tauri.yml są na gałęzi” jest nieprawdziwe. Ani w 8c6711dc, ani w origin/rust-port-wip/civ3-claude-20261220 (tip abef54c152) nie ma takich plików w .github/workflows (wykaz: actionlint, bridge-contract, cargo-locked, code-language, frontend-v2, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows-check, tauri-windows, tools-testy — 13 plików), a w 816 przebiegach gałęzi nie ma ich nazw. Poprawka: usunąć zdanie albo napisać „nie istnieją na gałęzi (sprawdzono: lista plików i lista przebiegów)”; pozycja BLOKADY (2) w raporcie Operatora r2 wymaga tej samej korekty. Uwaga: (a1) pomija też warn-mode job w code-language.yml (nie jest to błąd Y1, bo job jest w tabeli (a)).

Nity (nie blokują):
6. STAN-CI.md:355 (Granice i status) — zdanie „Cztery logi zwróciły HTTP 404 i są opisane jako nieustalone (C11)” dotyczy odczytu sprzed 2026-12-30 i jest w sekcji odczytu z 2026-12-30; oznaczyć datą albo usunąć.
7. STAN-CI.md:340 i 343-349 — liczby z 2026-12-24 w (e) są opisane jako „poprzedni stan”; OK, ale wpisać datę przy każdym, aby nie mieszać z odczytem 2026-12-30.
8. Dispatch 00-dispatch.md „RUNDA: 1/5” a zlecenie „Runda 2/10” — rozbieżność procesowa do decyzji orkiestratora, nie wada dokumentu.

Ocena zgodności kryteriów:
- Y1: NIE SPEŁNIONE w pełni (ustalenie 1; ustalenie 5 dla zakresu gałęzi). Czasy są poprawne.
- Y2: NIE SPEŁNIONE w pełni (ustalenia 2 i 3). Przyczyny N1-N4 zweryfikowane z logami.
- Y3: częściowo (ustalenie 4). Arytmetyka sum poprawna, ale zestaw nie jest opisany spójnie.
- Y4: SPEŁNIONE (allowlista, git diff --check).
