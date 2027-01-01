STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101
GOAL: Poz. 211: czasy jobów CI z ostatnich 10 przebiegów gałęzi rust-port-wip/civ3-claude-20261220 (gh api, tylko odczyt), trzy najwolniejsze joby i propozycja skrócenia bez wyłączania testów. Tylko raport, bez zmian kodu.
ZMIANY/COMMIT: Stan zweryfikowany: d9bce53a1256a5aa1edb4c850021a894df89b52d (gałąź claude-wip/d5-ciczp, commit obrony r1, parent 7db5e0068460e29cf323adffa02367922b59a4ef = commit operatora, baza 80a3cf45232d423586c88a18f94c926ab0527306 jest przodkiem). Zakres 80a3cf45..d9bce53: 3 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Pozaallowlistowych plików: 0. Zmian w gra/, workflowach, tools/ i kodzie: brak. Ten raport (13-final-control-r1.md) zapisany jako nieśledzony plik w worktree tematu, bez commita.
TESTY:
- git diff --check 80a3cf45232d423586c88a18f94c926ab0527306 d9bce53a1256a5aa1edb4c850021a894df89b52d → rc=0, bez wyjścia.
- node tools/i18n/check-new-code-en.mjs --base 80a3cf45232d423586c88a18f94c926ab0527306 --head d9bce53a1256a5aa1edb4c850021a894df89b52d → "new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 3; merges not linted 0; mode=error", rc=0.
- Bramki kodu (cargo, npm ci, build, natywna aplikacja Tauri): nie dotyczą, bo zakres nie zmienia kodu. Prywatny CARGO_TARGET_DIR nie powstał.

TABELA POMIARÓW (K1 ponownie zmierzone na d9bce53; dane z GitHub REST API, bez rerunów i anulowań)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: tabela workflow/job, przebiegi (ID, SHA), min/mediana/max | `gh api repos/maciejsieracki/The-Game/actions/runs/<id>` (head_sha, conclusion, run_attempt) dla 10 ID z raportu operatora: wszystkie SHA zgodne z tabelą (53136046722 80a3cf45 ... 53128574614 570ef9be), conclusion=success dla 9 zakończonych, run_attempt=1 dla wszystkich 10. Anulowanych: 0. | spełnione |
| K1: Tools tests, n=8 | `gh api .../runs/<id>/jobs` (started_at, completed_at) dla 8 zakończonych przebiegów: 134, 128, 128, 115, 137, 141, 116, 130 s. Posortowane 115, 116, 128, 128, 130, 134, 137, 141. Min 115 s (53131962966), mediana (128+130)/2 = 129 s, max 141 s (53129353504). | spełnione (zgodne z raportem: 115 / 129 / 141 s) |
| K1: Fixture generators, n=8 | te same zapytania, job "Fixture generators": 215, 204, 450, 224, 229, 222, 202, 203 s. Posortowane 202, 203, 204, 215, 222, 224, 229, 450. Mediana (215+222)/2 = 218,5 s; min 202 s; max 450 s (53132027561). | spełnione (raport poprawiony na 218,5 s, zgodnie z zarzutem 7) |
| K1: bridge contract, n=1 | job "bridge contract" w 53128574614: 10:56:16 → 11:12:49 = 993 s (16:33). | spełnione (n=1, bez mediany; oznaczone w raporcie) |
| K1: przebiegi anulowane oznaczone osobno | conclusion wszystkich 10 przebiegów: success lub (w czasie pomiaru PRZED) in_progress dla 53136046722; anulowanych 0. | spełnione |
| K2: rozbicie na kroki trzech najwolniejszych jobów | `gh api .../runs/<id>/jobs` z polem steps (completed_at - started_at): bridge 53128574614: Checkout 46, Tauri libs 22, Rust 8, Fetch crates 4, Bridge contract 905, Test leaves repo unchanged 1 s. Fixture 53129353504 / 53132027561: checkout 40 / 38, Install Playwright+Chromium 31 / 251, Reproduce 145 / 153 s. Tools 53129353504 / 53132027561: checkout 47 / 42, Run tools 62 / 63, clean-test-binaries 24 / 19 s. Wszystkie wartości zgodne z raportem. | spełnione |
| K2: propozycje skrócenia z szacunkiem oznaczonym jako szacunek, bez wyłączania testów | Wszystkie propozycje (cache cargo, -j 4, podział joba bridge, cache Chromium, checkout) oznaczone SZACUNEK, bez wyłączania testu. | spełnione (szacunki niezmierzone, patrz niżej) |
| K2: odniesienie do poz. 200 | `grep -n 'CI-NAJWOLNIEJSZY-JOB' dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` → linia 559, wpis bez opisu wariantu "repin równolegle, CARGO_BUILD_JOBS 4 w windows"; wariant pochodzi z 00-dispatch.md (K2). Raport to teraz poprawnie przypisuje. | spełnione |
| K3: git diff --check czysto | patrz sekcja TESTY, rc=0 | spełnione |
| K3: bramka języka 0 trafień | patrz sekcja TESTY, 0 hit(s), 0 in-scope added line(s), rc=0 | spełnione |

