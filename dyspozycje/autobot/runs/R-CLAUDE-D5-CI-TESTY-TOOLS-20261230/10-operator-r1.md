STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-TOOLS-20261230
GOAL: Każdy plik tools/**/*.test.mjs biegnie w CI przy zmianie, która może go zepsuć, a nowy plik testu wchodzi do CI sam.
ZMIANY/COMMIT: branch claude-wip/d5-testy-tools, baza f690d5664b. Commity: 8f28c2e4c2 (workflow + mapa), 2a7183bc61 (pusty plik testowy czerwieni), 3ca5c556cf (nazwa testu pustego pliku = ścieżka). Końcowy SHA: 3ca5c556cfbbd364bdd202236fac96dbde0e7182.
  Allowlista: NOWY .github/workflows/tools-testy.yml; tools/bramki-przed-push.map.json (+4 linie: wpis workflowy tools-testy.yml, tylko-CI z powodem); katalog runu. Nie zmieniono: żadnego pliku *.test.mjs, żadnego istniejącego workflow, gra/, WERSJE.md, tauri-gpu3d.yml, code-language.yml, check-new-code-en.
  Raport 10-operator-r1.md jest niezacommitowany (artefakt Write w worktree).

TESTY:
  J1 (spis, CI przed zmianą, plik:linia; czas = wall lokalnie, izolowany, na 4 rdzeniach z innymi tematami):
    - bramki-przed-push.test.mjs (65 testów, 1.78 s): code-language.yml:47. Czyta .github/workflows/*.yml, Cargo.toml (wszystkie crate), .github/scripts/web-pins.tsv, git (HEAD, baza).
    - cargo-lock-wersje.test.mjs (9, 0.11 s): tauri-windows-check.yml:136. Fixtury w tmp; brak odczytu repo poza tools/ (wg przeglądu literałów).
    - cargo-locked-check.test.mjs (18, 0.56 s): cargo-locked.yml:50. Potrzebuje cargo (spawnSync 'cargo', generate-lockfile z zależnością ryu, prawdopodobnie sieć do indeksu crates.io). Nie potwierdzono bez sieci.
    - check-web-compare-high.test.mjs (21, 0.38 s): BRAK w CI. Czyta rust-renderer.yml, rust-port/renderer/tests/gpu_web_compare.rs, high-exceptions.txt.
    - check-web-pins-ci.test.mjs (9, 0.42 s): frontend-v2.yml:154. Używa git (fixtury na płytkim klonie, bez sieci).
    - ci-raport.test.mjs (24, 0.14 s): BRAK w CI. Fixtury w ci-raport-fixtures/; adresy fixture.invalid, bez sieci.
    - gpu3d-czasy.test.mjs (22, 0.35 s): BRAK w CI. Czyta .github/workflows/tauri-gpu3d.yml, tools/gpu3d-czasy-probki/.
    - msrv-spojnosc.test.mjs (24, 0.22 s): msrv.yml:68 oraz cargo-locked.yml:51. Czyta .github/workflows, Cargo.toml, rust-port/*/Cargo.toml, src-tauri.
    - rust-lint-coverage.test.mjs (35, 0.20 s): rust-lint.yml:62. Fixtury; bez odczytu repo.
    - rust-testy-po-lint.test.mjs (29, 0.13 s): rust-engine.yml:247 oraz rust-renderer.yml:491. Czyta .github/ (workflows, scripts), src-tauri.
    - tauri-windows-check.test.mjs (53, 0.19 s): BRAK w CI. Czyta .github/workflows/tauri-windows-check.yml i src-tauri/frontend-v2/public/map3d/input.js.
    - web-compare-lokalnie.test.mjs (28, 0.30 s): BRAK w CI. Uruchamia bash (rust-port/renderer/tools/web_compare/run.sh, build-web.sh), czyta bramki-przed-push.map.json.
    - web-compare-pin.test.mjs (3, 0.12 s): rust-renderer.yml:231. Czyta .github/scripts/web-pins.tsv, rust-renderer.yml, build-web.sh.
    - web-compare-podsumowanie.test.mjs (31, 0.39 s): BRAK w CI. Czyta rust-renderer.yml, gpu_web_compare.rs.
    - i18n/check-new-code-en.test.mjs (112, 18.73 s): code-language.yml:42. Używa git w repo tymczasowych i klonach --depth 1 (file://); nie wymaga pełnej historii.
    Razem: 15 plików, 483 testy, 0 pominiętych. Od CI przed zmianą: 9 plików; 6 bez żadnego miejsca w CI (check-web-compare-high, ci-raport, gpu3d-czasy, tauri-windows-check, web-compare-lokalnie, web-compare-podsumowanie) = zgodne z zleceniem.
    Uwaga: tools/clean-test-binaries.test.sh (bash, nie .mjs) nie jest w żadnym workflow; poza zakresem zlecenia.

  J2 (jeden job, wzorzec, nie lista): workflow tools-testy.yml, job tools-testy. Wyszukanie find tools -name '*.test.mjs' (rekurencyjnie, obejmuje tools/i18n/). Jeden proces node na plik (node --test <plik>), bo node 22 nie nazywa plików w raporcie. Uzasadnienie wyboru workflow: nowy workflow zamiast code-language.yml (zakaz zmian w KOD-EN, poz. 97; code-language ma timeout 5 min i blokujący job). Nie wydłużano żadnego istniejącego joba.

  J3 (paths): brak filtra paths; zdecydowane pomiarem kosztu: job trwa ok. 25-45 s wall (16-17 s CPU), a pełna lista odczytów to co najmniej: .github/**, Cargo.toml/**, rust-port/**, src-tauri/**, rust-port/renderer/**, plus .github/scripts. Lista byłaby długa i łatwa do pominięcia. Zmiana czytanego pliku nie może ominąć joba.

  J4 (kontrola kompletności): krok liczy pliki z wyszukiwania i z indeksu git (git ls-files, regex ^tools/(.+/)?[^/]+\.test\.mjs$); różnica = czerwień. Brak plików = czerwień (sprawdzone: pusty katalog daje rc=1, "No tools/**/*.test.mjs files found"). Plik z zerową liczbą testów = czerwień. Liczba uruchomionych plików musi równać się liczbie znalezionych. Wynik: "Files run: 15 of 15. Tests: 483, pass: 483, skipped: 0".

  J5 (podwójne wykonania po zmianie, decyzja: NIC nie usunięto): 9 plików biegnie w CI już teraz i nowy job też (9 dodatkowych wykonań, ok. 23 s wall na przebieg wg pomiaru izolowanego, z tego check-new-code-en 18.7 s). 6 plików, które nie biegły nigdzie, biegnie teraz po raz pierwszy. Usunięcie tylko tam, gdzie wyzwalacz pokrywa:
    - check-new-code-en (code-language.yml:42) i bramki-przed-push (code-language.yml:47): zostawione. code-language.yml jest w zakresie poz. 97 (BRAMKA-KOD-EN-NA-WIP, w toku w innym temacie); zlecenie zakazuje dotykania check-new-code-en.
    - check-web-pins-ci (frontend-v2.yml:154): zostawione. Krok jest w jobie z sondą pinów (CI_WEB_PINS_PROBE_LOG) i łańcuchem strażnika check-web-pins-ci --job frontend-v2; usunięcie zmienia ten strażnik.
    - msrv-spojnosc (msrv.yml:68, cargo-locked.yml:51): zostawione. Dubel msrv/renderer to poz. D5-86 (CI-MSRV-RENDERER-DUBEL, oczekuje).
    - rust-testy-po-lint (rust-engine.yml:247, rust-renderer.yml:491): zostawione. Dubel renderera to poz. D5-93 (CI-RENDERER-TESTY-DWA-RAZY, oczekuje).
    - web-compare-pin (rust-renderer.yml:231): zostawione, ten sam powód (rust-renderer, D5-93).
    - cargo-locked-check (cargo-locked.yml:50): zostawione. Test woła cargo; cargo-locked.yml ma przypiętą wersję Rust, a runner ubuntu-latest nie.
    - cargo-lock-wersje (tauri-windows-check.yml:136), rust-lint-coverage (rust-lint.yml:62): zostawione. Koszt 0.1-0.2 s; oba workflow poza tym zakresem; zlecenie pozwala usuwać tylko z uzasadnieniem.
    Do decyzji właściciela (nie blokuje): po zaakceptowaniu nowego joba można usunąć dubel msrv/renderer/rust-testy-po-lint w osobnym temacie D5-86/D5-93, bo wyzwalacz nowego joba je pokrywa.

  J6 (mapa, workflow, actionlint): wpis "tools-testy.yml" w sekcji workflowy (lokalne: [], tylkoCI z powodem). bramki-przed-push.test.mjs: 65/65 zielone. actionlint (1.7.12, lokalny plik): rc=0 dla pliku i dla całego .github/workflows. Nowy workflow: permissions contents: read; concurrency tools-testy-${{ github.workflow }}-${{ github.ref }} z cancel-in-progress true (jak actionlint.yml); timeout-minutes 5 (pomiar: 24-45 s wall, 16-17 s CPU; margines ok. 6-12x). Uwaga: nazwa joba "Tools tests (node --test, every tools/**/*.test.mjs)" powinna zostać dodana do wymaganych kontroli (branch protection) przez właściciela; to ustawienie poza repo.

  J7 (mutacje, w świeżym płytkim klonie, każda cofnięta kopią pliku, bez git checkout):
    A. tauri-windows-check.yml:117 bez --all-targets: krok CZERWONY (rc=1), tools/tauri-windows-check.test.mjs: pass 460, fail 23. Po cofnięciu cmp identyczny.
    B. nowy plik tools/zz-mutacja-b.test.mjs z błędem (bez zmiany workflow, plik w indeksie): CZERWONY (rc=1), "Tools test failed".
    C. nowy pusty plik tools/i18n/zz-mutacja-c.test.mjs (bez testów): CZERWONY (rc=1), "registers no tests (nothing ran)". Naprawa w 2a7183bc61 i 3ca5c556cf: Node nazywa wynik pliku bez testów ścieżką z argumentu; pierwotna wersja sprawdzała nazwę bazową i przepuszczała ten przypadek (wykryte w mutacji, zielone przed poprawką).
    D. nowy plik z test.skip: ZIELONY, pominięcie nazwane w logu ("skipped in tools/zz-mutacja-d.test.mjs: ok 1 - zz D # SKIP"), skipped=1.
    E. plik tools/zz-mutacja-e.test.js (rozszerzenie spoza wzorca .test.mjs): nie jest uruchamiany, bez czerwieni. Ryzyko resztkowe zgodne ze zleceniem (wzorzec *.test.mjs); zapisane.
    Wszystkie mutacje wykonano w klonie, nie w worktree; worktree bez zmian poza commitami.

  J8 (bramki, uruchomione w worktree i w świeżym klonie):
    - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 15 plików, tests 483, pass 483, fail 0, skipped 0 (log: /tmp/claude-0/s/978716030049/scratchpad/d5-post-all.log).
    - Krok workflow w świeżym klonie --depth 1 (branch claude-wip/d5-testy-tools, końcowy SHA): rc=0, 15 of 15 plików, 483 testów, 0 pominiętych. Czas 24.5 s wall, 16.5 s user, 5.8 s sys.
    - actionlint (cały .github/workflows): rc=0.
    - check-new-code-en --mode error --base f690d5664bb2f57d88b780124c50a45bcef35382: rc=0, 0 trafień, 101 linii w zakresie w 1 pliku (plik workflow), 4 własne commity.
    - git diff --check f690d5664bb2f57d88b780124c50a45bcef35382 HEAD: rc=0.
    - Pomiar PRZED (ten sam sprzęt, ta sama gałąź bazowa): node --test wszystkich plików: 15.96 s wall, 13.1 s user; suma pojedynczych plików 24.6 s wall. Wynik: 483 testy, 0 błędów.
    - Pomiar PO: patrz wyżej (24.5 s wall / 16.5 s user; jeden przebieg pod obciążeniem innych tematów 45.2 s wall / 17.1 s user). Różnica CPU przed/po jest w granicach szumu, bo zakres testów się nie zmienił; nowy job dokłada tylko czas checkout i setup-node (nie mierzono w CI).
    - Cargo: CARGO_TARGET_DIR=.../wt-testy-tools/.target ustawiono dla testów cargo; katalog .target nie powstał (sprawdzone), nic do usunięcia.

BLOKADY: brak. Jedyne ograniczenia: (1) nazwa nowego joba wymaga wpisania do wymaganych kontroli przez właściciela (poza repo); (2) dubel check-new-code-en i bramki-przed-push w code-language.yml zostaje do czasu zamknięcia poz. 97; (3) dubele msrv/renderer czekają na D5-86/D5-93; (4) plik *.test.js nie jest objęty wzorcem.

RUNDY: 1/5 (wszystkie etapy tej rundy: pomiar PRZED, zmiany (3 commity), mutacje A-E, pomiar PO; poprawki 2a7183bc61 i 3ca5c556cf wynikły z mutacji C w tej samej rundzie).

NASTĘPNY KROK: Evaluator: sprawdzić workflow tools-testy.yml, mapę (wpis tools-testy.yml) i wyniki mutacji A-E w klonie; ocenić decyzje J5 (zero usunięć z uzasadnieniem) i ryzyko E. Final Control po ocenie. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
