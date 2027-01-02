STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (poz. 232)
GOAL: Zmierzyć czas kroków Chromium w workflow frontend-v2 po wejściu poz. 126/127 i zaproponować podział bez utraty testów. Tylko raport, bez zmiany workflow.
ZMIANY/COMMIT: Allowlista: katalog runu. Dodane pliki: 10-operator-r1.md (raport), 20-dane-przebiegi-frontend-v2.tsv (lista 482 przebiegów), 21-dane-kroki-chromium.tsv (kroki Chromium/Playwright wszystkich przebiegów). Commit w worktree tematu claude-wip/d5-czch (SHA w polu commit odpowiedzi). Nie zmieniono gra/, workflow ani żadnego innego pliku. Nie pushowano, nie tworzono PR, nie uruchamiano rerunów CI. Nie uruchamiano cargo ani natywnej aplikacji Tauri, więc nie było katalogu .target do usunięcia.

## Źródło danych (K1)
- Zapytania wyłącznie REST GET przez `gh api`: `actions/workflows/461483931/runs` (workflow „Frontend v2 (typecheck + harness mapy 168x120 w Chromium)”, plik `.github/workflows/frontend-v2.yml`), `actions/runs/{id}/jobs`. Bez rerunów.
- Okno: 482 przebiegi od 2026-12-20T15:17Z do 2027-01-01T22:53Z (wszystkie przebiegi workflow w tym zakresie). Zebrane dane zawierają wyłącznie przebiegi z event = push (482 z 482); w oknie nie wystąpił żaden przebieg pull_request.
- Wyniki: 388 success, 81 failure, 13 cancelled (anulowane: m.in. 52985182648, 52973680546, 52972316092, 52793565174, 52789702287, 52761828162 z 2026-12-30/31; 51729646593…51610314442 z 2026-12-24/25). Czerwone i anulowane są oznaczone w `20-dane-przebiegi-frontend-v2.tsv` (kolumna wynik).
- Statystyki czasów poniżej liczone z 60 ostatnich zielonych przebiegów (wynik success, `run_id` od 53212311461 wstecz do 52966225032). Nie każdy krok występuje we wszystkich 60, dlatego przy każdym kroku podano n. Czasy to czas ścienny kroku z API (started_at, completed_at), w sekundach.
- Czas CPU (user) NIE został zmierzony: REST API tego nie zwraca, a bez rerunów nie ma lokalnego pomiaru w tych samych warunkach. Przy tym ograniczeniu podaję tylko czas ścienny.

## Pomiar PRZED (stan dziś, workflow `frontend-v2`, jeden job „Typecheck i harness:mapa-duza”, 28 nazwanych kroków)
Mediana / maksimum z 60 ostatnich zielonych przebiegów:

| Grupa | Kroki | mediana s | max s |
|---|---|---|---|
| Setup (checkout, setup-node, npm ci) | 3 | 46 | 64 |
| Instalacja Playwright (chromium) | 19 | 22 | 213 |
| Chromium gra: tile-yield, gpu3d generatory, mapa 168x120, newgame | 20, 21, 23, 24 | 117 | 140 |

Uwaga do wiersza „Chromium gra”: 117 s to mediana sumy czterech kroków liczona per przebieg (maksimum tej sumy 140 s). Suma median tych kroków (2 + 30 + 6 + 81) wynosi 119 s. Mediany nie sumują się addytywnie, więc obie wartości są poprawne i różnią się tylko definicją.
Wartości „Cały job” i szacunki wall/suma dla P1/P2 są orientacyjne (składanie median kroków, nie pomiar całego przebiegu).
| Chromium repin (dwa kroki „Harnesy repin …”) | 26, 27 | 298 | 325 |
| Reszta testów frontendu (bez Chromium) | pozostałe | 374 | 499 |
| Cały job (start..koniec ostatniego kroku) | | 838 | 1133 |

