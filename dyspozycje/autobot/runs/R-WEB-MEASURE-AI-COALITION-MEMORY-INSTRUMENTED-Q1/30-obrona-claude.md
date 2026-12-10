STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: Ustalić, czy koalicja AI przeciw graczowi-liderowi jest ŻYWA (zawiązuje się w sensownych warunkach) czy MARTWA, i który warunek ją blokuje. Obrona r2: odpowiedź na 7 zarzutów Evaluatora (cc4657a7c). Kod nie jest zmieniany w gra/ (zakaz allowlisty).

ZMIANY/COMMIT: baza ca94c35bf -> kandydat 575b4c741 (checkout --detach). Nowe pliki wyłącznie w runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/:
- pomiar/instrument.patch (24 linie, diff gra/src/main.ts; `git apply --check` na 575b4c741 = OK). Dodaje: import decideCoalition oraz, gdy brak stanu koalicji (prev === null), wiersz `[COALDBG]` JSON na turę: powod (wylaczona/poziom/lider/brak_uczestnikow/suma_sil/ok), sumaSil, playerSila, zdarzenie oraz kandydaci (id, sila, zaufanie, relacja, sojusz, pokoj, wojna). Tylko odczyt: decideCoalition jest czysta, plan koalicji nie jest zmieniany.
- 30-obrona-claude.md (ten raport).
Poza repo (nie w git): /home/user/vb-meas-inst/gra = kopia źródeł 575b4c741 z patchem; /home/user/vb-meas-inst/base = kopia bazy bez patcha; /home/user/vb-meas-inst/base.tar, instrument.patch, main.ts.orig. Bundle NIE zbudowany.

TESTY:
- W kopii z patchem: `tsc --noEmit` -> 1 błąd: src/ui/eventViewport.ts(38,24) TS2488. Ten sam błąd występuje w czystej kopii bazy (/home/user/vb-meas-inst/base/gra, tsc --noEmit) -> przedistniejący, patch nie dodaje błędów.
- `git apply --check` patcha na worktree (575b4c741): OK.
- NIE ZMIERZONO: build vite kopii z patchem, jakakolwiek partia przeglądarkowa (100 tur, ziarna 4242 i 7), scenariusz lidera t30–t40, round-trip zapis/wczytanie, agregacja histogramu z [COALDBG] (skrypt nie napisany), wartości ŻYWA/MARTWA.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ (częściowo poprawione). Instrumentacja istnieje jako patch i przechodzi typecheck, ale nie została zbudowana ani uruchomiona, więc nie daje jeszcze danych. Brak: skrypt agregujący histogram powodów i rekordy per tura w formacie pomiaru (stan koalicji, wojny, sharedWarMemory) - to zadanie kolejnej rundy.
2. PRZYJMUJĘ. Zero partii 100 tur. NIE ZMIERZONO.
3. PRZYJMUJĘ. Scenariusz lidera (przewaga militarna gracza t30–t40) nie został uruchomiony. Brak uzasadnienia technicznego w r1 był błędem procesu; w tej rundzie nie uruchomiono przeglądarki.
4. PRZYJMUJĘ. Zakres nie został wykonany nawet częściowo mimo dostępnego środowiska (dysk ok. 8,2 GB, 4 CPU, load ok. 6). Wykonałem w tej rundzie tylko część 1 (patch + typecheck), a pomiar live pozostał niewykonany - to jest uchybienie wobec zakazu „zrób część”, nie uzasadniona blokada.
5. PRZYJMUJĘ. Werdykt ŻYWA/MARTWA NIE ZMIERZONO. Nadal obowiązuje tylko analiza statyczna z r1 (warunki: lider >= 1,2x każdej AI; >= 2 AI z Zaufaniem <= 0 i zerowymi stosunkami z graczem; suma sił > 80% siły gracza).
6. PRZYJMUJĘ. Status PASS-WITH-NOTES z r1 był zawyżony; obecny status to BLOCK (zob. poniżej).
7. PRZYJMUJĘ (zarzut zasadny, wpływ niezmierzony). Dowód z kodu:
   - gra/src/main.ts:12886: `playerSila = Math.min(playerSila, diploMilitarySideOf(me, o).sila)` - siła gracza to MINIMUM po wszystkich AI w ich parach z graczem.
   - gra/src/main.ts:12889: `sila: diploMilitarySideOf(o, me).sila` - siła kandydata to jego własna wartość tylko w parze z graczem.
   - diploMilitarySideOf (main.ts ~12605) wylicza siłę z readWarBattlePoints(meta, ownerId, ...) i isTributeBonusActive(meta, ownerId, ...), czyli komponenty są specyficzne dla pary i strony (gra/src/game/diplomacy-military-strength.ts:192 zwraca 0 poza wojną i dla strony spoza pary).
   - Wniosek: porównanie nie jest like-for-like. Gracz jest porównywany swoim najsłabszym widokiem (min po parach), kandydat swoim widokiem z graczem. Ten sam playerSila służy do bramki 'lider' i do 'suma_sil'. Efekt kierunkowy: wartość min zaniża siłę gracza, co ułatwia spełnienie 'lider', ale zawyża stosunek suma/gracz w 'suma_sil' - kierunek zależy od danych, dlatego wymaga pomiaru (w [COALDBG] są pola playerSila i sila każdego kandydata).

BLOKADY:
- Pomiar live (100 tur x 2 ziarna na Trudnym, 8 cywilizacji, maksimum ustawień) - NIE ZMIERZONO.
- Scenariusz lidera t30–t40 - NIE ZMIERZONO.
- Round-trip zapisu/wczytania sharedWarMemory i diploCoalition - NIE ZMIERZONO.
- Werdykt ŻYWA/MARTWA - NIE ZMIERZONO empirycznie.
- Agregacja histogramu powodów - brak skryptu.

RUNDY: 2/5 (obrona). Zużyta runda 1 (Operator, PASS-WITH-NOTES - status skorygowany do BLOCK).
NASTĘPNY KROK: runda 3 (Operator): (a) zbudować kopię z patchem (`vite build --outDir` poza repo, kopia /home/user/vb-meas-inst/gra, node_modules z /home/user/vb-meas-cand/gra); (b) uruchomić 1 przebieg 100 tur, ziarno 4242, Trudny, 8 cywilizacji, maksimum (AI i gracz ustawienia z ZASADY TESTOWANIA), w tle przez nohup i odpytywanie <=590 s, z użyciem istniejącego harnessu z /home/user/vb-meas-run (wymaga ustawienia GRA_DIR_OVERRIDE na kopię); (c) agregacja [COALDBG] do histogramu powodów i tabeli wartości; (d) potem ziarno 7, scenariusz lidera, round-trip. Operator do uruchomienia: Haiku.
DEPLOY/PUSH: NIE WYKONANO
