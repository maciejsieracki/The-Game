# 29 — Final Control r5 — R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Stan rozpatrywany: 7ceb800989d0137c82b58e6e86be3a32209d7b14 (claude-wip/d5-zlote). Baza (merge-base z ad37b028e5): ad37b028e5f1fc1f7e3744bac1ee13dd5cf0a492. Zakres = 21 plików, wszystkie w katalogu runu (`git diff --stat ad37b028e5...7ceb800989`: 5763 insertions). Poza katalogiem runu: `git diff --stat ad37b028e5...7ceb800989 -- rust-port gra rust-port/Cargo.toml` jest pusty. Allowlista zachowana (rust-port/engine/tests/**, rust-port/engine/Cargo.toml tylko profil: brak zmian). `#[ignore]` w rust-port/engine/tests: 12 w bazie, 12 w HEAD. Brak zmian w gra/ i WERSJE.md.
TESTY:
- `git diff --check ad37b028e5...7ceb800989` rc=0.
- `cargo test --locked --test suite_guard` (cwd rust-port/engine, prywatny CARGO_TARGET_DIR): 36 passed, 0 failed, rc=0.
- `cargo clippy --locked --tests -- -D warnings` (toolchain domyślny 1.97.0): Finished, rc=0.
- `cargo +1.100.1 fmt --check` (cwd rust-port/engine): rc=0.
- `cargo +1.97.0 fmt --check` (cwd rust-port/engine): rc=0.
- `python3 tests/suites/generate.py --check`: "OK: grupy i Cargo.toml zgodne z generatorem", rc=0.
- Ponowny pomiar czasów nie był wykonywany przez FC (nie ma zmiany kodu w zakresie pomiaru); liczby z 16f-pomiar-K1-r5-PRZED.tsv zweryfikowane arytmetycznie (patrz tabela K1).
- Klasyfikator 16f-klasyfikacja-r4.py (v4) uruchomiony ponownie: `python3 -I 16f-klasyfikacja-r4.py rust-port/engine/tests` daje wynik identyczny z 16f-klasyfikacja-r4.tsv (73 GOLDEN, 21 GEN-bez-oczekiwania, pozostałe bez-generatora).
BLOKADY: Brak blokad technicznych. Skrócenie testów (GOAL, główna część) NIE zostało wykonane; topic kończy się raportem z liczbami, zgodnie z fallbackiem w GOAL i dispatchu.
RUNDY: 5/10 (liczba zużytych rund: 5 z limitu 10 wg R-PROC-AUTOBOT.md:269 i :306; ostatni werdykt: Evaluator r5 — brak w tej paczce, nieistotny dla werdyktu FC)
NASTĘPNY KROK: integracja orkiestratora (bez deployu i bez push); w tym samym kroku decyzja właściciela, czy otworzyć osobny temat na zmianę profilu testowego z pomiarem po co najmniej 3 przebiegach (patrz pkt DO DECYZJI CZŁOWIEKA).
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1–K3 z dispatchu; brak dopisków rund zmieniających kryteria)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista testów złotych map z czasami przed | `awk` po 16f-pomiar-K1-r5-PRZED.tsv: 73 wiersze danych, wszystkie rc=0 i "1 passed"; suma wall 773,9 s, suma user 765,3 s; nagłówek plik/test/binarka/wall_s/user_s/sys_s/rc/passed; wiersz DONE. Lista nazw == zbiór GOLDEN z ponownego uruchomienia klasyfikatora v4 (73 = 73, zbiory identyczne poza wierszem DONE). | spełnione |
| K1 (dodatkowo: spójność klasyfikacji) | `python3 -I 16f-klasyfikacja-r4.py rust-port/engine/tests` == 16f-klasyfikacja-r4.tsv (diff pusty). `16f-wykluczone-r4.tsv` (21 wierszy) == zbiór GEN-bez-oczekiwania (`diff` pusty). | spełnione |
| K2: po zmianie ta sama liczba przypadków i asercji | Nie dotyczy: brak zmian w rust-port/engine/tests/** (diff pusty). Liczba przypadków i asercji nie zmieniona (trywialnie). | nie mierzalne jako „po zmianie” (brak zmiany) — patrz sekcja niżej |
| K2: mutacja oczekiwanej wartości czerwieni | Nie wykonano (brak zmiany testu, nie ma czego mutować). | nie mierzalne — patrz sekcja niżej |
| K2: fallback „jeśli nie da się bez osłabienia: raport z liczbami” | 26-operator-r5.md (sekcja K2, pkt 1–5): generate = ~99,9 % czasu testu (golden.rs:203–221: `check()` wywołuje `generate` raz, czas mierzony `eprintln!` wokół tego wywołania); profil testowy to jedyna dźwignia w allowliście (Cargo.toml:24–28, zweryfikowane w HEAD); pomiar kandydata −7,1 % user (16-obrona-r2.md:50, :69); cache OnceLock osłabiałby obserwowane raporty postępu. | spełnione w wariancie raportu z liczbami |
| K2: #[ignore] i usuwanie przypadków | `git grep -c "#\[ignore"` w rust-port/engine/tests: 12 w bazie, 12 w HEAD; brak usunięć przypadków w diffie. | spełnione |
| K3: suite_guard | `cargo test --locked --test suite_guard`: 36 passed, rc=0. | spełnione |
| K3: clippy | `cargo clippy --locked --tests -- -D warnings`: rc=0. | spełnione |
| K3: fmt 1.100.1 | `cargo +1.100.1 fmt --check` (rust-port/engine): rc=0. | spełnione |
| K3: git diff --check | `git diff --check ad37b028e5...7ceb800989`: rc=0. | spełnione |

Kryteria niemierzalne (wymienione osobno, z powodem): K2 „po zmianie: ta sama liczba przypadków i asercji” oraz K2 „mutacja oczekiwanej wartości czerwieni” — nie ma zmiany testów, więc nie ma stanu „po zmianie” ani czego mutować. Wariant K2 przewidziany dispatchem dla braku skrócenia (raport z liczbami) jest realizowany w 26-operator-r5.md.

Uwaga do pomiaru: nie powtarzano pomiarów czasów (K1 to pomiar PRZED, tylko zweryfikowano sumy). Rozrzut przebiegów pozostaje niezmierzony (jeden przebieg na test, 4 rdzenie współdzielone), co jest zaznaczone w raporcie operatora.

## Ocena zarzutów

1. [nit] Ścieżka profilu testowego (opt-level civ-engine): ODDAL.
   Teza zarzutu: ścieżka „nie da się bez osłabienia” nie rozstrzyga jedynej dźwigni w allowliście (profil civ-engine opt-level=3, −7,1 % user). Weryfikacja: 26-operator-r5.md (K2 pkt 4) i 28-obrona-r5.md (odp. 1) zapisują świadome zamknięcie tej ścieżki z liczbami z 16-obrona-r2.md:19–23 (tabela, razem 15 przypadków −7,1 %) i z wariantami V2/V3 (16-obrona-r2.md:46–50). Zarzut dopuszczał wariant „zapisać świadome zamknięcie przy nieznanym rozrzucie”, co zostało zrobione. Uwaga nieblokująca: uzasadnienie „rozrzut rzędu kilkunastu procent” opiera się na pojedynczych przebiegach wariantów V2/V3, które same nie są powtarzalne; wniosek jest więc ostrożną hipotezą, nie zmierzonym faktem. To wpisane w raport jako niezmierzone i nie wymaga poprawki przed integracją. Otwarcie tej ścieżki to decyzja właściciela (pkt DO DECYZJI CZŁOWIEKA).

2. [nit] Format „RUNDY: 5/10” vs „<5” w minimalnym kontrakcie: ODDAL.
   Teza zarzutu: format 5/10 jest zgodny z dispatchem, a kontrakt w CLAUDE.md mówi „<5”. Weryfikacja: obowiązujący limit to 10 rund (docs/decyzje/R-PROC-AUTOBOT.md:269 i :306; CLAUDE.md:48, „Limit rund od 2026-12-30: 10 rund”), a dispatch 00-dispatch.md wprost mówi „Po 10 rundach LIMIT”. Format „5/10” jest więc poprawny. Uwaga do właściciela procesu (poza tematem, nie blokuje): szablon CLAUDE.md:87 oraz docs/decyzje/R-PROC-AUTOBOT.md:454 nadal mówią „<5”; rozbieżność dokumentacyjna do osobnej korekty.

## DO DECYZJI CZŁOWIEKA (nieblokujące integracji)

- Czy zamknąć temat poz. 156 jako raport z liczbami (stan obecny), czy otworzyć osobny temat na zmianę profilu testowego civ-engine (opt-level=3 lub inne warianty z allowlisty) z pomiarem PRZED/PO po co najmniej 3 przebiegach na test i pełnymi bramkami K3. Cel GOAL (skrócenie) nie został osiągnięty; to jest pytanie o priorytet, nie błąd tego tematu.

## Werdykt

PASS-WITH-NOTES. Brak ustaleń wymagających poprawki przed integracją. Kryteria K1 i K3 spełnione z pomiarem; K2 spełnione w wariancie raportu z liczbami, zgodnie z GOAL i dispatchem. Zakres diffu = allowlista, rust-port/Cargo.toml i gra/ bez zmian, bez #[ignore] i bez usuniętych przypadków. Integracja orkiestratora (bez deployu i push) jest dopuszczalna po decyzji właściciela co do pkt DO DECYZJI CZŁOWIEKA, która nie blokuje domknięcia tego tematu.

Nie zmieniano kodu, nie commitowano, nie pushowano, nie tworzono PR, nie uruchamiano natywnej aplikacji Tauri. Worktree FC (fc-5-ZLOTE-MAPY-CI-20261231-r5) usunięto; prywatny CARGO_TARGET_DIR FC usunięto po bramkach.
