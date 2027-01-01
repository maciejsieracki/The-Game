STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101
GOAL: Poz. 223: przegląd src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json po poz. 124-128: co zostało poza CI i dlaczego. Tylko raport, bez zmian w pliku wyjątków.
ZMIANY/COMMIT: Przegląd Final Control, bez zmian w repo. Stan oceniany: 573bb98235c630033533e1ff1a45a7400f35bf89 (claude-wip/d5-rwci). Baza 6cce108f0f086af5675d342e035b0498a04b9ec7 = merge-base. Zakres względem bazy: 3 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Allowlista zachowana. Plik wyjątków, gra/ i kod nietknięte. Ten raport (13-final-control-r1.md) nie jest commitowany.
TESTY: patrz tabela kryteriów niżej.
BLOKADY: brak blokad technicznych. Trzy harnessy (run-cycles, run-newgame, run-repin-ui2b) z poprzedniej rundy i pozostałe drogie nie były ponownie mierzone przez FC (dispatch: drogich nie), patrz sekcja "Nieruchome kryteria".
RUNDY: 1/10
NASTĘPNY KROK: Operator runda 2 dla zarzutów 1 i 2 poniżej (to samo ID, ta sama gałąź). Po poprawce: ponowny FC. Decyzja poz. 224 (HARNESS-P5-CZERWONE) poza tym tematem.
DEPLOY/PUSH: NIE WYKONANO

## Zakres i weryfikacja bazy
- merge-base(6cce108f0f, 573bb98235) = 6cce108f0f (baza zgodna z dispatchem).
- git diff --name-only 6cce108f0f..573bb98235: tylko 3 pliki w katalogu runu. Allowlista OK.
- Świeży worktree na 573bb98235 utworzony i usunięty po ocenie (git worktree list: 0 pozostałości).

