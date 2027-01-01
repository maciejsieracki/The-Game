STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101
GOAL: Ocena rundy 2 (commit 8b177301f0, gałąź claude-wip/d5-repr): zakres diffu względem bazy 95d9b53029 = allowlista, kryteria K1–K3 z dispatchu i dopisków zmierzone we własnym worktree.
ZMIANY/COMMIT: Ocenany commit 8b177301f0 (Evaluator nie commitował i nie zmieniał kodu). Diff względem 95d9b53029 (12 plików): .github/workflows/frontend-v2.yml; tools/bramki-przed-push.map.json; src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json; src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2a.mjs, run-repin-ui2e.mjs, run-repin-ui2g.mjs, run-repin-ui3a.mjs, run-repin-ui3e.mjs; katalog runu (00-dispatch, 10, 12, 14). Wszystko w allowliście (.github/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu). Poza allowlistą: brak. gra/: brak zmian. Runda 2 (f2ca86673b): mkdirSync przed zapisem PNG w ui2g i ui3e, bramka lokalna wskazuje nieistniejące podkatalogi PNG; asercje bez zmian (potwierdzone diffem).
TESTY (Evaluator, własny worktree na 8b177301f0, usunięty po ocenie; npm ci w src-tauri/frontend-v2):
- Bramka lokalna frontend-v2-harnesy-repin, polecenie skopiowane z tools/bramki-przed-push.map.json (bash -c, katalog src-tauri/frontend-v2): EXIT 0, real 2m54s, user 16,2 s, sys 3,9 s. ui2a: różnic=0, wektorów=2292; ui2e: różnic=0, wektorów=183, scen=30, błędów_strony=0; ui2g: różnic=0, wektorów=9216, PIX identyczny na 1280x720 i 360x640; ui3a: różnic=0, scen=33×2, kroków=360, PIX_różnych=0, COVER 56/56; ui3e: różnic=0, wektorów=507. Wszystkie PIX-y identyczne (PIX-REPORTED tylko z powodu flagi). Liczby zgodne z raportem operatora r2.
- node --test pix-gate.test.mjs: 5/0; check-dom-harness-ci.test.mjs + dom-harness-run-helpers.test.mjs: 29/0; check-frontend-ci-paths.test.mjs: 11/0; check-web-pins-ci.test.mjs: OK; bramki-przed-push.test.mjs: 87/0; tools/i18n/check-new-code-en.test.mjs: 126/0.
- node tools/check-dom-harness-ci.mjs --list: ok; harnessów z CI 72; run-*.mjs poza CI z wpisem 12 (ui2b, ui2d, ui2e-cycles z pomiarem EXIT 1 i liczbą różnic w uzasadnieniu).
- actionlint .github/workflows/frontend-v2.yml: rc=0.
- git diff --check 95d9b53029 HEAD: rc=0.
- Bramka języka tools/i18n/check-new-code-en.mjs --mode error --base 95d9b53029 --head HEAD: 0 trafień, 0 ostrzeżeń (111 dodanych linii w 6 plikach; operator podał 101, różnica w liczeniu nie zmienia werdyktu).
- Piny: 86d510c667268880414d693532ca012c9310589e i 9b019a7d89090c7491a4c2ad75278a7a60d42a90 istnieją w repo (git cat-file); wpisy w .github/scripts/web-pins.tsv (newgame-86d510c, repin-ui3-9b019a7d).
- Kolizje katalogów w CI: nowy krok używa $RUNNER_TEMP/pin-repin-ui2, pin-repin-ui3-b, repin-pix/<harness>; istniejący krok używa pin-repin-ui3 i repin-pix/$h. Brak kolizji.
- Nie uruchamiano Cargo (brak zmian w Rust; brak katalogu .target do usunięcia). Natywna aplikacja Tauri nie była uruchamiana.
- Czasy dodanych harnessów (lokalnie, 4 rdzenie współdzielone): pięć harnessów sekwencyjnie real 2m54s, user 16,2 s. Czas runnera CI nie jest zmierzony (push zakazany).