Kroki Chromium osobno (n; mediana s, maks s): Harness tile-yield n=51: 2 (4); Generatory gpu3d n=60: 30 (31); Harness mapy 168x120 n=60: 6 (8); Harness nowej gry (newgame) n=60: 81 (102); Harnesy repin ui2c/ui3b/ui3c/ui3d n=58: 297,5 (325); Harnesy repin ui2a/ui2e/ui2g/ui3a/ui3e n=6 (krok dodany później): 83 (89); Instalacja Playwright n=60: 22 (213, wartość odstająca).

Suma kroków Chromium (bez instalacji) na przebieg: mediana 405 s, maksimum 458 s. Około połowy czasu joba to Chromium, a ok. 73 % tego to dwa kroki repin (mediana sumy obu kroków repin per przebieg 296,5 s z 405 s; sam pierwszy krok repin to 297,5 s).

Uwaga do interpretacji: w przebiegach 53212311461 (ostatni, zielony) wszystkie kroki trwały 951 s; mediana joba z 60 przebiegów to 838 s. Wartości w tabeli są medianami z 60 przebiegów.

## Propozycja podziału (tylko raport, nie wdrożone)
Lista kroków w propozycji jest równa liście nazwanych kroków dziś (K2): sprawdzono poleceniem `grep -E '^\s+- name: '` na `frontend-v2.yml` (28 nazw) względem listy w propozycji; `diff` po posortowaniu: brak różnic. Żaden krok nie ginie, żaden nie jest dodawany. Kroki `uses:` (checkout, setup-node) są w każdym jobie jako setup.

Proponowany podział na 3 joby działające równolegle (P1):
- Job A `frontend-v2` (bez Chromium): Instalacja zależności, Start the read log, Fetch web pin objects, Testy frontend-v2, Testy listy pinów, Bramki statyczne, Selftest ui3d, Weryfikator render-3, Harness i18n, Typecheck harnessu i18n, Mutacje harnessu i18n, Harness Start Rust, K-series, K-series B, K05B, Typecheck, Check the web pins, Check the reads, Test logs (on failure).
- Job B `frontend-v2-chromium-gra`: setup, Start the read log, Instalacja Playwright, Harness tile-yield, Generatory gpu3d, Harness mapy, Harness nowej gry, Dowód rozbieżności (tylko przy porażce), Check the web pins, Check the reads, Test logs.
- Job C `frontend-v2-chromium-repin`: setup, Start the read log, Instalacja Playwright, Harnesy repin (dwa kroki), Upload the PNG evidence, Check the web pins, Check the reads, Test logs.

Szacunek czasu ściennego (mediany z pomiaru PRZED):
- Bez ponownego pobierania pinów w jobach B i C: A ≈ 46 + 374 = 420 s; B ≈ 46 + 22 + 117 = 185 s; C ≈ 46 + 22 + 298 = 366 s. Wall = max = 420 s (−50 % względem 838 s). Suma minut płatnych ≈ 971 s (+133 s, ok. +16 %).
- Ostrożnie, z ponownym pobieraniem pinów w B i C (74 s w jednym przebiegu; mediany nie policzono): B ≈ 259 s, C ≈ 440 s. Wall = 440 s (−47 %). Suma ≈ 1119 s (+281 s, ok. +34 %).
- Wariant P2 (przenieść „Mutacje harnessu i18n” 84 s i „K-series harnesses B” 50 s z A do B; wartości z przebiegu 53212311461): A ≈ 286 s, B ≈ 319 s, C ≈ 366 s. Wall ≈ 366 s (−56 %), suma bez zmiany.

Koszt: każdy dodatkowy job dokłada setup (checkout + npm ci ok. 46 s) i instalację Playwright (ok. 22 s); to ok. 68 s płatnych minut na job.

