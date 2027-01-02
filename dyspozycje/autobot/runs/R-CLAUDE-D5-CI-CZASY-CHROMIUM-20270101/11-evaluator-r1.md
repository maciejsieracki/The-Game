STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (poz. 232)
GOAL: Zmierzyc czas krokow Chromium w workflow frontend-v2 i zaproponowac podzial bez utraty testow. Tylko raport, bez zmiany workflow.
ZMIANY/COMMIT: Ocenany commit d9398d0d5d6cbf599365408679e3728684488f73 (claude-wip/d5-czch). Diff wzgledem bazy f94577c20f (bez dispatchu 41b786a70e): 3 pliki w katalogu runu (10-operator-r1.md, 20-dane-przebiegi-frontend-v2.tsv, 21-dane-kroki-chromium.tsv), 2378 dopisanych linii. Poza katalogiem runu: 0 plikow, 0 w gra/. git diff --check f94577c20f..HEAD czysty. Allowlista zachowana. Ten raport zapisany w katalogu runu w worktree tematu, nie commitowany.
TESTY:
- Liczby przebiegow: 482 wiersze w 20-*.tsv, 0 zduplikowanych run_id. Wyniki: 388 success, 81 failure, 13 cancelled (zgodne z raportem operatora). Zakres 2026-12-20T15:17Z .. 2027-01-01T22:53Z.
- Struktura 21-*.tsv: 1818 wierszy, 479 przebiegow, 7 nazw krokow Chromium. Kolumna chromium_s_sukces w arkuszu 20 = suma czasow krokow o wyniku success bez instalacji Playwright; zgodne dla wszystkich 479 przebiegow (0 rozbieznosci).
- Mediany ponownie policzone z 60 najnowszych zielonych przebiegow (53212311461 .. 52966225032): Playwright 22 s (max 213); tile-yield 2 (4); gpu3d 30 (31); mapa 6 (8); newgame 81 (102); repin ui2c/ui3b/ui3c/ui3d 297,5 (325); repin ui2a/ui2e/ui2g/ui3a/ui3e 83 (89, n=6); suma krokow Chromium bez instalacji mediana 405, max 458. Zgodne z raportem operatora.
- Czas joba: gh api (REST GET, bez rerunow) dla 60 zielonych przebiegow: mediana 840,5 s, max 1138 s (start do completed_at, wlacznie z krokami post). Operator podaje 838 / 1133 (start do konca ostatniego kroku). Roznica wynika z definicji konca pomiaru, nie z bledu danych. Przebieg 53212311461: 951 s (zgodnie z raportem).
- K2 (lista krokow): workflow w f94577c20f ma 28 nazwanych krokow (grep '- name:'); propozycja P1 (joby A, B, C) pokrywa wszystkie 28; powtorzone sa tylko kroki probe/kontroli (Start the read log, Check the web pins, Check the reads, Test logs) i setup, co raport wskazuje jako celowe. Zgodne.
- Bramka jezyka: tools/i18n/check-new-code-en.mjs --base f94577c20f --head HEAD: 0 trafien, 0 linii w zakresie. Zgodne.
- Cargo nie uruchamiano (tematy tylko raportowe), brak katalogu .target do usuniecia. Worktree ewaluatora usuniety.
BLOKADY: brak blokad tematu. Ewaluator nie pushowal, nie mergowal, nie tworzyl PR, nie uruchamial natywnej aplikacji Tauri, nie zmienial gra/ ani kodu.
RUNDY: 1/10
NASTEPNY KROK: Orkiestrator decyduje o poprawkach ze znalezisk 1-4 (dokladnosc raportu; brak pomiaru CPU user). Po poprawce Operator i Evaluator r2 z tym samym ID. Wdrozenie propozycji P1/P2 wymaga osobnego tematu i zgody wlasciciela.
DEPLOY/PUSH: NIE WYKONANO

## Znaleziska

1. Opis okna przebiegow (10-operator-r1.md, sekcja "Zrodlo danych"): raport podaje, ze okno zawiera przebiegi "w tym push i pull_request". Dane 20-*.tsv maja w kolumnie event wylacznie wartosc "push" (482 z 482). Oczekiwana poprawka: zmienic na "wylacznie push (482 z 482; w oknie nie ma przebiegow pull_request)" albo podac, skad wynika zalozenie o pull_request.

2. Opis statystyk (10-operator-r1.md, sekcja "Pomiar PRZED"): raport pisze "60 ostatnich przebiegow ze wszystkimi krokami zakonczonymi success", a liczby pochodza z 60 ostatnich przebiegow o wyniku success (zgodnie z sekcja "Uwaga" i nazwa "zielonych"). Nie wszystkie 60 ma kazdy krok (n: Harness tile-yield 51, Playwright 59, repin ui2a/ui2e/ui2g/ui3a/ui3e 6). Oczekiwana poprawka: ujednolicic opis w calym raporcie do "60 ostatnich zielonych przebiegow" i przy tabeli dopisac n dla krokow, ktorych nie ma we wszystkich 60.

3. Zdanie "ok. 74 % tego to dwa kroki repin" (10-operator-r1.md, sekcja "Pomiar PRZED", akapit o sumie krokow Chromium): 297,5 s / 405 s = 73 % to sam pierwszy krok repin (ui2c, ui3b, ui3c, ui3d). Mediana sumy obu krokow repin per przebieg wynosi 296,5 s (drugi krok ma dane tylko z 6 przebiegow), czyli ok. 73 % sumy Chromium. Oczekiwana poprawka: napisac "ok. 73 % to pierwszy krok repin (ui2c/ui3b/ui3c/ui3d)" lub podac oba kroki osobno.

4. Brak czasu CPU (user) wymaganego dispatchem. Dispatch (sekcja "Pomiar" i wymog z 00-dispatch.md) nakazuje "podawac tez czas CPU (user)". Raport stwierdza, ze REST API tego nie zwraca i bez rerunow nie da sie zmierzyc. Zgadzam sie, ze GET bez rerunow nie daje CPU user (zweryfikowalem: gh api zwraca tylko started_at/completed_at). Wada: wymog nie zostal spelniony, a raport nie oznacza go wprost jako niespelnionego kryterium (jest tylko w BLOKADACH). Oczekiwana poprawka: w polu BLOKADY jawnie napisac "wymog CPU user z dispatchu: NIESPELNIONY, powod: ..." oraz w NASTEPNYM KROKU zaproponowac, jak go dostarczyc (np. osobny pomiar lokalny na tym samym runnerze w osobnym temacie), bez dokonywania rerunow w tym temacie.

5. Drobna niescislosc sumy wariantu P1 (10-operator-r1.md, sekcja "Pomiar PRZED", tabela): wiersz "Chromium gra" podaje 117 s, a suma median krokow 20, 21, 23, 24 to 2 + 30 + 6 + 81 = 119 s. Mediany nie sumuja sie addytywnie, wiec to nie blad danych, ale raport powinien to zaznaczyc (np. "mediana sumy per przebieg" albo podac 119 s). Szacunki A/B/C w propozycji liczone z median skladowych sa orientacyjne; raport to zreszta mowi w czesci "Szacunek". Nit: dopisac to zastrzezenie.

Wnioski dla decyzji orkiestratora: dane i liczby sa wiarygodne (przeliczone niezaleznie, zgodne z raportem w granicach zaokraglen i definicji konca joba). Propozycja P1 pokrywa wszystkie 28 krokow. Zgloszone znaleziska 1-3 i 5 to poprawki tekstu/opisu; 4 dotyczy niespelnionego wymogu z dispatchu i wymaga jawnego zapisu.
