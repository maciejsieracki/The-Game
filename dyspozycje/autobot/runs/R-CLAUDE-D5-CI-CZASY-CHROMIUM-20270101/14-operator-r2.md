STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (poz. 232)
GOAL: Zmierzyć czas kroków Chromium w workflow frontend-v2 po wejściu poz. 126/127 i zaproponować podział bez utraty testów. Tylko raport, bez zmiany workflow. Runda 2: naprawa ustaleń 1–6 Evaluatora r2 (tylko korekty raportu i danych, bez zmiany metodyki pomiaru). Jedyny punkt otwarty to CPU user (ustalenie 4): wymaga decyzji właściciela.
ZMIANY/COMMIT: Allowlista: katalog runu. Pliki w rundzie 2: 14-operator-r2.md (ten raport, poprawiony), 16-obrona-r2.md (odpowiedzi na ustalenia 1–6), 21-dane-kroki-chromium.tsv (dodany wiersz nagłówka, ustalenie 6), 22-dane-joby-60-zielonych.tsv (bez zmian treści), 23-kroki-wszystkie-60.tsv (nowy: czasy WSZYSTKICH kroków 60 zielonych przebiegów, ustalenie 1), 24-statystyki-60.tsv (nowy: sumy per przebieg i mediana/maksimum per grupa i per nazwa kroku), 30-pomiar-kroki-60.sh (nowy: polecenie, które generuje 23 i 24 wyłącznie przez `gh api` GET), 31-pokrycie-podzialu.sh i 31-pokrycie-wynik.txt (nowe: sprawdzenie pokrycia 28/28 poleceniem, ustalenie 2). Plik 10-operator-r1.md pozostaje bez zmian jako zapis rundy 1. Nie zmieniono gra/, workflow ani żadnego innego pliku poza katalogiem runu. Nie pushowano, nie tworzono PR, nie uruchamiano rerunów CI, nie uruchamiano cargo ani Tauri. Commit w worktree claude-wip/d5-czch (SHA w polu commit odpowiedzi).

## Źródło danych (K1)
- Zapytania wyłącznie REST GET przez `gh api`: `actions/workflows/461483931/runs` (workflow „Frontend v2 (typecheck + harness mapy 168x120 w Chromium)”, plik `.github/workflows/frontend-v2.yml`), `actions/runs/{id}/jobs`, `actions/runs/{id}` (dwa przebiegi z punktu 5). Bez rerunów.
- Okno: 482 przebiegi od 2026-12-20T15:17Z do 2027-01-01T22:53Z (wszystkie przebiegi workflow w tym zakresie). Wszystkie 482 mają event = push; w oknie nie wystąpił żaden przebieg pull_request.
- Wyniki: 388 success, 81 failure, 13 cancelled. Czerwone i anulowane są oznaczone w `20-dane-przebiegi-frontend-v2.tsv` (kolumna wynik).
- Przebieg 51383652786 (2026-12-23T16:36:28Z, failure, event push) ma run_attempt = 2 (rerun sprzed tematu). Leży w oknie, ale jest czerwony, więc nie należy do próbki zielonych i nie wpływa na liczby.
- Przebieg 53221978386 (created 2027-01-02T00:19:15Z, status in_progress) leży poza oknem (po 2027-01-01T22:53Z). Nie jest w żadnej próbce ani w danych.
- Statystyki liczone z 60 ostatnich zielonych przebiegów (wynik success, run_id od 53212311461 wstecz do 52966225032; lista w `22-dane-joby-60-zielonych.tsv`). Czasy to czas ścienny z API (started_at, completed_at), w sekundach. Krok pominięty (skipped) ma started_at = completed_at, więc wchodzi jako 0 s.
- Odtwarzalność (ustalenie 1): `30-pomiar-kroki-60.sh <katalog_runu>` pobiera jobs dla 60 przebiegów (gh api GET), zapisuje każdy krok do `23-kroki-wszystkie-60.tsv` (run_id, job, numer, nazwa, conclusion, start, end, sekundy, klasa) i liczy `24-statystyki-60.tsv`. Wynik przebiegu: 1778 wierszy kroków, liczby w tabelach poniżej są z tego pliku.
- Nazwy kroków różnią się między przebiegami przez przypięte wersje akcji (np. `actions/checkout@v5` w starszych, `@fbc6f39…` w nowszych). Dlatego klasy liczone są po wzorcu nazwy, nie po numerze.
- Czas CPU (user) NIE został zmierzony: REST API tego nie zwraca, a bez rerunów nie ma lokalnego pomiaru w tych samych warunkach. Podaję tylko czas ścienny.

