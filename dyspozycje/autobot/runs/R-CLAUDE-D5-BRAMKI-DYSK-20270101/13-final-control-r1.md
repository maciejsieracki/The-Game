STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików.
ZMIANY/COMMIT: Stan oceniany: 762d4628bc00fbaded58895efd3bbdbbb47165d6 (gałąź claude-wip/d5-bdsk). Merge-base z bazą 8169b5f0f6262c7afaf6280d424fcf587de79fec: OK (baza jest przodkiem). Zakres zmian względem bazy (11 plików): tools/sprzatanie-biegu.mjs, tools/sprzatanie-biegu.test.mjs, tools/bramki-przed-push.mjs, tools/bramki-przed-push.test.mjs, tools/bramki-dlugie.mjs, tools/gpu3d-filtr.mjs, tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, oraz katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Zakres mieści się w allowliście (tools/**, katalog runu). Nic nie zmieniono w gra/. git diff --check base..HEAD: czysto (rc 0). Worktree FC (detached 762d4628) czysty po mutacjach (pliki przywrócone z kopii, cmp OK). Katalogu raportów runu nie czytano (poza 00-dispatch.md).

TESTY:

Tabela kryteriów końca (K1, K2, K3 z dispatchu; pomiary na 762d4628bc):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: pomiar, które testy tworzą katalogi i czy sprzątają | `node --test tools/*.test.mjs` (czas 42,6 s real, 23,6 s user): 810 pass, 0 fail. Porównanie /tmp przed/po: nowe po biegu i nieusunięte: `rust-testy-po-lint-0CgrjY`, `rust-testy-po-lint-none-d7XsFm` (tworzone przez tools/rust-testy-po-lint.test.mjs:305 i :320; brak rmSync w pliku, także w bazie 8169b5f0). Testy fixtures (tools/fixtures-*.test.mjs) w tym biegu: bez pozostałości. | spełnione (zmierzone); wynik: jeden test pre-existing nie sprząta po sobie (patrz ustalenie 5) |
| K1b: pomiar cargo (przed/po w bajtach) dla bramek cargo | Nie wykonano. `node tools/bramki-przed-push.mjs --plan --base 8169b5f0f6` pokazuje "Dlugie bramki: (brak)"; w planie tego diffu nie ma bramki cargo. FC nie uruchomił pełnego builda cargo (wolne ≈10,66 GB w chwili sprawdzenia; próg 8 GB nie blokuje, ale build długi na 4 rdzeniach współdzielonych). Brak pomiaru bajtów cargo target w repo. | niespełnione |
| K1c: fixtures-generatory.mjs i fixtures-repro.mjs | `node tools/fixtures-generatory.mjs`: rc 2 (NOT CHECKED: przeglądarka BROWSER bez pinu, jawnie raportowane), real 2m53,7 s, user 1m59,9 s. /tmp przed/po: brak nowych `fixtures-generatory-*` po normalnym wyjściu (sprząta w finally). Gate map: `grep -c fixtures tools/bramki-przed-push.map.json` = 0, czyli to nie jest bramka z mapy. fixtures-repro: tylko przez node --test (bez pozostałości). | zmierzone; decyzja o zakresie: ODDAL (patrz ustalenie 3) |
| K1d: ślad przerwania (SIGINT/SIGTERM) dla fixtures | Nie mierzono przerwania; fixtures-* nie mają trackera. | nie mierzono (powód: poza zakresem bramek, patrz ustalenie 3) |
| K2: narzędzie usuwa tylko własne ścieżki; test z kontrolą negatywną | `node --test tools/sprzatanie-biegu.test.mjs`: 7/7 pass, w tym test "cleanup removes only the directories this run created" (kontrola: katalog obcy i plik sprzed biegu przeżywają). Mutacja 1 (usunięcie runCleanup() w onSignal, sprzatanie-biegu.mjs): `not ok 6 - abort: SIGTERM runs the cleanup before the process ends`, rc 1 — czerwony, OK. Mutacja 2 (usunięcie wywołania installGateAbortCleanup() w bloku isMain, tools/i18n/check-new-code-en.mjs): `node --test tools/i18n/check-new-code-en.test.mjs` 127/127 pass, rc 0 — NIE czerwieni testu. Przyczyna: test przerwania (check-new-code-en.test.mjs, ABORT_CHILD ok. linii 1913-1920) sam wywołuje installGateAbortCleanup() i nie uruchamia wejścia CLI. | częściowo: mechanizm sprzątania zweryfikowany, wpięcie w wejście bramki nie jest testowane (ustalenie 1) |
| K3a: node --test tools/*.test.mjs zielone | 810/810 pass (patrz K1a) | spełnione |
| K3b: git diff --check czysto | `git diff --check 8169b5f0f6 762d4628bc` rc 0; worktree czysty | spełnione |
| K3c: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --mode error --base 8169b5f0f6262c7afaf6280d424fcf587de79fec --check-merged-side`: "new-code-en: 0 hit(s); 0 warning(s); 325 in-scope added line(s) in 8 file(s)", rc 0 | spełnione |
| Testy i18n + sprzątanie (dodatkowo) | `node --test tools/i18n/*.test.mjs tools/sprzatanie-biegu.test.mjs`: 135/135 pass | spełnione |

Nie da się zmierzyć w tym biegu: K1b (cargo, patrz wyżej; powód: plan diffu nie zawiera bramki cargo, a pełny build nie był uruchamiany przez FC).

Uwaga o środowisku: w /tmp pojawiały się i znikały katalogi innych tematów równolegle (np. `main-refresh-*`, `keys-*`, `verify-ui3-*`, `d5-marker-*`, `d5-dto-marker-*`, `new-code-en-*` sprzed tego biegu). FC nie przypisuje ich temu biegowi i nie ruszał ich.

BLOKADY:
- K1b: brak pomiaru bajtów cargo przed/po (bramka cargo nie jest w planie tego diffu i nie była uruchomiona).
- K2: test przerwania nie obejmuje wejścia CLI bramki językowej (mutacja przechodzi).
- Ustalenie 4 (nit) i ustalenie 1 (test) do poprawy przed integracją.

RUNDY: 1/10

NASTĘPNY KROK: runda 2 (Operator) z ustaleniami 1, 2, 4; ustalenie 3 zamknięte decyzją ODDAL (zapisać w raporcie runu); ustalenie 5 jako osobny temat/odnotowanie.

DEPLOY/PUSH: NIE WYKONANO

---

ZARZUTY (rozstrzygnięcie per numer; brak odpowiedzi = PRZYJMUJĘ, oceniono tezy na stanie 762d4628bc):

1. tools/i18n/check-new-code-en.mjs, brak trackera i SIGINT/SIGTERM: NAPRAW. Teza pierwotna jest nieaktualna: tracker jest podłączony (runTracker, linie ok. 885-900; installGateAbortCleanup() w bloku isMain, linia ok. 1610). Pozostaje luka: test przerwania nie sprawdza wejścia CLI (mutacja 2 przechodzi).
   Poprawka: test, który uruchamia prawdziwe wejście `node tools/i18n/check-new-code-en.mjs ...` w izolowanym TMPDIR, przerywa je SIGTERM w trakcie biegu (np. przez zablokowanie kroku git na fałszywym PATH) i sprawdza, że nie zostaje new-code-en-*; kontrola: istniejący katalog przeżywa. Cofnięcie wywołania z isMain musi czerwienić test.

2. K1 dla cargo: NAPRAW. Teza prawdziwa: brak pomiaru cargo w stanie repo. FC nie uruchamiał builda. Poprawka: uruchomić jedną bramkę cargo (z mapy, cargo: true) z measureBytes przed/po na CARGO_TARGET_DIR tymczasowym i zapisać bajty w raporcie; przy pominięciu zapisać powód z wolnym miejscem w chwili biegu. Wymagane, bo K1 mówi wprost "które bramki ... ile zajmują".

3. fixtures-generatory.mjs i fixtures-repro.mjs bez pomiaru i decyzji: ODDAL. Decyzja FC: fixtures-* nie są bramkami z bramki-przed-push.map.json (grep = 0), więc poza K2 ("narzędzie bramek"). Pomiar wykonany w tym raporcie: normalne wyjście nie zostawia pozostałości (fixtures-generatory, 2m53s, rc 2 z przyczyną NOT CHECKED). Odnotować przerwanie (SIGINT) jako znane ograniczenie i ewentualny osobny temat; nie blokuje tego tematu.

4. Nit, tools/gpu3d-filtr.mjs: TAK, kolejność nieprawidłowa (teza o miejscu wstawienia między node:fs a node:path jest nieaktualna). Teraz: linia ok. 44 `./sprzatanie-biegu.mjs` stoi przed `./bramki-przed-push.mjs`. Poprawka: zamienić kolejność (bramki-przed-push przed sprzatanie-biegu). NAPRAW.

5. Ustalenie pre-existing (poza zarzutami, wykryte pomiarem K1a): tools/rust-testy-po-lint.test.mjs:305 i :320 zostawiają po każdym biegu dwa katalogi w TMPDIR (brak sprzątania; w bazie 8169b5f0 też brak rmSync). Nie dotyczy narzędzia bramek, więc ODDAL dla tego tematu; zalecane odnotowanie jako osobny temat.

6. Obserwacja: FC nie usuwał niczego poza własnymi katalogami (worktree FC i jego wynik), nie uruchamiał cargo, nie pushował.

Worktree FC usunięty po zakończeniu oceny.
