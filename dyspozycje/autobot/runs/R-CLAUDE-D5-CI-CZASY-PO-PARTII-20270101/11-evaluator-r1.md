STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101
GOAL: Poz. 211: czasy jobów CI z ostatnich 10 przebiegów gałęzi rust-port-wip/civ3-claude-20261220 (gh api, tylko odczyt), trzy najwolniejsze joby i propozycja skrócenia bez wyłączania testów. Tylko raport, bez zmian kodu.
ZMIANY/COMMIT: oceniany commit 7db5e0068460e29cf323adffa02367922b59a4ef (gałąź claude-wip/d5-ciczp), baza 80a3cf45232d423586c88a18f94c926ab0527306. Diff względem bazy: 2 pliki, oba w katalogu runu (00-dispatch.md, 10-operator-r1.md). Allowlista zachowana. Brak zmian w gra/, workflowach i tools/. Ten raport (11-evaluator-r1.md) napisano w głównym checkoucie poza commitem; nie commitowano.
TESTY:
- Allowlista: `git diff --name-only 80a3cf45 7db5e006` zwraca tylko katalog runu. OK.
- K3 `git diff --check 80a3cf45 7db5e006`: czysto (exit 0). OK.
- K3 bramka języka: `node tools/i18n/check-new-code-en.mjs --base 80a3cf45232d423586c88a18f94c926ab0527306 --head 7db5e0068460e29cf323adffa02367922b59a4ef`: "new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s)". Wynik 0 trafień, ale zakres pusty (pliki .md spoza SCOPE). Operator nie zapisał tego wyniku w raporcie (patrz ustalenie 1).
- K1, odtworzone z GitHub API (`gh api repos/maciejsieracki/The-Game/actions/runs/<id>/jobs`), czasy z started_at/completed_at:
  - Tools tests (8 zakończonych przebiegów): 115 s min, 129 s mediana, 141 s max. Zgodne z raportem.
  - Fixture generators (8 zakończonych): 202, 203, 204, 215, 222, 224, 229, 450 s. Mediana = (215+222)/2 = 218,5 s. Raport podaje 218 s (ustalenie 7).
  - Bridge contract (run 53128574614, 1 przebieg): 993 s (10:56:16 → 11:12:49). Zgodne.
  - Kroki (API): bridge "Bridge contract (node tests/bridge_contract.cjs)" 905 s, checkout 46 s, Tauri libs 22 s, Rust 8 s, fetch 4 s, leaves unchanged 1 s; fixture typowy (53129353504) Playwright 31 s, reproduce 145 s, checkout 40 s; outlier (53132027561) Playwright 251 s, reproduce 153 s, checkout 38 s; tools (53129353504) checkout 47 s, testy 62 s, clean-test-binaries 24 s; tools (53132027561) checkout 42 s, testy 63 s, clean 19 s. Wszystkie zgodne z raportem.
  - Lista przebiegów (`gh run list --branch rust-port-wip/civ3-claude-20261220 --limit 10`) zgadza się z raportem dla okna 12:06 UTC. Okno przesunęło się o 12:09 (nowy przebieg 53136360087, queued); raport powinien podać moment migawki.
- K2 weryfikacja referencji w kodzie (plik:linia w 80a3cf45..7db5e006):
  - `.github/workflows/bridge-contract.yml`: brak słowa "cache" (grep bez trafień). Zgodne.
  - Nagłówek bridge-contract.yml:16-22: probe 9-12 min, test engine 2-3 min (pomiar lokalny). Zgodne.
  - `tests/bridge_contract.cjs`: runTauriProbe wywołuje cargo cztery razy (1 bazowe + 3 runExpectedFailure). Zgodne.
  - `.github/workflows/rust-engine.yml:48,199,294,352` CARGO_BUILD_JOBS 2/4/2/2. Zgodne.
  - `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:559` poz. 200 istnieje ("PO FC 2027-01-01 (claude-d5-njob-fc; pomiar na CI niewykonany)"). Opis wariantu "repin równolegle, CARGO_BUILD_JOBS 4 w windows" pochodzi z dispatchu, nie z tej linii (ustalenie 6).
- Nie uruchamiano cargo ani npm ci (tylko odczyt, brak zmian kodu). Prywatny CARGO_TARGET_DIR nie powstał; worktree weryfikacyjny usunięto.
BLOKADY: brak blokad technicznych. Powody FAIL podano w NASTĘPNY KROK i w ustaleniach.
RUNDY: 1/10. Werdykt: FAIL (runda 1). Zużyte rundy: 1. Decyzja właściciela nie jest wymagana.
NASTĘPNY KROK: Operator, runda 2 tego samego ID (R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101), poprawka ustaleń 1-7 w 10-operator-r2.md (lub korekta 10-operator-r1.md pod tym samym ID). Następnie Evaluator r2 i Final Control. Bez zmian kodu w gra/.

