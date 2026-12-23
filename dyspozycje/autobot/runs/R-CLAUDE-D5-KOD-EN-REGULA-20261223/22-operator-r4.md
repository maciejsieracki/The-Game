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

3. **Liczby K8 (23 440 / 23 354 / 730): zastąpione wynikami z powtarzalnego pomiaru.** Liczby z raportu 18 nie są odtwarzalne dokładnie. Pomiar wykonano skryptem `runs/.../k8-slownik-pomiar.mjs`:
   - Repo: klon z pełną historią, w którym pin `b8c8bdfc7` ma 1 522 commity dotykające zakresu (`<scratchpad>/k7-full`). Klon `/home/user/The-Game` nie nadaje się: pin ma tam tylko 256 commitów bez merge, więc wynik jest niepełny.
   - Polecenie: `REPO=<klon z pinem> TIP=b8c8bdfc7 LINT=tools/i18n/check-new-code-en.mjs node runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/k8-slownik-pomiar.mjs <out.jsonl>`. Plik wyjściowy (ok. 7 MB) leży w scratchpadzie, nie w repo.

   | Lint | Linie z polskimi znakami w zakresie | Commity z takimi liniami | Linie z trafieniem rdzenia (unikalne) | Commity z trafieniem rdzenia | Bez polskich znaków |
   |---|---|---|---|---|---|
   | sprzed R3 (`1394aa6be`) | 23 436 | 733 | 12 121 | 985 | 11 388 |
   | po poprawce (`af1bd4fb1`, ta runda) | 23 350 | 730 | 11 788 | 975 | 11 058 |

   - Różnica 86 linii (23 436 → 23 350) potwierdzona, zgodnie z ustaleniem FC: wszystkie w `*_vectors/`.
   - Pozostałe wspólne wartości z pomiaru: 1 522 commity, 6 175 linii przeniesionych, 155 linii `web:`, 827 963 dodanych linii w zakresie. Zgodne z raportem 18.
   - Tabela per rdzeń z raportu 18 (np. `wartosc` 2 012 linii / 446 commitów, `modul` 1 262 / 397) jest odtwarzalna z `hits-post.jsonl`: liczby linii, bez polskich znaków i commitów zgadzają się dla wszystkich 21 rdzeni.
   - **Wycofuję** liczby 23 440 i 23 354 jako podstawę decyzji. Najbliższe odtworzone wartości to 23 436 i 23 350. Różnica 4 linie nie jest wyjaśniona. Liczba 730 zgadza się dokładnie.
   - Próba 20 z raportu 18 nie była w tej rundzie ponownie losowana. Pozycje próby zależą od liczby trafień sprzed poprawki, więc przed decyzją o słowniku trzeba ją powtórzyć na liście po poprawce.

4. **K7, tip z podaniem liczb: UZUPEŁNIONO, z jedną rozbieżnością.** Okno 20 ostatnich commitów z kodem, zmierzone `runs/.../k7-okno20-tip.mjs` w tej rundzie:
   - tip `a9dc88746` (tip wskazany przez FC): 20 commitów, **159 trafień**, 7 commitów z trafieniem, 3 907 linii w zakresie. Identyczne wyniki dla lintu sprzed R3 i po poprawce. Wartości 166 z ustaleń FC nie odtworzono. Źródła tej różnicy nie ustalono.
   - tip `4a0c6d4dc` (FETCH_HEAD w chwili fetch tej rundy, najnowszy remote): 20 commitów, **114 trafień**, 8 commitów z trafieniem, 3 236 linii w zakresie.
   - Przegląd ręczny próby 20 (19 P, 1 D, 0 F, FA 0 %) z raportu 18 i obrony dotyczy tipu `be1bb4e2b`, gdzie okno dało 159 trafień i 7 commitów. Zestawu commitów `a9dc88746` z tym oknem nie porównywano, więc wynik ręczny można przenieść tylko na liczby, nie na konkretne commity.
   - **Okno dla `4a0c6d4dc` (114 trafień) nie ma przeglądu ręcznego.** Wskaźnik FA dla tego tipu jest nieznany.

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
- Okno K7 dla `4a0c6d4dc` (114 trafień) bez przeglądu ręcznego.
- Próba 20 dla K8 wymaga powtórzenia na liście po poprawce, zanim właściciel podejmie decyzję o słowniku.
- Remote wip porusza się w trakcie rundy. Każda liczba K7 podaje tip, dla którego została zmierzona.
- Odstępstwo od trailera z dispatchu (patrz ZMIANY/COMMIT).
- Brak push, PR, merge i rerunów CI (granice dispatchu).

## NOTATKI DLA EWALUATORA

1. Sprawdzić zmianę w `tools/i18n/check-new-code-en.mjs:72` (diff jednej linii).
2. Sprawdzić odtworzenie starego skryptu: `git show 1394aa6be:tools/i18n/check-new-code-en.mjs` w osobnym katalogu razem z aktualnym testem, `node --test`.
3. Sprawdzić pomiar K8 na klonie z pełną historią: `REPO=<klon> TIP=b8c8bdfc7 LINT=<lint> node k8-slownik-pomiar.mjs <out>`; oczekiwane `plLines` 23 350 (po poprawce) i 23 436 (sprzed R3), `commits` 1522.
4. Sprawdzić K7 na tipie `a9dc88746` (159 / 7) i `4a0c6d4dc` (114 / 8).

## RUNDY

4/5

## NASTĘPNY KROK

Evaluator R4 weryfikuje poprawkę reason, odtworzenie starego skryptu i pomiary K7/K8 z tipami. Final Control R4 zamyka rundę. Decyzje właściciela (pozycja 5 z FC, zarzut 5 z R3, K8) są potrzebne przed integracją przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
