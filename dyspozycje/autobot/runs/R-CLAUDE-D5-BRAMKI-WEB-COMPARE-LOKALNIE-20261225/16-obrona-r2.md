# 16-obrona-r2 — R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225
GOAL: Kto zmienia renderer, może przed pushem jednym poleceniem porównać z webem wybrane sceny; gdy narzędzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.
BAZA: 8732ae63d9cee38772f2793d1f7f947f786b589a (baza tematu; poprawki R2 na 8ac0756a4)
ZMIANY/COMMIT:
- Commit kodu: 1ecac2c835b5d6fac75d09be88f47f42087c1767 (obrona R2, po polsku).
- Commit tego raportu: ostatni commit gałęzi claude-wip/d5-wc-lokalnie (pole commit w wyniku).
- Allowlista: tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/web-compare-lokalnie.mjs, tools/web-compare-lokalnie.test.mjs, plik raportu 16-obrona-r2.md. Poza allowlistą: nic. gra/, rust-port/renderer, workflow i skrypty środowiska bez zmian.
- Nieśledzone pliki 11-evaluator-r1.md i 15-evaluator-r2.md (cudze, z Evaluatora) nie są dodane do commitów.
- git diff --check: zielone.

## ODPOWIEDZI NA ZARZUTY EVALUATORA R2

1. PRZYJMUJĘ — podpowiedź narzędzi (cargo/npm) dopisywana była do każdego NIE SPRAWDZONO tej bramki. Poprawka:
   (a) tools/bramki-przed-push.mjs:449-466: runGate liczy brakujące narzędzia raz (linia 451); podpowiedź narzędzia pochodzi z nowego pola podpowiedziNarzedzi (linia 462) i jest dopisywana tylko dla narzędzia, którego brakuje. gate.podpowiedz zostaje tylko dla wejść bramki (np. node_modules w bramkach frontendu).
       tools/bramki-przed-push.map.json:138: web-compare-lokalnie ma "podpowiedziNarzedzi": {"cargo": ..., "npm": ...}; pole "podpowiedz" usunięte z tej bramki (skrypt sam podaje polecenia dla przeglądarki, lavapipe, libEGL i pinu).
   (b) tools/bramki-przed-push.mjs:511: w gałęzi kodu NIE SPRAWDZONO hint = gate.podpowiedz && !reason.includes('co uruchomic:').
   (c) tools/bramki-przed-push.test.mjs:1076-1108, nowy test "runner: a web-compare-lokalnie gate with cargo and npm present gets no tool hint; the script hint is printed once". Używa prawdziwego wpisu z mapy, fałszywych cargo i npm na PATH (wynik nie zależy od maszyny), trzech przypadków: kod 3 (powód == linia skryptu, bez dopisku), brak pinu (polecenie fetch raz, bez rustup i apt-get), brak npm (tylko podpowiedź npm, bez rustup).
   Dowód, na kodzie sprzed poprawki (commit 8ac0756a4, mapa i mjs z gita, test nowy): not ok 1; actual = "nie sprawdzono: przegladarka /nonexistent/chrome; co uruchomic: CHROMIUM_PATH=<sciezka Chromium>; co uruchomic: brak cargo: zainstaluj Rust przez rustup (https://rustup.rs); brak npm: sudo apt-get install -y npm". Na kodzie po poprawce: pass.
   Dowód gate-level po poprawce (CHROMIUM_PATH=/nonexistent/chrome, --pelne --base 8732ae63d...): web-compare-lokalnie [NIE SPRAWDZONO] powod: "nie sprawdzono: brak przegladarki /nonexistent/chrome; co uruchomic: ustaw CHROMIUM_PATH na Chromium (CI uzywa Chromium z pinu playwright-core)". Jedno "co uruchomic:", bez cargo i npm, mimo że oba są zainstalowane. Wynik: NIEPELNY, exit 2. Pełny log: /tmp/claude-0/s/978716030049/scratchpad/mut-r2/gate-pelne-r2.txt
   Uwaga do wymogu "co uruchomic: występuje raz": w ścieżce brakującego pinu polecenie git fetch podane jest raz w nawiasie powodu (tools/bramki-przed-push.mjs:456, bez zmian), bez prefiksu "co uruchomic:". Test sprawdza, że polecenie występuje dokładnie raz i że nie ma podpowiedzi narzędzi.

2. PRZYJMUJĘ — tools/web-compare-lokalnie.mjs:127-133: THRESHOLDS nadal czerwieni (werdykt bez zmian), ale powód "sceny poza progami compare.mjs" tylko przy MEASURED_FAIL (RESULT frame=FAIL albo roi=FAIL). Dla samej linii podsumowania run.sh powód: "run.sh: sceny bez pomiaru (blad renderu) albo z bledna referencja; szczegoly w logu".
   Dowód: tools/web-compare-lokalnie.test.mjs:123-132, test "run: the run.sh summary line alone ..." (wejście z zarzutu: code 1, "scene cities: web render failed" + linia podsumowania) → CZERWONA, powód bez "progami", z "bez pomiaru". Test przechodzi; cały plik web-compare-lokalnie.test.mjs: 28/28.

