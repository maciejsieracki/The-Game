# 22-operator-r4 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 4/5 (poprawka po ustaleniach Final Control z 21-final-control-r3.md)
BAZA KODU: af1bd4fb1 (gałąź claude-wip/d5-kod-en-regula), przed tą rundą

## ZMIANY/COMMIT

- `tools/i18n/check-new-code-en.mjs:72`, wpis `fixtures-and-vectors`, pole `reason`: zmieniono tekst na `test vector and fixture directories, including their helper and generator scripts, excluded per K2`. Wzorzec (`/(^|\/)[\w-]*(fixtures|vectors)\//`) bez zmian. Żadna inna linia kodu nie została zmieniona.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/22-operator-r4.md` (ten raport).
- Commit: pełny SHA w polu `commit` wyniku. Pliki dodane po nazwie, bez `git add -A`. Niedodane untracked artefakty poprzednich ról: `15-evaluator-r2.md`, `17-final-control-r2.md`, `21-final-control-r3.md`.
- Trailery commita: użyto wersji z wytycznych systemowych (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session`), a nie wersji z dispatchu (`Co-Authored-By: Claude <noreply@anthropic.com>`). To samo odstępstwo co w R1–R3; do potwierdzenia przez orkiestratora.
- `gra/` nietknięte. Brak push, PR, merge i rerunów CI. Nie uruchamiano cargo ani npm (zmiana dotyczy wyłącznie skryptu JS i raportu).

## ODPOWIEDZI NA USTALENIA FINAL CONTROL R3

1. **Reason wpisu `fixtures-and-vectors`: NAPRAWIONO.** Nowy tekst nie twierdzi, że to dane. Mówi, że wyłączone są katalogi wektorów i fixtures razem z ich skryptami pomocniczymi i generatorami, zgodnie z K2. Wzorzec bez zmian. `node --test tools/i18n/check-new-code-en.test.mjs`: 47 pass, 0 fail po zmianie.

2. **Opis dowodu dla starego skryptu: POPRAWIONO.** Poprzedni opis (`not ok 13`, `not ok 14`, `not ok 20`) był błędny. Odtworzenie:
   - `git show 1394aa6be:tools/i18n/check-new-code-en.mjs` zapisano w `<scratchpad>/r4-old-script/check-new-code-en.mjs`, obok aktualnego pliku testowego.
   - `node --test check-new-code-en.test.mjs` daje: `not ok 1 - check-new-code-en.test.mjs`, `# pass 0`, `# fail 1`.
   - Przyczyna: `SyntaxError: The requested module './check-new-code-en.mjs' does not provide an export named 'unquoteGitPath'`. Stary plik nie eksportuje `unquoteGitPath`, więc cały plik testowy nie ładuje się i żaden pojedynczy test nie jest wykonany.
   - Wniosek „stary skrypt czerwieni testy” pozostaje prawdziwy. Numery `not ok 13/14/20` z `20-obrona-r3.md` (linie 29, 37, 61) są wycofane.