## Tabela kryteriów końca (K1, K2, K3) na 573bb98235

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 wiersze tabeli dla wszystkich 11 wpisów | Odczyt 10-operator-r1.md, tabela l.13-25: 11 wierszy (l.2-12 JSON). Zgodność z JSON: run-c4 l.2, run-cycles l.3, run-hud-empire l.4, run-k05b-dto l.5, run-k05b-units l.6, run-level1a l.7, run-level2 l.8, run-newgame l.9, run-repin-ui2b l.10, run-repin-ui2d l.11, run-repin-ui2e-cycles l.12. Kompletność OK. | spełnione (kompletność) |
| K1 pomiar tanich harnessów na stanie 573bb98 | Worktree w src-tauri/frontend-v2 (npm ci, 60 pakietów), piny git archive edb8fb56 / 07d2fbd72 / 86d510c66 gra/src gra/data. Wyniki: run-k05b-dto rc=0 ("sprawdzeń 16, błędów 0"); run-k05b-units --pin-dir 07d2 rc=0 (384 porównań, 0 różnic); run-k05b-units --pin-dir edb8 rc=1 (160 różnic); run-c4 --pin-dir edb8 rc=1 ("różnic=22 jsdomErrors=75"); run-level1a --pin-dir edb8 rc=1 ("różnic=496 jsdomErrors=0"); run-repin-ui2d --web-dir 86d510c rc=1 ("różnic=326"). Liczby zgodne z raportem Operatora. Brak "cities.ts:552" w logach k05b-units na edb8 i 07d2. | spełnione dla 6 wpisów |
| K1 pomiar drogich harnessów | run-cycles, run-hud-empire, run-level2, run-newgame, run-repin-ui2b, run-repin-ui2e-cycles: NIE mierzone przez FC (dispatch: drogich nie). Liczby Operatora tylko z jego logów (rwci-logs/pred2/summary.txt), niezweryfikowane. | niezmierzone (patrz "Nieruchome kryteria") |
| K1 "czy powód nadal prawdziwy" | Zgodność powodów z pomiarem dla 6 zmierzonych wpisów: c4, level1a, ui2d, k05b-dto, k05b-units (ocena w tabeli Operatora poprawna, patrz zarzut 1 i 2 niżej). | spełnione dla 6 wpisów |
| K1 proponowany następny krok i właściciel, odniesienie do poz. 224 | Odczyt 10-operator-r1.md l.15-25 oraz ZADANIA-DZIALOW.md:587 (poz. 224, nazwa HARNESS-P5-CZERWONE, zakres: level1a, level2, c4, cycles, hud-empire, ui2b, ui2d, ui2e-cycles). Wpisy k05b-dto, k05b-units i newgame odnoszą się do poz. 224 bez pokrycia w jej zakresie. Patrz zarzut 2. | niespełnione |
| K1 właściciel nie wymyślony | grep "Operator D5 / Orkiestrator" w 10-operator-r1.md: 0 trafień. Plik wyjątków nie ma pola owner (JSON l.2-12). Kolumna = "nieustalony" (poz. 224 jako odniesienie). | spełnione |
| K2 check-dom-harness-ci --list rc=0 | `node tools/check-dom-harness-ci.mjs --list` w src-tauri/frontend-v2: "ok; harness files reached from CI: 76; run-*.mjs outside CI with an entry: 11", rc=0. | spełnione |
| K2 testy guardu | `node --test tools/check-dom-harness-ci.test.mjs`: tests 22, pass 22, fail 0. | spełnione |
| K2 wpisy przestarzałe lub z nieaktualnym powodem, plik:linia | Potwierdzone: JSON l.5 (run-k05b-dto, rc=0 na bazie) i l.6 (run-k05b-units, 0 różnic na 07d2, 160 na edb8, brak "cities.ts:552"). Pozostałe wpisy zmierzone jako prawdziwe. | spełnione |
| K3 git diff --check | `git diff --check 6cce108f0f 573bb98235`: rc=0, bez wyjścia. | spełnione |
| K3 bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 6cce108f0f086af5675d342e035b0498a04b9ec7` (z korzenia repo; z katalogu frontend-v2 skrypt nie istnieje): "new-code-en: 0 hit(s); 0 warning(s)", rc=0. | spełnione |
| Allowlista (katalog runu) | git diff --name-only: 3 pliki w dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101/. | spełnione |

## Nieruchome kryteria (nie da się zmierzyć przez FC w tej rundzie)
- Pomiar drogich harnessów (run-cycles, run-hud-empire, run-level2, run-newgame, run-repin-ui2b, run-repin-ui2e-cycles). Powód: dispatch K1 nakazuje "drogich nie — oznaczyć jako niezmierzone". Liczby Operatora nie są przez FC zweryfikowane. Zgodność z logami Operatora (summary.txt) tylko co do czasów real/user.

## Zarzuty (numer = numer zarzutu)

1. ODDAL? Nie. Werdykt: NAPRAW (zarzut przyjęty i wykonany w 573bb98, ale poprawka jest niepełna, patrz ustalenie F1).
   Zarzut trafny: dispatch K1 mówi "drogich nie", a Operator uruchomił drogie harnessy. Odstępstwo zostało jawnie opisane (10-operator-r1.md l.36) i to akceptujemy jako zasadę. Jednak lista odstępstwa jest niepełna i zawiera fałszywą tezę, patrz F1.

2. NAPRAW. Zarzut trafny w części dotyczącej właściciela: kolumna "nieustalony" jest zgodna z plikiem wyjątków (brak pola owner) i z dispatchem (bez wskazania podmiotu). grep "Operator D5 / Orkiestrator": 0 trafień. Nadal błędne jest odniesienie do poz. 224, patrz F2.

## Ustalenia do naprawy (FAIL, defenseNeeded=true)

F1. [10-operator-r1.md l.36 "Odstępstwa od dispatchu" oraz l.38 BLOKADY] Teza "w tym trzy drogie wpisy: run-cycles, run-newgame, run-repin-ui2b" jest fałszywa lub niepełna. Logi Operatora (rwci-logs/pred2/summary.txt) pokazują czasy real: run-repin-ui2e-cycles 4m14,6s (najdłuższy po newgame, dłuższy niż ui2b 3m45,9s), run-hud-empire 2m10,4s, run-level2 1m16,2s. Żaden z nich nie jest w sekcji odstępstw ani w BLOKADACH. Poprawka: dopisać run-repin-ui2e-cycles (4m14s real), run-hud-empire (2m10s real) i run-level2 (1m16s real) do listy odstępstw albo jawnie zdefiniować próg "drogi" i zastosować go do wszystkich 11 wpisów. Zmienić liczbę "trzy" w l.36 i l.38 oraz wiersz 9 (K1) i treść l.22-25 jeśli dotyczy.

F2. [10-operator-r1.md l.18, l.19, l.22 (run-newgame) oraz l.40 NASTĘPNY KROK i l.27] Odniesienie "decyzja: poz. 224" jest błędne dla run-k05b-dto (l.5), run-k05b-units (l.6) i run-newgame (l.9). Poz. 224 (ZADANIA-DZIALOW.md:587) obejmuje: level1a, level2, c4, cycles, hud-empire, ui2b, ui2d, ui2e-cycles. Poprawka: w tych trzech wierszach zastąpić "poz. 224" zgodnym odniesieniem, np. "poza zakresem poz. 224; decyzja nieustalona" (bez wskazania podmiotu). W l.27 i l.40 poprawić nazwę pozycji: "HARNESS-P5-CZERWONE" (nie "HARNESS-CZERWONE"), a liczbę "cztery pozycje" skorygować do pozycji faktycznie objętych (osiem harnessów w zakresie poz. 224, z tego cztery z ui2: ui2b, ui2d, ui2e-cycles oraz grupa P5).

F3. [nit, 10-operator-r1.md l.22] Klasyfikacja "PRAWDZIWY (czerwony)" dla run-newgame opiera się na czerwonym wyniku na historycznym pinie, a powód z JSON l.9 nie twierdzi, że harness jest czerwony, tylko że jest historyczny i CI uruchamia run-newgame-current.mjs. Poprawka: ocenić powód jako prawdziwy (CI uruchamia wersję current: .github/workflows/frontend-v2.yml:389 uruchamia harness:newgame) i dopisać, że wynik edb8fb56 (1194 różnic) jest informacyjny. Nie blokuje samo w sobie.

## Odpowiedzi na zarzuty w skrócie
- Zarzut 1: NAPRAW (wykonano częściowo; patrz F1).
- Zarzut 2: NAPRAW (właściciel poprawny; odniesienie do poz. 224 wymaga korekty, patrz F2).

## Werdykt
FAIL. Powód: fałszywa teza w sekcji odstępstw (F1) i błędne odniesienia do poz. 224 (F2). Wyniki pomiarów tanich harnessów, K2 i K3 są poprawne. Po korekcie F1-F2 wystarczy ponowny FC z pełną tabelą kryteriów; pomiary drogich harnessów pozostają niezmierzone zgodnie z dispatchem.

Pliki:
- /home/user/The-Game/dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101/10-operator-r1.md
- /home/user/The-Game/dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101/12-obrona-r1.md
- /home/user/The-Game/src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (nietknięty)
- /home/user/The-Game/dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md (poz. 223, 224, l.586-587)
- Logi Operatora: /tmp/claude-0/s/978716030049/scratchpad/rwci-logs/pred2/summary.txt