3. PRZYJMUJĘ — cytowana linia "brak" w tools/web-compare-lokalnie.test.mjs (dawne 310-311) usunięta: test mapy (tools/web-compare-lokalnie.test.mjs:316-325) sprawdza teraz podpowiedziNarzedzi.cargo i .npm oraz brak podpowiedz. Licznik KOD-EN NIE spadł, tylko wzrósł: 35 (8ac0756a4) → 38 (1ecac2c83), 0 blokad (node tools/i18n/check-new-code-en.mjs --base 8732ae63d... --mode error, exit 0). Trzy nowe ostrzeżenia pochodzą z nowych linii: asercje ze słowem NIE SPRAWDZONO w tools/bramki-przed-push.test.mjs (1098, 1102, 1109; ten sam literał wyniku jest w całym pliku web-compare-lokalnie.test.mjs), komunikat "nie sprawdzono:" w scriptLine (1092) oraz "brak narzedzia" w tools/bramki-przed-push.mjs:453, który był w poprzednim commicie, a teraz trafia w nowy commit, bo linia została przepisana. Literały wyniku nie są zmieniane, bo testy muszą porównywać prawdziwe teksty. Decyzja o ewentualnym zmniejszeniu licznika należy do Final Control (nieblokujące).

4. PRZYJMUJĘ — uwaga do raportu. Faktyczne miejsca CARGO_TARGET_DIR:
   - Bramka --pelne (tools/bramki-przed-push.mjs:23-24, cargoTargetProvider): katalog tymczasowy mkdtemp w os.tmpdir() (prefiks bramki-cargo-), usuwany po bramce. Po przebiegach: 0 pozostałości (ls /tmp/bramki-cargo-* = 0).
   - Samodzielne uruchomienie tools/web-compare-lokalnie.mjs: CARGO_TARGET_DIR z otoczenia albo <work>/target, gdzie <work> to WEB_COMPARE_WORK albo ~/.cache/civ-web-compare-lokalnie (tools/web-compare-lokalnie.mjs:21-24, 235-237, 344). Nie ma <worktree>/.target; ta round nie pozostawiła katalogu target w worktree (ls .target target = brak).
   Raporty R1 i R2 podają ścieżki inaczej; poprawne są powyższe. Pliki starych raportów nie są zmieniane.

## TESTY (wyniki dokładne, ta runda, na 1ecac2c83)
- node --test tools/bramki-przed-push.test.mjs: 65/65 zielone (wcześniej 64; +1 nowy test runnera).
- node --test tools/web-compare-lokalnie.test.mjs: 28/28 zielone (wcześniej 27; +1 nowy test klasyfikacji).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 402/402 zielone.
- Test runnera przed poprawką na kodzie 8ac0756a4: nie przechodzi, z dokładnym błędnym wynikiem z zarzutu 1 (opisany wyżej). Mutacja potwierdzona.
- git diff --check: exit 0.
- actionlint (całe repo): exit 0.
- KOD-EN --base 8732ae63d... --mode error: exit 0, 0 blokad, 38 ostrzeżeń (patrz odpowiedź 3).
- Bramka --pelne z CHROMIUM_PATH=/nonexistent/chrome: NIEPELNY, exit 2 (log: /tmp/claude-0/s/978716030049/scratchpad/mut-r2/gate-pelne-r2.txt). Czas: 2 s, bo web-compare nie dochodzi do budowy cargo, a bramki testów i KOD-EN są zielone.

## NIE ZROBIONO W TEJ RUNDZIE (jawnie)
- Nie powtórzono realnego renderu web_compare (cargo, 60-75 s, pomiar MAE/SSIM i mutacja z WEB_COMPARE_DROP_OBJECT=1) po poprawkach. Zmiany dotyczą podpowiedzi i powodu tekstowego, nie werdyktu. Pomiary z R2 Evaluatora (8ac0756a4) pozostają aktualne dla klasyfikacji MEASURED_FAIL, bo ta ścieżka nie została zmieniona. Realna zgodność i mutacja wymagają ponownego przebiegu przez Evaluatora R3, jeśli chce go zrobić.
- Brak pinu w realnym gate (07d2fbd72 jest w tym klonie) testowany jest jednostkowo z zerowym SHA, nie przez usunięcie obiektu z repo.

## BLOKADY
- Brak blokad technicznych tej rundy.
- Odnotowane w UWAGACH: licznik KOD-EN 38 zamiast 35 (nieblokujący).

## UWAGI
- Trailery commitu: zastosowano atrybucję z komunikatu systemowego (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session), a nie dosłowną linię "Claude <noreply@anthropic.com>" z dispatchu. Do decyzji orkiestratora, czy to akceptuje.
- Commit 1ecac2c83 zawiera tylko pliki kodu; raport jest w osobnym commicie.

RUNDY: 2/5 (obrona R2; limit nie zużyty)
NASTĘPNY KROK: Evaluator R3 na commicie 1ecac2c83 i ostatnim commicie gałęzi (ten sam ID, ta sama gałąź), następnie Final Control. Bez integracji, push i deployu do czasu READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
