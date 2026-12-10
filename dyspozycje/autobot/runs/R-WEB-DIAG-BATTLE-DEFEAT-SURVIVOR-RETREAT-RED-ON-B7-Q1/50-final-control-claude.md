# R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 — Final Control (runda 2)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian gry i testu)
TEMAT: R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1
GOAL: ustalić, czy czerwień testu survivor-retreat (ziarno 1, pole/skip) na B7 to zamierzony skutek zmiany zasad, czy regresja.
ZMIANY/COMMIT: kandydat bed4282b8350cf7f29e8c0e186eb37b2788960ee; potomek ebfb05805 (merge-base --is-ancestor: tak); git diff --stat ebfb05805..bed4282b8: 2 pliki, oba w runs/R-WEB-DIAG-.../ (10-operator-claude.md, 30-obrona-claude.md), +181. gra/ nietknięte, allowlista zachowana. Własny raport FC: ten plik.

## Weryfikacja własna
- Łańcuch: 18519ecfa (B3, Q83=A, salwa hybryd w zwarciu) istnieje, jest przodkiem ebfb05805; zmienia battleScene.ts (+44), nie dotyka B2. 17743c20e to B2 BATLOCK (r3 obrona) — zgodnie z raportem.
- gra/ jest identyczna jak w ebfb05805 (zero zmian kodu), więc bramki tsc / 5 referencyjnych / testy tematu nie mają czego weryfikować w kandydacie; NIE URUCHAMIANO. Nie odtwarzałem też pomiarów 10 ziaren (ok. 10 min na przebieg), więc liczby K1/K2/K3 przejmuję z raportu obrony jako przeze mnie niezweryfikowane (NIE ZMIERZONO przeze mnie).

## Ocena zarzutów (bez etykiet ról)
1. Brak bisectu — NAPRAWIONE: tabela 45 commitów + 8 merge'y, pierwszy PASS->FAIL 18519ecfa (B3).
2. Baza niepotwierdzona na ziarnie 1 — NAPRAWIONE: 886a4736a ziarno 1 PASS (5 ocalałych).
3. Teza „B2 zmienił zachowanie” — NAPRAWIONE przez odrzucenie: B2 (17743c20e) zielony. Dług: 16a640023 (PURSUIT_REPLAN) FAIL przy 1 ocalałym, niewyjaśnione.
4. K3 niekompletne — ODDAL (uwaga): brak siege=true i AUTO; rozbieżność r1 (4/10) vs r2 (0/10) na tym samym commicie nierozstrzygnięta. Przyczyna (reguła, nie błąd kodu) od skali nie zależy; skala wymaga decyzji właściciela.
5. K4 niepełne — ODDAL (uwaga): wariant (b) odrzucony kodem dla ścieżki pościgu (_resolveRemainingRouted tylko rozbici); mechanizm zgonów (zwarcie vs rozbicie) NIE ZMIERZONO.
6. Przedwczesna rekomendacja osłabienia asercji — NAPRAWIONE: wycofana.
7. spawn_task w r1 — naruszenie procesu odnotowane; odrzucone, nic nie utworzono; r2 czysta.
8. Zawyżony status — NAPRAWIONE: r2 jawnie wypisuje NIE ZMIERZONO.
Żaden zarzut nie wymaga FAIL.

## Wniosek
Czerwień wprowadzają B3 (Q83=A) i B2b (Q108=B), nie B2/Q107=A. To zmiany zamierzone decyzjami właściciela; asercja „ziarno 1 -> >=1 ocalały” pochodzi sprzed B3. Brak dowodu błędu kodu. Otwarte: czy skala (0/10 wg r2 vs 4/10 wg r1) jest akceptowalna dla gracza.

## TESTY
Własne bramki nie uruchamiane (brak zmian kodu). Sprawdzone: ancestor, diff --stat, istnienie i zakres commitów B3/B2.

## BLOKADY
- Rozbieżność K3 r1 vs r2 nierozstrzygnięta; nie wiadomo, czy ziarno dociera do rozgrywki w harnessie.
- Mechanizm zgonów, siege, AUTO: NIE ZMIERZONO.

## UWAGI-DLA-ORKIESTRATORA
1. Nie zmieniać testu.
2. Zlecić czyste przebiegi 10 ziaren baza vs B7 x2, sprawdzenie przenoszenia ziarna i instrumentację logu zwarcie/rozbicie.
3. Po potwierdzeniu skali pytanie ABC do właściciela w języku gry: czy przegrana armia, gdy hybrydy walczą w zwarciu, ma nadal wycofywać część żołnierzy, czy ginąć w całości (A: przyjąć 0 ocalałych i przepisać test; B: przywrócić część ucieczek, temat naprawczy).
4. Dług: 16a640023 FAIL przy 1 ocalałym.

RUNDY: 2/5 (FC po obronie r2)
NASTĘPNY KROK: integracja dokumentacyjna przez orkiestratora; potwierdzenie K3 i decyzja właściciela wg wyżej.
DEPLOY/PUSH: NIE WYKONANO
