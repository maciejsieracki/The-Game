STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231
GOAL: opisy i pola powod/tylkoCI w tools/bramki-przed-push.map.json zgodne z poleceniami i z CI, pilnowane testem tam, gdzie da sie mechanicznie.

ZMIANY/COMMIT: stan badany bbba3ea81a8392359cbcadaaff282a71361aa48f (claude-wip/d5-opisy). Baza 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2 jest przodkiem. Zakres zmian wzgledem bazy: tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs oraz katalog runu. Zakres zgodny z allowlista. Brak zmian FC (FC nie poprawia kodu i nie commituje). Worktree FC usuniety.

ZARZUTY (numer = numer zarzutu; brak odpowiedzi, wiec kazdy liczy sie jak PRZYJMUJE):
1. NAPRAW (wykonane w bbba3ea81a, zweryfikowane). Stan faktyczny:
   - .github/workflows/rust-renderer.yml:486 to `- name: Web compare summary (every scene of medium and high)`, a linia 489 to `run:`. Linia 479 zawiera tylko komentarz "Step summary of both quality steps", nie nazwe kroku.
   - tools/bramki-przed-push.map.json: linie 138, 144 i 445 cytuja "krok Web compare summary w rust-renderer.yml (linie 486-489)". Zapis "Step Summary" / "Step summary" w mapie: 0 trafien.
   - Test D5-OPISY przechodzi. Mutacja A (w linii 138 zamiast nazwy kroku wpisane "Step Summary") daje czerwony test. Mutacja B (zmiana nazwy kroku w CI) daje czerwony test. Obie cofniete, drzewo czyste.
   - Niezweryfikowane przez FC: wiersz 21 spisu K1-spis-r2.tsv (katalog runu jest poza zakresem FC wg zlecenia). Orkiestrator powinien sprawdzic, czy wiersz ma status ZAKTUALIZOWANE.
2. ODDAL: nie dotyczy (zarzut jest uzasadniony i juz naprawiony).

TABELA KRYTERIOW (dispatch 00-dispatch.md, K1–K4, zmierzone ponownie na bbba3ea81a):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 przeglad opisow i pol powod/tylkoCI wobec polecen i workflow | (a) skrypt sprawdzajacy istnienie sciezek cytowanych w map (78 unikalnych tokenow): 9 niezgodnosci, po weryfikacji wszystkie to sciezki wzgledem katalogu bramki (src-tauri/frontend-v2, testdata-gen), wartosc fixture (tools/w.mjs w scenariuszu testu N1) albo artefakt builda (src-tauri/frontend-v2/dist). Realny blad: 0. (b) tylkoCI rust-renderer `tools/web_compare/build-web.sh` jest poprawne: krok CI "Build the web bundle" (rust-renderer.yml:248-249) dziala w domyslnym working-directory rust-port/renderer, wiec sciezka to rust-port/renderer/tools/web_compare/build-web.sh. (c) nazwy krokow cytowane w opisach istnieja w workflow: "Web compare summary" (rust-renderer.yml:486), "Timing summary" (tauri-gpu3d.yml:248), "Test leaves the repository unchanged" (bridge-contract.yml:101), "Test groups are up to date" (rust-engine.yml:87). (d) polecenia bramek client-testy i frontend-v2-testy-node porownane z CI (patrz K2). | CZESCIOWO SPELNIONE: pomiar mechaniczny, bez reczno przeczytanych wszystkich 45 bramek. Pelny spis K1-spis-r2.tsv niezmierzony (patrz nizej). |
| K2 poprawki tekstow; client-testy jak kroki CI po poz. 94, z pomiarem | client-testy: polecenia sa identyczne z dwoma krokami CI rust-lint.yml:177-181 (`cargo test --locked --all-targets --no-fail-fast -- --skip "bridge::"` oraz `cargo test --locked --test engine_bridge_renderer "bridge::"`). frontend-v2-testy-node: lista find jest ta sama co krok CI frontend-v2.yml:132-145, poza tools/check-frontend-ci-paths.test.mjs, ktory lokalnie biegnie w frontend-ci-sciezki-testy; opis to poprawnie opisuje. | SPELNIONE (zgodnosc polecen). Pomiar czasu i liczby testow (293 -> 118, 9 min 12 s) NIEZMIERZONE, patrz nizej. |
| K3 test na mechanicznie sprawdzalne tezy + mutacja | node --test z filtrem D5-94 i D5-OPISY: pass. Mutacja A (Step Summary w mapie): fail. Mutacja B (zmiana nazwy kroku w CI): fail. Mutacja C (w client-testy usunieta/zmieniona druga komenda, JSON poprawny): fail na deepEqual (AssertionError). Pliki cofniete, git status czysty. | SPELNIONE. Uwaga (nit): zaden test nie sprawdza istnienia sciezek cytowanych w opisach, tylko 6 binarek #[path] i nazwe kroku. |
| K4 node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN --base 933e..., git diff --check | node --test tools/*.test.mjs tools/i18n/*.test.mjs: 758 testow, pass 758, fail 0, rc 0 (log: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-node-test.log). `actionlint -no-color`: rc 0. `node tools/i18n/check-new-code-en.mjs --mode error --base 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2`: 0 trafien, 0 ostrzezen, 32 linii w zakresie, rc 0. `git diff --check 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2 HEAD`: rc 0. | SPELNIONE |

KRYTERIA NIEZMIERZONE OSOBNO (z powodem):
- K2, pomiar czasu i liczby testow client-testy (293 -> 118 wykonan, 9 min 12 s): wymaga kompilacji klienta Rust. Brak gotowego katalogu target, 10 GB wolnego miejsca na dysku wspolnym, lokalny cargo 1.97.0 zamiast 1.100.1 z CI. Nie powtorzono; wartosci to dane z opisu, nie zweryfikowane.
- K1, pelny spis K1-spis-r2.tsv i wiersz 21: katalog runu poza zakresem FC wg zlecenia. Nie czytano.
- K1, pelny reczny przeglad wszystkich 45 bramek i wszystkich pol powod/tylkoCI: nie powtorzono; pokryto pomiar mechaniczny i wybrane pozycje (client-testy, frontend-v2-testy-node, web-compare summary, tylkoCI rust-renderer).

NOTATKI (nie blokuja integracji, FC nie zaleca poprawki w tej rundzie):
- Zerowa baza exact-komendy bramki i18n-kod-en (`--base 0000... --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side`) w odlaczonym worktree daje rc=1: 17983 trafien w 2350 plikach (historia z fallbacku, np. src-tauri/frontend/main.js), bez zwiazku ze zmienionymi liniami. Dispatch podaje dla K4 baze 933e, i ta komenda jest zielona. Nie sprawdzono, czy zerowa baza tez tak wychodzi na bazie 933e. Orkiestrator powinien to odnotowac jako zachowanie wyboru bazy, nie jako regresje tego tematu.
- Test D5-OPISY opiera sie na zakodowanych numerach linii (486-489) i na wielkosci liter "Step Summary". Przy przesunieciu kroku w YAML test zgasnie falszywie. Nit.

DEFENSE NEEDED: nie. Brak ustalen wymagajacych poprawki przed integracja.

RUNDY: 2/10
NASTEPNY KROK: integracja orkiestratora po przegladzie notatek (wiersz 21 spisu, pomiar czasu client-testy). FC nie integruje.
DEPLOY/PUSH: NIE WYKONANO