## Ryzyka, które propozycja musi rozstrzygnąć przed wdrożeniem (nie zweryfikowane w tym temacie)
1. Sondy i kontrole są lokalne dla joba: „Start the read log”, „Check the web pins named by the node steps” (`tools/check-web-pins-ci.mjs --job frontend-v2`) i „Check the reads of the node steps against paths” (`tools/check-frontend-ci-paths.mjs`). Każdy nowy job potrzebuje własnych kroków probe i kontroli, a kontrola „probe bez procesu node = exit 2” musi działać w jobie bez kroków jsdom. Wymaga to zmiany w workflow i w skryptach kontroli (poza tym tematem).
2. Nazwa joba `frontend-v2` jest kluczem w `.github/scripts/web-pins.tsv` (przez `--job`). Nowe nazwy jobów wymagają wpisów w tej liście, czyli osobnej zmiany.
3. Równoległość: czas ścienny 420–440 s zakłada, że runner dla trzech jobów startuje naraz. Przy limicie współbieżności na koncie wynik będzie gorszy. Wymaga sprawdzenia w ustawieniach Actions.
4. Kolejność kroków i zależności między jobami (np. „Check the reads” wymaga, żeby node-kroki były w tym samym jobie) trzeba sprawdzić przy zmianie; propozycja zakłada, że każdy job ma własne kontrole.
5. Zmienność: kroki repin mają maks. 325 s, a pojedynczy przebieg Playwright bywa odstający (213 s).

## Odpowiedź na pytanie o podział bez utraty testów
Tak, w propozycji P1/P2 każdy z 28 kroków występuje dokładnie raz w jednym z jobów (B i C dodatkowo powtarzają kroki probe i kontroli, co jest celowe). Nic nie zostaje usunięte.

## Wykluczenia i obejścia
- Brak rerunów i brak zmian w workflow, zgodnie z GOAL.
- Nie wykonano pomiaru CPU user (patrz wyżej).
- Bramka języka `tools/i18n/check-new-code-en.mjs`: 0 trafień (patrz TESTY).
- git diff --check: czysty na zakresie commita.

TESTY:
- `gh api` na 482 przebiegach i 60 przebiegach z pełnymi krokami: 0 błędów API (grep na „gh:”/„HTTP”/„Not Found”: 0 trafień).
- Zgodność listy kroków (28 nazw w workflow vs propozycja): `diff` pusty.
- git diff --check na zakresie commita: czysty (bez wyniku).
- Bramka tools/i18n/check-new-code-en.mjs (--base f94577c20f --head HEAD): 0 trafień, 0 linii w zakresie (pliki md/tsv w katalogu runu).

BLOKADY:
- Wymóg CPU user z dispatchu: NIESPEŁNIONY. Powód: REST API (`actions/runs/{id}/jobs`) zwraca tylko started_at/completed_at, bez czasu CPU; zmierzenie wymagałoby rerunów, których ten temat nie wykonuje. Propozycja dostarczenia w osobnym temacie (po zgodzie właściciela, bez rerunów w tym temacie): krok w workflow lub lokalny pomiar na obrazie runnera, np. `/usr/bin/time -f '%U %S %e'` owijający każdy krok Chromium, w 3 powtórzeniach na krok i w tych samych warunkach równoległości.
- Propozycja nie została wdrożona ani przetestowana na runnerze; wymaga osobnego tematu z pełnym zakresem zmian w workflow i skryptach kontroli (punkty 1–4 wyżej).
- Uprawnienia: gh auth (GH_TOKEN) zgłasza błąd logowania, ale zapytania REST do tego repo działały poprawnie.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje poprawki rundy 2 (opisy okna, n, 73 %, 117 vs 119, wymóg CPU oznaczony NIESPEŁNIONY) i decyzję o wariancie P1 lub P2; wymóg CPU user wymaga osobnego tematu (patrz BLOKADY). Osobny temat wdrożeniowy wymaga zgody właściciela i obejmie zmiany w `frontend-v2.yml`, `web-pins.tsv` i skryptach kontroli ścieżek.
DEPLOY/PUSH: NIE WYKONANO