## Konwencja sum i klasy kroków (punkt 3 i ustalenie 1)
- Klasy (definicja w nagłówku `30-pomiar-kroki-60.sh`):
  - setup = „Run actions/checkout@*”, „Run actions/setup-node@*”, „Instalacja zaleznosci frontendu” (npm ci);
  - ramka = „Set up job”, „Post *”, „Complete job” (narzut runnera, nie krok testowy; mediana 2 s);
  - playwright = nazwa zawiera „Instalacja Playwright”;
  - chromium = nazwa zawiera „Chromium” (podgrupa gra: tile-yield, gpu3d, mapa 168x120, newgame; podgrupa repin: dwa kroki „Harnesy repin”);
  - reszta = wszystkie pozostałe kroki (w tym „Typecheck”, „Upload the PNG evidence”, kontrole, testy jsdom, skipped jako 0 s).
- Sumy grup liczone są per przebieg: suma kroków danej klasy w tym przebiegu; gdy krok nie wystąpił, wchodzi jako 0 s (tile-yield n=51, repin ui2a/ui2e/ui2g/ui3a/ui3e n=6, krok dodany później). Mediana i maksimum dotyczą sum per przebieg (n=60).
- Dlatego mediana sumy nie równa się sumie median: np. Chromium gra 117 s != 2 + 30 + 6 + 81 = 119 s (mediany pojedynczych kroków); Chromium łącznie 405 s != 117 + 296,5 = 413,5 s. Obie wartości są poprawne i mają różną definicję.

## Pomiar PRZED (stan dziś, workflow `frontend-v2`, jeden job „Typecheck i harness:mapa-duza”, 28 nazwanych kroków)
Mediana / maksimum z 60 ostatnich zielonych przebiegów; źródło: `24-statystyki-60.tsv`.

| Grupa | Kroki | mediana s | max s |
|---|---|---|---|
| Setup (checkout, setup-node, npm ci; suma per przebieg, n=60) | 2, 3, 4 | 43 | 61 |
| Instalacja Playwright (chromium) | 19 | 22 | 213 |
| Chromium gra (suma per przebieg; tile-yield, gpu3d, mapa 168x120, newgame) | 20, 21, 23, 24 | 117 | 140 |
| Chromium repin (suma per przebieg; dwa kroki repin) | 26, 27 | 296,5 | 325 |
| Reszta testów frontendu (bez Chromium, bez setup, ramki, Playwright; suma per przebieg, n=60) | pozostałe | 374 | 499 |
| Cały job (span: min start – max koniec kroków joba; `22-dane-joby-60-zielonych.tsv`) | | 838 (837,5) | 1134 |

Ustalenie 1 (Reszta): wartość 374/499 jest teraz odtwarzalna poleceniem `30-pomiar-kroki-60.sh` (wiersz „reszta (suma per przebieg)” w `24-statystyki-60.tsv`: mediana 374,0, maks 499, min 294, n=60). Wartość z rundy 1 (374/499) była poprawna dla tej definicji, ale nie była odtwarzalna z danych w commicie. Wartość 370/494 z niezależnej oceny Evaluatora przy innym, nieopisanym wariancie (min 291) nie jest tą definicją; sprawdzone warianty: bez kroku „Upload the PNG evidence” 372,5/497; z ramką 375/501.

Poprawka względem rundy 1: wiersz „Chromium repin” miał 298; poprawne to 296,5 (suma per przebieg, spójna z tekstem poniżej). Wiersz „Setup” miał 46/64; poprawne to 43/61 (punkt 1 rundy 1). Wiersz „Cały job” miał max 1133; poprawne to 1134 (punkt 2 rundy 1).

