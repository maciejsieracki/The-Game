STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (poz. 232)
GOAL: Zmierzyć czas kroków Chromium w workflow frontend-v2 i zaproponować podział bez utraty testów. Tylko raport, bez zmiany workflow. Ta runda: odpowiedź Obrony na ustalenia 1–6 Evaluatora r2 (15-evaluator-r2.md).
ZMIANY/COMMIT: Allowlista: katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101/`. Zmienione: 14-operator-r2.md (poprawiony raport), 21-dane-kroki-chromium.tsv (nagłówek kolumn). Nowe: 16-obrona-r2.md (ten plik), 23-kroki-wszystkie-60.tsv, 24-statystyki-60.tsv, 30-pomiar-kroki-60.sh, 31-pokrycie-podzialu.sh, 31-pokrycie-wynik.txt. Nie zmieniono gra/, workflow, skryptów tools/ ani żadnego pliku poza katalogiem runu. Commit w worktree claude-wip/d5-czch (SHA w polu commit odpowiedzi). Nie pushowano, nie tworzono PR, nie uruchamiano rerunów.
TESTY:
- Ustalenie 1 (odtwarzalność „Reszta”): `bash 30-pomiar-kroki-60.sh <katalog_runu>` (gh api GET, 60 przebiegów, ~30 s) generuje 23-kroki-wszystkie-60.tsv (1778 wierszy kroków) i 24-statystyki-60.tsv. Wiersz 5 w 24-statystyki-60.tsv: „reszta (suma per przebieg)  374.0  499  294  60”. Wiersz 8: gra 117.0 / 140; wiersz 9: repin 296.5 / 325; wiersz 13: span joba 837.5 / 1134.
- Ustalenie 1, zgodność z danymi rundy 1: 21-dane-kroki-chromium.tsv dla 60 przebiegów (355 kluczy run×nazwa) porównane z 23-kroki-wszystkie-60.tsv: 0 różnic w czasach kroków Chromium i Playwright. Gra z obu źródeł: 117 / 140.
- Ustalenie 1, wariant Evaluatora (370/494): nie odtworzony dokładnie. Sprawdzone warianty na tych samych danych: bez „Upload the PNG evidence” 372,5 / 497; z ramką (Set up job, Post, Complete) 375 / 501. Definicja w 14-operator-r2.md jest jawna, a wynik 374 / 499 odtwarzalny poleceniem.
- Ustalenie 2: `bash 31-pokrycie-podzialu.sh` (gh api GET na jobs 53212311461), wynik w 31-pokrycie-wynik.txt: „nazwanych krokow 28”, „BRAKUJACE []”, „NADMIAROWE []”, „WYNIK: pokrycie 28/28”, exit 0.
- Ustalenie 3: `node tools/i18n/check-new-code-en.mjs --base f94577c20f --head 9fd28ea9299e156126ceff71c9ab38ab26c56319` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 4; merges not linted 0; merged-in not counted 0; moved 0; web-citations 0; quoted 0; allowed 0; mode=error`, exit 0. Uruchomione w tej rundzie. Zakres zmian rundy 2 to pliki w katalogu runu (md, tsv, sh, txt), bez kodu i komentarzy w kodzie.
- git diff --check na katalogu runu: wynik po commicie w sekcji BLOKADY/TESTY raportu 14 (zob. komenda w commicie; przy czystym wyniku brak wierszy).
- Arytmetyka P1/P2 (ustalenie 5): patrz odpowiedzi poniżej i 14-operator-r2.md, sekcja „Szacunek czasu ściennego”.
BLOKADY:
- DECISION_REQUIRED: ustalenie 4 (CPU user). Szczegóły w 14-operator-r2.md, sekcja BLOKADY. Agent nie rozstrzyga sam, czy pomiar CPU robić w osobnym temacie, czy zrezygnować z tego kryterium.
- Brak; poza tym zmiany workflow i skryptów kontroli są poza zakresem tematu (ryzyka 1–4 w raporcie 14).
RUNDY: 2/10 (runda 2: Obrona; następnie Evaluator r3 po decyzji w sprawie CPU)
NASTĘPNY KROK: Właściciel decyduje o CPU user (opcja a: osobny temat pomiaru, albo b: rezygnacja z kryterium). Po decyzji Evaluator, Final Control, integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na ustalenia Evaluatora r2

