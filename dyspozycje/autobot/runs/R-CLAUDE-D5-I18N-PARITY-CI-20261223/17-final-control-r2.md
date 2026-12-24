> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

FINAL CONTROL r2 (AutoBot), R-CLAUDE-D5-I18N-PARITY-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: Każdy test frontend-v2 (w tym i18n-parity) i `npm run check` działają w CI, a nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: stan b761c25491101c783446e74787df155ec12f690a (gałąź claude-wip/d5-parity-ci). Baza a997a2781 jest przodkiem (merge-base = baza). Zmiana kodu poza runs/: wyłącznie .github/workflows/frontend-v2.yml. gra/: 0 zmian. src-tauri/frontend-v2/package.json: 0 zmian. Treści testów: 0 zmian. Brak nowych skryptów. Worktree do oceny (świeży, detached) usunięty po pracy.
TESTY: patrz tabela K1–K6 i bramki poniżej.
BLOKADY: brak blokad technicznych. Warunkowo: zgodność listy kandydatów K4 z raportem (ustalenie 1), bo katalog raportów nie był czytany zgodnie z dispatchem.
RUNDY: 2/5
NASTĘPNY KROK: Obrona r3 bez zmian kodu: dopisać lub potwierdzić K4 (tools/clean-test-binaries.test.sh) i poprawić szacunek K5 (ustalenie 2). Potem integracja orkiestratora, bez deployu i bez push.
DEPLOY/PUSH: NIE WYKONANO

METODA: płytki klon (git clone --depth 1 z gałęzi claude-wip/d5-parity-ci, origin ustawiony na GitHub), piny pobierane kolejno jak w kroku „Fetch web pin objects” (--depth=1). Node v22.24.0 (zgodny z CI). Obciążenie maszyny z innymi tematami: czasy zmierzone raz, różnią się od pomiarów Ewaluatora/Obrony.

PRZED (stan bazy, zmierzone): base yml a997a2781:56–73 uruchamiał 10 plików: npm run test:i18n (src/i18n/i18n.test.mjs, 7 testów) oraz node --test na 9 plikach (57 testów) = 64 testy. Poza tym tools/cargo-locked-check.test.mjs (root, cargo-locked.yml:45) = 18 testów. Razem 82. Nie re-mierzono czasów per plik z tabeli „stan PRZED” (katalog raportów poza zakresem).

PO (zmierzone): find src tools -name '*.test.mjs' = 38 plików, node --test na 38 plikach: tests 280, pass 280, fail 0, skipped 0, todo 0, rc=0, wall 83,5 s, user 59,4 s, sys 16,5 s. Razem z root 18 = 298.

TABELA KRYTERIÓW KOŃCA (K1–K6, dispatch):

K1 | i18n-parity w CI i czerwień przy brakującym kluczu. Pomiar: find (yml:81) zawiera tools/i18n-parity.test.mjs; node --test tools/i18n-parity.test.mjs na płytkim klonie: rc=0, 9/9. Mutacja EN: usunięty klucz turn-counter z locales/en/common.ftl, rc=1, 3 fail. Mutacja PL: ten sam klucz usunięty z locales/pl/common.ftl, rc=1, 3 fail. Pliki przywrócone, cmp z HEAD zgodny. | SPEŁNIONE

K2 | krok przez wyszukanie plików, pusty wynik = błąd, bez utraty testów, bez podwójnego uruchamiania. Pomiar: yml:80–87 (mapfile z find, if pusty → ::error:: i exit 1, zasymulowane: rc=1); node --test na 38 plikach: 280/280 pass, 0 skipped. Lista przed: 10/10 plików z bazy obecne w liście po. W HEAD jedyny node --test to yml:87; test:i18n nie jest już wywoływany z workflow. | SPEŁNIONE

K3 | pinów i npm run check w CI, z pokazaniem na płytkim klonie: bez pinów czerwono albo jawny błąd, z pinami zielono. Pomiar: kolejność kroków yml:64 (piny) < yml:79 (testy) < yml:90 (check). Płytki klon z 4 pinami: npm run check rc=0, 28,9 s wall, delta portDomUI3B 5/5. Bez żadnego pinu: rc=1, fatal i „GIT NIE_ZMIERZONO” oraz „KBLOK CONTENT”. Bez dde5e90348 (pozostałe 3 piny): rc=1, „DELTA portDomUI3B sprawdzone 0/5”. | SPEŁNIONE

K4 | testy z korzenia tools/, których nie uruchamia żaden workflow: tylko wypisać jako kandydatów. Pomiar: korzeń tools/ ma 2 pliki testowe: cargo-locked-check.test.mjs (uruchamiany przez cargo-locked.yml:45; 18/18 pass, rc=0) oraz clean-test-binaries.test.sh (0 odwołań w .github; lokalnie rc=0, 85 ok, 0 FAIL, 0 SKIP). Lista kandydatów w raporcie 14-operator-r2.md nie jest weryfikowalna tutaj (katalog raportów poza zakresem). Zarzuty i odpowiedzi nie wymieniają clean-test-binaries.test.sh. | WARUNKOWO: spełnione, jeśli raport wymienia clean-test-binaries.test.sh; w przeciwnym razie niespełnione (ustalenie 1)

