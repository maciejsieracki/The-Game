# 13 Final Control R1 — R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225
GOAL: Job web-compare pobiera tylko commit gałęzi i pin weba z listy .github/scripts/web-pins.tsv, a wynik porównania jest taki sam (00-dispatch.md).
ZMIANY/COMMIT: stan końcowy 7b3173eb0f41f23ff71dd42f57af06824e05fcdb (gałąź claude-wip/d5-wc-checkout). Merge-base z bazą ac536f8498e83dfe26360c29c6e808e864c026cc = baza. Commity po bazie: 0a8462814 (dispatch), ba6c4d64c (zmiana), fd889da0b (Operator R1), 7b3173eb0 (Obrona R1). Zakres: 7 plików, wszystkie w allowlistce: .github/workflows/rust-renderer.yml; .github/scripts/web-pins.tsv (wiersz repin-r4-07d2fbd7 dostaje job web-compare); tools/bramki-przed-push.map.json (bramka web-compare-pin-testy, reguła, lokalne bramki); tools/web-compare-pin.test.mjs (nowy); katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1). Poza allowlistką: nic. Bez zmian: gra/, build-web.sh, kod renderera, web-pins.sh, web-pins.test.sh. git diff --check: czysto.
TESTY (świeży worktree na 7b3173eb0, usunięty na końcu):
- bash .github/scripts/web-pins.test.sh: 9 testów ok, rc 0.
- node --test tools/check-web-pins-ci.test.mjs: 9/9 ok.
- node --test tools/web-compare-pin.test.mjs: 3/3 ok.
- Mutacje straznika (w kopii katalogu): M1 PIN w build-web.sh zmieniony na dde5e903 → 1 fail; M2 web-compare usunięte z wiersza tsv → 1 fail; M3 przywrócone fetch-depth: 0 → 1 fail; M4 krok fetch usunięty → 1 fail; po przywróceniu 3/3 ok.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 359 pass, 0 fail.
- actionlint .github/workflows/rust-renderer.yml oraz actionlint (wszystkie workflow): rc 0.
- node --test tools/rust-testy-po-lint.test.mjs (23 pass) + node tools/rust-testy-po-lint.mjs: violations=0, rc 0.
- node tools/check-web-compare-high.mjs (+ test, 21 pass): 57 scen w SCENES, 57 w kroku high, 0 wyjątków, rc 0.
- node tools/i18n/check-new-code-en.mjs --mode error --base ac536f8498e83dfe26360c29c6e808e864c026cc (opcje z bramki i18n-kod-en): 0 trafień, 95 linii w 2 plikach, rc 0.
- git diff --check ac536f8498e83dfe26360c29c6e808e864c026cc 7b3173eb0 oraz git diff --check (drzewo): rc 0.
- Dowód H3 na płytkim klonie (szczegóły niżej): fetch pinu, git archive, zgodność z archiwum z repo głównego.
- Nie uruchamiano: web_compare (wg zlecenia potwierdza CI działu), frontend-v2, cargo (zmiana nie dotyka kodu Rust; brak CARGO_TARGET_DIR do usunięcia), native Tauri.

DOWÓD H3 (płytki klon, źródło origin, bez alternates; w repo: `git rev-parse --is-shallow-repository` = true, `.git/objects/info/alternates` nieobecny):
- git init + remote origin https://github.com/maciejsieracki/The-Game.git; git fetch --depth=1 origin 55aa22cc164b5dfbe413e9041845c6be17f268a4 (head rust-port-wip/civ3-claude-20261220). Commit zmiany nie jest na origin, więc do klonu skopiowano web-pins.sh (bez zmian) i web-pins.tsv z zmiany.
- Negatywny: git archive 07d2fbd72 gra/src gra/data gra/package.json gra/package-lock.json przed pobraniem → "fatal: not a valid object name: 07d2fbd72", rc 128, 0 plików (błąd, nie pusty katalog).
- bash .github/scripts/web-pins.sh fetch web-compare → "web-pins: 1 pin(s) for job web-compare fetched and present", rc 0; git cat-file -t 07d2fbd72… = commit.
- Ta sama komenda git archive co w build-web.sh: rc 0, 1055 plików. sha256 strumienia tar = 5665908f538741197c6b3bf884d680ebda24e9e7031017d65e7e2cca77f6d957, identyczny z archiwum z /home/user/The-Game. Suma drzewa plików 284b6357dc0f1f9da4cf6b526d4973d64075eaa7f226110fc11d1b646edbccff po obu stronach; diff -r bez różnic. Tree SHA 07d2fbd72^{tree} = 90160c273beb8caf6a24d2ca48445d2814d5023b w obu repo.
- Zastrzeżenie (nie blokuje): /home/user/The-Game też jest płytkim repo, więc porównanie opiera się na tym samym obiekcie commitu (identyfikator content-addressed, tree SHA równy), a nie na pełnej historii. Pin nie jest przodkiem HEAD tego checkoutu (`merge-base --is-ancestor` = nie), a klon nie ma alternates.

