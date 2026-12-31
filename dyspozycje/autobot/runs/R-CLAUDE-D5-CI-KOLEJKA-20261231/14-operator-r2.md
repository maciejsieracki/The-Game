STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-20261231
GOAL: Poz. 174: zmierzyć czas oczekiwania jobów w kolejce (renderer, MSRV, lint i inne) na gałęzi rust-port-wip/civ3-claude-20261220, ustalić przyczynę i zaproponować skrócenie bez utraty pokrycia. Runda 2: naprawa ustaleń 1-4 Final Control z rundy 1 (poprawka do rundy 1; nie zastępuje 10-operator-r1.md, w którym są tabela K1 per job, pełna lista K2 i propozycje K3; runda 1 pozostaje bez zmian jako artefakt historyczny).
ZMIANY/COMMIT: Tylko katalog runu (allowlista). Nowe pliki: `14-operator-r2.md` (ten raport), `22-okno-api-r2.tsv` (wyciąg z GitHub API: przebiegi gałęzi created_at 20:00-22:40 UTC, do odtworzenia próby). Bez zmian w .github/workflows/**, tools/**, gra/. Plik `11-evaluator-r1.md` jest nieśledzony w worktree i nie jest częścią tej rundy (nie dodany do commita). SHA commita: pole commit w odpowiedzi strukturalnej. Baza 4d028de011, worktree claude-wip/d5-kolejka.
TESTY: Brak uruchomień cargo i npm (brak zmian kodu ani workflowów; actionlint i tools/**/*.test.mjs nie były wymagane). Weryfikacja poprawek: odczyt REST (`gh api`, wyłącznie GET) na gałęzi rust-port-wip/civ3-claude-20261220, paginacja `per_page=100` (1000 przebiegów, najstarszy 2026-12-23); obliczenia skryptem Python (`-I`) na wyciągu API. Czas CPU (user) nadal niedostępny przez API.
BLOKADY: Brak blokad technicznych. Decyzje właściciela (nie rozstrzygam ich w tej rundzie): P1 zmiana grupy współbieżności dla gałęzi wip (koszt równoległości nie zmierzony); P3 przeniesienie części rust-engine (koszt = utrata pokrycia na push, 6376 s pracy na przebiegu Rust engine nr 1233, run_id 53037643924). Nieustalone: limit równoległych jobów organizacji (niewidoczny przez API).
RUNDY: 2/10
NASTĘPNY KROK: Final Control (runda 2) sprawdza poprawki 1-4 z 14-operator-r2.md. Decyzje właściciela: P1 (grupa współbieżności wip), P3 (rust-engine). Bez zmian workflowów w tym temacie.
DEPLOY/PUSH: NIE WYKONANO

---

## Poprawka 1: K1 - zakres i kryterium próby (odtwarzalne z API)

Próba w `20-proba-runy-r1.tsv` (40 przebiegów) jest zdefiniowana tak:

- Źródło: `gh api repos/maciejsieracki/The-Game/actions/runs` z parametrami `branch=rust-port-wip/civ3-claude-20261220`, `per_page=100`, paginacja (łącznie 1000 przebiegów, najstarszy created_at 2026-12-23).
- Kryterium: WSZYSTKIE przebiegi gałęzi z `created_at` w przedziale **[2026-12-31T20:16:24Z, 2026-12-31T22:33:13Z]**, które miały niepusty `conclusion` w chwili pomiaru. Chwila pomiaru: po zakończeniu przebiegu nr 430 (updated_at 22:37:06Z), a przed zakończeniem przebiegu Rust lint nr 371 (run_id 53037643920, updated_at 22:37:54Z; Tools tests nr 371, run_id 53031446654, leży poza przedziałem created_at). Dlatego 371 jest poza próbą.
- Wykluczone z przedziału: przebieg nr 429 (Tools tests, run_id 53047181918, created 22:17:08Z, conclusion null w chwili pomiaru, kolejka) oraz Tools tests nr 432 (run_id 53049580233, created 22:37:05Z, zakończony 22:38:51Z, w toku w chwili pomiaru).
- Wynik: 40 przebiegów = 33 Tools tests (26 cancelled, 7 success) + 7 przebiegów innych workflow (run_number 296, 307, 336, 369, 398, 431 i Rust engine 1233; run_id w 20-proba-runy-r1.tsv; wszystkie z jednego pushu 21:01:14Z). Liczba 26 anulowanych jest więc odtwarzalna.
- Odtworzenie z API dziś (wyciąg w `22-okno-api-r2.tsv`): w przedziale jest 41 przebiegów zakończonych; po wykluczeniu nr 371 zostaje 40, z czego 26 ma `conclusion=cancelled`.
- Okno numeracji (wyłącznie Tools tests, run_number 375-430, run_id 53031833631-53049109675): 26 anulowanych; po dołączeniu Tools tests nr 432 (run_id 53049580233, zakończony już po pomiarze) jest 27 anulowanych w zakresie run_number 375-432. Liczba 27 nie jest częścią próby z 40 przebiegów.