Kryteria niemierzalne (wymienione osobno, z powodem):
- Szacunki zysku z K2 (cache cargo 6–9 min; -j 4 zamiast -j 1 około 4–6 min; podział joba bridge 2–3 min; cache Chromium; ewentualne 20–30 s z checkoutu): nie da się zmierzyć bez przebiegu CI z wdrożoną zmianą. Agenci nie robią rerunów CI (dispatch), więc pozostają szacunkami.
- Bridge contract: jeden zakończony przebieg (n=1), więc jego rozkład czasów nie jest mierzalny.

WERYFIKACJA ZARZUTÓW (numer zarzutu = numer werdyktu)

1. NAPRAW. Sprawdzone: w 10-operator-r1.md nie ma już odsyłaczy "poniżej", "na końcu", "sekcja" (grep: brak trafień). K3 zawiera wynik git diff --check (rc=0) i wynik bramki języka (0 trafień, 0 plików w zakresie).
2. NAPRAW. Sprawdzone: tests/bridge_contract.cjs:274 tworzy katalog przez fs.mkdtempSync(path.join(os.tmpdir(), 'the-game-bridge-contract-tauri-')), linia 297 to target: path.join(root, 'cargo-target'). Cache target nie ma stałej ścieżki. Brak kroku cache w bridge-contract.yml (grep 'cache', bez trafień). Raport podaje wymaganą zmianę i zastrzeżenie, że zysk dotyczy wariantu po zmianie.
3. NAPRAW. Sprawdzone: tools-testy.yml:251 apt-get update, :252 playwright-deps.sh (apt), :253 install chromium (cache PLAYWRIGHT_BROWSERS_PATH z :242 obejmuje tylko :253), :250 npm install. API podaje tylko łączny czas kroku (31 s / 251 s). "Kilka sekund" usunięto. Zob. uwaga N1.
4. NAPRAW. Sprawdzone: tests/bridge_contract.cjs, runTauriProbe zaczyna się w linii 301; '-j' w linii 310, '1' w linii 311. Raport podaje 310–311.
5. NAPRAW. Sprawdzone: nagłówek bridge-contract.yml:16–22 podaje -j 1 tylko jako warunek pomiaru lokalnego ("-j 1 w probe, 4 rdzenie, obciążenie 6-14") i nie podaje powodu wyboru. Raport już tego nie przypisuje.
6. NAPRAW. Sprawdzone: ZADANIA-DZIALOW.md:559 (poz. 200) nie zawiera wariantu "repin równolegle, CARGO_BUILD_JOBS 4 w windows"; wariant pochodzi z 00-dispatch.md. Atrybucja poprawiona. Dodatkowo zweryfikowano: rust-engine.yml ma CARGO_BUILD_JOBS 2/4 (linie 48, 199, 294, 352), więc wartość 4 występuje w repo.
7. NAPRAW. Sprawdzone przez REST API: 8 wartości 202, 203, 204, 215, 222, 224, 229, 450 s, mediana 218,5 s. Raport podaje 218,5 s.

Dodatkowe sprawdzenia (poza listą zarzutów): wszystkie numery linii w raporcie (tools-testy.yml:250–253, bridge-contract.yml:16–22, bridge_contract.cjs:274/297/301/310–311, ZADANIA-DZIALOW.md:559) zgodne z plikami w d9bce53. Wszystkie czasy kroków z API zgodne z raportem.

BLOKADY: brak blokad technicznych. Szacunki K2 wymagają przebiegu CI do pomiaru (decyzja orkiestratora, nie agenta). Bridge contract: n=1.

UWAGI (nie wymagają poprawki przed integracją)
- N1: tools-testy.yml:206–207 zawiera komentarz z lokalnego pomiaru (runda 3): apt-get update do 2 min, zależności systemowe Playwright 1–2 min, pobieranie Chromium 1–2 min. To nie jest pomiar CI, ale raport mógłby go przytoczyć przy K2.2a jako ograniczenie udziału linii :253, zamiast pisać, że podział jest nieznany. Nie jest to błąd: raport trzyma się danych API.
- N2: Pomiar PRZED jest migawką z 12:06 UTC. Przebieg 53136046722 zakończył się później (Fixture 224 s, Tools 103 s; success, run_attempt 1). Gdyby wejść do statystyk: Fixture n=9, mediana 222 s; Tools n=9, mediana 128 s. Wykluczenie w raporcie jest uzasadnione (in_progress w chwili pomiaru), więc to informacja, nie wada.
- N3: Nowe przebiegi na gałęzi (od 12:11 UTC, head 16480025) nie wchodzą do zakresu tego tematu; zakres raportu to 10 ID podanych w raporcie operatora.

RUNDY: 1/10
NASTĘPNY KROK: Orkiestrator: zamknąć temat jako zaakceptowany raport (PASS-WITH-NOTES, bez poprawek). Ewentualne wdrożenie K2 (cache cargo po zmianie ścieżki target, -j 4, cache Chromium) jako osobne tematy z pomiarem PRZED/PO na CI; push tylko po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