3. **Liczby K8 (23 436 / 23 350 po poprawce; 1 522 commity): zmierzone ponownie w tej rundzie; korekta opisu (obrona R4).** Zarzut Evaluatora R4 twierdzi, że liczb nie da się odtworzyć w tym środowisku. Ta część zarzutu jest nietrafiona: pełnohistoryczny klon istnieje w `<scratchpad>/k7-full` (nie jest płytki: `git rev-parse --is-shallow-repository` → false; pin `b8c8bdfc7` ma tam 9 552 commity osiągalne). Klon nie jest częścią repo, więc polecenie musi go wskazać.
   - Polecenie: `REPO=<klon pełnohistoryczny> TIP=b8c8bdfc7 LINT=<lint> node runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/k8-slownik-pomiar.mjs <out.jsonl>`. Lint po poprawce: `git show 8dac591e7:tools/i18n/check-new-code-en.mjs`. Lint sprzed R3: `git show 1394aa6be:tools/i18n/check-new-code-en.mjs`. Klon `/home/user/The-Game` jest płytki i nie nadaje się do tego pomiaru.
   - Wynik (skrypt `k8-slownik-pomiar.mjs` z polem `plCommits`, uruchomiony w tej rundzie; wyjścia poza repo):

   | Lint | Linie z polskimi znakami w zakresie | Commity z takimi liniami | Linie z trafieniem rdzenia (unikalne) | Commity z trafieniem rdzenia | Bez polskich znaków |
   |---|---|---|---|---|---|
   | sprzed R3 (`1394aa6be`) | 23 436 | 737 | 12 121 | 985 | 11 388 |
   | po poprawce (`8dac591e7`) | 23 350 | 729 | 11 788 | 975 | 11 058 |

   - Wspólne dla obu lintów: 1 522 commity, 6 175 linii przeniesionych, 155 linii `web:`. Dodane linie w zakresie: 852 858 sprzed R3, 827 963 po poprawce (różnica 24 895 to linie w `*_vectors/`). Poprzednio podawana wartość 827 963 dotyczy tylko wersji po poprawce.
   - **Korekta:** wcześniej podane „730” commitów (ta runda) i „733” (sprzed R3) były błędne. Zmierzone wartości: **729** i **737**. Tabela powyżej zastępuje poprzednią.
   - Różnica 86 linii (23 436 → 23 350) jest arytmetycznie zgodna z usunięciem `*_vectors/`. Tej klasyfikacji linia po linii nie powtarzano w tej rundzie.
   - Liczba trafień lintu 23 354 (po poprawce, z raportu 18) różni się od 23 350 (pomiar linii) o 4. Nie wyjaśniono; nie odtworzono jej w tej rundzie.
   - Liczba 23 440 z raportu 18 odtworzona: suma `hits` w `<scratchpad>/k7-r3-rows.jsonl` (1 478 wierszy commitów) = 23 440.
   - **Próba 20 dla K8 (R3) jest na liście po poprawce, nie sprzed niej.** Dowód: `k8-proba20.mjs` uruchomiony na wyjściu `k8-slownik-pomiar.mjs` z lintu po poprawce (plik byte-identyczny z wejściem R3 `k8-r3b/scan-hits.jsonl`, 11 788 wierszy) odtwarza `k8-r3b/proba20.txt` bajt w bajt. N dla rdzeni: `wartosc` 2 012, `modul` 1 262, `regul` 511, `kamien` 1 289. Ta sama procedura na liście sprzed poprawki daje inne N (`wartosc` 2 062, `modul` 1 332, `regul` 519) i inne pozycje. Wyjście próby zapisano w `runs/.../k8-proba20-wynik-r3.txt`. Etykiety P/F przypisano ręcznie w R3 (raport 18) i nie klasyfikowano ponownie w tej rundzie.
   - Skrypt `k8-proba20.mjs` przyjmuje teraz wejście jako argument (`node k8-proba20.mjs <wejscie.jsonl> [rdzenie]`) i wypisuje N dla każdego rdzenia.

4. **K7, tipy z podaniem liczb: UZUPEŁNIONO (obrona R4).** Okna 20 ostatnich kod-commitów, `k7-okno20-tip.mjs` i `k7-okno20-proba.mjs`, lint po poprawce (`8dac591e7`), klon `/home/user/The-Game`:
   - tip `a9dc88746`: 20 commitów, 159 trafień, 7 commitów z trafieniem, 3 907 linii w zakresie.
   - tip `be1bb4e2b`: te same wyniki (20 commitów, 159 trafień, 7 commitów, 3 907 linii). **Okna `a9dc88746` i `be1bb4e2b` mają te same 20 kod-commitów** (ta sama lista SHA) i **identyczne 159 wierszy trafień** (sha, plik, linia, rodzaj, fragment). Oba okna różnią się tylko dwoma commitami spoza zakresu kodu, `a9dc88746` i `855d6436d`, które zmieniają wyłącznie `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`. Ręczny przegląd próby 20 z raportu 18 (19 P, 1 D, 0 F) dotyczy więc okna `a9dc88746` = `be1bb4e2b`.
   - tip `4a0c6d4dc` (FETCH_HEAD w chwili fetch tej rundy): 20 commitów, 114 trafień, 8 commitów z trafieniem, 3 236 linii. **Przegląd próby 20 wykonany w tej rundzie** (`runs/.../k7-przeglad-r4.txt`): 20 z 20 pozycji to polski tekst w komentarzu lub w literale (np. `.github/workflows/actionlint.yml:4`, `src-tauri/frontend-v2/tools/i18n-parity.test.mjs:145`), FA 0 %. Przy 20 próbkach z 114 przedział niepewności jest szeroki. To nie jest pełna recenzja wszystkich 114 trafień.
   - tip `e2e8b0fe` (aktualny remote w chwili tej rundy; tip przesunął się po pomiarze z punktu 4a): 20 commitów, 136 trafień, 9 commitów z trafieniem, 3 212 linii. **Przegląd próby 20** w `runs/.../k7-przeglad-r4.txt`: 20 z 20 P, FA 0 %.
   - Werdykt K7 bez zmian: kryterium spełnione dla tipu `a9dc88746` (= `be1bb4e2b`). Wartości 166 z ustaleń FC nadal nie odtworzono.