Korekta n w tabeli K1: jobów z n<5 jest wszystkie (większość n=1). Mediany i maksima dla n<5 są ORIENTACYJNE, nie statystyką. Uwaga do ustaleń FC: w `21-proba-joby-r1.tsv` Public parity i Native Windows parity występują po jednym razie (Rust engine nr 1233, run_id 53037643924), więc n=1 dla każdego z nich, a nie n=2. Tabela K1 z rundy 1 pozostaje bez zmiany liczb (zweryfikowane ponownie z TSV: Tools tests kolejka mediana 342 s, max 2153 s; praca mediana 127 s, max 132 s; Fixture generators kolejka mediana 54 s, max 1820 s; praca mediana 219 s, max 232 s; Public parity kolejka 1808 s, praca 2583 s; Native Windows kolejka 434 s, praca 3682 s).

Tempo (zastępuje akapit "Tempo" z rundy 1): w oknie created_at 20:16:24Z-22:33:13Z jest 54 przebiegi WSZYSTKICH workflow na gałęzi (łącznie z przebiegami w kolejce i w toku). Z tego 34 to Tools tests (33 zakończone z próby i nr 429 w kolejce). Okno trwa 136,8 min, czyli ok. 24 przebiegi na godzinę. Zdanie "56 to różnica numerów przebiegów" usunięto: 430-375 = 55 to różnica numerów, nie liczba przebiegów, i nie ma związku z liczbą 54.

## Poprawka 2: P1 - kierunek czasu i mechanizm pending-replacement

Kierunek czasu został poprawiony. Anulowanie następuje PO utworzeniu następnego przebiegu, nie przed nim:

- Tools tests nr 432 (run_id 53049580233) ma created_at 22:37:05Z.
- Tools tests nr 430 (run_id 53049109675) ma updated_at 22:37:06Z, czyli zakończenie (anulowanie) nastąpiło 1 s PO utworzeniu nr 432.

Sprawdzenie na całym wyciągu API (tylko Tools tests utworzone od 2026-12-31T14:20Z):

- Anulowanych przebiegów: 50 w chwili pomiaru (updated_at do 22:37:54Z) i 53 według stanu API na teraz. Poprzednie zdanie "51 z 51" było błędne: liczba w chwili pomiaru to 50 z 50, dziś 53 z 53.
- U każdego z nich updated_at wypada 1 lub 2 s po created_at następnego przebiegu w tej samej grupie concurrency (różnica updated_at minus created_at następnego przebiegu: -1 s lub -2 s, we wszystkich 53 przypadkach). Poprzednie "1-3 s" poprawiono na "1-2 s".

Mechanizm (wyjaśnia wszystkie 53 przypadki bez logów, z dowodem plik:linia):

- `.github/workflows/tools-testy.yml:47-49`: `group: tools-testy-${{ github.workflow }}-${{ github.ref }}`, `cancel-in-progress: ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }}`. Dla tej gałęzi wyrażenie daje `false`. Nie ma więc anulowania trwającego przebiegu przez nowszy.
- `.github/workflows/tauri-gpu3d.yml:131-133` (komentarz): przy `cancel-in-progress: false` GitHub trzyma co najwyżej jeden przebieg oczekujący (pending) w grupie; gdy przychodzi kolejny, nowszy zastępuje oczekujący, a starszy oczekujący zostaje anulowany. To zachowanie kolejki GitHub Actions opisane w dokumentacji concurrency, a nie ustawienie w repo.
- Dane są z tym zgodne: anulowany przebieg nie ma żadnego jobu (`21-proba-joby-r1.tsv` i w API), czyli nigdy nie wystartował i nie zajmował runnera.

