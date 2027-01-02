STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (poz. 232)
GOAL: Zmierzyć czas kroków Chromium w workflow frontend-v2 po wejściu poz. 126/127 i zaproponować podział bez utraty testów. Tylko raport, bez zmiany workflow. Runda 2: naprawa ustaleń 1–5 Final Control z rundy 1 (tylko korekty raportu, bez zmiany metodyki pomiaru).
ZMIANY/COMMIT: Allowlista: katalog runu. Pliki: 14-operator-r2.md (ten raport, nowy), 22-dane-joby-60-zielonych.tsv (nowy; dane czasów job/setup dla 60 zielonych przebiegów, źródło do punktów 1 i 2). Plik 10-operator-r1.md pozostaje bez zmian jako zapis rundy 1. Nie zmieniono gra/, workflow ani żadnego innego pliku. Nie pushowano, nie tworzono PR, nie uruchamiano rerunów CI, nie uruchamiano cargo ani Tauri. Commit w worktree claude-wip/d5-czch (SHA w polu commit odpowiedzi).

## Źródło danych (K1)
- Zapytania wyłącznie REST GET przez `gh api`: `actions/workflows/461483931/runs` (workflow „Frontend v2 (typecheck + harness mapy 168x120 w Chromium)”, plik `.github/workflows/frontend-v2.yml`), `actions/runs/{id}/jobs`, `actions/runs/{id}` (dwa przebiegi z punktu 5). Bez rerunów.
- Okno: 482 przebiegi od 2026-12-20T15:17Z do 2027-01-01T22:53Z (wszystkie przebiegi workflow w tym zakresie). Wszystkie 482 mają event = push; w oknie nie wystąpił żaden przebieg pull_request.
- Wyniki: 388 success, 81 failure, 13 cancelled. Czerwone i anulowane są oznaczone w `20-dane-przebiegi-frontend-v2.tsv` (kolumna wynik).
- Przebieg 51383652786 (2026-12-23T16:36:28Z, failure, event push) ma run_attempt = 2 (rerun sprzed tematu). Leży w oknie, ale jest czerwony, więc nie należy do próbki zielonych i nie wpływa na liczby.
- Przebieg 53221978386 (created 2027-01-02T00:19:15Z, status in_progress) leży poza oknem (po 2027-01-01T22:53Z). Nie jest w żadnej próbce ani w danych.
- Statystyki liczone z 60 ostatnich zielonych przebiegów (wynik success, run_id od 53212311461 wstecz do 52966225032). Plik `22-dane-joby-60-zielonych.tsv` zawiera dla każdego z nich czas trzech kroków setup, liczbę tych kroków (we wszystkich 60 jest 3) i span joba. Czasy to czas ścienny z API (started_at, completed_at), w sekundach.
- Nazwy kroków setup różnią się między przebiegami przez przypięte wersje akcji (np. `actions/checkout@v5` w starszych, `@fbc6f39…` w nowszych). Dlatego setup liczony jest po wzorcu: `Run actions/checkout@*`, `Run actions/setup-node@*` i `Instalacja zaleznosci frontendu` (npm ci).
- Czas CPU (user) NIE został zmierzony: REST API tego nie zwraca, a bez rerunów nie ma lokalnego pomiaru w tych samych warunkach. Podaję tylko czas ścienny.

## Konwencja sum (punkt 3)
Sumy grup Chromium liczone są per przebieg. Gdy krok w danym przebiegu nie wystąpił, jego czas wchodzi jako 0 s: tile-yield n=51, repin ui2a/ui2e/ui2g/ui3a/ui3e n=6 (krok dodany później). Mediana i maksimum dotyczą więc sum per przebieg. Dlatego mediana sumy (np. Chromium gra 117 s) różni się od sumy median kroków (2 + 30 + 6 + 81 = 119 s). Obie wartości są poprawne i mają różną definicję.

## Pomiar PRZED (stan dziś, workflow `frontend-v2`, jeden job „Typecheck i harness:mapa-duza”, 28 nazwanych kroków)
Mediana / maksimum z 60 ostatnich zielonych przebiegów:

| Grupa | Kroki | mediana s | max s |
|---|---|---|---|
| Setup (checkout, setup-node, npm ci; suma per przebieg, n=60) | 2, 3, 4 | 43 | 61 |
| Instalacja Playwright (chromium) | 19 | 22 | 213 |
| Chromium gra (suma per przebieg; tile-yield, gpu3d, mapa 168x120, newgame) | 20, 21, 23, 24 | 117 | 140 |
| Chromium repin (suma per przebieg; dwa kroki repin) | 26, 27 | 296,5 | 325 |
| Reszta testów frontendu (bez Chromium) | pozostałe | 374 | 499 |
| Cały job (span: min start – max koniec kroków joba) | | 838 (837,5) | 1134 |

