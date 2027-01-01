STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-FRONT-20261231
GOAL: Poz. 165: tools/bramki-przed-push.mjs ma objąć typecheck i testy node frontendu (src-tauri/frontend-v2) w bramce szybkiej; ustalić przyczynę (plik:linia) i naprawić.
ZMIANY/COMMIT: oceniany commit 7fa876d8b8728c1c988150e9afb8526923d1b6b0 (baza 49012d1684). Diff tools/: tools/bramki-przed-push.map.json (1 wpis, linia 268 szybka false->true) i tools/bramki-przed-push.test.mjs (B1 zastąpiony testem D5-165 + test mutacji). Poza tools/ w diffie jest tylko 00-dispatch.md katalogu runu (dopuszczalne). Allowlista tools/**, katalog runu: ZACHOWANA. gra/ nietknięte. Nie wykonano commitu przez ewaluatora.
TESTY:
- K1 (przyczyna): potwierdzona. Baza 49012d1684, tools/bramki-przed-push.map.json:268 ("frontend-v2-testy-node" w wierszu 266) miało "szybka": false, więc zmiana src-tauri/frontend-v2/** lub locales/** nie planowała testów node w bramce szybkiej.
- K2 (zachowanie): test D5-165 w tools/bramki-przed-push.test.mjs na realnej mapie przechodzi (planGates dla src-tauri/frontend-v2/src/main.ts, locales/pl/common.ftl, src-tauri/frontend-v2/tools/i18n-overlay.mjs: gate frontend-v2-testy-node w szybkich, nie w długich). Test mutacji (zielona atrapa, czerwony test -> CZERWONA) przechodzi. Nie zmierzono ponownie czasów bramki (npm ci i pełny przebieg frontendu nie były uruchamiane w tej rundzie); deklarowane czasy 182,5 s / 201,3 s nie są potwierdzone przez ewaluatora.
- node --test tools/bramki-przed-push.test.mjs (wszystkie 70 testów): pass 70, fail 0 — przechodzi.
- node --test tools/bramki-dlugie.test.mjs (na 7fa876d8): pass 10, fail 1. Na bazie 49012d1684: pass 11, fail 0. Nie wykonano tego pliku przez commit autora.
- node --test tools/bramki-przed-push.test.mjs tools/bramki-dlugie.test.mjs razem: tests 81, pass 80, fail 1 (test 11, tools/bramki-dlugie.test.mjs:133, "repository: the real map has long gates for client, bridge and frontend, and --lista exits 0", błąd: "frontend group", ERR_ASSERTION w tools/bramki-dlugie.test.mjs:138).
- K3 git diff --check 49012d1684 7fa876d8b8: rc=0 (czysto).
- K3 node tools/i18n/check-new-code-en.test.mjs: pass 122, fail 0. node tools/i18n/check-new-code-en.mjs --mode error ... --check-merged-side: new-code-en 0 hit(s), 0 warning(s), 38 linii, rc=0.
- Pomiar CPU/real dla bramki: nie wykonano (poza zakresem tej rundy ewaluatora).
BLOKADY: brak blokad środowiskowych. Blokada jakościowa: K3 nie spełnione (test regresji w tools/bramki-dlugie.test.mjs).
RUNDY: 1/10
NASTĘPNY KROK: Operator (ten sam TEMAT) naprawia ustalenia 1 i 2 poniżej, uruchamia node --test tools/bramki-przed-push.test.mjs oraz node --test tools/bramki-dlugie.test.mjs i zgłasza ponownie do Evaluatora r2.
DEPLOY/PUSH: NIE WYKONANO

ustalenia:
1. [important] tools/bramki-dlugie.test.mjs:133-139 (test "repository: the real map has long gates for client, bridge and frontend, and --lista exits 0"): po zmianie map.json:268 wszystkie gałęzie frontend-* mają "szybka": true (frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-harnesy-k, frontend-v2-harnesy-kb, frontend-v2-testy-node, frontend-ci-sciezki-testy), więc selectLongGates(...,{prefiksy:['frontend']}) jest puste i asercja w linii 138 ("frontend group") pada. Oczekiwana poprawka: test musi odzwierciedlać nowy stan mapy (usunąć asercję frontend z prefiksów długich albo sprawdzić grupę frontend na wpisie, który nadal jest długi, jeśli taki jest; w tym drugim wariancie wybrać ten wpis jawnie), a wywołanie main(['--lista','--tylko','client,bridge,frontend']) musi zwrócić 0. Po poprawce: node --test tools/bramki-dlugie.test.mjs ma dać 11/11 pass.
2. [important] Przyczyna regresji niewykryta przez bramki: bramka bramki-testy (map.json, pattern "tools/bramki-przed-push*") uruchamia tylko tools/bramki-przed-push.test.mjs, a bramki-dlugie-testy (pattern "tools/bramki-dlugie*") nie jest wyzwalana zmianą map.json. Oczekiwana poprawka: autor musi uruchomić node --test tools/bramki-dlugie.test.mjs jako część K3 i wpisać wynik do TESTY (przed zgłoszeniem); opcjonalnie rozszerzyć wzorce bramki-dlugie-testy o "tools/bramki-przed-push.map.json" (decyzja zakresowa, do rozstrzygnięcia przez Operatora; nie blokuje werdyktu, jeśli punkt 1 jest naprawiony).
3. [nit] tools/bramki-przed-push.map.json:723 (wpis frontend-v2.yml, rozbieznosci, "powod" dla wzorca "node --test \"${files[@]}\""): zdanie "Bramka dluga: NIE URUCHOMIONO bez --pelne." jest po zmianie nieprawdziwe, bo frontend-v2-testy-node jest szybka. Oczekiwana poprawka: usunąć to zdanie albo zmienić na opis szybkiej bramki.