Wniosek dla P1: zmiana wyrażenia `cancel-in-progress` nie usunie tego zjawiska, bo już daje `false`. Usunięcie wymagałoby zmiany grupy współbieżności dla tej gałęzi (np. unikalna grupa per run albo brak concurrency dla wip). To jest decyzja właściciela. Zysk nie jest mierzalny z API, koszt (równoległość runnerów) nie został zmierzony. Sprzeczność z rundy 1 (K2 pkt 3) jest wyjaśniona: wyrażenie daje false, a anulowania pochodzą z mechanizmu pending-replacement.

## Poprawka 3: odpowiedź nr 4 (tempo)

Zrobiona w sekcji "Tempo" powyżej: 54 przebiegi dotyczą wszystkich workflow na gałęzi; same Tools tests w oknie 20:16:24Z-22:33:13Z to 34 (w tym nr 429 w kolejce). Zdanie o "56" usunięte.

## Poprawka 4: oznaczenie median przy n<5 jako orientacyjnych

Wszystkie mediany i maksima dla jobów z n<5 są orientacyjne. Dotyczy to co najmniej: Public parity (n=1, FC podało n=2), Native Windows parity (n=1, FC podało n=2) oraz wszystkich jobów MSRV, rust-lint, rust-renderer, bridge contract, frontend-v2, tauri-windows-check, code-language i guardów (n=1). Mediana ma sens tylko dla Tools tests (n=7) i Fixture generators (n=7); nawet tam próba jest mała i pochodzi z jednego okna czasowego.

## Decyzje właściciela (bez zmian w tej rundzie)

- P1 (zmiana grupy współbieżności dla gałęzi wip): koszt równoległości nie zmierzony; decyzja właściciela. Operator nie zmienia workflowów.
- P3 (rust-engine.yml, przeniesienie części kroków benchmark/clippy-slow): koszt = utrata pokrycia na push, na przebiegu Rust engine nr 1233 (run_id 53037643924) to 6376 s pracy runnerów (Guard 54 s + Public parity 2583 s + civ-i18n 57 s + Native Windows 3682 s). Zysk do policzenia po decyzji. Decyzja właściciela; rust-engine.yml jest w osobnym scaleniu.

## Pozostałe propozycje z rundy 1 (bez zmian)

- P2 (paths dla Tools tests): nie zmieniać bez zmiany decyzji (testy czytają pliki w całym repo). Zysk ok. 127 s pracy na przebieg, koszt: możliwe pominięcie testu.
- P4 (liczba przebiegów): skutek tempa pushy, nie konfiguracji. Każdy zbędny push to 323-361 s pracy runnerów (Tools tests + Fixture generators; zakres sum na przebieg z 7 przebiegów z 21-proba-joby-r1.tsv: min 323 s, run 379 i 393; max 361 s, run 375; suma 2368 s).

## Ograniczenia pomiaru

- `gh auth status` zgłasza błąd logowania (GH_TOKEN), ale wywołania REST działają; użyto wyłącznie GET.
- Brak logów uruchomień: przyczyna anulowań potwierdzona timingiem i zachowaniem kolejki, nie logiem. Limit równoległych jobów organizacji nieustalony.
- Konwencja numerów: numer bez nazwy workflow to run_number danego workflow (GitHub liczy je osobno dla każdego workflow); przy numerze podany jest workflow albo run_id.
- Liczba jobów: 21-proba-joby-r1.tsv ma 32 wiersze z 14 przebiegów. Wiersz 369 („Ignored tests ${{ matrix.grupa }} (manual)”) ma conclusion=skipped i jest oznaczony w pliku jako POMINIĘTY (bez pracy runnera). Jobów z pracą runnera jest 31 (7 Tools tests, 7 Fixture generators, 17 jobów z n=1); statystyki K1 liczą te 31.
- Próba n=1 dla większości jobów. Stan API zmienia się w czasie (nowe przebiegi), dlatego kryterium próby jest podane jako przedział created_at i chwila pomiaru.