USTALENIA (do naprawy przez Operatora):

1. K3 bez dowodu w raporcie: 10-operator-r1.md, sekcja TESTY ("K3: ... patrz sekcja poniżej (wynik po commicie)") i ZMIANY/COMMIT ("patrz sekcja SHA na końcu raportu") odsyłają do sekcji, które nie istnieją. Raport kończy się na DEPLOY/PUSH. Poprawka: dopisać sekcję z dokładnym wynikiem `git diff --check` dla zakresu 80a3cf45..<SHA> oraz wynikiem bramki `check-new-code-en.mjs --base 80a3cf45... --head <SHA>` (0 trafień, 0 plików w zakresie), usunąć martwe odsyłacze.

2. Propozycja cache cargo (K2.1a) nie działa w obecnym harnessie: tests/bridge_contract.cjs:274 tworzy `root = fs.mkdtempSync(path.join(os.tmpdir(), 'the-game-bridge-contract-tauri-'))`, a target to `path.join(root, 'cargo-target')` (linia 297). Katalog jest nowy przy każdym uruchomieniu, więc cache kluczowany hashem Cargo.lock nie przywróci kompilacji probe. Szacunek 6-9 min jest bez pokrycia. Dodatkowo krok "Fetch locked crates" trwa 4 s (run 53128574614), więc cache registry daje pomijalny zysk. Poprawka: wskazać, że cache wymaga najpierw stałej ścieżki target (zmiana w tests/bridge_contract.cjs, poza tą propozycją), i oznaczyć zysk jako szacunek dla tej zmiany, albo uznać cache za niewykonalny w obecnej formie.

3. Szacunek cache Chromium (K2.2a) pomija krok apt: tools-testy.yml:239-254 (krok "Install Playwright 1.56.1 and Chromium 141"). Najpierw `bash .github/scripts/playwright-deps.sh` (linia 252, instalacja zależności systemowych, apt), potem `playwright install chromium` (linia 253). Cache pokryje tylko linię 253, więc zapis "cache skraca go do ok. kilku sekund" jest błędny. Poprawka: rozbić czas kroku na deps (apt) i pobieranie Chromium (nie są zmierzone osobno; oznaczyć jako nieznane), szacunek zysku ograniczyć do pobierania, albo wyraźnie napisać, że wariant 251 s (outlier) przypisany do apt nie jest potwierdzony logiem kroku.

4. Błędny numer linii: 10-operator-r1.md, K2.1b, "tests/bridge_contract.cjs, linia ~304–306". Argument `'-j', '1'` jest w liniach 310-311 (funkcja runTauriProbe zaczyna się w linii 301). Poprawka: podać 310-311.

5. Uzasadnienie "-j 1": 10-operator-r1.md, K2.1b twierdzi, że nagłówek workflow mówi, że `-j 1` dobrano pod obciążenie 4 rdzeni lokalnie. Nagłówek bridge-contract.yml:16-22 tylko podaje pomiar lokalny "4 rdzenie, -j 1 w probe, kilka przebiegów przy obciążeniu 6-14" i nie podaje powodu wyboru -j 1. Poprawka: sformułować jako "nagłówek nie podaje powodu; pomiar lokalny przy -j 1".

6. Atrybucja poz. 200: 10-operator-r1.md, K2 cytuje "repin równolegle, CARGO_BUILD_JOBS 4 w windows" jako opis z ZADANIA-DZIALOW.md linia 559. Ta linia nie zawiera tego opisu (jest tylko "CI-NAJWOLNIEJSZY-JOB ... pomiar na CI niewykonany"). Poprawka: przypisać ten opis do dispatchu (00-dispatch.md, K2).

7. Mediana joba Fixture generators: 8 wartości daje 218,5 s, raport podaje 218 s. Poprawka: 218,5 s (lub 219 s), wpisać wzór.

UWAGI (bez wymogu poprawki, nit):
- Okno "ostatnich 10 przebiegów" przesunęło się po migawce 12:08 (nowy przebieg 53136360087 w kolejce o 12:09). Raport podaje moment pomiaru 12:06-12:08, wystarczy to wyraźnie zaznaczyć.
- Jedna próba joba bridge (n=1) jest oznaczona jako wstępna. Zgodnie z dispatchem to poprawne.

DEPLOY/PUSH: NIE WYKONANO
