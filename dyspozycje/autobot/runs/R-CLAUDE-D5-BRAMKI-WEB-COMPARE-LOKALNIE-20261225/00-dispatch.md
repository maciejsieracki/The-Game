# 00-dispatch — R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225

TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 8732ae63d9cee38772f2793d1f7f947f786b589a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wc-lokalnie, gałąź claude-wip/d5-wc-lokalnie

## WYZWALACZ
Rejestr D5 poz. 80. Mapa bramek przed pushem ma web_compare jako „tylko CI”, więc dział 3D widzi różnicę obrazu względem webu dopiero po wypchnięciu i ok. 12 min czekania.

## GOAL
Kto zmienia renderer, może przed pushem jednym poleceniem porównać z webem wybrane sceny; gdy narzędzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.

## STAN (sprawdzony przez dział)
- CI: rust-renderer.yml, job web-compare: build-web.sh (archiwum pinu, npm install, esbuild), Chromium zgodny z playwright-core pinu, lavapipe, run.sh ze zmiennymi WEB_COMPARE_SCENES, WEB_COMPARE_QUALITY, WEB_COMPARE_OUT; potem podsumowanie (web-compare-podsumowanie.mjs).
- Kontener: Chromium w /opt/pw-browsers (inna wersja niż w pinie), Playwright w /opt/node-tools, lavapipe ze skryptu startowego. Proxy może blokować pobranie przeglądarki.
- tools/bramki-przed-push.mjs ma pola wymagaSciezek, wymagaObiektowGit, podpowiedz, kodNieSprawdzono i opcję --pelne.

## KRYTERIA
- B1: ustal pomiarem, czy web_compare da się uruchomić w tym kontenerze: czas przygotowania (raz) i czas jednej sceny w medium i high, real i user; które elementy różnią się od CI (wersja Chromium, sterownik) i czy wynik jednej sceny zgadza się z logiem CI (MAE i SSIM, tolerancja uzasadniona).
- B2: bramka tylko z --pelne: domyślnie mały zestaw scen (medium, i high, jeśli czas pozwala), z możliwością podania scen zmienną lub opcją. Wybór scen według zmienionych plików tylko, jeśli da się go zrobić prostą, krótką tabelą; niedopasowany plik daje zestaw domyślny, nigdy „nic do sprawdzenia”. Jeśli taka tabela byłaby zgadywaniem, zostaje stały zestaw i wskazówka, jak podać sceny.
- B3: katalog roboczy poza repo, używany ponownie; pierwszy przebieg przygotowuje go sam albo mówi dokładnie, jakie polecenie uruchomić. Nic nie instaluje się globalnie, wynik nie trafia do repo.
- B4: brak pinu, Chromium, adaptera GPU lub node: NIE SPRAWDZONO z poleceniem. SKIPPED w logu nigdy nie jest zielone.
- B5: różnica od CI (inna wersja Chromium) nazwana w wyniku: „zielone lokalnie” nie obiecuje zielonego CI.
- B6: jeśli B1 pokaże, że się nie da (np. blokada sieci), zakończ uczciwie: bramka NIE SPRAWDZONO z powodem i instrukcją zamiast atrapy, a pomiary w raporcie.
- B7: testy skryptu na próbkach dla B2–B5; mutacja obrazu (np. WEB_COMPARE_DROP_OBJECT=1) czerwieni bramkę w prawdziwym przebiegu, jeśli B1 jest wykonalne.
- B8: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, KOD-EN z `--base <BAZA>`, `git diff --check` zielone; domyślny przebieg bramek (bez --pelne) bez zmiany czasu.

## ALLOWLISTA
tools/ (nowy skrypt uruchamiający z testem), tools/bramki-przed-push.{mjs,map.json,test.mjs}, katalog runu. Bez zmian w rust-port/renderer (D1), workflow i skryptach środowiska. Komentarze po angielsku.

## PLAN TESTÓW
B1, B7, B8. Jeden katalog kompilacji naraz; sprawdź df (mało miejsca), katalogi robocze usuń na końcu.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz pisania „bramka działa” bez wklejonego wyniku prawdziwej sceny zielonej i tej samej sceny czerwonej po mutacji.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
