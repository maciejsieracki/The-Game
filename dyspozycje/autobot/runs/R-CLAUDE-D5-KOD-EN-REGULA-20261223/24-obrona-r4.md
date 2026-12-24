# 24-obrona-r4 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 4/5 (obrona; zarzuty Evaluatora 23-evaluator-r4.md, ustalenia 1–4)
BAZA KODU: 8dac591e7 (gałąź claude-wip/d5-kod-en-regula), bez zmian kodu lintu i workflow

## ZMIANY/COMMIT

Zmiany tylko w runs/ tematu (allowlista). Kod lintu, test i workflow nietknięte.

- `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/22-operator-r4.md`: korekta punktów 3 i 4 sekcji ODPOWIEDZI oraz sekcji BLOKADY i NOTATKI (zdania wskazane w zarzutach 1–4).
- `k8-slownik-pomiar.mjs`: nowe pole `plCommits` (liczba commitów z co najmniej jedną linią z polskimi znakami w zakresie). Logika pomiaru bez zmian.
- `k8-proba20.mjs`: wejście jako argument (`node k8-proba20.mjs <wejscie.jsonl> [rdzenie]`), domyślnie `scan-hits.jsonl` jak wcześniej; N dla rdzenia wypisywane w nagłówku `## rdzeń N=…`.
- `k8-proba20-wynik-r3.txt` (nowy): wyjście próby 20 z R3, odtworzone bajt w bajt (patrz zarzut 1).
- `k7-przeglad-r4.txt` (nowy): przegląd ręczny 40 pozycji (próba 20 dla tipów `4a0c6d4dc` i `e2e8b0fe`).
- `24-obrona-r4.md` (ten raport).
- Commit: pełny SHA w polu `commit` wyniku. Pliki dodane po nazwie, bez `git add -A`. Nie dodano untracked artefaktów ról: `15-evaluator-r2.md`, `17-final-control-r2.md`, `21-final-control-r3.md`, `23-evaluator-r4.md`.
- Trailery commita: użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session` zgodnie z wytycznymi sesji, a nie wersji z dispatchu (`Co-Authored-By: Claude <noreply@anthropic.com>`). To samo odstępstwo co w R1–R3; do potwierdzenia przez orkiestratora.
- `gra/` nietknięte. Brak push, PR, merge i rerunów CI. Worktree tematu nie usunięto. Katalog CARGO_TARGET_DIR nie był używany.

## ODPOWIEDZI NA ZARZUTY EVALUATORA R4

1. **PRZYJMUJĘ — próba 20 dla K8.** Zarzut trafny co do treści: w raporcie 22 (ODPOWIEDZI pkt 3, BLOKADY) było błędne zdanie, że próba „nie była ponownie losowana” i że jej pozycje „zależą od liczby trafień sprzed poprawki”. Ustalenie N:
   - Wejście po poprawce: wyjście `k8-slownik-pomiar.mjs` z lintem `8dac591e7` (`new-hits2.jsonl`, 11 788 wierszy). Jest bajt w bajt identyczne z `k8-r3b/scan-hits.jsonl`, z którego powstał `k8-r3b/proba20.txt`.
   - `node k8-proba20.mjs` na tym wejściu odtwarza `k8-r3b/proba20.txt` bajt w bajt. N: `kamien` 1289, `modul` 1262, `regul` 511, `wartosc` 2012.
   - Ta sama procedura na wejściu sprzed poprawki (`k8/scan-hits.jsonl`, 12 121 wierszy) daje inne N (`kamien` 1295, `modul` 1332, `regul` 519, `wartosc` 2062) i inne pozycje. Próba sprzed poprawki różni się od próby R3.
   - Wniosek: raport 18 (ponowne losowanie po poprawce, 420 wierszy) jest poprawny. Błędne zdanie było w 22 i zostało zastąpione w 22 (ODPOWIEDZI pkt 3, BLOKADY). Tabela P/F z R3 dotyczy pozycji po poprawce. Etykiety P/F przypisano ręcznie w R3 i nie klasyfikowano ponownie. Wyjście próby zapisano w `k8-proba20-wynik-r3.txt`.
   - Skrypt `k8-proba20.mjs` teraz przyjmuje wejście jako argument i wypisuje N dla każdego rdzenia.

2. **PRZYJMUJĘ — okna `a9dc88746` i `be1bb4e2b`.** Porównanie wykonano w tej rundzie:
   - Lista 20 kod-commitów dla obu tipów (ta sama definicja co w `k7-okno20-proba.mjs`) jest identyczna (`cmp` bez różnic).
   - `w-a9dc88746.jsonl` i `w-be1bb4e2b.jsonl`: 159 wierszy każdy, `cmp` bez różnic (sha, plik, linia, rodzaj, fragment).
   - Dwa commity różnią się między tipami (`git rev-list be1bb4e2b..a9dc88746`): `a9dc8874655b7e49cf0d8765c34acefae42d66c3` i `855d6436d3de8a8e301d442a7c19c48cc14be062`. Oba zmieniają wyłącznie `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`, więc są poza zakresem lintu.
   - Zdanie „Zestawu commitów a9dc88746 z tym oknem nie porównywano” zastąpiono tym porównaniem. Przegląd próby 20 z raportu 18 dotyczy oknie `a9dc88746` = `be1bb4e2b`. Wynik K7 bez zmian.

3. **PRZYJMUJĘ — tip `4a0c6d4dc` i tip zdalny.** Oba braki uzupełniono:
   - `4a0c6d4dc` (114 trafień, 8 commitów, 3 236 linii): przegląd próby 20 wykonany w tej rundzie. Pozycje z `k7-okno20-proba.mjs` (`floor((k+0.5)·114/20)`). Wynik: 20 z 20 P, FA 0 % (komentarze po polsku lub literały, np. `.github/workflows/actionlint.yml:4`, `src-tauri/frontend-v2/tools/i18n-parity.test.mjs:145`). Klasyfikacja w `k7-przeglad-r4.txt`. Przy 20 próbkach z 114 przedział niepewności jest szeroki. Pełna recenzja 114 trafień nie była wykonana i jest to zaznaczone w 22 (BLOKADY).
   - `e2e8b0fe` (aktualny remote, 136 trafień, 9 commitów, 3 212 linii): pomiar wykonany, przegląd próby 20 w `k7-przeglad-r4.txt`: 20 z 20 P, FA 0 %. Zapisano, że tip przesunął się po pomiarze.
   - Zgodność z ustaleniem 3 Evaluatora: 4a0c = 114 / 8 / 3 236 i e2e8b0fe = 136 / 9 / 3 212 odtworzone w tej rundzie (`w-4a0c6d4dc.jsonl`, `w-e2e8b0fe.jsonl`).

4. **PRZYJMUJĘ — liczby K8, odtwarzalność.** Zarzut trafny co do opisu, nietrafny co do faktu, że liczb nie da się odtworzyć:
   - Klon pełnohistoryczny istnieje w `<scratchpad>/k7-full` (nie jest płytki, `git rev-parse --is-shallow-repository` → false; `git rev-list --count b8c8bdfc7` → 9 552). Polecenie z 22 (ODPOWIEDZI pkt 3) jest kompletne i wskazuje ten klon.
   - Ponowny pomiar w tej rundzie (`k8-slownik-pomiar.mjs`, klon `k7-full`, pin `b8c8bdfc7`, wyjście poza repo):
     - lint po poprawce (`8dac591e7`): commity 1 522; linie w zakresie 827 963 (`addedInScope` 821 633); przeniesione 6 175; `web:` 155; linie z polskimi znakami 23 350; commity z takimi liniami 729; linie z trafieniem rdzenia 11 788; commity z trafieniem 975; bez polskich znaków 11 058.
     - lint sprzed R3 (`1394aa6be`): commity 1 522; linie w zakresie 852 858; przeniesione 6 175; `web:` 155; linie z polskimi znakami 23 436; commity z takimi liniami 737; linie z trafieniem rdzenia 12 121; commity z trafieniem 985; bez polskich znaków 11 388.
     - Wyjście po poprawce jest bajt w bajt identyczne z wejściem R3 (`k8-r3b/scan-hits.jsonl`), a wyjście sprzed poprawki z `k8/scan-hits.jsonl`.
   - Korekta w 22: liczby commitów z polskimi znakami wynosiły błędnie 730 (po poprawce) i 733 (sprzed R3). Zmierzone wartości to **729** i **737**. Tabela w 22 została zastąpiona.
   - Liczba 827 963 odnosi się tylko do wersji po poprawce (sprzed R3: 852 858). Różnica 24 895 to linie w `*_vectors/`.
   - 23 440 z raportu 18 odtworzone: suma `hits` w `<scratchpad>/k7-r3-rows.jsonl` (1 478 wierszy commitów) = 23 440.
   - Nie odtworzono w tej rundzie: 23 354 jako liczba trafień lintu po poprawce (różnica 4 wobec 23 350). Nie wyjaśniono. W 22 zaznaczono to jako nierozstrzygnięte.
   - Pozostaje zależność od wejść poza repo (klon `k7-full`, pliki `scan-hits.jsonl`, `k7-r3-rows.jsonl`). Polecenie i klon są opisane w 22.

5. Pozycja 5 z FC R3 (zakres `*_vectors/`) nie była przedmiotem zarzutów R4. Pozostaje **DO DECYZJI CZŁOWIEKA** (22, pkt 5). Zakres nie został zmieniony.

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs`: 47 pass, 0 fail (lint i test bez zmian w tej rundzie).
- `node --check` na `k8-slownik-pomiar.mjs` i `k8-proba20.mjs`: OK.
- `git diff --check` na zmianach tej rundy: OK.
- Pomiar K8 (pełna historia, dwa lints): jak w ZMIANY/COMMIT i pkt 4. Wyniki są powtarzalne: ponowne uruchomienie daje identyczne wejścia (`cmp`).
- Próba 20 K8: `k8-proba20.mjs` na wejściu po poprawce odtwarza `k8-r3b/proba20.txt` bajt w bajt.
- Okna K7 (`k7-okno20-proba.mjs`, lint `8dac591e7`): `a9dc88746` i `be1bb4e2b` 159 / 7 / 3 907, `4a0c6d4dc` 114 / 8 / 3 236, `e2e8b0fe` 136 / 9 / 3 212.
- actionlint, cargo i npm: nie dotyczy (zakres rundy to skrypty JS i raporty).

