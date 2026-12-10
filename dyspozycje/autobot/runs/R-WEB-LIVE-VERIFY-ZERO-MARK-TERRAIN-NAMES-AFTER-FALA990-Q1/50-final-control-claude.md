# Final Control (runda 3/5) — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: FAIL
DOMAIN: GAME (pomiar live; zero zmian w gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo Z1 (x0 przy Soli/Koniu/Żelazie z aktywnym dostępem), Z2, Z3, Z4.
ZMIANY/COMMIT: kandydat a7884c377; `git merge-base --is-ancestor 886a4736a a7884c377` = TAK. `git diff --stat 886a4736a a7884c377`: 7 plików, wszystkie w runs/R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1/ (10-operator, 30-obrona, pomiary/live-z1.cjs, live-z1b.cjs, z1b-result.json, 2 PNG). Allowlista zachowana, zero zmian w gra/.
TESTY: tsc i 5 bramek referencyjnych NIE uruchomione — diff nie dotyka gra/, więc wynik identyczny z bazą (NIE ZMIERZONO w tej rundzie). Przejrzano z1b-result.json, 10-operator i 30-obrona. Jedyny pomiar live: Z1b (zapas 0 i 3, seed scenarioSeed(0)), consoleErrors=[]. Z1a, Z2, Z3, Z4: NIE ZMIERZONO.

## Ocena zarzutów Evaluatora
1. Z1 kontrola pozytywna — NAPRAW. Obrona przyznaje brak. Opcja (b) (fixture zapisu ze złożem soli i warzelnią w runs/, bez zmiany gra/) jest osiągalna, dispatch nakazuje „zrób część"; nie podjęto jej.
2. Z3 — NAPRAW. Skrypty L2/L3 z LIVERENDER-r2 istnieją; brak próby.
3. Z4 — NAPRAW. Haki setStock oraz zapis/wczytanie istnieją; brak próby.
4. Z2 — NAPRAW. Dispatch dopuszczał render tym samym kodem UI z oznaczeniem „bez żywej mapy"; brak próby.
5. Kolejność/commit po kroku — NAPRAW (zrobiono tylko Z1b; reszta zarzucona pod pretekstem „osobny skrypt", czego dispatch zabrania).
6. Fixture z warzelnią — NAPRAW (jak w 1).
7. Tabela bez nowych wartości — ODDAL częściowo: r3 dodał realne wartości Z1b, lecz nie dowodzą one Z1a.
Obrona przyjęła 1–7, więc nie ma sporu.

## Ustalenia
- Zmierzone: przy zapasie 0 brak chipów Sól/Koń/Żelazo i brak „Sól ×0"; przy zapasie 3 po jednym chipie Sól3/Koń3/Żelazo3. To NIE jest kontrola pozytywna (brak złoża soli w zasięgu wg hipotezy obrony; hipoteza niezmierzona). Wniosku o błędzie gry nie wolno wyciągać.
- Z2/Z3/Z4 w całości niezmierzone po 3 rundach.
- Poziom ustawień (reguła maksimum): dla Z3 wymagane 2+ fotele i najwyższy poziom trudności AI.

BLOKADY: brak kontroli pozytywnej Z1a; Z2/Z3/Z4 niezmierzone. Nie jest to blokada nie do pokonania — wymaga pracy Operatora.
RUNDY: 3/5 zużyte (r1 FAIL, r2 BLOCK, r3 BLOCK -> FAIL FC). Pozostały 2 rundy.
NASTĘPNY KROK: r4 Operator, ten sam ID, kolejność: (1) Z3+Z4 skryptami L2/L3 z LIVERENDER-r2 (commit po każdym), (2) Z2 (render UI jeśli brak heksa), (3) Z1a przez fixture zapisu ze złożem soli (opcja b) w runs/. Wariant (a) (hak w gra/) wymaga zgody zakresu — nie wybierać bez orkiestratora. Wynik tylko z surowego wyjścia, każdy krok zacommitowany.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: po 2 nieudanych rundach Haiku tego samego tematu warunek Sonneta na Operatorze jest spełniony (wymaga pisemnego uzasadnienia w dispatchu).
