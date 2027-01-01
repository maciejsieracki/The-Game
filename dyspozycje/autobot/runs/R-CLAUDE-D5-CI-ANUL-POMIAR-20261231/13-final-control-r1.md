STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ANUL-POMIAR-20261231
GOAL: Poz. 173 (D5-163): potwierdzić liczbami z gh api, czy po wejściu grupy concurrency per SHA na rust-port-wip/civ3-claude-20261220 przebiegi na wip przestały być anulowane; każde anulowanie wyjaśnić albo nazwać niewyjaśnionym. Tylko odczyt.
ZMIANY/COMMIT: Final Control nie zmienia kodu ani plików. Badany stan: 447194ea380ccaa50f589e63a8fb5a35403dad6b (claude-wip/d5-apom). Zakres vs baza d4782530dc: wyłącznie katalog runu (6 plików, allowlista zachowana). `git diff --check`: CHECK_OK. Zmian w workflowach, gra/ ani WERSJE.md brak. Nic nie pushowano, nie zmergowano, nie utworzono PR.
TESTY: pomiar K1 (tabela poniżej), weryfikacja zarzutów 1-3, weryfikacja konfiguracji workflow w 1a0a5c76d2^ i 1a0a5c76d2. Bramki kodu nie dotyczą (pomiar dokumentacyjny). Cargo i npm nie uruchamiane, katalog .target nie powstał. Świeży worktree (detached, 447194ea) usunięty.
BLOKADY: brak blokad technicznych. Ograniczenia pomiaru: próbka 1000 z 1269 przebiegów (najstarsze pominięte); aktor anulowania niedostępny w API; live API w chwili kontroli podaje total_count 1271 (po pomiarze doszły nowe przebiegi; snapshot z runu pozostaje podstawą, nie jest to sprzeczność).
RUNDY: 1/10
NASTĘPNY KROK: Integracja orkiestratora nie jest wymagana do zamknięcia zarzutów; to pomiar tylko do odczytu. Bez zmian kodu. Przy kolejnej partii pushów na wip zalecane powtórzenie okna C (obecnie 40 zakończonych, 0 anulowań).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (rozstrzygnięcie per numer)

1. NAPRAW. Zarzut trafny i naprawiony w 447194ea: 10-operator-r1.md linia 7 `BLOKADY: brak blokad technicznych; ograniczenia pomiaru w sekcji Ograniczenia`, między TESTY (linia 6) a RUNDY. Sprawdzone `git show 447194ea:...10-operator-r1.md`.
2. NAPRAW. Zarzut trafny i naprawiony: linia 6 zawiera „233 anulowanych przebiegów (167 okno A + 66 okno B)”; `grep -c 234` w 10-operator-r1.md = 0. Liczba 233 potwierdzona: w 20-pomiar-przebiegi-wip.tsv 233 wiersze conclusion=cancelled (167 okno A, 66 okno B), a zbiór run_id z 22-anulowania-joby.tsv jest identyczny z tym zbiorem (cmp równe, 233 = 233).
3. NAPRAW. Zarzut trafny (nit) i naprawiony: linia 6 TESTY opisuje surowy zrzut apom-runs-raw.tsv jako poza katalogiem runu i allowlistą oraz wskazuje 20-pomiar-przebiegi-wip.tsv jako jego odpowiednik w repo (1000 wierszy danych).

## K1 — liczby przebiegów (per okno, workflow, conclusion)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: liczba przebiegów per workflow i per conclusion/status, z numerami przebiegów i zapytaniem; dane w katalogu runu | `awk -F'\t' 'NR>1{print $1,$4}' 20-pomiar-przebiegi-wip.tsv \| sort \| uniq -c` → okno A: 570 success, 23 failure, 167 cancelled (760); okno B: 105 success, 13 failure, 66 cancelled (184); okno C: 37 success, 3 failure, 16 pending (56); razem 1000 wierszy danych. Per workflow (okno A/B, cancelled) zgodne z tabelą w 10-operator-r1.md: Tools tests 86/57, Bridge 13/0, gpu3d 20/1, MSRV 10/1, Rust lint 12/2, Rust engine 7/2, renderer 5/2, Frontend v2 6/1, Tauri Windows check 4/0, Cargo --locked 2/0, actionlint 2/0 (sumy 167 i 66). Zapytanie i run_id w 20-pomiar-przebiegi-wip.tsv oraz w raporcie Operatora. | spełnione (z notą: tabela 21 pokazuje conclusion per okno, nie per workflow; per-workflow dla success/failure jest w 20-pomiar-przebiegi-wip.tsv) |
| K1 (kontrola na żywo) | `gh api repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip/civ3-claude-20261220&per_page=1 -q .total_count` → 1271 (w runie 1269) | niezgodność uzasadniona nowymi przebiegami po pomiarze; pełnego pomiaru na żywo nie powtarzano |