ANALIZA DIFFU (sceptyczna):
- Zmiany harnessów ui2a/2e/2g/3a/3e są minimalne: import pixGate, stała PIX_GATE, warunek !PIX_GATE.reportOnly przy liczeniu różnic PNG. Bez flagi zachowanie identyczne z bazą. DOM, VEC, ERR, COVER pozostają bramkowane (potwierdzone w kodzie: diffs += domEq/missing/empty/errors bez zmian).
- Brak osłabienia asercji DOM/VEC/ERR/COVER w żadnym z ośmiu harnessów.
- Wyjątki: ui2a/2e/2g/3a/3e usunięte z dom-harness-ci-exceptions.json (straznik wymaga: stale exception); ui2b/2d/2e-cycles zostają z pomiarem. Zgodne z K2.
- Bramka lokalna i krok CI mają ten sam argv (poza rozbieżnościami zapisanymi w mapie z powodem).

UWAGA (nie blokuje werdyktu, wymaga decyzji/dopisku):
- PNG (PIX) w pięciu nowych harnessach jest report-only (--pix-report-only), choć lokalnie wszystkie PIX są identyczne z webem na pinie. Komentarz w .github/workflows/frontend-v2.yml (ok. linii 405–412) mówi wprost: ponowne bramkowanie PNG to „owner decision once the cause is established”, a przyczyna nie jest ustalona (pix_reason: hypothesis). Operator sam to zgłasza w 10-operator-r1 i 14-operator-r2 (pkt 6, „do decyzji człowieka”), ale commit już wpina te harnessy w tej postaci. Oznacza to, że nowe harnessy są w CI bez bramki PNG, a dispatch zakazuje osłabiania asercji. Nie jest to wada kodu (zachowanie zgodne z istniejącą polityką i udokumentowane), ale to rozszerzenie polityki owner-reserved. Oczekiwana poprawka (do wyboru): albo jawny wpis właściciela w raporcie tematu, że PNG dla ui2a/2e/2g/3a/3e jest report-only do czasu ustalenia przyczyny, albo wpięcie tych harnessów z bramką PNG (lokalnie zielone, więc to możliwe) i report-only tylko tam, gdzie runner już wykazał różnice.
- Krok CI nie został uruchomiony na GitHub (brak push; zgodnie z granicami). Zielony przebieg CI, potwierdzenie check-frontend-ci-paths --dynamic (READ_PROBE) i check-web-pins-ci (WEB_PINS_PROBE) wymagają przebiegu CI po autoryzacji pushu. Nie są to defekty rundy 2.
- Raport obrony r1 (12-obrona-r1.md) cytuje „11-evaluator-r1”, który w gałęzi jest jako plik nieśledzony w worktree wt-repr (?? 11-evaluator-r1.md); nie jest częścią commita 8b177301f0 i nie wpływa na ocenę.

WERDYKT: Brak wad w zakresie tematu wymagających zmiany kodu. Allowlista zachowana, wszystkie bramki zielone, pomiary zgodne z raportem operatora. Jedna pozycja do jawnego rozstrzygnięcia (PIX report-only w pięciu harnessach, patrz wyżej).

Findings (dla Obrony / Final Control):
1. .github/workflows/frontend-v2.yml:466-486 (nowy krok „Harnesy repin”) oraz tools/bramki-przed-push.map.json (pozycja frontend-v2-harnesy-repin): pięć harnessów ui2a/2e/2g/3a/3e wpiętych z --pix-report-only mimo że lokalnie PIX jest identyczny; komentarz w workflow (linie 405–412) zastrzega ponowne bramkowanie PNG jako decyzję właściciela. Oczekiwana poprawka: jawne potwierdzenie decyzji właściciela w raporcie tematu albo przywrócenie bramki PNG w harnessach, które są lokalnie zielone z PIX.

RUNDY: 2/10
NASTĘPNY KROK: Obrona r2 (decyzja/dopisek do pkt 1) albo decyzja właściciela o PIX report-only; następnie Final Control r2.
DEPLOY/PUSH: NIE WYKONANO
