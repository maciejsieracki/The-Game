# 00-dispatch — R-CLAUDE-D5-KOD-EN-REGULA-20261223

TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 2257fd2940f50cf5e435200d6b585de2d02ab6ac
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-regula, gałąź claude-wip/d5-kod-en-regula

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 11 (Q77); zwolnione miejsce po poz. 3. Poz. 5–6 czekają na integrację poz. 3, poz. 10 na wynik poz. 9.

## STAN PRZED
Zasada E1 właściciela (2026-12-21, plan w runs/R-CLAUDE-I18N-ROZPOZNANIE-20261221/raport-10-operator-r1.md, PLAN-I18N zasady 1, 2 i 6): nowy kod po angielsku, stare moduły etapami, teksty gracza przez Fluent. Nie ma lintu, który tego pilnuje. Plan mówi: lint na dodanych liniach diffu, początkowo ostrzeżenie, twardy błąd dopiero w części B.

## GOAL
Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.

## KRYTERIA KOŃCA — binarne
K1. tools/i18n/check-new-code-en.mjs (node, bez zależności): porównuje dodane linie między bazą a HEAD (argument lub zmienna), zgłasza plik:linia i fragment dla polskich znaków diakrytycznych w kodzie, komentarzach i literałach. Nazwy i komunikaty skryptu po angielsku.
K2. Zakres: *.rs, *.ts, *.tsx, *.mjs, *.js, *.sh, *.yml w rust-port/, src-tauri/, tools/, .github/. Wyłączenia jawne w jednym miejscu z powodem: locales/, gra/, dyspozycje/, docs/, wektory i fixtures, pliki danych, pinowane kopie weba (pin-manifest), wiersze z komentarzem „web:” cytujące nazwę z weba, wyjątek w linii z podanym powodem.
K3. Tryby: warn (domyślny, kod 0, adnotacje ::warning) i error (kod 1). Zła baza lub brak obiektu git → czytelny błąd i kod ≠ 0, nigdy cichy sukces.
K4. Płytki klon, nowa gałąź (baza same zera), merge, zmiana nazwy pliku i linie tylko przeniesione: zachowanie zdefiniowane i przetestowane.
K5. Test tools/i18n/check-new-code-en.test.mjs (node --test, tymczasowe repo w mkdtemp): trafienie, każde wyłączenie, oba tryby, przypadki z K4. Co najmniej 3 mutacje skryptu czerwienią test.
K6. CI: nowy plik .github/workflows/code-language.yml — push i pull_request, tryb warn, uprawnienia contents: read, własna grupa concurrency, limit do 5 min, uruchamia też test z K5. Istniejących workflow nie zmieniać. actionlint bez błędów.
K7. Pomiar na prawdziwej historii: wynik lintu dla ostatnich 20 commitów wip zmieniających kod (liczba trafień, 5 przykładów, odsetek fałszywych alarmów po ręcznym przejrzeniu próby 20 trafień).
K8. Włączenie trybu error i słownik polskich rdzeni (identyfikatory bez ogonków) to decyzja — opisać jako kandydatów z liczbami z K7, nie wdrażać.

## ALLOWLISTA
tools/i18n/** (nowe pliki), .github/workflows/code-language.yml (nowy), katalog runs/ tematu.

## BRAMKI
Test z K5, actionlint, git diff --check, zakres = allowlista. Cargo i npm: nie dotyczy.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zero trafień na prawdziwej historii oznacza podejrzenie błędu lintu, nie czysty kod: sprawdź ręcznie co najmniej jeden commit. Zakaz rozszerzania wyłączeń tylko po to, żeby zmniejszyć liczbę trafień.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK 2026-12-23 13:35 UTC — RUNDA 6, jawny wyjątek od limitu 5 rund

Decyzja: orkiestrator (session_01Eq7NKGj1PasjUCd7VCtYbZ), 2026-12-23 13:34 UTC, wariant B. Uzasadnienie orkiestratora: Final Control r5 uznał kod za spełniający K1–K8, a czerwone CI wyszło dopiero po FC. To samo ID, licznik bez resetu: runda 6, ostatnia. Kolejna wymaga nowej decyzji.

Fakt: przebieg code-language 51341238541 na 1814556a0 CZERWONY w kroku „Lint added lines (warn mode)”: `Cannot create a string longer than 0x1fffffe8 characters`, exit 1. BASE_SHA = same zera (pierwszy push nowej gałęzi), więc użyto fallbacku origin/main, a diff od main do gałęzi wip przekracza ok. 512 MiB.

Zakres rundy 6 (tylko to):
- R6-1: diff ograniczony w samym git do lintowanych katalogów i rozszerzeń (pathspec) i czytany strumieniowo, bez składania całości w jeden string. Wykrywanie linii przeniesionych i zmian nazw ma działać jak dotąd (dotychczasowe testy zielone).
- R6-2: baza dla nowej gałęzi (BASE_SHA z samych zer): zamiast zawsze origin/main wybrać gałąź integracyjną, od której nowa gałąź odeszła najpóźniej. Kandydaci jawnie w workflow (co najmniej domyślna gałąź i rust-port-wip/civ3-*), wybór po merge-base z najmniejszą liczbą commitów do HEAD. Własna gałąź nie może być kandydatem. Brak kandydatów → domyślna gałąź.
- R6-3: błąd rozmiaru, bufora lub samego git → LintError i kod 2 z czytelnym komunikatem, nigdy surowy stack trace.
- R6-4: jedno zdanie w sekcji K8 raportu: różnica 725 linii = 246 (04e786472) + 479 (52d419e57), oba to zmiany nazw. Bez ponownych pomiarów historii.

Dowód: odtworzyć błąd CI na starym skrypcie tym samym wywołaniem (zerowa baza, fallback origin/main, HEAD 1814556a0; potrzebny pełny klon, płytki /home/user/The-Game nie wystarczy), potem na nowym: kod 0, czas i pamięć. Drugi raz z wyborem bazy R6-2: podać wybraną bazę i liczbę trafień. Testy dla R6-1, R6-2 i R6-3 z mutacjami.
Poza zakresem: słownik rdzeni, tryb error, zmiany wyłączeń.

## DOPISEK 2026-12-23 14:43 UTC — zamknięcie po rundzie 6

Decyzja orkiestratora (session_01Eq7NKGj1PasjUCd7VCtYbZ): wariant A, kod przyjęty, bez rundy 7. Korekta orkiestratora: zdanie R6-4 usunięte jako nieodtwarzalne, FAIL FC r6 dotyczył tylko raportu. Zdanie pochodziło ze zlecenia działu (zakres rundy 6, R6-4), nie z pomiaru Operatora. CI na gałęzi: 51358716368 zielone.