Kroki Chromium osobno (n; mediana s, maks s): Harness tile-yield n=51: 2 (4); Generatory gpu3d n=60: 30 (31); Harness mapy 168x120 n=60: 6 (8); Harness nowej gry (newgame) n=60: 81 (102); Harnesy repin ui2c/ui3b/ui3c/ui3d n=58: 297,5 (325); Harnesy repin ui2a/ui2e/ui2g/ui3a/ui3e n=6 (krok dodany później): 83 (89); Instalacja Playwright n=60: 22 (213, wartość odstająca).

Suma kroków Chromium (bez instalacji) na przebieg: mediana 405 s, maksimum 458 s. Około połowy czasu joba (405 z 838 s) to Chromium, a ok. 73 % tego (296,5 z 405 s) to dwa kroki repin.

Uwaga do interpretacji: w przebiegu 53212311461 (ostatni zielony w próbce) span joba wynosi 949 s (22:53:25Z–23:09:14Z). Poprzednio podane 951 s było błędne (korekta rundy 1). Mediana joba z 60 przebiegów to 837,5 s.

## Propozycja podziału (tylko raport, nie wdrożone)
Pokrycie kroków (punkt 4 i ustalenie 2): sprawdzone poleceniem `31-pokrycie-podzialu.sh` (wynik w `31-pokrycie-wynik.txt`). Polecenie pobiera listę kroków przebiegu 53212311461 z `gh api repos/maciejsieracki/The-Game/actions/runs/53212311461/jobs` (GET), bierze numery 4–60 (nazwane kroki) i porównuje je z sumą przydziałów A∪B∪C z tabeli poniżej. Wynik: nazwanych kroków 28, numery 4–31, przydzielone unikalne numery 28; brakujące []; nadmiarowe []; „WYNIK: pokrycie 28/28, bez brakow i bez nadmiarow”, exit 0. Ręczne mapowanie z rundy 1 nie jest już podstawą.

Nazwy w propozycji są skrócone, więc poniżej podano numery kroków z przebiegu.

| Nr kroku | Nazwa w workflow (skrót) | Job w propozycji P1 |
|---|---|---|
| 4 | Instalacja zaleznosci frontendu | A |
| 5 | Start the read log of the node steps | A, B, C (sonda) |
| 6 | Fetch web pin objects | A |
| 7 | Testy frontend-v2 | A |
| 8 | Testy listy pinow weba i straznika | A |
| 9 | Bramki statyczne | A |
| 10 | Selftest weryfikatora repin ui3d | A |
| 11 | Weryfikator repin render-3 | A |
| 12 | Harness i18n | A |
| 13 | Typecheck harnessu i18n | A |
| 14 | Mutacje harnessu i18n | A |
| 15 | Harness Start Rust | A |
| 16 | K-series harnesses | A |
| 17 | K-series harnesses B | A |
| 18 | K05B harnesses | A |
| 19 | Instalacja Playwright | B i C |
| 20 | Harness tile-yield | B |
| 21 | Generatory gpu3d | B |
| 22 | Typecheck | A |
| 23 | Harness mapy 168x120 | B |
| 24 | Harness nowej gry | B |
| 25 | Dowod rozbieznosci (tylko przy porazce) | B |
| 26 | Harnesy repin (ui2c, ui3b, ui3c, ui3d) | C |
| 27 | Harnesy repin (ui2a, ui2e, ui2g, ui3a, ui3e) | C |
| 28 | Upload the PNG evidence | C |
| 29 | Check the web pins named by the node steps | A, B, C (kontrola) |
| 30 | Check the reads of the node steps | A, B, C (kontrola) |
| 31 | Test logs (only on failure) | A, B, C (kontrola) |

Wynik: 28 z 28 kroków występuje w co najmniej jednym jobie (`31-pokrycie-wynik.txt`). Krok 5 (start logu odczytu) i krok 19 (Instalacja Playwright) są w B i C, bo te joby tego potrzebują. Kroki 29–31 (kontrole i logi) powtarzają się we wszystkich jobach, celowo. Kroki 1–3 (Set up job, checkout, setup-node) i 61–63 (Post, Complete job) są w każdym jobie jako narzut. Nic nie zostaje usunięte.

