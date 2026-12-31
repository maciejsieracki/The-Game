STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230
GOAL: Job msrv w rust-renderer.yml kompiluje i linkuje testy na 1.88 (cargo test --no-run), bez Mesa i bez wykonania; nazwa joba i komentarze mówią prawdę; decyzja zapisana.
ZMIANY/COMMIT: stan 7cba33e72c (gałąź claude-wip/d5-msrv-no-run). Baza zakresu: c74ee2b751 (zgodnie z dispatchem). Zakres vs baza, 6 plików: .github/workflows/rust-renderer.yml (+35/-20), tools/bramki-przed-push.map.json (1 wpis), tools/msrv-spojnosc.test.mjs (test strażnika), dyspozycje/autobot/runs/R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230/ (00-dispatch.md, 10-operator-r1.md, wpis-REJESTR-RUST.md). Wszystko w allowliście. gra/ nietknięte, WERSJE.md nietknięte, `git diff --check` czysty (exit 0). Wpis X3 (wpis-REJESTR-RUST.md) jest w commicie 40c687be58 razem ze zmianą workflow. Commit 7cba33e72c zmienia wyłącznie komentarz w workflow (2 dodane, 1 usunięta linia).
TESTY: patrz tabela K1 poniżej. Zmierzono na 7cba33e72c w świeżym worktree (usunięty po pomiarze).
BLOKADY: (1) wymagany status check dla starej nazwy joba: nie da się zweryfikować, gh api zwraca 403 (ponowiono, nadal 403). (2) X5 (realny czas joba na CI) z natury po wypchnięciu, poza zakresem tej bramki.
RUNDY: 1/10
NASTĘPNY KROK: właściciel rozstrzyga zarzut 2 (ustawienia required checks) przed integracją; zarzut 1 i uwagi z sekcji "Ustalenia" do poprawki przy okazji (nie blokują bez decyzji właściciela). Dalej: Evaluator/Final Control r2 jeśli właściciel zdecyduje o poprawce guardu.
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenie per zarzut
1. Zarzut 1 (komentarz timeout-minutes, nit): NAPRAW, wykonano poprawnie. Komentarz w rust-renderer.yml (linie 165–168) nie zawiera już niejednoznacznego zdania. Arytmetyka zgadza się z liczbami z dawnego komentarza: 8 min 24 s + apt ~1 min + 468 s (obciążenie) = ok. 17,2 min; 25 − 17,2 = 7,8 min zapasu. Jedna nieścisłość w nowym tekście (nit, do poprawy z osobną uwagą poniżej): 17,2 min to cały czas dawnego joba (checkout, toolchain, apt, build bazowy, testy), a nie „estimated test run time”. Zarzut nie jest ODDANY, bo treść została jednoznacznie przepisana.
2. Zarzut 2 (required status check dla starej nazwy): DO DECYZJI CZŁOWIEKA. Weryfikacja w repo: stara nazwa „MSRV 1.88 build and tests (feature gpu)” występuje wyłącznie w fixturze tools/msrv-spojnosc.test.mjs:52 (dane testowe, nie check). Nowa nazwa w workflow: rust-renderer.yml:163. Ustawień gałęzi nie da się odczytać z sesji (403). Repo nie wyklucza, że stara nazwa jest wymagana. Przed integracją właściciel musi sprawdzić required checks w ustawieniach GitHub i, jeśli stara nazwa tam jest, albo ją zaktualizować, albo zostawić starą nazwę.

## Ustalenia (do poprawy, nie blokują bez decyzji właściciela)
1. (nit, komentarz rust-renderer.yml ok. linii 167–168) „estimated test run time (about 17.2 min) of the old job” — 17,2 min to czas całego dawnego joba. Poprawka: „estimated total run time (about 17.2 min) of the old job”.
2. (ważniejsze, test strażnika, tools/msrv-spojnosc.test.mjs, test „msrv job compiles the test targets on 1.88, no run, no lavapipe”) Komentarz testu i wpis w 10-operator-r1.md/wpis-REJESTR-RUST.md twierdzą, że test czerwieni „gdy ktoś ... przywróci uruchamianie testów ... w tym jobie”. Mutacja sprawdzona: dodanie w jobie msrv zwykłego kroku `run: cargo test --locked --all-targets --features gpu` (bez --no-fail-fast i --test-threads) NIE czerwieni testu (pass 25, fail 0). Test wyłapuje tylko przywrócenie dawnej formy z --no-fail-fast/--test-threads oraz mesa-vulkan-drivers. Usunięcie kompilacji (--no-run) czerwieni test (pass 24, fail 1), więc wymóg X4 dotyczący usunięcia kompilacji jest spełniony. Poprawka (zawężenie twierdzenia lub wzmocnienie testu): albo dopisać asercję, że w jobie nie ma żadnego `run: cargo test` bez `--no-run` (np. doesNotMatch(job, /^\s+run: cargo test(?!.*--no-run)/m)), albo zawęzić komentarz testu i wpis do faktycznie wykrywanych form. Sugeruję pierwszą opcję.
3. (nit, wpis-REJESTR-RUST.md) „SHA: patrz pole commit w 10-operator-r1.md” — pole SHA nie zawiera konkretnego SHA; przy integracji wpisać 40c687be58 (zmiana V1) albo SHA końcowego commita.
4. (informacja, X1) Usunięto `--no-fail-fast` i `-- --test-threads=1` z kroku kompilacji. Flagi te dotyczą tylko uruchamiania, więc przy --no-run nie mają znaczenia. Lista --locked, --all-targets, --features gpu zachowana. Zgodne z X1.

