STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-DOC-AUDIT-OLD-OPEN-STAMPS-TRIAGE-Q1
GOAL: triaż starych pozycji STATUS: OTWARTE (sierpień–wrzesień 2026) w PYTANIA-OTWARTE.md z werdyktem Z/G/P/O/N i dowodem; obrona zarzutów Evaluatora (c80316afc).
ZMIANY/COMMIT: TRIAGE.md (rewizja 2), 30-obrona-claude.md (ten plik). gra/ bez zmian. PYTANIA-OTWARTE.md bez zmian w tej rundzie (dopisek TRIAŻ z rundy 1 wymaga korekty przez orkiestratora, patrz niżej). Baza: origin/main 7b6d0abd0.
TESTY: NIE DOTYCZY (analiza). Dowody sprawdzone w tej rundzie: `git cat-file -t` dla 6453fccb5 (brak) i 6fccb5688 (commit); `git merge-base --is-ancestor 0caaec93f 7b6d0abd0` (OK); `disposeMergedDecor` w gra/src/render/scene.ts:2215; `git show -s` dla 67cc36fd1, 136fefbb3, a7de65b0e; `git log origin/main --grep` dla tematów z zarzutu 6; `grep -nE 'STATUS:[[:space:]]*\*{0,2}OTWARTE' dyspozycje/PYTANIA-OTWARTE.md` = 74 linii.
BLOKADY: brak techniczny. Pełne pokrycie 74 nagłówków pozycja po pozycji NIE zostało wykonane w tej rundzie (patrz odpowiedź na zarzut 6).
RUNDY: 2/5 (obrona rundy 1)
NASTĘPNY KROK: Evaluator weryfikuje rewizję 2 TRIAGE.md. Orkiestrator koryguje dopisek TRIAŻ w PYTANIA-OTWARTE.md (ten dopisek z rundy 1 nadal podaje cztery kandydaty G i liczbę 87 — nieaktualne). Pełne pokrycie 74 pozycji wymaga osobnego przejścia.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ, poprawka w TRIAGE.md. Commity e6ebd8901 (stempel skorygowany na ZAMKNIĘTE), 7b8034866 (Evaluator PASS-WITH-NOTES), 46f9763e1, 47a2e1ff8, c438af753 (FALA 280) istnieją w historii. P-MILET-ATENY-PRACOWNICY-NA-CUDZYM-HEKSIE: G -> Z.
2. PRZYJMUJĘ, poprawka. 684d646ca, aa096c73d (Evaluator R2 PASS-WITH-NOTES), 35d1d2e1a (FALA 276), e6ebd8901. P-UMOWA-SUROWCOW-TECH-CHIP-NADAL-WYBIERALNY: G -> Z.
3. PRZYJMUJĘ, poprawka. 35d1d2e1a (FALA 276), 9077e9405, 47a2e1ff8. P-OKOLICA-DUBLOWANIE-HEKSA-MIEDZY-MIASTAMI: G -> Z.
4. PRZYJMUJĘ, poprawka. Sprawdzone: 0caaec93f jest przodkiem 7b6d0abd0 (`git merge-base --is-ancestor` zwraca sukces); `gra/src/render/scene.ts:2215` zawiera `for (const { group } of styledOverlays) disposeMergedDecor(group);`. P-PERF-SCENE-STYLEDOVERLAYS-WYCIEK: G -> Z.
5. PRZYJMUJĘ, poprawka. `git cat-file -t 6453fccb5` zwraca „Not a valid object name”; właściwy commit to 6fccb5688 (`git cat-file -t 6fccb5688` = commit). Wiersz P-BARBARZYNCY-USUWANIE-SEMANTYKA-Q1 poprawiony.
6. PRZYJMUJĘ CZĘŚCIOWO. Dodano brakujące pozycje wskazane w zarzucie, każdą z werdyktem i dowodem:
   - R-AI-PARYTET-AUDYT-GLEBOKI-Q1 (l. 32465): P (odłożone przez właściciela, e48bed605).
   - P-ZNACZNIK-POWER-HUD-CIV-EMBLEM (l. 21000): Z (nagłówek ZAMKNIĘTE, d2dd4b894; wzmianka l. 22065 to cytat).
   - P-PROMOCJA-FRONT-RESET-POSTEPU-Q1 (l. 16119): Z (ECHO B l. 16754; zamknięcie ostateczne l. 17533).
   - hex tooltip droga_brukowana/irygacja (l. 22837): Z (FALA 280 c438af753).
   - remis szturmu (l. 24268): Z (51a32fe63, a159af843, 23ca0a3db, c438af753).
   - MIASTA-ARMIE-PANEL-LEWY (l. 20947): Z (811a27751, 0415f258c, 8499ec471).
   - P-BARBARZYNCY-KRAZENIE-NIEBRONIONE-Q1 (l. 16244): Z (ECHO A l. 16769, naprawa zintegrowana l. 16775).
   - P-BARBARZYNCY-KRAZENIE i P-MILET: patrz pkt 1.
   Zastrzeżenie: lista 74 linii nie została sprawdzona pojedynczo. Nie zgaduję, że pozostałe są pokryte. Pełne pokrycie wymaga kolejnego przejścia.
7. PRZYJMUJĘ częściowo. Trzy pozycje z zarzutu „opierają się na commicie o podobnej nazwie lub na odczycie kodu bez testu” zmieniam na N: P-KONIEC-TURY-ZDARZENIA-NACHODZA-NA-SIEBIE (commity a7de65b0e i 136fefbb3 mają ID w temacie, ale brak werdyktu Evaluatora) oraz P-BITWA-PODSUMOWANIE-NIGDY-NIE-WIDOCZNE (kod odczytany, brak testu). P-PANEL-MIASTO-NIECZYTELNY zostaje Z: commit 67cc36fd1 to Rejestr z werdyktem Evaluatora PASS-WITH-NOTES. P-NEWGAME-KREATOR-TOOLTIP zostaje Z, z zastrzeżeniem w tabeli (brak werdyktu zamknięcia w logu); orkiestrator może zmienić to na N.
8. PRZYJMUJĘ. Liczba trafień na bazie 1f9470687 wynosi 74 (liczenie linii, zweryfikowane). Raport operatora (73) był błędem. Wartość 87 z dispatchu nie została odtworzona i pozostaje niewyjaśniona; odnotowane w TRIAGE.md, Uwagi.

## Uwagi dla orkiestratora

- Dopisek „TRIAŻ 2026-12-09” w dyspozycje/PYTANIA-OTWARTE.md (l. 32702) podaje cztery kandydaty G, które po tej rundzie są Z, oraz liczbę 87. Ten dopisek nie został zmieniony w tej rundzie (allowlista: jeden dopisek; korekta należy do orkiestratora przy nakładaniu stempli).
- Po rewizji lista G jest pusta; nie zakładać tematów R-WEB-PERF-SCENE-STYLED-OVERLAYS-LEAK-Q1 ani R-WEB-CITY-WORKER-ON-FOREIGN-HEX-REGRESSION-Q1.
- Commity 6fccb5688 i 0caaec93f są w historii; nie są zmieniane.