## BLOKADY

- Pozycja 5 z FC R3 (zakres `*_vectors/`): decyzja właściciela.
- Zarzut 5 z R3 (literały testów z polskim tekstem, klucze danych zgodne z webem) oraz decyzje K8 (wdrożenie słownika, zestaw rdzeni, wyjątki dla `regular`/`module`, tryb error): decyzje właściciela. Niczego nie wdrożono.
- Liczba 23 354 (lint po poprawce, z raportu 18) nie odtworzona: różnica 4 wobec 23 350, nie wyjaśniona.
- Okno K7 dla `4a0c6d4dc`: przegląd obejmuje próbę 20 z 114, nie pełne okno.
- Remote wip porusza się w trakcie rundy. Każda liczba K7 podaje tip, dla którego została zmierzona.
- Odstępstwo od trailera z dispatchu (patrz ZMIANY/COMMIT).
- Brak push, PR, merge i rerunów CI (granice dispatchu).

## NOTATKI DLA EWALUATORA

1. Sprawdzić `22-operator-r4.md`, ODPOWIEDZI pkt 3 i 4 oraz BLOKADY (zdania skorygowane).
2. Sprawdzić `k8-proba20.mjs` na `k8-r3b/scan-hits.jsonl` (wejście R3) i porównać z `k8-proba20-wynik-r3.txt`.
3. Sprawdzić `k8-slownik-pomiar.mjs` na klonie `k7-full` z lintem `8dac591e7`: `plLines` 23 350, `plCommits` 729, `commits` 1522.
4. Sprawdzić `k7-przeglad-r4.txt` (40 pozycji, wszystkie P).
5. Sprawdzić wzajemne porównanie okien `a9dc88746` i `be1bb4e2b`: ta sama lista 20 SHA i te same 159 wierszy.

## RUNDY

4/5

## NASTĘPNY KROK

Evaluator R4 weryfikuje poprawki (pkt 1–4). Final Control R4 zamyka rundę. Decyzje właściciela (pozycja 5 z FC, zarzut 5 z R3, K8) są potrzebne przed integracją przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