Poprawka względem rundy 1: wiersz „Chromium repin” miał 298; poprawne to 296,5 (suma per przebieg, spójna z tekstem poniżej). Wiersz „Setup” miał 46/64; poprawne to 43/61 (punkt 1). Wiersz „Cały job” miał max 1133; poprawne to 1134 (punkt 2).

Kroki Chromium osobno (n; mediana s, maks s): Harness tile-yield n=51: 2 (4); Generatory gpu3d n=60: 30 (31); Harness mapy 168x120 n=60: 6 (8); Harness nowej gry (newgame) n=60: 81 (102); Harnesy repin ui2c/ui3b/ui3c/ui3d n=58: 297,5 (325); Harnesy repin ui2a/ui2e/ui2g/ui3a/ui3e n=6 (krok dodany później): 83 (89); Instalacja Playwright n=60: 22 (213, wartość odstająca).

Suma kroków Chromium (bez instalacji) na przebieg: mediana 405 s, maksimum 458 s. Około połowy czasu joba (405 z 838 s) to Chromium, a ok. 73 % tego (296,5 z 405 s) to dwa kroki repin.

Uwaga do interpretacji: w przebiegu 53212311461 (ostatni zielony w próbce) span joba wynosi 949 s (22:53:25Z–23:09:14Z). Poprzednio podane 951 s było błędne (korekta tej rundy). Mediana joba z 60 przebiegów to 838 s.

## Propozycja podziału (tylko raport, nie wdrożone)
Pokrycie kroków (punkt 4): sprawdzenie wykonano ręcznie na liście kroków przebiegu 53212311461 (kroki nr 4–31 to 28 nazwanych kroków; nr 1–3 to Set up job i dwa kroki uses, a po 31 są kroki Post i Complete job). Nazwy w propozycji są skrócone, więc poniżej podano numery kroków z przebiegu. Wynik polecenia grep z rundy 1 nie został zapisany i nie jest odtwarzalny, dlatego nie jest podstawą tego punktu.

| Nr kroku | Nazwa w workflow (skrót) | Job w propozycji P1 |
|---|---|---|
| 4 | Instalacja zaleznosci frontendu | A |
| 5 | Start the read log of the node steps | A (B, C: też) |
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

Wynik: 28 z 28 kroków występuje w co najmniej jednym jobie. Kroki 4–28 są w jednym jobie każdy, z dwoma wyjątkami celowymi: krok 5 (start logu odczytu) i krok 19 (Instalacja Playwright) są w B i C, bo te joby tego potrzebują. Kroki 29–31 (kontrole i logi) powtarzają się we wszystkich jobach, celowo. Kroki 1–3 (Set up job, checkout, setup-node) są w każdym jobie jako setup. Nic nie zostaje usunięte.

Proponowany podział na 3 joby działające równolegle (P1):
- Job A `frontend-v2` (bez Chromium): kroki 4–18, 22, 29–31.
- Job B `frontend-v2-chromium-gra`: setup, kroki 5, 19–21, 23–25, 29–31.
- Job C `frontend-v2-chromium-repin`: setup, kroki 5, 19, 26–28, 29–31.

Szacunek czasu ściennego (mediany z pomiaru PRZED; setup 43 s, Playwright 22 s):
- Bez ponownego pobierania pinów w jobach B i C: A ≈ 43 + 374 = 417 s; B ≈ 43 + 22 + 117 = 182 s; C ≈ 43 + 22 + 296,5 ≈ 362 s. Wall = max = 417 s (−50 % względem 838 s). Suma minut płatnych ≈ 961 s (+123 s, ok. +15 %).
- Ostrożnie, z ponownym pobieraniem pinów w B i C (74 s w jednym przebiegu; mediany nie policzono): B ≈ 256 s, C ≈ 436 s. Wall = 436 s (−48 %). Suma ≈ 1109 s (+271 s, ok. +32 %).
- Wariant P2 (przenieść krok 14 „Mutacje harnessu i18n” 84 s i krok 17 „K-series harnesses B” 50 s z A do B; wartości z przebiegu 53212311461): A ≈ 283 s, B ≈ 316 s, C ≈ 362 s. Wall ≈ 362 s (−57 %), suma bez zmiany (961 s).

Koszt: każdy dodatkowy job dokłada setup (ok. 43 s) i instalację Playwright (ok. 22 s); to ok. 65 s płatnych minut na job.