Proponowany podział na 3 joby działające równolegle (P1):
- Job A `frontend-v2` (bez Chromium): kroki 4–18, 22, 29–31.
- Job B `frontend-v2-chromium-gra`: setup, kroki 5, 19–21, 23–25, 29–31.
- Job C `frontend-v2-chromium-repin`: setup, kroki 5, 19, 26–28, 29–31.

Szacunek czasu ściennego (mediany z pomiaru PRZED; setup 43 s, Playwright 22 s; sumy median kroków, nie pomiar całego przebiegu):
- P1 bez ponownego pobierania pinów w B i C: A ≈ 43 + 374 = 417 s; B ≈ 43 + 22 + 117 = 182 s; C ≈ 43 + 22 + 296,5 = 361,5 s. Wall = max = 417 s (−50 % względem 837,5 s). Suma minut płatnych ≈ 960,5 s. Względem spanu 837,5 s różnica = +123 s (ok. +15 %).
- P1 z ponownym pobieraniem pinów w B i C (mediana kroku „Fetch web pin objects” = 62 s, n=60; zamiast 74 s z jednego przebiegu): B ≈ 244 s, C ≈ 423,5 s. Wall = 423,5 s (−49 %). Suma ≈ 1084,5 s (+247 s względem 837,5 s, ok. +29 %).
- Wariant P2 (przenieść krok 14 „Mutacje harnessu i18n” i krok 17 „K-series harnesses B” z A do B; mediany per przebieg z `24-statystyki-60.tsv`: 85,5 s i 5 s): A ≈ 417 − 90,5 = 326,5 s, B ≈ 182 + 90,5 = 272,5 s, C ≈ 361,5 s. Wall = 361,5 s (−57 %), suma bez zmiany (960,5 s). Uwaga: w rundzie 1 P2 używał wartości jednego przebiegu (84 s i 50 s z 53212311461); 50 s to wartość odstająca (mediana kroku 17 to 5 s), dlatego wall P2 zależy tylko od kroku 14 i od C, nie od kroku 17.

Koszt: każdy dodatkowy job dokłada setup (ok. 43 s) i instalację Playwright (ok. 22 s); to ok. 65 s płatnych minut na job. Przy dwóch dodatkowych jobach P1 dokłada 2 × 43 (setup) + 1 × 22 (Playwright, bo w bazie Playwright jest już raz) = 108 s do sumy median kroków (852,5 s). Pozostałe 14,5 s to różnica między sumą median kroków (852,5 s) a spanem joba (837,5 s): mediany nie są addytywne, więc „+123 s” = 108 + 14,5 (nie 2 × 65 = 130, bo jedna instalacja Playwright już jest w bazie).

## Ryzyka, które propozycja musi rozstrzygnąć przed wdrożeniem (nie zweryfikowane w tym temacie)
1. Sondy i kontrole są lokalne dla joba: „Start the read log”, „Check the web pins named by the node steps” (`tools/check-web-pins-ci.mjs --job frontend-v2`) i „Check the reads of the node steps against paths” (`tools/check-frontend-ci-paths.mjs`). Każdy nowy job potrzebuje własnych kroków probe i kontroli, a kontrola „probe bez procesu node = exit 2” musi działać w jobie bez kroków jsdom. Wymaga to zmiany w workflow i w skryptach kontroli (poza tym tematem).
2. Nazwa joba `frontend-v2` jest kluczem w `.github/scripts/web-pins.tsv` (przez `--job`). Nowe nazwy jobów wymagają wpisów w tej liście, czyli osobnej zmiany.
3. Równoległość: czas ścienny 417–424 s zakłada, że runner dla trzech jobów startuje naraz. Przy limicie współbieżności na koncie wynik będzie gorszy. Wymaga sprawdzenia w ustawieniach Actions.
4. Kolejność kroków i zależności między jobami (np. „Check the reads” wymaga, żeby kroki node były w tym samym jobie) trzeba sprawdzić przy zmianie; propozycja zakłada, że każdy job ma własne kontrole.
5. Zmienność: kroki repin mają maks. 325 s, a pojedynczy przebieg Playwright bywa odstający (213 s).

