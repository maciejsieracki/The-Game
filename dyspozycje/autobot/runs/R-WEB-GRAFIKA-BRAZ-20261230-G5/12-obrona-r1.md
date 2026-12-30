# Obrona Operatora, runda 1: R-WEB-GRAFIKA-BRAZ-20261230-G5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G5
GOAL: sześć jednostek epoki brązu (mykeński, Sherden, khopesh, Medżaj, tyrreński, szekelesz) ma modele o jakości co najmniej 5–6/10 w stylu klockowym jak F1041. Ocena jakości należy do właściciela.

## ODPOWIEDZI NA ZARZUTY

Numery linii dotyczą stanu po commicie `5cada50ee`. Zbliżenia (poza repo): `/tmp/claude-0/s/652261097068/scratchpad/obrona-g5/` (`khopesh.png`, `sleeves*.png`, stan sprzed poprawek w `before/`).

1. PRZYJMUJĘ. Krążki wisiały obok bryły. `braz-g5-egipt.ts:141` (`onCrown`) rzuca promień na faktyczną geometrię korony, już po zaokrągleniu i `shape`, a `:158-161` (`disc`) kładzie krążek w punkcie trafienia i obraca go wg normalnej. Dowód: zbliżenia z 8 kamer i `zrzuty/khopesh-przed-po.png`, żaden krążek nie odstaje.
2. PRZYJMUJĘ. `braz-g5-egipt.ts:137` dodaje niebieski czepiec, który od y 0.17 w górę obejmuje głowę tuż nad jej powierzchnią. Dowód liczbowy: z 8640 promieni wycelowanych w czubek głowy powyżej opaski w skórę trafiało najpierw 384 na `3cb7a7c10`, a po poprawce 0.
3. PRZYJMUJĘ. Stary `rbox(0.57, 0.3, 0.26)` usunięty. `braz-g5-egipt.ts:243` to równy czepiec włosów na potylicy, o topologii głowy i minimalnie większy, więc nie przebija jej narożnikami. Dowód: widoki z tyłu i z obu boków pokazują pełną, równą czerń bez wystających narożników.
4. PRZYJMUJĘ. `braz-g5-avatar.ts:115`: nasada rękawa `rbox(0.235, 0.22, 0.245, 0.105)` ma ten sam rdzeń co koniec ramienia i jest o 0.015 większa. Dowód: render tych samych 4 kamer przed i po; u Tyrreńczyka duże łaty skóry znikły. Sprawdzone wszystkie cztery jednostki z rękawem (mykeński, Sherden, tyrreński, szekelesz), łat skóry z końca ramienia nie widać.

## Zmiana poza listą zarzutów

Środkowe żebro korony khepresh miało tę samą wadę co krążki (punkty liczone dla prostopadłościanu) i odstawało od bryły. Leży teraz na powierzchni tą samą metodą (`braz-g5-egipt.ts:150-153`).

## ZMIANY/COMMIT

- `5cada50ee8be351f973c90018cc58277850a90ba`: `gra/src/render/braz-g5-egipt.ts`, `gra/src/render/braz-g5-avatar.ts`, `opisy-jednostek.md` (czepce), zrzuty, `pomiary/{stats,kolor-udzial,crowd}.json`, `pomiary/testy-obrona-r1.txt`, `11-evaluator-r1.md`.
- Osobny commit z tym raportem.
- `gra/`: polecenie kroku mówi „NIE zmieniasz gra/”, a dispatch i wszystkie cztery zarzuty dotyczą `gra/src/render`. Poszedłem za dispatchem, tak jak Operator. Zmiany są tylko lokalnie w worktree tematu.

## TESTY

| Sprawdzenie | Wynik |
|---|---|
| `tsc --noEmit` | EXIT 0 |
| `braz-g5-modele-test.cjs` | 74 pass, 0 fail |
| 30 testów z paczki (bez `hotseat`) | te same wyniki co w `testy-po.txt` |
| w tym `memory-static-geometry-pool` | uruchomiony z `--gra`: EXIT 0, 18 OK / 0 FAIL (bez argumentu EXIT 2, komunikat o użyciu) |
| w tym `wpiecie-dispatch-check` i 8 plików `zelazo-*` z FAIL | czerwone jak przed poprawkami |
| `git diff --check` | czysto |
| `hotseat-etap6e-render-noop` | nie powtarzałem |
| działająca gra i aplikacja natywna, prawdziwe GPU | NIE_ZMIERZONO |

Pierwszy przebieg paczki zatrzymał limit czasu zadania w tle (10 min) po 21 testach; pozostałe 9 dobiegło w drugim przebiegu.

## POMIARY po poprawkach

- khopesh: trójkąty blisko 24084 → 24944, daleko 9242 → 9334; draw calli bez zmian (3).
- Pozostałe jednostki: liczba trójkątów i draw calli bez zmian.
- Kolor gracza: tyrreński przód 10,9 → 10,8%, kamera gry 7,9 → 7,8%; reszta bez zmian.
- Tłum 200 żetonów po poprawkach: 471 / 600 draw calli, 1,44 mln / 1,83 mln trójkątów (odległość 9 / 20). Renderer programowy, czasy klatek niestabilne (`pomiary/crowd.json`).

## UWAGI dla Final Control i właściciela

- Szekelesz: zielony rękaw wychodzi poszarpaną łatą spod brązowego naramiennika. Wygląda tak samo przed i po tej rundzie, nie było tego w zarzutach, nie ruszałem.
- Czepiec włosów khopesh ma proste krawędzie (styl klockowy); czy to się podoba, to ocena właściciela.
- Uwagi Evaluatora „bez wymaganej poprawki” (liczba trójkątów, pióra Medżaja, routing „Iron Khopesh Warrior”, spacje w starych plikach `testy-*.txt`) zostają bez zmian.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control, potem ocena zrzutów przez właściciela. Bez merge i deployu przed akceptacją.
DEPLOY/PUSH: NIE WYKONANO.