5. **Pozycja 5 (kod pomocniczy w `*_vectors/`): DO DECYZJI CZŁOWIEKA.** Nie zmieniano zakresu. Obecny wzorzec jest zgodny z K2 („wektory i fixtures”). Zawężenie do plików danych wymagałoby zmiany zakresu.

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs`: 47 pass, 0 fail (po zmianie reason).
- `node --check tools/i18n/check-new-code-en.mjs`: OK.
- `git diff --check` na zmianach tej rundy: OK.
- Test wobec starego skryptu (`1394aa6be`): `not ok 1`, pass 0, fail 1 (patrz ODPOWIEDZI pkt 2).
- Pomiary K7 i K8: jak wyżej, z podaniem tipu i klonu.
- actionlint: nie dotyczy (workflow nie zmieniany w tej rundzie).
- Cargo i npm: nie dotyczy. Nie utworzono `CARGO_TARGET_DIR`, nie było czego usuwać.

## BLOKADY

- Pozycja 5 z FC (zakres `*_vectors/`): decyzja właściciela.
- Zarzut 5 z R3 (literały testów z polskim tekstem, klucze danych zgodne z webem) oraz decyzje K8 (wdrożenie słownika, zestaw rdzeni, wyjątki dla `regular`/`module`, tryb error): decyzje właściciela. Niczego nie wdrożono.
- Okno K7 dla `4a0c6d4dc` (114 trafień): przegląd próby 20 wykonany (20 z 20 P); poza próbą niezrecenzowane.
- Próba 20 dla K8 (R3) została wylosowana na wejściu po poprawce (N jak w tabeli 18: `wartosc` 2 012, `modul` 1 262, `regul` 511, `kamien` 1 289); w R4 nie była losowana ponownie i jej pozycje się nie zmieniły. Poprawka R5: wejście jest odtwarzalne z `k8-slownik-pomiar.mjs` (patrz `26-operator-r5.md`). Decyzja o słowniku nadal należy do właściciela.
- Remote wip porusza się w trakcie rundy. Każda liczba K7 podaje tip, dla którego została zmierzona.
- Odstępstwo od trailera z dispatchu (patrz ZMIANY/COMMIT).
- Brak push, PR, merge i rerunów CI (granice dispatchu).

## NOTATKI DLA EWALUATORA

1. Sprawdzić zmianę w `tools/i18n/check-new-code-en.mjs:72` (diff jednej linii).
2. Sprawdzić odtworzenie starego skryptu: `git show 1394aa6be:tools/i18n/check-new-code-en.mjs` w osobnym katalogu razem z aktualnym testem, `node --test`.
3. Sprawdzić pomiar K8 na klonie z pełną historią: `REPO=<klon> TIP=b8c8bdfc7 LINT=<lint> node k8-slownik-pomiar.mjs <out>`; oczekiwane `plLines` 23 350 (po poprawce) i 23 436 (sprzed R3), `plCommits` 729 i 737, `commits` 1522.
4. Sprawdzić K7 na tipie `a9dc88746` (159 / 7; identyczne okno `be1bb4e2b`) i `4a0c6d4dc` (114 / 8), `e2e8b0fe` (136 / 9).

## RUNDY

4/5

## NASTĘPNY KROK

Evaluator R4 weryfikuje poprawkę reason, odtworzenie starego skryptu i pomiary K7/K8 z tipami. Final Control R4 zamyka rundę. Decyzje właściciela (pozycja 5 z FC, zarzut 5 z R3, K8) są potrzebne przed integracją przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