## Odpowiedź na pytanie o podział bez utraty testów
Tak: w propozycji P1/P2 każdy z 28 kroków występuje w co najmniej jednym jobie (sprawdzone poleceniem `31-pokrycie-podzialu.sh`, wynik 28/28). Kroki 5 i 19 są celowo w B i C, kroki 29–31 celowo w każdym jobie.

## Wykluczenia i obejścia
- Brak rerunów i brak zmian w workflow, zgodnie z GOAL.
- Nie wykonano pomiaru CPU user (patrz BLOKADY, DECISION_REQUIRED).
- Bramka języka `tools/i18n/check-new-code-en.mjs`: patrz TESTY.

TESTY:
- `gh api` na 482 przebiegach (lista), 60 przebiegach z jobami (`30-pomiar-kroki-60.sh`, wynik `23-kroki-wszystkie-60.tsv`) i dwóch przebiegach z punktu 5: 0 błędów API w tej rundzie.
- Wszystkie 60 przebiegów z próbki ma 3 kroki setup: setup mediana 43 s, max 61 s (min 18 s).
- Span joba dla 60 przebiegów: mediana 837,5 s, max 1134 s (przebieg 52990176130), min 499 s.
- Sumy Chromium z `23-kroki-wszystkie-60.tsv` (zgodne z `21-dane-kroki-chromium.tsv` dla 60 przebiegów, 355 kluczy, 0 różnic): gra mediana 117 / max 140; repin 296,5 / 325; suma Chromium 405 / 458; Playwright 22 / 213.
- Pokrycie kroków: `31-pokrycie-podzialu.sh`, wynik w `31-pokrycie-wynik.txt`: 28/28, brak brakujących i nadmiarowych, exit 0.
- Bramka `node tools/i18n/check-new-code-en.mjs --base f94577c20f --head 9fd28ea9299e156126ceff71c9ab38ab26c56319`: `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 4; ... mode=error`, exit 0. Uruchomiono w tej rundzie przed zapisem zmian rundy 2 (ustalenie 3). Zmiany rundy 2 to wyłącznie pliki w katalogu runu.
- `git diff --check` na katalogu runu: patrz odpowiedź Obrony (16-obrona-r2.md), wynik po commicie.

BLOKADY:
- DECISION_REQUIRED (właściciel): wymóg dispatchu „podawaj też czas CPU (user)” jest NIESPEŁNIONY. Powód: REST API (`actions/runs/{id}/jobs`) zwraca tylko started_at/completed_at, bez czasu CPU; zmierzenie wymagałoby rerunów, których ten temat nie wykonuje. Wybór właściciela: (a) osobny temat z pomiarem CPU (np. `/usr/bin/time -f '%U %S %e'` owijający każdy krok Chromium, 3 powtórzenia na krok, te same warunki równoległości), z jawną zgodą na rerun lub dedykowany przebieg; albo (b) rezygnacja z tego kryterium w tym temacie. Agent nie wybiera sam.
- Propozycja nie została wdrożona ani przetestowana na runnerze; wymaga osobnego tematu z pełnym zakresem zmian w workflow i skryptach kontroli (punkty 1–4 ryzyk).
- Uprawnienia: `gh auth status` zgłasza błąd logowania przez GH_TOKEN, ale zapytania REST do tego repo działają poprawnie.

RUNDY: 2/10 (runda 1: 10-operator-r1.md, werdykt Final Control: NAPRAW; runda 2 usuwa ustalenia 1–6 Evaluatora r2; ustalenie 4 przechodzi do decyzji właściciela)
NASTĘPNY KROK: Właściciel decyduje o CPU user (BLOKADY, opcja a lub b). Po decyzji: Evaluator ponownie na tym samym ID, potem Final Control. Osobny temat wdrożeniowy (zmiany w `frontend-v2.yml`, `web-pins.tsv`, skryptach kontroli ścieżek) wymaga zgody właściciela.
DEPLOY/PUSH: NIE WYKONANO
