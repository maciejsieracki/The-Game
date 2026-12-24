# 00-dispatch — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 847785fa1e6cbad20c8649ee865178090e9454c8
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-blokada, gałąź claude-wip/d5-kod-en-blokada

## WYZWALACZ
Rejestr D5 poz. 61. Kontrola „nowy kod i komentarze po angielsku” (tools/i18n/check-new-code-en.mjs, workflow code-language.yml) działa jako ostrzeżenie, więc nikt na nią nie patrzy. Decyzja orkiestratora 2026-12-24: blokada włączona tylko dla nowych linii (diff), nie dla istniejącego kodu. BAZA = poz. 50 (ten sam workflow); integracja po niej.

## NAJPIERW — pomiar na historii
Uruchom kontrolę dla ostatnich 20 scaleń na gałęzi rust-port-wip/civ3-claude-20261220 i dla 10 gałęzi -fc różnych działów (baza jak w CI). Tabela: zakres, liczba trafień, podział na: komentarz po polsku, nazwa testu, komunikat dla ludzi, literał danych gry w teście, cytat z weba, inne. Dla każdego rodzaju zdecyduj: ma blokować czy nie, z powodem.

## GOAL
Nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad.

## KRYTERIA KOŃCA (binarne)
- B1: code-language.yml działa w trybie blokującym dla linii dodanych w pushu lub PR; istniejący kod nie jest sprawdzany; linie przyniesione scaleniem innej gałęzi nie są zaliczane autorowi scalenia (przypadek: dział dołącza wip do swojej gałęzi i odwrotnie, orkiestrator scala gałąź do wip). Test dla każdego z tych przypadków na małym repozytorium tymczasowym.
- B2: komentarze i nazwy testów blokują; literały danych gry i komunikaty po polsku mają prosty, jawny sposób dopuszczenia w tej samej linii lub w pliku listy, z powodem. Dopuszczenie bez powodu czerwieni.
- B3: komunikat błędu mówi: plik, linia, znalezione słowo, jak poprawić i jak dopuścić; po polsku.
- B4: na zakresach z NAJPIERW po zmianie: zero fałszywych blokad według tabeli; każda prawdziwa opisana liczbą. Nie poprawiaj cudzego kodu.
- B5: wykrywanie polskiego bez znaków diakrytycznych („nie ma wpisu”, „wiersz”): zmierz, ile daje trafień i pomyłek na tych samych zakresach; włącz do blokady tylko, jeśli pomyłek jest mniej niż 1 na 20 trafień, inaczej zostaw jako ostrzeżenie i podaj liczby.
- B6: awaria kontroli (brak bazy po force-push, brak obiektu) daje osobny komunikat, że to nie wina kodu.
- B7: mapa tools/bramki-przed-push.map.json i jej test zgodne ze zmienionym krokiem; lokalne polecenie daje ten sam wynik co CI.
- B8: propozycja 3 zdań do rozesłania działom, w raporcie.
- B9: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Liczby z uruchomienia narzędzia, z podanym zakresem commitów. Klasyfikację fałszywe/prawdziwe pokaż na przykładach linii, nie samą liczbą.

## ALLOWLISTA
tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, lista dopuszczeń obok, .github/workflows/code-language.yml, tools/bramki-przed-push.map.json i jego test, raporty w runs/<ID>/. Bez zmian w kodzie działów, DZIALY.md i gra/.

## BRAMKI
node --test obu testów, actionlint, tools/cargo-locked-check.mjs, git diff --check, własna kontrola w trybie blokującym na zmianach tego tematu. Kod i komentarze po angielsku. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 — RUNDA 2 (24.12, rozstrzygnięcie techniczne po Obronie r1)

1. B7, baza lokalna: polecenie w mapie ma liczyć zakres tak jak CI dla nowej gałęzi: baza zerowa (40 zer) + te same kandydatury i fallback, zamiast `{BAZA}`. Wynik lokalny obejmuje wtedy wszystkie własne commity gałęzi. Przypadek dev2 z raportu Obrony (gałąź od main) ma dać ten sam kod wyjścia co CI; test na tymczasowym repozytorium. Jeżeli test mapy wymaga `{BAZA}`, dostosuj test z powodem. Opis rozbieżności bazy usuń albo popraw do stanu faktycznego (kolejny push w CI sprawdza tylko nowe commity, lokalnie cała gałąź).
2. B5, istniejące polskie nazwy: port ma wiele polskich nazw w kodzie i danych (np. `koszt_armii`, `ruchLeft`, klucze i18n). Nowa linia, która ich tylko używa, nie może czerwienić. Polskie słowa BEZ znaków diakrytycznych blokują wyłącznie w komentarzach i nazwach testów, i tylko jako zwykłe słowa: nie wewnątrz odwróconych apostrofów i nie jako część nazwy (snake_case, camelCase, kebab-case, ścieżka, wywołanie `nazwa(`, `obiekt.pole`). W kodzie, literałach i komunikatach są ostrzeżeniem, bez wpływu na kod wyjścia. Słowa ZE znakami diakrytycznymi blokują jak dotąd, z tym samym wyjątkiem w komentarzach dla cytatu w odwróconych apostrofach (nazwa z danych gry, np. `Włócznik`).
3. Powtórz pomiar z NAJPIERW oraz próbki 1266 pojedynczych pushów: ile trafień blokuje, ile ostrzega, w podziale na rodzaje; próbka co najmniej 60 blokujących trafień bez diakrytyków z oceną ręczną i przykładami linii. Próg z B5 (mniej niż 1 pomyłka na 20) dotyczy zbioru blokującego.
4. W raporcie r2 sprostuj zdanie „160/160 polskie, 0 pomyłek” z r1 i zaktualizuj propozycję 3 zdań dla działów (B8).
