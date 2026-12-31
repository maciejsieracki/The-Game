# 27 — Evaluator r5 — R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Oceniany commit b0e95e37cb25359664e0109897926e5dd97affc9 (gałąź claude-wip/d5-zlote). Diff względem bazy ad37b028e5: 20 plików, 5734 linii dodanych, wszystkie w katalogu runu R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231 (dokumentacja i pomiary). Zmian w rust-port/, Cargo.toml i gra/: 0 (diff pusty względem 50acaa61e1 i względem bazy). Allowlista zachowana. `git diff --check ad37b028e5 b0e95e37cb`: rc=0. Evaluator nie zmienił kodu i niczego nie commitował.
TESTY:
- Klasyfikator 16f-klasyfikacja-r4.py (wersja 4) uruchomiony ponownie w świeżym worktree (`python3 -I`, rc=0). Wynik identyczny z committed 16f-klasyfikacja-r4.tsv: 73 GOLDEN, 21 GEN-bez-oczekiwania, 4773 bez-generatora.
- Zbiór GOLDEN (73 pary plik/test) jest identyczny ze zbiorem 73 testów w 16f-pomiar-K1-r5-PRZED.tsv (`comm -3`: brak różnic). Wszystkie 73 wiersze mają rc=0 i "1 passed".
- Lista 16f-wykluczone-r4.tsv (21 wierszy) = zbiór GEN-bez-oczekiwania (brak różnic).
- Sumy z 16f-pomiar-K1-r5-PRZED.tsv: 73 testy, wall 773,903 s, user 765,258 s. Zgodne z raportem operatora (773,9 / 765,3 s).
- suite_guard: `cargo +1.97.0 test --locked -p civ-engine --test suite_guard` w prywatnym CARGO_TARGET_DIR: 36 passed, 0 failed, rc=0.
- clippy: `cargo +1.97.0 clippy --locked -p civ-engine --tests -- -D warnings`: rc=0.
- fmt: `cargo +1.100.1 fmt --check -p civ-engine`: rc=0. `cargo +1.97.0 fmt --check -p civ-engine`: rc=0.
- Kryterium K2 (ta sama liczba przypadków i asercji po zmianie; mutacja oczekiwanej wartości): nie dotyczy, bo nie wprowadzono zmiany w testach. Operator użył ścieżki awaryjnej dispatchu ("raport z liczbami"). Ścieżka ta wymaga, aby brak skrócenia był uzasadniony; patrz ustalenie 2.
- Pominięte przez evaluatora: pełne uruchomienie 73 testów złotych (ok. 13 min CPU, wynik jest w pomiarze operatora, nie powtarzałem), clippy na całym workspace (tylko civ-engine).
BLOKADY:
1. GOAL (skrócenie) nie został osiągnięty w żadnej z 5 rund. Dispatch dopuszcza raport z liczbami, więc nie jest to FAIL.
2. Jedyny zmierzony w allowlist kandydat (profil testowy `civ-engine opt-level = 3`, −7,1 % user) nie został powtórzony i nie wszedł do commita; rozrzut między przebiegami jest niezmierzony.
3. Pomiar K1 to jeden przebieg na test, na 4 współdzielonych rdzeniach.
RUNDY: 5/10
NASTĘPNY KROK: Final Control r5 (ten raport plus ustalenia 1-3). Ewentualne skrócenie przez profil testowy wymaga osobnej decyzji właściciela i pełnych bramek.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [nit] Zakres K1 jest zamknięty i zweryfikowany. Klasyfikator v4 odtwarza tabelę bitowo, zbiór 73 testów GOLDEN jest zgodny z pomiarem PRZED, a wykluczenia są spójne z klasyfikatorem. Brak poprawki wymaganej. Pozycja dla Final Control: wiersze tabeli K1 pochodzą z trzech plików pomiarowych (16c, 16d, 16e) z tego samego kodu, a r5 mierzy je ponownie w jednym zestawie, co jest zgodne z dispatchem.

2. [nit] Ścieżka awaryjna K2 ("nie da się bez osłabienia") jest uzasadniona w części dotyczącej generatora (99,9 % czasu testu, poza allowlistą, cache zmieniałby obserwowane zachowanie). Nie jest w pełni udokumentowana w części dotyczącej profilu testowego: jest to jedyna dźwignia w allowliście, a kandydat z pomiarem −7,1 % user nie został powtórzony ani rozstrzygnięty szumem. Operator w 18/20/22/24/26 pisze, że wynik jest nierozstrzygnięty. Oczekiwana poprawka (opcjonalna, nie blokuje PASS): albo kilka powtórzeń pomiaru PRZED/PO dla profilu w tych samych warunkach, albo zapis w raporcie, że ścieżka profilu została świadomie zamknięta jako nieopłacalna przy rozrzucie nieznanym.

3. [nit] Rubryka RUNDY: raport używa "5/10" (zgodnie z dispatchem, limit 10), a minimalny kontrakt w CLAUDE.md mówi "<5". Nie dotyczy zawartości tematu; do rozstrzygnięcia przez Final Control według przyjętej konwencji.

## Podsumowanie evaluatora
Commit b0e95e37cb jest dokumentacyjny, w allowliście, bez zmian w kodzie, a deklarowane liczby (73 testy, 773,9 s wall, 765,3 s user, 21 wykluczeń, klasyfikacja v4) potwierdziłem samodzielnie w świeżym worktree. Bramki suite_guard (36/36), clippy (-D warnings) i fmt (1.100.1 oraz 1.97.0) przechodzą. Brak defektu w zakresie tematu wymagającego poprawki przed Final Control. Skrócenia czasu testów nie ma, a dispatch na to pozwala z raportem liczbowym.
