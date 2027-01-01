STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ANUL-POMIAR-20261231
GOAL: Poz. 173 (D5-163): potwierdzić liczbami z gh api, czy po wejściu grupy concurrency per SHA na rust-port-wip/civ3-claude-20261220 przebiegi na wip przestały być anulowane; każde anulowanie wyjaśnić albo nazwać niewyjaśnionym. Tylko odczyt, bez anulowań i rerunów.
ZMIANY/COMMIT: allowlista = katalog runu. Zmian w workflowach ani w gra/ brak. Pliki: 10-operator-r1.md, 20-pomiar-przebiegi-wip.tsv, 21-tabela-przebiegi-okno-workflow.tsv, 22-anulowania-joby.tsv. Commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-apom (gałąź claude-wip/d5-apom), SHA w polu commit wyniku. Nie pushowano.
TESTY: brak bramek kodu (pomiar, bez zmian kodu). Cargo i npm nie uruchamiane, katalog .target nie powstał. Zapytania: `gh api repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip/civ3-claude-20261220` (paginacja, per_page=100), wynik: total_count 1269, pobrano 1000 najnowszych (próbka ograniczona); `gh api .../actions/runs/{id}/jobs` dla 233 anulowanych przebiegów (167 okno A + 66 okno B; total_count i liczba zanulowanych jobów). Czasy nie były mierzone, więc czas CPU nie dotyczy. Surowy zrzut apom-runs-raw.tsv (/tmp/claude-0/s/978716030049/scratchpad/apom-runs-raw.tsv) leży poza katalogiem runu i poza allowlistą; jego odpowiednikiem w repo jest 20-pomiar-przebiegi-wip.tsv (1000 wierszy danych, po jednym na przebieg).
BLOKADY: brak blokad technicznych; ograniczenia pomiaru w sekcji Ograniczenia

## Ustalenie granicy zmiany
- Commit 97d1dee059 (2026-12-31T21:06:49Z, „CI: grupa concurrency na wip per SHA”) zmienia group na `...github.sha` dla wip we wszystkich 13 workflowach (msrv.yml: linia 41-43 po zmianie).
- Commit ten nie był jeszcze na wip w chwili swojego czasu autora. Granicę wyznacza pierwszy przebieg, którego head_sha jest potomkiem 97d1dee059: przebieg 7605f5f776 utworzony 2026-12-31T23:29:42Z. Wcześniejsze pushe na wip (np. 061a4675fc 21:18, 6d27171779 23:23:55) mają head spoza linii 97d1dee059 i nadal używały grupy per ref.
- Wcześniejsza zmiana 1a0a5c76d2 (2026-12-31T14:35:18Z, merge ci-cancel): przed nią msrv.yml miał `cancel-in-progress: true`; po niej `cancel-in-progress: ${{ github.ref != wip }}` (na wip = false), grupa nadal per ref.

## K1: liczby przebiegów (próbka 1000 najnowszych na wip; okna wg created_at)
Okno A: przed 14:35:23Z (cancel-in-progress true na wip): 760 przebiegów = 570 success, 23 failure, 167 cancelled.
Okno B: 14:35:23Z do 23:29:42Z (grupa per ref, cancel-in-progress false na wip): 184 przebiegi = 105 success, 13 failure, 66 cancelled.
Okno C: od 23:29:42Z (grupa per SHA, head potomek 97d1dee059): 56 przebiegów = 37 success, 3 failure (Frontend v2), 0 cancelled, 16 w toku/w kolejce w chwili pomiaru.

Anulowane per workflow (okno A / okno B / okno C):
- Tools tests: 86 / 57 / 0
- Bridge contract: 13 / 0 / 0
- Tauri gpu3d tests: 20 / 1 / 0
- MSRV 1.88: 10 / 1 / 0
- Rust lint (dwa workflowy): 12 / 2 / 0
- Rust engine: 7 / 2 / 0
- Rust renderer: 5 / 2 / 0
- Frontend v2: 6 / 1 / 0
- Tauri Windows cargo check: 4 / 0 / 0
- Cargo --locked guard: 2 / 0 / 0
- actionlint: 2 / 0 / 0
Pełna tabela: 21-tabela-przebiegi-okno-workflow.tsv; wiersz per przebieg: 20-pomiar-przebiegi-wip.tsv.

## K2: wyjaśnienie anulowań
- Okno A (167): każde anulowane przebiegi miały zanulowane joby (API: liczba jobów z conclusion=cancelled >0 dla 167/167), czyli zostały przerwane w trakcie. Przyczyna: cancel-in-progress true przy grupie per ref (msrv.yml w 1a0a5c76d2^, potwierdzone na pliku; pozostałych 12 workflowów w tym okresie nie sprawdzałem commit po commicie). Przerywający był późniejszy push na tę samą gałąź. Kto anulował: API nie zwraca aktora anulowania, więc dla pojedynczych przebiegów niewyjaśnione co do osoby; mechanizm (nowszy push w tej samej grupie) potwierdzony konfiguracją.
- Okno B (66): 66/66 przebiegów ma 0 jobów (gh api .../jobs, total_count 0), czyli nigdy nie wystartowały. Mechanizm: grupa per ref z cancel-in-progress false: oczekujący przebieg jest zastępowany przez późniejszy oczekujący w tej samej grupie. To jest dokładnie to, co zmienia grupa per SHA. Kto: ponownie push na wip (API nie podaje aktora anulowania).
- Okno C (0): żadnego anulowania wśród zakończonych przebiegów. Po zmianie zakończone przebiegi to 40 (37 success, 3 failure), a 16 jest w toku lub w kolejce. Próbka mała (56), okno krótkie.

## K3: przyczyna w workflowach
Nie znaleziono pozostałej przyczyny anulowań na wip w oknie C. Nie proponuję zmian w workflowach. Zalecam powtórzyć pomiar po kolejnej partii pushów na wip, bo próbka C to 56 przebiegów. Nota: 3 niepowodzenia Frontend v2 w oknie C (7605f5f776 i dalsze) nie są anulowaniami i nie były badane.

## Ograniczenia
- Próbka 1000 z 1269 przebiegów (najstarsze 269 pominięte, start 2026-12-23T20:21Z). Okno A jest więc niepełne, okna B i C są kompletne.
- Aktor anulowania nie jest dostępny przez API (brak pola w obiekcie run), stąd „kto” jest wyjaśnione mechanizmem, nie osobą.
- Nie weryfikowano cancel-in-progress dla 12 workflowów w każdym commicie okna A.

NASTĘPNY KROK: Evaluator (runda 1) sprawdza liczby z 20-pomiar-przebiegi-wip.tsv i 21-tabela-przebiegi-okno-workflow.tsv, w szczególności granicę 23:29:42Z i 66 przebiegów z 0 jobami, potem Final Control.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO
