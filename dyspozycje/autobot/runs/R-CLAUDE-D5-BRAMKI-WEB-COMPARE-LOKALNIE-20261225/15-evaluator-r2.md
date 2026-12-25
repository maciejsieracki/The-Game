# 15-evaluator-r2 — R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225
GOAL: Kto zmienia renderer, może przed pushem jednym poleceniem porównać z webem wybrane sceny; gdy narzędzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.

OCENIANY COMMIT: 8ac0756a41742aa515b36a26c77790ea6be2c404 (claude-wip/d5-wc-lokalnie). Baza: 8732ae63d (merge-base potwierdzony). Pomiary w świeżym worktree detached na tym commicie (usunięty po ocenie, także katalog roboczy bundla i katalogi kompilacji).

ZMIANY/COMMIT:
- Zakres diffu względem 8732ae63d: 9 plików, wszystkie w allowliście: tools/web-compare-lokalnie.mjs (nowy), tools/web-compare-lokalnie.test.mjs (nowy), tools/bramki-przed-push.mjs (linia GATE_NOTE i notatka zielonej bramki), tools/bramki-przed-push.test.mjs (+1 test), tools/bramki-przed-push.map.json (dwie bramki, reguła wzorców, tekst tylkoCI), cztery pliki katalogu runu (00, 10, 12, 14).
- Poza zakresem: brak zmian w gra/, rust-port/renderer, workflow (.github), skryptach środowiska (git diff --name-only | grep: 0 trafień).
- Nieśledzony plik w worktree wc-lokalnie: 11-evaluator-r1.md (z R1, nie w commicie). Nie ruszano.
- Przeczytano cały diff: web-compare-lokalnie.mjs (364 wiersze), jego testy (312), zmiany w bramki-przed-push.mjs, test i mapę.

TESTY (wyniki dokładne, własne):
- node --test tools/web-compare-lokalnie.test.mjs: 27/27 zielone.
- node --test tools/bramki-przed-push.test.mjs: 64/64 zielone.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 400/400 zielone.
- git diff --check 8732ae63d HEAD: exit 0.
- actionlint (całe repo): exit 0. Diff nie dotyka workflow, więc nie ma czego sprawdzać osobno.
- node tools/i18n/check-new-code-en.mjs --base 8732ae63d --mode error: 0 blokad, 35 ostrzeżeń (nieblokujące; R1 podawał 26).
- Plan bramek (--plan --base 8732ae63d): web-compare-lokalnie tylko w --pelne, web-compare-lokalnie-testy w szybkich. Zgodne z dispatchem (B2).

POMIARY (B1, B3, B4, B5, B7), wszystkie realne:
- Przygotowanie bundla, zimny start (pusty katalog roboczy, PIN domyślny 07d2fbd72): 2.2 s real. Ponowne użycie: 0.2 s.
- Zimny pełny domyślny przebieg (terrain + cities, medium + high), exit 0, WYNIK: ZIELONA lokalnie: 75.3 s real, 101.1 s user. W tym medium 62.9 s (zimna kompilacja testu), high 10.2 s.
- Ciepły przebieg, jedna scena (real / user, z procesem skryptu):
  - terrain medium: 2.58 s / 1.83 s
  - cities medium: 4.54 s / 2.00 s
  - terrain high: 3.89 s / 2.15 s
  - cities high: 7.78 s / 3.55 s
- Zgodność z CI, medium (log CI run 51719566092, wiersze FULL):
  - terrain: lokalnie MAE 0.21 / RMSE 2.27 / BAD 0.08 / SSIM 0.9954; CI 0.20 / 2.22 / 0.08 / 0.9955
  - cities: lokalnie MAE 0.17 / RMSE 2.82 / BAD 0.17 / SSIM 0.9913; CI 0.19 / 2.90 / 0.17 / 0.9913
  - Różnice MAE do 0.02 i SSIM do 0.0001, przy progach compare.mjs (MAE ≤ 8, BAD ≤ 12%, SSIM ≥ 0.90). Tolerancja to progi compare.mjs, nie własna. Wersje nazwane w wyniku: Chromium lokalny 159.0.8154.112 wobec pinu 149.0.7827.55 (linia UWAGA-BRAMKI), adapter llvmpipe LLVM 20.1.2 / Mesa 25.2.8 (CI: LLVM 22.1.2 / Mesa 26.2.4).
  - Wynik CI dla high nie został przeze mnie zweryfikowany (log CI sprawdzono dla medium).
- Bramka --pelne (base 8732ae63d): bramki-testy, git-diff-check, i18n-kod-en, web-compare-lokalnie-testy: ZIELONE. web-compare-lokalnie: [ZIELONA] 64.7 s real, 78.8 s user, z powodem "uwaga: przegladarka Chromium lokalnie 159.0.8154.112, pin playwright-core 149.0.7827.55: inna wersja niz w CI, wynik orientacyjny" (B5 spełnione). Exit 0. Tymczasowy katalog cargo bramki usunięty (/tmp/bramki-cargo-* : 0).
- B7, mutacja obrazu (WEB_COMPARE_SCENES=cities WEB_COMPARE_JAKOSCI=medium WEB_COMPARE_DROP_OBJECT=1):
  - skrypt: CZERWONA, exit 1, MAE 0.93 / RMSE 9.00 / SSIM 0.9742, "RESULT frame=PASS roi=FAIL reference=PASS → FAIL";
  - bramka --pelne: [CZERWONA] web-compare-lokalnie, WYNIK CZERWONA, exit 1.
- B4, negatywne przypadki (skrypt, exit 3 we wszystkich, NIE SPRAWDZONO z poleceniem):
  - CHROMIUM_PATH=/nonexistent/chrome: "brak przegladarki ...; co uruchomic: ustaw CHROMIUM_PATH ...";
  - CHROMIUM_PATH=/bin/false: "przegladarka Chromium nie uruchomila sie";
  - VK_ICD_FILENAMES=/nonexistent: "brak Mesa lavapipe ...; co uruchomic: sudo apt-get install ...";
  - PIN=0000...0: "brak obiektu commitu pinu weba 000000000 ...; co uruchomic: git fetch --no-tags --depth=1 origin 0000...";
  - WEB_COMPARE_SCENES=foo, WEB_COMPARE_JAKOSCI=low: NIE SPRAWDZONO, exit 3.
- R2 poprawka 1 (klasyfikacja "road-network"): PIN=9defa846... na świeżym katalogu daje "przygotowanie bundla web (build-web.sh) nie przeszlo, kod 1", WYNIK CZERWONA, exit 1. Potwierdzone.
- Gate-level, brak przeglądarki (--pelne, CHROMIUM_PATH=/nonexistent/chrome): gate NIE SPRAWDZONO, ale z BŁĘDNĄ podpowiedzią. Patrz ustalenie 1.

