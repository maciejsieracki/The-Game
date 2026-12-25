STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225
GOAL: strona przebiegu gpu3d pokazuje 10 najwolniejszych testów z czasem i ostrzega, gdy test przekracza próg, zanim job zbliża się do limitu (runda 2: usunięcie błędu CI z rundy 1, zegar i podsumowanie działają także bez katalogu src-tauri i bez checkoutu).
ZMIANY/COMMIT: gałąź claude-wip/d5-gpu3d-wolne, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-gpu3d-wolne. Baza runu 9acda14d3296bcd02a0133d9fa110ae2d27d10da. SHA commita rundy 2 jest w polu commit wyniku (ten sam commit zawiera ten raport). Allowlista runu 2: .github/workflows/tauri-gpu3d.yml; tools/rust-testy-po-lint.mjs (strażnik, trzecia reguła); tools/rust-testy-po-lint.test.mjs (jego test); tools/gpu3d-czasy.test.mjs (asercja workflow zmieniona do nowej formy podsumowania, plik w tools/); katalog runu. Nie zmieniano: gra/, src-tauri/, rust-port/, pliku frontend-v2.yml, tools/gpu3d-czasy.mjs, tools/bramki-przed-push.map.json. Reszta wyniku rundy 1 bez zmian (pomiar, próg 30 s, limit 30 min, pozostałe kroki workflow).
RUNDY: 2/5
NASTĘPNY KROK: orkiestrator: (1) decyzja o frontend-v2.yml, patrz BLOKADY pkt a; (2) pierwszy przebieg tauri-gpu3d.yml na tym kodzie (nie uruchamiany przeze mnie) potwierdza na runnerze krok zegara i podsumowanie; (3) następnie Evaluator i Final Control rundy 2.
DEPLOY/PUSH: NIE WYKONANO

## 1. Poprawki z dopisku rundy 2

P1 (zegar przed checkoutem): krok „Job clock start” (.github/workflows/tauri-gpu3d.yml:144) dostaje `working-directory: ${{ github.workspace }}`. Krok biegnie przed checkoutem, a domyślny katalog joba (src-tauri) powstaje dopiero z checkoutu. Workspace istnieje przed checkoutem. Komentarz nad krokiem opisuje powód. Zegar nadal startuje pierwszy, GPU3D_JOB_START trafia do GITHUB_ENV.

P2 (podsumowanie odporne na brak checkoutu, Node i pliku czasów): krok „Timing summary” (tauri-gpu3d.yml:219) nadal ma `if: always()` i `continue-on-error: true`, a teraz także `working-directory: ${{ github.workspace }}`. Krok sprawdza po kolei: (a) czy istnieje tools/gpu3d-czasy.mjs (brak = checkout nie skończył); (b) czy `node` jest w PATH (brak = Setup Node nie skończył); (c) czy plik czasów istnieje i nie jest pusty (brak = testy nie ruszyły). Każdy brak daje jedno zdanie na stdout i w $GITHUB_STEP_SUMMARY oraz kod 0. Przy kompletnych danych wywołuje podsumuj z tymi samymi argumentami co wcześniej (ścieżka przez $SCRIPT i $TIMES).

P3 (kontrola klasy w strażniku tools/, z testem): w tools/rust-testy-po-lint.mjs dodano trzecią regułę (jobDefaultWorkingDirectory, checkWorkingDirectory). Reguła: krok `run:` przed pierwszym `actions/checkout` w jobie z domyślnym `defaults.run.working-directory` musi mieć własne `working-directory`, chyba że domyślny katalog to `.`, `${{ github.workspace }}` albo `${{ runner.temp }}` (istnieją przed checkoutem). actionlint tego nie sprawdza. Testy w tools/rust-testy-po-lint.test.mjs: 5 testów reguły plus mutacja na prawdziwym pliku (usunięcie working-directory z kroku zegara czerwieni strażnik).

Przegląd wszystkich workflow: strażnik sprawdza 12 plików, 28 jobów. Przed poprawką reguła trafia 1 raz (tauri-gpu3d.yml, „Job clock start”), po poprawce 0 (`node tools/rust-testy-po-lint.mjs`: jobs=28 test-steps-after-lint=11 violations=0). Szerszy wariant (krok `always()` po checkoutcie bez własnego working-directory) trafia w frontend-v2.yml:262 („Check the reads of the node steps against paths”). Ten wariant NIE jest objęty regułą, patrz BLOKADY pkt a.

## 2. Pomiar lokalny (P4)

Kroki wyciągnięte z workflow (przed poprawką: gpu3d-base.yml z HEAD; po poprawce: worktree) uruchomione przez bash --noprofile --norc -eo pipefail z cwd równym working-directory kroku, w symulowanych katalogach joba. Skrypt: /tmp/claude-0/s/978716030049/scratchpad/p4-r2/p4.mjs, wynik: /tmp/claude-0/s/978716030049/scratchpad/p4-r2/p4-output.txt. Brak katalogu cwd daje w Node błąd ENOENT, czyli ten sam stan, który w CI pokazał komunikat „No such file or directory”.

