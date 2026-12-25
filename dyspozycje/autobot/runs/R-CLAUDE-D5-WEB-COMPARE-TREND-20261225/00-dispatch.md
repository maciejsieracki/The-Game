# 00-dispatch — R-CLAUDE-D5-WEB-COMPARE-TREND-20261225

TEMAT: R-CLAUDE-D5-WEB-COMPARE-TREND-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: c30a5820539ef0788df415a3f3cdd7f370e09ce6
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wc-trend, gałąź claude-wip/d5-wc-trend

## WYZWALACZ
Rejestr D5 poz. 78. Progi web_compare to MAE 8, BAD% 12, SSIM 0,90, a sceny mają zwykle ok. 0,2 / 0,1 / 0,99 (przebieg 51670077299). Obraz może się więc wyraźnie pogorszyć, a CI zostanie zielone i nikt tego nie zauważy.

## GOAL
Przebieg CI pokazuje, które sceny i ROI pogorszyły się względem ostatniego zielonego przebiegu na wip, zanim przekroczą próg. Progi i wynik joba bez zmian.

## STAN (sprawdzony przez dział)
- metrics.json każdej sceny trafia do artefaktu `web-compare-<run_id>` (ok. 26 MB, 14 dni). Tabelę w podsumowaniu joba pisze tools/web-compare-podsumowanie.mjs (poz. 77, w bazie tematu).
- Pobranie artefaktu z tej maszyny blokuje proxy (403); w CI działa GITHUB_TOKEN. Do pracy są prawdziwe metrics.json w dyspozycje/autobot/runs/ (lista w raporcie poz. 77, 10-operator-r1.md).

## KRYTERIA
- T1: źródło bazy: ustal najprostsze, które działa w CI bez nowych uprawnień do zapisu: (a) mały osobny artefakt z samymi metrics.json z ostatniego zielonego przebiegu rust-renderer na wip, pobierany przez API, albo (b) plik bazowy w repo. Porównaj koszt i ryzyko (przeterminowanie artefaktu, konflikty między działami, ręczna aktualizacja). Decyzja techniczna w raporcie. `permissions` najwyżej `actions: read` dodatkowo, tylko w tym jobie.
- T2: szum: zmierz lub oszacuj z prawdziwych danych, o ile metryki różnią się między przebiegami tego samego kodu (logi co najmniej 5 przebiegów na wip przez gh api, linie MASKED i ROI). Z tego wynika próg ostrzeżenia dla SSIM i MAE sceny i ROI; uzasadnij liczbami.
- T3: wynik: w tabeli podsumowania kolumna lub osobna krótka tabela „worse than the last green run” (scena/ROI, było, jest, różnica) i jedno `::warning::`; poprawa i brak zmian bez wierszy. Brak bazy (pierwszy przebieg, wygasły artefakt, błąd API) = jedno zdanie „no baseline” z powodem, nigdy „bez pogorszeń”. Nowa scena bez bazy wymieniona osobno.
- T4: wynik joba bez zmian: pogorszenie w granicach progów nie czerwieni; błąd pobrania też nie. Progi w compare.mjs bez zmian.
- T5: podany numer przebiegu i commit bazy, żeby dział mógł obejrzeć zrzuty.
- T6: testy na próbkach: brak zmian, pogorszenie sceny, pogorszenie jednego ROI przy dobrej scenie, poprawa, nowa scena, brak bazy, uszkodzona baza, szum poniżej progu. Mutacja usuwająca porównanie ROI czerwieni.
- T7: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, rust-testy-po-lint, check-web-compare-high, mapa bramek, KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/rust-renderer.yml, tools/ (skrypt porównania z testem i małymi próbkami, zmiana web-compare-podsumowanie.mjs i jego testu), tools/bramki-przed-push.map.json i jego test, katalog runu. Bez zmian w compare.mjs, run.sh i kodzie renderera (D1). Teksty wyniku i komentarze po angielsku.

## PLAN TESTÓW
T2 (odczyt logów), T6, T7. web_compare nie uruchamiaj.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Progu ostrzeżenia nie dobieraj „na oko”. Jeśli danych o szumie jest za mało, napisz to i przyjmij próg ostrożny, opisany jako przyjęty, a nie zmierzony.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
