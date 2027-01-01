# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-SKRYPT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-20261231
GOAL: Poz. 175. Jeden skrypt uruchamiający wszystkie lokalne bramki integracji (szybkie i długie), z czytelnym podsumowaniem per bramka (status i czas) i kodem wyjścia; pominięcie długich tylko jawną flagą, widoczną jako POMINIĘTE. Rozszerzono istniejący runner tools/bramki-przed-push.mjs (bez drugiego runnera). Wyjaśniono czerwony test tools/bramki-przed-push.test.mjs z partii 10 i potwierdzono jego domknięcie.
ZMIANY/COMMIT: allowlista tools/** i katalog runu. Zmienione: tools/bramki-przed-push.mjs, tools/bramki-przed-push.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-SKRYPT-20261231/10-operator-r1.md. Commit w worktree claude-wip/d5-bskr (SHA w polu commit raportu orkiestratora). Bez zmian w gra/, bez zmian w mapie bramek. git diff --check: rc=0.
TESTY:
- Przed zmianą (baza a1f3b3eb0c): wszystkie 25 plików tools/**/*.test.mjs zielone (tools/i18n/ w tym). Bramki: bramki-przed-push 70/70, bramki-dlugie 11/11. clean-test-binaries.test.sh 85 ok / 0 FAIL, web-pins.test.sh zielony.
- Po zmianie: tools/bramki-przed-push.test.mjs 76/76 (było 70; +6 testów K1/K2/K3), tools/bramki-dlugie.test.mjs 11/11, wszystkie 25 plików tools/**/*.test.mjs zielone (pliki z wynikiem w runie: bskr-tools-tests-after.txt w scratchpadzie).
- Mutacje (każda przez kopię pliku i cmp po przywróceniu, cmp OK, 76/76 po przywróceniu):
  - M1 czerwona bramka: rc 1 -> 2 w summarize → 2 testy czerwone (not ok).
  - M2 brak narzędzia: w runGate gałąź „brak narzędzia” (status NIE SPRAWDZONO, wiersz 493 tools/bramki-przed-push.mjs) zamieniona na status ZIELONA → 4 testy czerwone (po przywróceniu pliku: 77/77 zielone).
  - M3 pominięcie: runSets nie pomija długich (toSkip: []) → 1 test czerwony.
  - M4 pominięcie zielone: usunięty exitCode = 2 dla POMINIĘTE → 1 test czerwony.
- Pełny bieg --wszystkie --bez-dlugich --base HEAD na tym repo (cargo w prywatnym .target w worktree, usunięty po biegu): rc=2, WYNIK: NIEPELNY. Razem 51 bramek: zielone 32, czerwone 0, NIE SPRAWDZONO 5 (frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-harnesy-k, frontend-v2-harnesy-kb, testdata-gen-testy; powód: brak src-tauri/frontend-v2/node_modules i brak obiektów pinów, w tym edb8fb56, 9b019a7d, 07d2fbd7 — podana komenda naprawcza), POMINIĘTE 14 (flaga --bez-dlugich). Czasy per bramka w podsumowaniu (najdłuższe: bridge-contract-engine 262 s real / 486 s user, engine-inputs-clippy 49 s); łącznego czasu zegarowego nie zmierzono. Log: /tmp/claude-0/s/978716030049/scratchpad/bskr-wszystkie-bez-dlugich.log.
- Pomiar PRZED/PO dla CI nie dotyczy (agenci nie uruchamiają CI).

BLOKADY: brak technicznych blokad dla zmian w tools/. Bieg pełnych bramek frontend-v2 nie został wykonany (brak node_modules i brak pinów w worktree; npm ci ani fetch pinów nie były częścią tematu). Dlatego nie ma pełnego zielonego biegu całego zestawu lokalnego.