USTALENIA:
1. [ważne, nowe w tej zmianie] Podpowiedź bramki (cargo/npm) jest doklejana do każdego NIE SPRAWDZONO tej bramki, także gdy cargo i npm są zainstalowane. Reprodukcja realna (cargo i npm obecne), wynik gate-level:
   "powod: nie sprawdzono: brak przegladarki /nonexistent/chrome; co uruchomic: ustaw CHROMIUM_PATH na Chromium (...); co uruchomic: brak cargo: zainstaluj Rust przez rustup (https://rustup.rs); brak npm: sudo apt-get install -y npm"
   Ta sama wada przy brakującym pinie (runGate z wymagaObiektowGit = 0000...): "brak obiektow commitow: 000000000 (git fetch ...); co uruchomic: brak cargo: zainstaluj Rust ...; brak npm: ...".
   Przyczyna: tools/bramki-przed-push.mjs:455-457 (ścieżka brakujących wejść) i :500-504 (ścieżka kodNieSprawdzono: 3) dopisują `gate.podpowiedz` bezwarunkowo. Pole podpowiedz bramki web-compare-lokalnie (tools/bramki-przed-push.map.json:138) zostało dodane w R2 (poprawka 4) i opisuje tylko brak narzędzi, a jest używane w obu ścieżkach. Skrypt sam podaje konkretne polecenia dla przeglądarki, lavapipe, pinu i sceny, więc w ścieżce :500-504 podwaja się też "co uruchomic:".
   Oczekiwana poprawka: (a) podpowiedź narzędzi użyć tylko w gałęzi brakujących narzędzi (np. osobne pole, np. podpowiedzNarzedzia, dla tej bramki w map.json:138), a z podpowiedz dla bramki web-compare-lokalnie usunąć cargo/npm; (b) w gałęzi kodNieSprawdzono nie dopisywać gate.podpowiedz, gdy powód już zawiera "co uruchomic:" (albo w ogóle nie dopisywać dla tej bramki); (c) dodać test na poziomie runGate z cargo i npm obecnymi (ścieżka kod 3 i brak pinu): wynik nie zawiera "brak cargo" ani "brak npm", a "co uruchomic:" występuje raz. Obecny test "gate map: ..." (tools/web-compare-lokalnie.test.mjs:306) sprawdza tylko tekst mapy, więc tego nie łapie. Przy okazji: prefiks "nie sprawdzono:" z skryptu jest w powodzie bramki i w podsumowaniu zdublowany; kosmetyka.
   Ścieżka brakującego cargo (poprawka 4 z R2) jest poprawna; przebadana w Operatorze R2 i nie jest w zakresie tego ustalenia.

2. [nit, nie blokuje] tools/web-compare-lokalnie.mjs:66 i :127-128: wzorzec THRESHOLDS łapie też linię podsumowania run.sh ("scenes over the thresholds or with a wrong reference", run.sh:177) dla sceny, której render nie wyszedł z powodu innego niż przeglądarka (np. błąd strony lub bundla, "web render failed" bez BROWSER_LAUNCH). Wynik to CZERWONA z powodem "sceny poza progami compare.mjs" dla sceny, której nie zmierzono. Przykład: classifyRun({code:1, output:"scene cities: web render failed\nscenes over the thresholds or with a wrong reference: cities"}) → CZERWONA "sceny poza progami compare.mjs". Wynik pozostaje czerwony (nie zielony), więc werdykt jest bezpieczny; zmienić tylko treść powodu.

3. [nit] Liczba ostrzeżeń KOD-EN wzrosła do 35 (tools/web-compare-lokalnie.test.mjs:311, słowo "brak" w kodzie). Nieblokujące.

4. [uwaga do raportów, nie ustalenie kodu] Miejsce CARGO_TARGET_DIR: dispatch wskazuje <worktree>/.target; R1 użył katalogu w scratchpadzie; R2 pisze "prywatny CARGO_TARGET_DIR w worktree". Bramka sama używa katalogu tymczasowego w os.tmpdir() i go usuwa (sprawdzone: 0 pozostałości). Samodzielne uruchomienie skryptu zostawia <katalog roboczy>/target (u mnie 1.7 GB razem z bundlem) do ręcznego usunięcia. Raport powinien podawać faktyczną ścieżkę.

BLOKADY:
- Ustalenie 1 blokuje PASS: wada w zakresie tematu (B4, "NIE SPRAWDZONO z gotowym poleceniem"). Werdykt nie jest fałszywie zielony i red/NC są poprawne, ale podpowiedź jest błędna w dwóch z trzech ścieżek NIE SPRAWDZONO bramki.
- Nie wykryto innych blokad. Chromium 149 (pin) nieosiągalny przez proxy według R1, nazwane w wyniku, zgodnie z B5.

RUNDY: 2/5 (Evaluator R2). Limit nie zużyty.

NASTĘPNY KROK: Obrona / Operator R3 na tym samym ID i gałęzi: naprawić ustalenie 1 wg (a)-(c) z plikami i liniami, opcjonalnie nit 2. Potem Evaluator R3 na nowym commicie (ten sam ID) i Final Control. Bez integracji, push ani deployu do czasu READY_FOR_DEPLOY i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