## Tabela K1 (kryteria końca z dispatchu i dopisków rund, pomiar na 7cba33e72c)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| X1: zastosowany V1, te same flagi i cechy + --no-run | `awk` na jobie msrv: `cargo test --locked --all-targets --features gpu --no-run`; zakres diffu względem c74ee2b751 | spełnione |
| X1: Mesa usunięta tylko z msrv, nic innego w jobie jej nie wymaga | `grep -niE "mesa\|lavapipe\|vulkan\|VK_"` na jobie msrv: tylko komentarze, brak instalacji i zmiennych; linux nietknięty (diff tylko w msrv i nagłówku) | spełnione |
| X2: nazwa joba zgodna z zachowaniem | nazwa „MSRV 1.88 compile of test targets (feature gpu, no run)”, komentarze zgodne | spełnione |
| X2: nazwa nie jest wymagana jako status | `git grep` starej nazwy poza runami: tylko fixtura tools/msrv-spojnosc.test.mjs:52; ustawienia gałęzi: gh api 403 | NIESPEŁNIONE/NIE DA SIĘ ZMIERZYĆ (patrz blokada 1) |
| X3: wpis decyzji w tym samym commicie co zmiana workflow | `git show --stat 40c687be58`: rust-renderer.yml + wpis-REJESTR-RUST.md w jednym commicie; wpis zawiera kto/kiedy/co/co tracimy/numery pomiaru | spełnione (uwaga nit 3 o SHA) |
| X4: strażniki rust-testy-po-lint, rust-lint-coverage, msrv-spojnosc, cargo-locked-check | `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: tests 687, pass 687, fail 0 | spełnione |
| X4: mapa bramek | test strażników w tools/*.test.mjs przechodzi; zmiana wpisu w bramki-przed-push.map.json zawiera nowy powód | spełnione |
| X4: msrv-spojnosc | `node tools/msrv-spojnosc.mjs`: OK, 8 crates, 13 workflow files, 20 toolchain pins | spełnione |
| X4: actionlint | `actionlint .github/workflows/rust-renderer.yml`: exit 0 | spełnione |
| X4: KOD-EN z --base c74ee2b751 | `node tools/i18n/check-new-code-en.mjs --base c74ee2b7516da3f3709e32ef55cba214d08655ef`: 0 hit, 0 warning, 39 linii w zakresie, exit 0; jego test: pass 117, fail 0 | spełnione |
| X4: git diff --check | `git diff --check c74ee2b751 HEAD`: brak wyjścia, exit 0 | spełnione |
| X4: strażnik czerwieni, gdy ktoś usunie kompilację testów na 1.88 | mutacja: usunięto `--no-run` z kroku → test msrv-spojnosc: fail 1 | spełnione |
| X4 (rozszerzenie): strażnik czerwieni, gdy ktoś przywróci uruchamianie testów | mutacja: dodano zwykły krok `cargo test --locked --all-targets --features gpu` → fail 0 | NIESPEŁNIONE (patrz ustalenie 2) |
| Plan testów: lokalnie `cargo +1.88.0 test --locked --all-targets --features gpu --no-run`, CARGO_BUILD_JOBS=2, prywatny target | rust-port/renderer: exit 0, real 2m38s, 128 binarek testowych, 0 wystąpień „warning” w logu; target usunięty po pomiarze | spełnione |
| Reguła przeciw samooszukiwaniu: nie pisać, że testy na 1.88 przechodzą | wpis i commit mówią o kompilacji (--no-run), nie o wykonaniu testów | spełnione |
| Allowlista | zakres: workflow, tools/bramki-przed-push.map.json, tools/msrv-spojnosc.test.mjs (potrzebny do X4), katalog runu; brak innych plików | spełnione |
| Granice §9: brak zmian w gra/, brak WERSJE.md, brak push/PR/merge | `git diff --stat c74ee2b751 HEAD` nie zawiera gra/ ani WERSJE.md; worktree tymczasowy, usunięty | spełnione |
| X5: realny czas joba na CI | pomiar wymaga wypchnięcia i przebiegu CI, poza tą bramką | NIE DA SIĘ ZMIERZYĆ (z powodu: po wypchnięciu, mierzy dział) |
| Wpis: pomiar „kompilacja 205 s na CI” i „msrv 588–1078 s” | nie zweryfikowano w tej bramce (dane z CI i runów; nie czytano katalogu raportów) | NIE DA SIĘ ZMIERZYĆ w tej bramce |
| Wpis: historia CI „119 success / 7 cancelled / 0 failure w 126 przebiegach” | gh api nie ma dostępu do historii w tej sesji (dostęp do ustawień 403; odczyt runów nie był w zakresie) | NIE DA SIĘ ZMIERZYĆ w tej bramce |

## Uwagi formalne
- Raport zapisany tym plikiem; treść zwrócona też w polu report.
- Worktree tymczasowy (/tmp/claude-0/s/978716030049/scratchpad/fc-RENDERER-NO-RUN-20261230-r1) usunięty; target cargo usunięty.
- Nie czytano katalogu raportów poza 00-dispatch.md (zgodnie z zadaniem), wpis-REJESTR-RUST.md przeczytano jako wytwór.
- Zarzuty nie wskazują autora; oceniono wyłącznie treść.
- Werdykt PASS-WITH-NOTES, a nie PASS: ustalenie 2 (guard nie wyłapuje zwykłego kroku uruchamiającego testy, mimo twierdzenia w komentarzu testu i wpisie) wymaga poprawki tekstu lub testu, a zarzut 2 wymaga decyzji właściciela. Żadna z tych spraw nie podważa zachowania joba (kompilacja na 1.88, bez Mesa i bez uruchamiania), które zweryfikowano lokalnie.