ODPOWIEDŹ NA PYTANIE Z DISPATCHU: dlaczego partia 10 miała czerwony test narzędzi.
- Przyczyna: merge f6f6ab21b (kroki frontend-v2 z gałęzi claude-d5-hka-fc) dodał do .github/workflows/frontend-v2.yml trzy kroki z --pin-dir: node tools/dom-harness/run-k01b.mjs, run-k02-styles.mjs, run-k05a-units.mjs. Żaden nie miał lokalnej bramki w tools/bramki-przed-push.map.json ani udokumentowanej różnicy, więc strażnik K2 w tools/bramki-przed-push.test.mjs zgłosił not ok ("no local gate of this workflow and no documented difference").
- Domknięcie: commit c2d428cec6 (partia 10, Bramki: lokalna bramka i odstępstwa dla kroków K01B, K02-styles, K05A) dodał bramkę frontend-v2-harnesy-kb i wpisy rozbieżności w map.json. Ten commit jest przodkiem bazy tego tematu (git merge-base --is-ancestor c2d428cec6 HEAD: tak). Dziś strażnik K2 jest zielony (76/76), więc czerwień partii 10 nie występuje w bieżącej bazie.
- Zastrzeżenie z raportu Final Control partii 10 (nie w tym temacie): kroki frontend-v2 bez --pin-dir (np. run-k09a-deps) nie są strażowane przez K2. To residual N2; poza zakresem poz. 175.

REALIZACJA K1-K3:
- K1: node tools/bramki-przed-push.mjs --wszystkie uruchamia każdą bramkę z mapy (szybkie przed długimi). --bez-dlugich pomija długie jawnie; w planie i w podsumowaniu widnieje jako POMINIĘTE (flaga --bez-dlugich), a wynik jest NIEPELNY z kodem 2. --bez-dlugich bez --wszystkie i z --pelne to błąd użycia. Pozostałe tryby (domyślny, --pelne, --plan) bez zmian zachowania.
- K2: podsumowanie ma wiersz na każdą bramkę "[STATUS] nazwa  real X s" (real "-" gdy nie uruchomiono). Kod wyjścia: 1 przy czerwieni; 2 przy NIE SPRAWDZONO (brak narzędzia, brak wejścia, brak obiektu pina, kod 127), przy POMINIĘTE oraz przy pustym wyniku w trybie --wszystkie (pusta mapa = nic nie uruchomiono; poprawka w obronie r1, summarize gaps.wszystkie). Pusty wynik bez --wszystkie (zmiana bez bramek, np. sama dokumentacja) zwraca 0 z komunikatem „brak bramek dla tych zmian” — świadoma decyzja, do potwierdzenia przez właściciela. 0 tylko przy zielonym wyniku bez pominięć. Nigdy fałszywa zieleń.
- K3: testy skryptu w tools/bramki-przed-push.test.mjs (czerwona, brak narzędzia, pominięcie, parsowanie flag, pełna mapa, test CLI w trybie --plan), mutacje M1-M4 powyżej.
- Zmiany w kodzie: selectAllGates (cała mapa), runSets (czysta funkcja wyboru bramek, testowalna), pola summarize: kubełek POMINIĘTE, wiersz "Pominiete jawnie", wiersz per bramka z czasem, werdykt NIEPELNY dla jawnego pominięcia. Nagłówek usage w pliku zaktualizowany.

Nie mierzono (z powodem): czas CI; bramki frontend-v2 lokalnie (brak node_modules i pinów w worktree; wymagają npm ci i git fetch pinów, poza tym tematem). Czasy biegu są w warunkach współbieżnych z innymi tematami na 4 rdzeniach (obciążenie 1 min ok. 3-6); porównywać z tymi samymi warunkami.

RUNDY: 1/10
NASTĘPNY KROK: orkiestrator: Evaluator (powtórzenie testów i mutacji M1-M4, przegląd diffu) → Final Control → integracja. Przy integracji: rozważyć npm ci w src-tauri/frontend-v2 i git fetch pinów, aby pełny bieg --wszystkie --bez-dlugich dał zielone frontend-v2 (obecnie NIE SPRAWDZONO).
DEPLOY/PUSH: NIE WYKONANO