H1 — użycia Git w jobie (plik:linia):
- .github/workflows/rust-renderer.yml:199-200 checkout actions/checkout@v4 bez fetch-depth (depth 1); :205 `bash .github/scripts/web-pins.sh fetch web-compare`.
- .github/scripts/web-pins.sh:51 git fetch --no-tags --depth=1 origin <sha>; :52 i :54 git cat-file -e.
- rust-port/renderer/tools/web_compare/build-web.sh:9 git -C "$HERE" rev-parse --show-toplevel (nie czyta historii); :12 git -C "$REPO" archive "$PIN" gra/src gra/data gra/package.json gra/package-lock.json (drzewo jednego commita).
- run.sh, check-reference.sh, entry.ts, render-web.mjs, reference.mjs, compare.mjs: brak wywołań git.
- engine_inputs: brak build.rs (plik nie istnieje, zarzut H1 wspomina go błędnie); src/main.rs bez git; Cargo.toml/Cargo.lock bez źródeł git (zależność path na civ-engine). Jedyny build.rs w rust-port/renderer to src/improvements/sync/build.rs — moduł, nie skrypt budowania (brak klucza build= w Cargo.toml).
- tests/gpu_web_compare.rs: brak odczytu historii; jedyny podproces to cargo run engine_inputs (:2888-2903).
- check-web-compare-high.mjs, web-compare-podsumowanie.mjs, playwright-deps.sh, apt-install.sh, gra/package-lock.json pinu (0 wpisów resolved git): brak git.
Wynik: spełnione.

H2 — pin w liście i straznik: tsv wiersz 9 `repin-r4-07d2fbd7 07d2fbd72f…ffbafe75 frontend-v2,rust-engine,web-compare`; PIN=${PIN:-07d2fbd72} w build-web.sh:7; tools/web-compare-pin.test.mjs (test 1) wiąże oba; mutacje M1/M2 czerwienią. Wynik: spełnione.

H3 — patrz dowód wyżej. Wynik: spełnione.

H4 — paths: rust-renderer.yml:16-18 (pull_request) i :31-33 (push) zawierają web-pins.sh, web-pins.tsv, tools/web-compare-pin*.mjs; nazwa kroku :199, komentarz :194-198 poprawione; krok straznika :224-226; web-pins-testy i check-web-pins-ci zielone; bramki-przed-push test w zestawie 359 zielony. Wynik: spełnione.

H5 — liczby z CI (gh api, tylko odczyt; 6 runów: 51677271171, 51675582025, 51670077299, 51664311903, 51659917698, 51657566815):
- web-compare, checkout full history: 130, 79, 97, 87, 76, 109 s → zakres 76–130 s (zgodny z komentarzem :197-198).
- płytki checkout, joby "Format, clippy and tests (no GPU)" (linux): 28, 36, 39, 42, 14, 17 s; "MSRV 1.88 build and tests (feature gpu)" (msrv): 14, 14, 38, 38, 44, 36 s. Razem 12 próbek, posortowane 14, 14, 14, 17, 28, 36, 36, 38, 38, 39, 42, 44; zakres 14–44 s; mediana (36+36)/2 = 36 s (zgodne z komentarzem :198).
- Przewidywany zysk nie jest podany jako liczba w diffie; komentarz mówi wprost, że pomiar pinu nie został wykonany. Brak niezaznaczonej prognozy.
- Zastrzeżenie: tekst raportu Operatora nie był czytany (katalog raportów poza zakresem zlecenia), więc zgodność jego zapisu z tymi liczbami weryfikuje się przez CI, nie przez plik.
Wynik: spełnione (liczby).

H6 — actionlint, web-pins.test.sh, node --test tools/*.test.mjs tools/i18n/*.test.mjs, rust-testy-po-lint, check-web-compare-high, KOD-EN z --base BAZA, git diff --check: wszystkie zielone (zestawienie w TESTACH). Wynik: spełnione.

ZARZUTY:
1. ODDAL. Zarzut odtwarza tylko kolumnę msrv (6 z 12 próbek: 14, 14, 36, 38, 38, 44; mediana 37) i pomija kolumnę linux. Pełne 12 próbek z tych samych 6 runów daje zakres 14–44 s i medianę 36 s, czyli liczby z odpowiedzi. Korekta liczb wprowadziłaby błąd. Kod bez zmian. Drobna uwaga do zarzutu: wskazane linie rust-renderer.yml:26-27 to listy ścieżek; komentarz z zakresem jest w :197-198.

GOAL — elementy niemierzalne lokalnie (osobno):
- „wynik porównania jest taki sam”: wymaga uruchomienia web_compare; zlecenie przypisuje to CI działu. Nie zmierzono.
- Pobranie pinu w realnym CI web-compare: zmiana nie jest na origin, nie wykonano pusha (poza zakresem). Zmierzono tylko w płytkim klonie (H3).
- Czas pobrania pinu: nie zmierzono (oznaczone w komentarzu).

BLOKADY: brak blokad naprawczych. Uwagi (nie blokują integracji): (a) czas kroku fetch pinu nieznany; (b) dowód H3 opiera się na tym samym obiekcie commitu z płytkiego repo (tree SHA równy); (c) wynik web_compare potwierdzi CI.

RUNDY: 1/5. Ostatni werdykt: PASS-WITH-NOTES (Final Control).
NASTĘPNY KROK: orkiestrator integruje zgodnie z obiegiem; READY_FOR_DEPLOY dopiero po integracji. CI potwierdza web-compare.
DEPLOY/PUSH: NIE WYKONANO