1. PRZYJMUJĘ — wartość „Reszta testów frontendu” 374 / 499 nie była odtwarzalna z danych w commicie. Poprawka: dodane `30-pomiar-kroki-60.sh` (polecenie), `23-kroki-wszystkie-60.tsv` (czasy 1778 kroków z 60 przebiegów), `24-statystyki-60.tsv` (wiersz 5: reszta 374.0 / 499 / 294, n=60). Definicja klas dopisana w nagłówku skryptu i w sekcji „Konwencja sum i klasy kroków” w 14-operator-r2.md (linie z „Klasy (definicja w nagłówku …)”). Dowód: wynik polecenia wyżej; zgodność Chromium z danymi rundy 1: 0 różnic na 355 kluczach. Wariant 370/494 Evaluatora nie został odtworzony — wpisane w raporcie 14 jako niezidentyfikowany wariant, z wynikami sprawdzonych wariantów (372,5/497; 375/501).

2. PRZYJMUJĘ — pokrycie 28/28 opierało się na ręcznym mapowaniu. Poprawka: `31-pokrycie-podzialu.sh` porównuje numery 4–60 nazwanych kroków z `gh api .../actions/runs/53212311461/jobs` z sumą przydziałów A∪B∪C z tabeli w 14-operator-r2.md. Wynik w `31-pokrycie-wynik.txt`: 28 nazwanych, brakujące [], nadmiarowe [], „WYNIK: pokrycie 28/28”. Zdanie o „wyniku polecenia grep z rundy 1, który nie jest odtwarzalny” usunięte z 14-operator-r2.md (sekcja „Propozycja podziału”).

3. PRZYJMUJĘ — bramka językowa nie była uruchomiona w rundzie 1 i w pierwszej wersji rundy 2. Uruchomiona teraz: wynik w TESTACH powyżej (0 hit, exit 0). Wpis „nie uruchamiano” usunięty z 14-operator-r2.md (sekcja TESTY).

4. DO DECYZJI CZŁOWIEKA — wymóg „podawaj też czas CPU (user)” z dispatchu nie da się spełnić w tym temacie bez rerunów, których dispatch zakazuje. Wybór między (a) osobnym tematem z pomiarem CPU z jawną zgodą na rerun lub dedykowany przebieg, a (b) rezygnacją z tego kryterium, należy do właściciela. Raport 14 ma to jako DECISION_REQUIRED w BLOKADACH i w NASTĘPNYM KROKU (nie jako ogólne odesłanie). Nie zmieniam kryterium samodzielnie.

5. PRZYJMUJĘ — szacunki wyjaśnione w 14-operator-r2.md, sekcja „Koszt” i „Szacunek czasu ściennego”:
   (a) sumy median nie są addytywne względem spanu: suma median kroków 852,5 s (43 + 22 + 117 + 296,5 + 374) vs mediana spanu 837,5 s; różnica 14,5 s wynika z tego, że mediana spanu jest medianą z 60 spanów, a nie sumą median. Zapisane w raporcie przy „+123 s”.
   (b) „+123 s” vs „2 × 65 = 130 s”: P1 dokłada 2 × 43 (setup) + 1 × 22 (Playwright; w bazie jest już jedna instalacja Playwright, więc dokładamy tylko jedną) = 108 s do sumy median kroków; 108 + 14,5 (punkt a) = 122,5 ≈ 123 s. Zapisane w raporcie przy „Koszt”.
   (c) P2 mieszał wartości jednego przebiegu z medianami. Poprawka: P2 liczony na medianach per przebieg z 24-statystyki-60.tsv: krok 14 = 85,5 s, krok 17 = 5 s (mediana; wartość 50 s z 53212311461 to odstająca wartość). Wynik: A ≈ 326,5 s, B ≈ 272,5 s, C ≈ 361,5 s, wall 361,5 s (−57 %). Dodatkowo P1 z pinami przeliczony na medianie „Fetch web pin objects” = 62 s (zamiast 74 s z jednego przebiegu): B ≈ 244 s, C ≈ 423,5 s, wall 423,5 s (−49 %), suma ≈ 1084,5 s.

6. PRZYJMUJĘ — 21-dane-kroki-chromium.tsv: dodany wiersz nagłówka `run_id  job  conclusion_przebiegu  numer_kroku  nazwa_kroku  conclusion_kroku  start_utc  end_utc` jako linia 1. Dowód: `head -2` pokazuje nagłówek i pierwszy wiersz danych; `awk -F'\t' '{print NF}'` daje 8 kolumn w każdym z 1820 wierszy.

## Co zostało sprawdzone poza ustaleniami
- Zakres diffu rundy 2: wyłącznie katalog runu; brak zmian kodu, workflow i gra/.
- Odczyty: tylko `gh api` GET (jobs, runs). Brak rerunów, brak pushu, brak PR.
- Cargo, npm i Tauri nie były uruchamiane (zmiany nie dotyczą kodu); brak katalogu `.target` do usunięcia.