## K2 — wyjaśnienie każdego anulowania

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K2: każde anulowanie wyjaśnione (kto/dlaczego, na ile API pozwala) albo nazwane niewyjaśnionym | Zbiór 233 anulowanych run_id z 20-pomiar = zbiór z 22-anulowania-joby.tsv (cmp równe). Okno A (167, przed 14:35:23Z): `git show 1a0a5c76d2^:.github/workflows/<każdy>.yml` pokazuje `cancel-in-progress: true` i grupę per ref dla wip w: actionlint, bridge-contract, cargo-locked, dependency-audit, frontend-v2, msrv, rust-engine, rust-lint, rust-renderer, tauri-windows-check, tauri-windows, tools-testy (12 z 13). Nie sprawdzono w tym wyniku tauri-gpu3d (grupa z członem „reczny”) ani code-language (tylko PR, na push bez anulowania). Po 1a0a5c76d2 (`git show 1a0a5c76d2:...`) msrv, dependency-audit i reszta mają `cancel-in-progress: ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }}`. Okno B (66, 14:35:23Z–23:29:42Z): 0 jobów w każdym z 66 przebiegów (kolumna 22 = 0), zgodnie z mechanizmem oczekującego przebiegu zastępowanego w grupie per ref przy cancel-in-progress false. Okno C (0 anulowań wśród 40 zakończonych, 16 w toku/kolejce). Aktor anulowania niedostępny w API: „kto” wyjaśnione mechanizmem (nowszy push w tej samej grupie), nie osobą. | spełnione na tyle, na ile API pozwala; przy oknie A i B mechanizm potwierdzony konfiguracją, nie zdarzeniem z API (patrz nota w ustaleniach) |
| K2 (szczegół) | `22-anulowania-joby.tsv`, kolumna `jobs_ogolem_lub_zanulowane`: wartości dla okna A są dodatnie (np. 2 dla Tools tests), ale nazwa kolumny nie rozróżnia liczby jobów ogółem od liczby zanulowanych. Teza raportu „conclusion=cancelled >0 dla 167/167” nie jest z pliku widoczna. | nota, nie blokuje (patrz ustalenia 1) |

## K3 — przyczyna w workflowach

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K3: jeśli zostaje przyczyna w workflowach, opisz propozycję, bez zmian | Operator nie stwierdza pozostałej przyczyny; okno C (0 anulowań wśród 40 zakończonych) nie wskazuje przyczyny. Brak zmian w workflowach (diff poza katalogiem runu = 0). | spełnione (warunek „zostaje przyczyna” nie zachodzi; zalecenie ponownego pomiaru przy większej próbce okna C) |

Kryteria niemierzalne na tym stanie: czas CPU i czas przebiegów (Operator nie mierzył; poza zakresem K1-K3), aktor anulowania w API (brak pola w obiekcie run).

## Ustalenia

1. Nota (nie wymaga poprawki przed integracją): w 22-anulowania-joby.tsv kolumna `jobs_ogolem_lub_zanulowane` miesza dwa znaczenia. Zalecane w kolejnym wyniku rozdzielić liczbę jobów ogółem i zanulowanych (albo zmienić nazwę), żeby teza „cancelled >0 dla 167/167” była sprawdzalna z pliku.
2. Nota: tabela 21 nie podaje conclusion per workflow dla success/failure; te dane są w 20-pomiar-przebiegi-wip.tsv (wiersz na przebieg z nazwą workflow i conclusion).
3. Nota: ograniczenie „nie weryfikowano cancel-in-progress dla 12 workflowów” jest częściowo do zamknięcia: w 1a0a5c76d2^ wszystkie 12 sprawdzone workflowy miały cancel-in-progress true dla wip. Tauri gpu3d pozostaje niesprawdzony w tym wyniku.
4. Wynik K1/K2 dotyczy próbki 1000 najnowszych przebiegów; okno C jest krótkie (56 przebiegów, 16 w toku). Wniosek „przebiegi na wip przestały być anulowane” jest prawdziwy w próbce, ale oparty na 40 zakończonych przebiegach w oknie C.
5. Brak naruszeń granic R-PROC-AUTOBOT §9 w zakresie tego tematu (brak push, merge, PR, zmian w gra/, rerunów i anulowań).

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false: zarzuty 1-3 naprawione w 447194ea i zweryfikowane; K1-K3 zmierzone na stanie 447194ea; nic nie wymaga poprawki przed integracją. Uwagi 1-4 to zalecenia na przyszłość (czytelność TSV, próbka okna C).