## Ryzyka, które propozycja musi rozstrzygnąć przed wdrożeniem (nie zweryfikowane w tym temacie)
1. Sondy i kontrole są lokalne dla joba: „Start the read log”, „Check the web pins named by the node steps” (`tools/check-web-pins-ci.mjs --job frontend-v2`) i „Check the reads of the node steps against paths” (`tools/check-frontend-ci-paths.mjs`). Każdy nowy job potrzebuje własnych kroków probe i kontroli, a kontrola „probe bez procesu node = exit 2” musi działać w jobie bez kroków jsdom. Wymaga to zmiany w workflow i w skryptach kontroli (poza tym tematem).
2. Nazwa joba `frontend-v2` jest kluczem w `.github/scripts/web-pins.tsv` (przez `--job`). Nowe nazwy jobów wymagają wpisów w tej liście, czyli osobnej zmiany.
3. Równoległość: czas ścienny 417–436 s zakłada, że runner dla trzech jobów startuje naraz. Przy limicie współbieżności na koncie wynik będzie gorszy. Wymaga sprawdzenia w ustawieniach Actions.
4. Kolejność kroków i zależności między jobami (np. „Check the reads” wymaga, żeby kroki node były w tym samym jobie) trzeba sprawdzić przy zmianie; propozycja zakłada, że każdy job ma własne kontrole.
5. Zmienność: kroki repin mają maks. 325 s, a pojedynczy przebieg Playwright bywa odstający (213 s).

## Odpowiedź na pytanie o podział bez utraty testów
Tak: w propozycji P1/P2 każdy z 28 kroków występuje w co najmniej jednym jobie (kroki 4–28 w jednym jobie, poza krokami 5 i 19 powtórzonymi celowo w B i C; kroki 29–31 celowo w każdym jobie). Szczegóły w tabeli powyżej.

## Wykluczenia i obejścia
- Brak rerunów i brak zmian w workflow, zgodnie z GOAL.
- Nie wykonano pomiaru CPU user (patrz BLOKADY).
- Bramka języka `tools/i18n/check-new-code-en.mjs`: patrz TESTY.

TESTY:
- `gh api` na 482 przebiegach (lista), 60 przebiegach z jobami (dane w `22-dane-joby-60-zielonych.tsv`) i dwóch przebiegach z punktu 5: 0 błędów API w tej rundzie.
- Wszystkie 60 przebiegów z próbki ma 3 kroki setup: setup median 43 s, max 61 s (min 18 s).
- Span joba dla 60 przebiegów: mediana 837,5 s, max 1134 s (przebieg 52990176130).
- Sumy Chromium z danych kroków (`21-dane-kroki-chromium.tsv`, konwencja sum z sekcji „Konwencja sum”): gra mediana 117 / max 140; repin 296,5 / 325; suma Chromium 405 / 458. Zgodne z tabelą.
- Pokrycie kroków: ręczne mapowanie 28/28 (tabela w sekcji „Propozycja podziału”).
- git diff --check na katalogu runu: czysty.
- Bramka tools/i18n/check-new-code-en.mjs: nie uruchamiano w tej rundzie; zmiany dotyczą wyłącznie plików md i tsv w katalogu runu (bez kodu i komentarzy w kodzie).

BLOKADY:
- Wymóg CPU user z dispatchu: NIESPEŁNIONY. Powód: REST API (`actions/runs/{id}/jobs`) zwraca tylko started_at/completed_at, bez czasu CPU; zmierzenie wymagałoby rerunów, których ten temat nie wykonuje. Propozycja dostarczenia w osobnym temacie (po zgodzie właściciela, bez rerunów w tym temacie): krok w workflow lub lokalny pomiar na obrazie runnera, np. `/usr/bin/time -f '%U %S %e'` owijający każdy krok Chromium, w 3 powtórzeniach na krok i w tych samych warunkach równoległości.
- Propozycja nie została wdrożona ani przetestowana na runnerze; wymaga osobnego tematu z pełnym zakresem zmian w workflow i skryptach kontroli (punkty 1–4 wyżej).
- Uprawnienia: `gh auth status` zgłasza błąd logowania przez GH_TOKEN, ale zapytania REST do tego repo działają poprawnie.

RUNDY: 2/10 (runda 1: 10-operator-r1.md, werdykt Final Control: NAPRAW; runda 2 usuwa ustalenia 1–5)
NASTĘPNY KROK: Evaluator, potem Final Control rundy 2, z tym samym ID. Osobny temat wdrożeniowy (zmiany w `frontend-v2.yml`, `web-pins.tsv`, skryptach kontroli ścieżek i ewentualny pomiar CPU) wymaga zgody właściciela.
DEPLOY/PUSH: NIE WYKONANO
