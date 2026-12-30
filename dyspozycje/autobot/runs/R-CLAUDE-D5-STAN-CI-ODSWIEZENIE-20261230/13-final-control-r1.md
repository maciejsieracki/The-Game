STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230
GOAL: STAN-CI.md pokazuje aktualne czasy, czerwone przebiegi i koszt CI, z datą odczytu i numerami przebiegów.
ZMIANY/COMMIT: Ocena stanu c51aae96ac093d4b2ac02b44342a283d4207e013 (gałąź claude-wip/d5-stan-ci). Allowlista: dyspozycje/autobot/workflow/STAN-CI.md oraz katalog runu. Merge-base z bazą ede6ee32fca9381e641a77b2bce81d551b6f3f1c = baza (zakres zgodny). Diff: 4 pliki (STAN-CI.md, 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Zmian poza allowlistą brak. `git diff --check` zielony. Worktree tymczasowy usunięty. Nic nie zmieniono, nic nie zcommitowano.
TESTY: Pomiary na stanie c51aae96 (poniżej tabela K1). Zarzuty 1-5 sprawdzone punkt po punkcie na pliku, nie na samym opisie zarzutu. Dodatkowo: gh api (tylko odczyt) dla liczby przebiegów na gałęzi i przebiegu tools-testy 52810139383.
BLOKADY: Brak blokad technicznych. Kryterium Y2 niespełnione z powodu luki w oknie odczytu (patrz pkt N-A poniżej), nie z powodu braku dostępu.
RUNDY: 1/5. Ostatni werdykt: FAIL. Decyzja wymagana: nie.
NASTĘPNY KROK: Obrona r2 (ten sam TEMAT): naprawić pkt N-A i N-B, potem ponowny FC r2.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (numer = numer zarzutu z dispatchu)

1. ODDAL. STAN-CI.md:118 nie zawiera „MSRV 1.87”. Linia 118 to bullet Rust lint. Bullet Rust renderer to linia 119 i podaje „MSRV 1.88 z cechą gpu” z plikami `rust-renderer.yml:139`, `:156-157`. Potwierdzone w pliku: `.github/workflows/rust-renderer.yml:139` = `name: MSRV 1.88 build and tests (feature gpu)`, `:156-157` = `Install Rust 1.88.0` / `dtolnay/rust-toolchain@1.88.0`. „1.87” występuje tylko w wierszach historycznych z oznaczeniem (linia 119 i tabela historii 221-224, 292-294), które są poprawnie opisane jako stare przebiegi.

2. ODDAL (już naprawione). Linia 130 (N1, nie 129) ma: „Asercja: `tests/bridge_contract.cjs:104-108` (`assert.deepStrictEqual`, komunikat w linii 108)”. Potwierdzone: w pliku linia 104 to `const expected`, a `assert.deepStrictEqual(` zaczyna się w linii 105, komunikat jest w linii 108. Zakres 104-108 jest akceptowalny. Uwaga drobna (nit): można napisać 105-108. Wartość 99 i 117 nie występuje.

3. ODDAL (już naprawione). Linia 304 podaje „sumuje 276 przebiegów (= 337 − 61 anulowanych w oknie...)”. Potwierdzone: suma kolumny „Przebiegi” w tabeli (d) = 19+25+21+39+4+28+28+12+10+15+17+22+24+12 = 276. Suma kosztu Linux = 10037 min, Windows = 3552.5 min (zgodne z liczbami w pliku). Frazy „332 zakończone” nie ma w pliku.

4. ODDAL (już naprawione). Linia 304 zawiera regułę: anulowane są pomijane w sumie kosztu, bo ich czas nie jest pełnym czasem wykonania. Reguła jest przy tabeli per workflow, zgodnie z zarzutem.

5. ODDAL (już udokumentowane). Linia 25 („Jak czytać”) opisuje przebieg tools-testy 52810139383 w toku w chwili migawki 18:11:22Z, późniejszy wynik `cancelled` (gh api potwierdza: conclusion = cancelled, status = completed), i wskazuje 61 anulowanych / Tools tests 20 (9 anulowanych) w kontrolnym odczycie, z zaznaczeniem, że tabele (a), (c) są migawką i nie zostały przeliczone.

## Ustalenie własne FC (nowe, wada realna)

N-A. Luka w oknie odczytu: Y2 i porównanie Y3 nie obejmują okresu od poprzedniego odczytu. Tezy w pliku są fałszywe.
- Plik twierdzi: „Okna przylegają do siebie i nie nakładają się” (linia 21, 2026 odczyt poprzedni 2026-12-20T15:29:28Z–2026-12-24T06:12:13Z, obecne od 2026-12-24T15:07:11Z), oraz „Okna przylegają, mają po 337 przebiegów” (sekcja d, linia około 305).
- Pomiar (gh api, `created` na gałęzi rust-port-wip/civ3-claude-20261220): przebiegi created w zakresie 2026-12-24T06:12:13Z..2026-12-24T15:07:11Z = 133 (wszystkie statusy); w tym failure = 4 i cancelled = 25 (minimum, bo zapytanie nie jest stronicowane). Ta luka nie jest w żadnym z dwóch okien. Okno od poprzedniego odczytu 05:43:08Z do 15:07:11Z ma 133 przebiegi.
- Plik sam sprzecznie podaje najstarszy przebieg próby „2026-12-20T09:40:49Z” (linia 159), a jednocześnie próbę „od 2026-12-24T15:07:11Z” (linia 19). Na gałęzi jest 816 przebiegów od 2026-12-20T09:40:49Z, więc teza „Próba obejmuje całą historię gałęzi” jest fałszywa.
- Dodatkowo: zakres 2026-12-24T15:07:11Z..2026-12-30T18:11:08Z zwraca 342 przebiegi, plik podaje 337. Ta rozbieżność nie została wyjaśniona (może być granicą zapytania, nieobjętą weryfikacją).
- Wpływ: Y2 („czerwone i anulowane od poprzedniego odczytu”) jest niespełnione, bo co najmniej 4 czerwone i 25 anulowanych przebiegów nie jest opisanych. Porównanie kosztu Y3 (+77% Linux, +11% Windows) jest liczone między oknami nieprzylegającymi, więc wynik porównania nie jest poprawny jako przyrost „w tym okresie”.
- Poprawka (NAPRAW): (a) ponownie odczytać próbę od 2026-12-24T05:43:08Z (zakres bez luki) albo dopisać do pliku jawny zakres 06:12:13Z–15:07:11Z z liczbami (133 przebiegi, minimum 4 czerwone, 25 anulowanych) i opisać, dlaczego nie są w tabelach; (b) poprawić zdania „okna przylegają”, „próba obejmuje całą historię”, „najstarszy przebieg” i liczbę 337 vs 342 (lub wyjaśnić); (c) przeliczyć porównanie Y3 na właściwie przyległych oknach albo oznaczyć je jako nieporównywalne; (d) wpisać przyczyny dla nowych czerwonych przebiegów z tej luki albo „nie ustalono”.

## Pomiary K1 (kryteria z dispatchu, zmierzone na c51aae96)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| --- | --- | --- |
| Y1: dla każdego workflow w .github/workflows czasy jobów z co najmniej 3 ostatnich zielonych przebiegów na wip, z numerami przebiegów | `ls .github/workflows/*.yml` = 13 plików. Każdy z 13 ma wiersz w tabeli (a) (grep po nazwie pliku: actionlint, bridge-contract, cargo-locked, code-language, frontend-v2, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows, tauri-windows-check, tools-testy). Spot-check gh api: `gh api repos/maciejsieracki/The-Game/actions/runs/52791791103/jobs` zwraca job „MSRV 1.88 build and tests (feature gpu)” zgodnie z plikiem. Wyjątek: `tauri-windows.yml` ma 1 przebieg na gałęzi (gh api `workflows/tauri-windows.yml/runs?branch=…` total_count = 1), a plik to jawnie przyznaje. | Niespełnione dla tauri-windows.yml (1 przebieg, nie 3). Spełnione dla pozostałych 12 (wiersze z numerami; nie przeliczono każdej mediany). |
| Y2: czerwone i anulowane przebiegi od poprzedniego odczytu, z przyczyną z logu albo „nie ustalono” | Czerwone (10) i przyczyny N1-N3 / C7-C10 są w sekcji (c). Anulowane: „Przyczyna per przebieg: nieustalona” (linia 152), z hipotezą oznaczoną jako hipoteza. Luka: gh api, created 2026-12-24T06:12:13Z..15:07:11Z = 133 przebiegi, w tym failure 4 i cancelled 25 (min.), poza oknem. | Niespełnione (luka N-A). Sformułowanie „nieustalona” uznaję za równoważne „nie ustalono”. |
| Y3: koszt (minuty runnerów na typ systemu) policzony jawnie; porównanie z poprzednim odczytem | Suma kolumn w tabeli (d): Linux 10037 min, Windows 3552.5 min (suma kolumn zgodna). Różnica z poprzednim odczytem: 10037−5669 = 4368 (+77.0%); 3552.5−3207 = 345.5 (+10.8%); arytmetyka zgodna. Porównanie opiera się na nieprzyległych oknach (N-A). | Formalnie spełnione; wynik porównania obciążony luką (N-A). |
| Y4: żadnych zmian poza STAN-CI.md i katalogiem runu; `git diff --check` zielony | `git diff --stat ede6ee32fca9381e641a77b2bce81d551b6f3f1c..c51aae96ac` = 4 pliki: STAN-CI.md oraz 3 pliki w katalogu runu. `git diff --check` (ten sam zakres) = zielony. | Spełnione. |

Kryteria niemierzalne osobno: pełna weryfikacja każdej mediany joba i każdej przyczyny z logu (60 anulowanych i 10 czerwonych) nie została wykonana w tej rundzie (koszt czasu). Wynik oparty na spot-checkach i sumach. Nie stanowi to przeszkody dla werdyktu, bo werdykt wynika z N-A.

## Werdykt

FAIL. Defekt realny i wpływa na Y2 oraz na porównanie Y3: luka 133 przebiegów (min. 4 czerwone, 25 anulowanych) poza oknem, plus fałszywe tezy o przyleganiu okien i o całej historii gałęzi. Zarzuty 1-5 są odparte (ODDAL), ponieważ tekst już ma poprawki wskazane w zarzutach (pkt 1: zarzut dotyczy linii, które nie zawierają „1.87”).
