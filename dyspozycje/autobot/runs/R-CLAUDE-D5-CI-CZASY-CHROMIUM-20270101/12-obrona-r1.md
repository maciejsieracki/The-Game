STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (poz. 232)
GOAL: Zmierzyć czas kroków Chromium w workflow frontend-v2 i zaproponować podział bez utraty testów. Tylko raport, bez zmiany workflow.
ZMIANY/COMMIT: Allowlista: katalog runu. Zmieniony plik: 10-operator-r1.md (poprawki 1–5 z Evaluatora, 9 dopisanych / 6 usuniętych linii). Nowy plik: 12-obrona-r1.md. Commit w worktree claude-wip/d5-czch (SHA w polu commit odpowiedzi). Nie zmieniono gra/, workflow ani skryptów. 11-evaluator-r1.md nie jest dodany do commita (plik Evaluatora, nieśledzony). Nie pushowano, nie tworzono PR, nie uruchamiano rerunów CI, nie uruchamiano cargo ani Tauri.

TESTY:
- Ponowne liczenie z 20-dane-przebiegi-frontend-v2.tsv i 21-dane-kroki-chromium.tsv (60 ostatnich przebiegów o wyniku success, od 53212311461 do 52966225032):
  - event: wyłącznie push, 482 z 482 (`cut -f5 | sort | uniq -c`).
  - n per krok: Playwright 60 (mediana 22 s, maks 213); tile-yield 51 (2 / 4); gpu3d 60 (30 / 31); mapa 168x120 60 (6 / 8); newgame 60 (81 / 102); repin ui2c/ui3b/ui3c/ui3d 58 (297,5 / 325); repin ui2a/ui2e/ui2g/ui3a/ui3e 6 (83 / 89).
  - Mediana sumy czterech kroków gry per przebieg = 117 s (maks sumy 140 s). Suma median tych kroków = 2+30+6+81 = 119 s.
  - Mediana sumy dwóch kroków repin per przebieg = 296,5 s; suma kroków Chromium bez instalacji per przebieg = mediana 405 s, maks 458 s. 296,5/405 = 73 %; 297,5/405 = 73 %.
- git diff --check: czysty.
- Bramka tools/i18n/check-new-code-en.mjs --base f94577c20f --head HEAD: 0 trafień, 0 linii w zakresie.
- Zgodność listy 28 kroków z propozycją P1 (z rundy 1, bez zmian): bez różnic.

BLOKADY:
- Wymóg CPU user z dispatchu: NIESPEŁNIONY. Powód: REST API (`actions/runs/{id}/jobs`) zwraca tylko started_at i completed_at, bez czasu CPU; zmierzenie wymagałoby rerunów, których ten temat nie wykonuje.
  Propozycja dostarczenia w osobnym temacie (po zgodzie właściciela, bez rerunów w tym temacie): krok w workflow zapisujący `/usr/bin/time -f '%U %S %e'` dla każdego kroku Chromium do artefaktu, albo lokalny pomiar na obrazie runnera, w 3 powtórzeniach na krok i w tych samych warunkach równoległości.
- Propozycja P1/P2 nie została wdrożona ani przetestowana na runnerze (bez zmian).
- Uprawnienia: gh auth zgłasza błąd logowania, ale zapytania REST do tego repo działają.

RUNDY: 1/10 (obrona; runda 2 wymaga oceny Evaluatora)
NASTĘPNY KROK: Evaluator r2 weryfikuje poprawki 1–5 w 10-operator-r1.md (commit w worktree claude-wip/d5-czch). Wymóg CPU user pozostaje NIESPEŁNIONY i wymaga osobnego tematu; wdrożenie P1/P2 wymaga osobnego tematu i zgody właściciela.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (11-evaluator-r1.md)

1. PRZYJMUJĘ — zdanie „w tym push i pull_request” było nieprawdziwe. Poprawka: 10-operator-r1.md, linia 9: „Zebrane dane zawierają wyłącznie przebiegi z event = push (482 z 482); w oknie nie wystąpił żaden przebieg pull_request.” Dowód: `cut -f5 20-dane-przebiegi-frontend-v2.tsv | sort | uniq -c` → 482 push.

2. PRZYJMUJĘ — opis „60 ostatnich przebiegów ze wszystkimi krokami zakończonymi success” był błędny. Poprawka: 10-operator-r1.md, linia 11: „60 ostatnich zielonych przebiegów (wynik success, run_id od 53212311461 wstecz do 52966225032). Nie każdy krok występuje we wszystkich 60, dlatego przy każdym kroku podano n.” Tabela kroków Chromium ma teraz n: tile-yield 51, repin ui2c/… 58, repin ui2a/… 6, pozostałe 60. Uwaga: ponowne liczenie daje Playwright n=60 (nie 59 jak w Evaluatorze) i repin pierwszy n=58 (Evaluator nie podał n dla repin); wartości n są z pliku 21.

3. PRZYJMUJĘ — „ok. 74 %” było błędne. Poprawka: 10-operator-r1.md, sekcja „Suma kroków Chromium”: „ok. 73 % tego to dwa kroki repin (mediana sumy obu kroków repin per przebieg 296,5 s z 405 s; sam pierwszy krok repin to 297,5 s).” Dowód: 296,5/405 = 0,732; 297,5/405 = 0,735.

4. PRZYJMUJĘ — wymóg CPU user nie był oznaczony jako niespełniony. Poprawka: 10-operator-r1.md, BLOKADY: „Wymóg CPU user z dispatchu: NIESPEŁNIONY. Powód: REST API … zwraca tylko started_at/completed_at …”, wraz z propozycją dostarczenia w osobnym temacie (`/usr/bin/time -f '%U %S %e'`, 3 powtórzenia, bez rerunów w tym temacie). NASTĘPNY KROK odsyła do tego samego punktu. Nie wykonano żadnego pomiaru CPU.

5. PRZYJMUJĘ (nit) — 117 s nie jest sumą median. Poprawka: pod tabelą dodano akapit: „117 s to mediana sumy czterech kroków liczona per przebieg (maksimum 140 s). Suma median tych kroków (2 + 30 + 6 + 81) wynosi 119 s. Mediany nie sumują się addytywnie…”. Dopisano też, że „Cały job” i szacunki wall/suma dla P1/P2 są orientacyjne. Dowód: ponowne liczenie per przebieg daje mediany 117 (gry), 296,5 (repin), 405 (Chromium bez instalacji).

DO DECYZJI CZŁOWIEKA — brak. Wszystkie pięć zarzutów rozstrzyga wytwór (dane w plikach 20/21 i liczby po ponownym przeliczeniu).