| przypadek | wersja | cwd kroku | wynik |
|---|---|---|---|
| S1 zegar, bez checkoutu | przed | src-tauri (brak) | ENOENT, jak przebieg 51734268321 |
| S2 zegar, bez checkoutu | po | workspace | exit 0, GPU3D_JOB_START ustawione |
| S3 zegar, po checkoucie | po | workspace | exit 0, GPU3D_JOB_START ustawione |
| S4 podsumowanie, normalne (checkout, czasy) | po | workspace | exit 0, raport podsumuj: 10 wierszy, ostrzeżenie budżetu „5.0 min left” (start ustawiony na 25 min wstecz) |
| S5 podsumowanie, checkout padł | po | workspace | exit 0, jedno zdanie o braku skryptu |
| S6 podsumowanie, checkout padł | przed | src-tauri (brak) | ENOENT (drugi, mylący błąd) |
| S7 podsumowanie, brak node | po | workspace | exit 0, jedno zdanie |
| S8 podsumowanie, brak pliku czasów | po | workspace | exit 0, jedno zdanie |
| S9 podsumowanie, pusty start joba | po | workspace | exit 0, raport podsumuj |

Każdy przypadek oczekujący kodu 0 dał 0. Przypadki S1 i S6 pokazują błąd, który poprawka usuwa.

## 3. Testy i bramki

- node --test tools/rust-testy-po-lint.test.mjs: 29/29 (było 23; dodane 6).
- node --test tools/gpu3d-czasy.test.mjs: 22/22 (asercja workflow zaktualizowana).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 387 pass, 0 fail.
- actionlint .github/workflows/*.yml: rc 0 (wszystkie workflow).
- node tools/rust-testy-po-lint.mjs: violations=0 (po poprawce); 1 przed poprawką (sprawdzone na kopii HEAD).
- node tools/i18n/check-new-code-en.mjs --base 9acda14d3296bcd02a0133d9fa110ae2d27d10da: 0 trafień, 814 linii w 7 plikach.
- git diff --check: rc 0.
- Cargo: nie uruchamiano (zmiana nie dotyka src-tauri ani rust-port), CARGO_TARGET_DIR nie powstał, nic do usunięcia. npm ci nie było potrzebne.
- Pliki zmienione w commicie: tylko cztery pliki z allowlisty plus raport. git add wykonano per plik, bez git add -A.

## 4. Ustalenia w czasie pracy

- Reguła pokrywa kroki PRZED checkoutem, zgodnie z dopiskiem P3. Kroki po checkoucie z `always()` nie są objęte (test „run steps after the checkout are outside this rule” dokumentuje tę granicę). Summary w gpu3d jest chroniony przez P2 (własny working-directory) i sprawdzony w P4 (S5, S6, S7), nie przez regułę.
- tools/gpu3d-czasy.mjs bez zmian: podsumuj już obsługuje brak pliku czasów (kod 0, „No timing data”). Krok powłoki nie dubluje tej obsługi poza jednym zdaniem.

## 5. Blokady i decyzje

a) DECYZJA ORKIESTRATORA: .github/workflows/frontend-v2.yml:262-263, krok „Check the reads of the node steps against paths”, ma `if: always()` po checkoucie, nie ma własnego working-directory, a job ma domyślny `src-tauri/frontend-v2`. Gdy checkout padnie, krok padnie na tym samym błędzie co zegar w rundzie 1. Sąsiedni krok „Check the web pins named by the node steps” w tym samym pliku ma już `working-directory: .`, więc poprawka to jedna linia wg tego wzoru. Nie zrobiono jej, bo plik jest poza allowlistą rundy 2 i dopisek dotyczy tylko tauri-gpu3d. Do wyboru: (1) poszerzyć allowlistę o frontend-v2.yml, dodać `working-directory: .` i rozszerzyć regułę o `always()`; (2) zostawić jako znany dług z tym opisem.
b) ATRYBUCJA COMMITA: dopisek polecał trailer `Co-Authored-By: Claude <noreply@anthropic.com>`. Commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`, bo tak wymaga atrybucja tej sesji. Orkiestrator decyduje, czy trailer zmienić.
c) Zachowania GitHub Actions nie sprawdzono lokalnie: że ${{ github.workspace }} istnieje przed checkoutem (w praktyce tak) i że always() uruchamia krok po nieudanym checkoutie. Potwierdzi to dopiero pierwszy przebieg tauri-gpu3d.yml na tym kodzie. Przebiegu nie uruchamiano (zakaz rerunów CI).
d) Nazwa testu zadania w rejestrze (poz. 74, 157 s dla window_frames_do_not_accumulate_gpu_resources) z rundy 1 nadal wymaga korekty przez orkiestratora. Rejestr jest poza allowlistą.

## 6. Granice

Bez push, merge, PR, deployu i rerunów CI. Bez zmian w gra/ (web czytany tylko przez git show, nie był potrzebny). Bez zmian w src-tauri/ i rust-port/. Worktree tematu nie usunięto.
