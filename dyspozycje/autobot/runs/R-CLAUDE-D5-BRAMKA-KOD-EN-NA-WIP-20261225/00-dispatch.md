# 00-dispatch — R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225

TEMAT: R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 8e2d54576378891c1c77c1586ab45aee17df3bd4
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-wip, gałąź claude-wip/d5-kod-en-wip

## WYZWALACZ
Rejestr D5 poz. 97. Bramka lokalna `i18n-kod-en` (tools/i18n/check-new-code-en.mjs, polecenie w tools/bramki-przed-push.map.json) uruchomiona na samym tipie wip liczy całą historię od origin/main: 2026-12-25 na d31781cc9 nie skończyła się w 100 s, a w poz. 71 taki przebieg dał 17 986 trafień. Trafia w to każdy, kto uruchomi bramki po scaleniu na wip albo na świeżej gałęzi bez własnych commitów. Prawdopodobny powód: kandydat bazy równy HEAD jest pomijany i zostaje fallback origin/main.

## GOAL
Bramka języka kodu na tipie wip kończy się w kilka sekund i nie zgłasza linii, których uruchamiający nie dodał, a na gałęzi z własnymi zmianami wykrywa to samo co dziś.

## KRYTERIA
- H1: pomiar PRZED (z limitem czasu 10 min, w tle): tip wip, świeża gałąź z wip bez commitów, wip scalony lokalnie (merge działu na wip, jeszcze niewypchnięty), gałąź działu z 1 własnym commitem, gałąź po dołączeniu wip. Dla każdego: wybrana baza, liczba commitów, czas real i user, liczba trafień.
- H2: przyczyna wskazana plik:linia i potwierdzona pomiarem, nie domysłem.
- H3: po zmianie, gdy HEAD nie ma żadnych własnych commitów względem wip, wynik jest szybki (cel do 5 s na tej maszynie) i mówi wprost, że nie ma własnych linii do sprawdzenia i względem jakiego SHA. Nie może wyglądać jak „sprawdzono i czysto”.
- H4: lokalne scalenie na wip (to robi orkiestrator) nadal sprawdza to, co dziś: `--check-merged-side` z poz. 71 nie traci żadnego wykrycia. Brak lub nieaktualny ref wip = NIE SPRAWDZONO (kod 3) z poleceniem, nigdy zielone i nigdy cała historia od main.
- H5: zachowanie CI (code-language.yml: --push z BASE_SHA, nowa gałąź z zerową bazą, PR, force-push) bez zmian: porównanie wyników przed i po na co najmniej 6 prawdziwych zakresach, w tym push na sam wip.
- H6: mutacje: polska litera w nowej linii na gałęzi działu, w commicie po dołączeniu wip, w rozwiązaniu konfliktu i po drugiej stronie scalenia: każda czerwieni jak dziś. Wyłączenie poprawki przywraca błąd z H1.
- H7: `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, actionlint (gdy zmieniony workflow), KOD-EN z `--base 8e2d54576378891c1c77c1586ab45aee17df3bd4`, `git diff --check` zielone.

## ALLOWLISTA
tools/i18n/check-new-code-en.mjs i jego test, tools/bramki-przed-push.map.json, tools/bramki-przed-push.mjs i test (tylko gdy konieczne), katalog runu. Workflow bez zmian. Progi i reguły językowe bez zmian. Nowe komentarze po angielsku.

## PLAN TESTÓW
H1, H5, H6, H7. Próby na gałęziach i klonach w katalogu tymczasowym w scratchpadzie (usuń po sobie), nigdy na gałęziach zdalnych. Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Najszybsza bramka to taka, która nic nie sprawdza. Każde przyspieszenie pokaż razem z wykryciem z H6 w tym samym stanie repo.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU 2026-12-30 (runda 1, przed Evaluatorem)
Ewaluację rundy 1 przerwał limit użycia 2026-12-25. Dział dołączył wip 8d8cccf41 bez konfliktów; zakres diffu licz względem niego. Do oceny m.in. uwaga Operatora: gałąź lokalna o nazwie wip z HEAD na tipie nadal liczy ok. 118 s. Orkiestrator scala właśnie w takim układzie, więc sprawdź, czy GOAL i H3 są tam spełnione dla polecenia bramki z tools/bramki-przed-push.map.json (ono nie podaje --own-branch). Nie zmieniaj przy tym zachowania CI (H5).