K5 | filtry paths obejmują pliki, od których testy zależą; czas joba w szacunku poniżej 15 min. Pomiar filtrów: testy i check czytają locales/** (testy i18n, languageSetting, localizedError, i18n-overlay, verify-repin-r4-exclusions, verify-repin-ui3-copies); rust-port/engine/data/ui-params.json (i18n-data-coverage.test.mjs:10); rust-port/engine/data/terrain-improvements.json (hexTileYield.test.mjs:191); src-tauri/src/gpu3d/testdata/ui-focus.json (cameraFocus.test.mjs:263), main-keys.json (main.cameraKeys.test.mjs:35), map3d-input.json (map3dInput.test.mjs:16). Wszystkie są w paths (yml:5–23). Pozostałe wejścia są w src-tauri/frontend-v2/**, a piny z git (stałe). Czas, szacunek: testy 83,5 s wall, check 28,9 s wall, piny 97,8 s wall (31,6 s user). Przy 3,5 min z dispatchu daje to około 6–7 min. Limit timeout-minutes: 15. | SPEŁNIONE dla filtrów; czas SZACUNEK, poniżej limitu, korekta w ustaleniu 2

K6 | push i przebieg CI na gałęzi, po pushu przez dział. Nie wykonywane w tej rundzie. | NIE ZMIERZONE (poza zakresem: brak pushu i rerunów CI dla agentów)

BRAMKI:
- Testy w układzie CI: 280/280 pass, 0 skipped, rc=0.
- npm run check (z pinami): rc=0.
- npm run typecheck: rc=0, 10,1 s.
- actionlint (/usr/local/bin/actionlint .github/workflows/frontend-v2.yml): rc=0.
- node tools/cargo-locked-check.mjs: rc=0, „naruszeń=0” (26 komend, 7 Cargo.lock). node --test tools/cargo-locked-check.test.mjs: 18/18. Cargo: nie uruchamiano builda, więc nie było katalogu CARGO_TARGET_DIR do usunięcia.
- git diff --check a997a2781 HEAD: rc=0.

ZARZUTY (numer = numer zarzutu z dispatchu):
1. NAPRAW. Komentarz frontend-v2.yml:61–62 jest poprawny: pin dde5e903 wystarcza z depth 1, a bez niego check pada (rc=1, DELTA 0/5). Zmiana wykonana. Uwaga poza tematem: komunikat w tools/verify-repin-ui3-copies.mjs:517 („pełny klon”) jest sprzeczny z komentarzem; to stan sprzed tej rundy, poza allowlistą, do osobnego tematu.
2. NAPRAW. Fakty zweryfikowane: w .github 0 trafień na render3; self-test tools/verify-repin-render3-scope.mjs --self-test: „self-test: 20/20”, rc=0, 3,2 s; skrypt czyta rust-port/renderer/src/ (linie 151–153); package.json:49 zgodne. Treść wpisu w 14-operator-r2.md niezweryfikowana (poza zakresem). Warunek na przyszłość: przy dopisaniu do CI trzeba dodać rust-port/renderer/** do paths.
3. NAPRAW (zgodne z faktami). 64 = 57 (9 plików node --test) + 7 (src/i18n/i18n.test.mjs), przed 82 z root tools; po 280 + 18 = 298. Liczby zmierzone.
4. NAPRAW częściowo. Oznaczenie szacunku i pomiary lokalne przyjęte. Odpowiedź pominęła pobranie pinów (97,8 s wall), więc „około 5 min” zaniża; zmierzone wejścia dają około 6–7 min. Limit 15 min spełniony.

USTALENIA DO NAPRAWY (defenseNeeded=true, bez zmian kodu):
1. K4: potwierdzić w sekcji kandydatów raportu obecność tools/clean-test-binaries.test.sh (korzeń repo, 0 odwołań w .github, lokalnie 85 ok / 0 FAIL / 0 SKIP). Jeśli brak, dopisać z wynikiem lokalnym.
2. K5: skorygować szacunek czasu joba w raporcie do około 6–7 min, z uwzględnieniem pobrania pinów (97,8 s wall, 31,6 s user), nadal poniżej limitu 15 min. Oznaczyć jako szacunek.

Ustalenia nieblokujące: nit z tools/verify-repin-ui3-copies.mjs:517 (poza tematem); warunek paths dla render3 (rust-port/renderer/**).

WERDYKT: PASS-WITH-NOTES. Kod workflow spełnia K1, K2, K3 i K5 (filtry). K4 zależy od zgodności listy kandydatów z raportem, której nie dało się zweryfikować. K6 nie wykonane zgodnie z zasadami.
