> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17-final-control-r2 — R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224
GOAL: Wynik testów CPU i GPU renderera jest widoczny w każdym przebiegu, także gdy fmt lub Clippy są czerwone, a job nadal kończy się czerwono. Runda 2 Final Control: rozstrzygnięcie zarzutów 1 i 2 oraz ponowny pomiar kryteriów końca na stanie 7f7f2b67604adca896d946af43acde5786d7ffcf.

ZMIANY/COMMIT:
- Stan badany: 7f7f2b676 (tip claude-wip/d5-testy-po-clippy, detached worktree /tmp/claude-0/s/978716030049/scratchpad/fc-TESTY-PO-CLIPPY-20261224-r2, usunięty po badaniu). Baza b4bb94000836e27dfbe3c399d94e2ef7c046a61a; merge-base ze stanem potwierdzony.
- Zakres (git diff --name-only b4bb940 HEAD): .github/workflows/{bridge-contract,msrv,rust-engine,rust-lint,rust-renderer,tauri-gpu3d}.yml, tools/rust-testy-po-lint.mjs, tools/rust-testy-po-lint.test.mjs, tools/bramki-przed-push.map.json, katalog runu. Wszystkie w allowliście z 00-dispatch.md. Poza zakresem: 0 plików (gra/ 0, WERSJE.md 0, pliki deployu 0). git status czysty.
- Final Control nie zmienił kodu i nie commitował. Raport zapisany jako nieśledzony plik w /home/user/The-Game (bez commita, bez push).

KRYTERIA KOŃCA — źródło: C1–C6 z 00-dispatch.md. Dopiski rund (10-operator-r1, 12-obrona-r1, 14-operator-r2, 16-obrona-r2) nie dodają nowych numerowanych kryteriów; 16-obrona-r2 dodaje tylko odpowiedzi na zarzuty 1 i 2.

TABELA KRYTERIÓW (pomiar na 7f7f2b676):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| C1: w jobie linux rust-renderer testy (CPU, lavapipe, GPU) po czerwonym fmt/Clippy, warunek steps.<id>.outcome, bez always() | Odczyt YAML: rust-renderer.yml l.89 Format check bez if; l.95 i l.99 Clippy (CPU/gpu) `(success() || failure()) && steps.rust.outcome == 'success'`; l.109 Tests (CPU only) to samo; l.114 Install Mesa lavapipe (id: lavapipe, l.113) to samo; l.119 Tests gpu `(success() || failure()) && steps.lavapipe.outcome == 'success'`. `grep -n always()` w tych krokach: brak. | spełnione (warunek statyczny). Skutek w CI: niezmierzalny lokalnie, patrz sekcja NIEZMIERZALNE |
| C2: czerwony krok czerwieni job, bez continue-on-error | `grep -nE "^\s*continue-on-error:" .github/workflows/*.yml` → 0 trafień. `grep -n "always()"`: tylko frontend-v2.yml:236 i rust-renderer.yml:323 (upload artefaktów, poza testami, bez zmian w tym temacie). | spełnione (statycznie). Skutek w CI: niezmierzalny lokalnie |
| C3: przegląd rust-engine, rust-lint, tauri-gpu3d, msrv, bridge-contract; zmiana tam, gdzie ta sama klasa i prosty warunek; reszta opisana | Dump wszystkich jobów 6 plików (skrypt odczytu kroków, id/if/run). Zmienione miejsca: msrv.yml:98 (engine, Check bridge contract target), msrv.yml:153 (src-tauri, Check feature gpu3d); bridge-contract.yml:102; rust-lint.yml Clippy w view-model, client, web-compare-engine-inputs i src-tauri (2 kroki, wszystkie z warunkiem); rust-engine.yml testy i smoke w linux (l.86, 92, 98, 113), i18n (l.144), windows (l.210, 216, 228); tauri-gpu3d.yml:99 (Guard). Opisane, nie zmienione: rust-engine.yml Clippy l.101 i Benchmark l.105 (linux), Clippy l.147 (i18n), Clippy l.219 i Benchmark l.223 (windows) — `success() || failure()` bez steps.rust.outcome: biegną po nieudanej instalacji Rust i dają drugi błąd, ale nie ukrywają wyniku (klasa inna niż C3, stan sprzed tematu). windows readback (rust-engine.yml l.191–197) — warunek narzędzi (rustc/cargo/rustup), nie niezależny wynik. msrv.yml libs — fail-fast: false, osobne joby. | spełnione (lista podana; zmiany tam, gdzie klasa) |
| C4: pełny przebieg z czerwonym Clippy mieści się w timeout-minutes; liczby z prawdziwych przebiegów (gh api, tylko odczyt) | `gh api repos/maciejsieracki/The-Game/actions/runs/<id>/jobs` dla sześciu zielonych przebiegów, job "Format, clippy and tests (no GPU)": całość 797, 1065, 854, 804, 1054, 784 s (runy 51677271171, 51675582025, 51670077299, 51664311903, 51659917698, 51657566815). Testy CPU 223–320 s, testy GPU 456–636 s. timeout-minutes: 30 = 1800 s; zapas przy najdłuższym 1065 s to 735 s. Zgodne z komentarzem rust-renderer.yml l.62–72. | spełnione dla ścieżki zielonej (zmierzone). Ścieżka czerwona: patrz NIEZMIERZALNE |
| C5: strażnik w tools/ z testem; krok testów po fmt/Clippy w tym samym jobie musi mieć warunek; mutacja (usunięcie if) czerwieni; bez nowych zależności; wyjątki jawne | `node --test tools/rust-testy-po-lint.test.mjs` → tests 23, pass 23, rc=0. `node tools/rust-testy-po-lint.mjs` → `razem: jobs=26 test-steps-after-lint=11 violations=0`, rc=0. Mutacje na kopiach w scratchpadzie (worktree nietknięte): (m1) usunięcie if z "Tests (CPU only)" w rust-renderer.yml → `FAIL ... no 'if:'`, rc=1; (m2) usunięcie if z "Test groups are up to date" w rust-engine.yml → FAIL, rc=1; (m3) continue-on-error: true na "Tests (i18n)" → `continue-on-error would hide a red result`, rc=1. Test file ma też mutacje na prawdziwym pliku (l.75, 84, 96, 216). Strażnik bez zależności (node:fs, node:path, node:url). Wyjątki: brak, nie są potrzebne. | spełnione |
| C6: actionlint; `node --test tools/*.test.mjs tools/i18n/*.test.mjs`; KOD-EN z --base BAZA; git diff --check zielone | `actionlint .github/workflows/*.yml` → rc=0, bez komunikatów. `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → tests 263, pass 263, fail 0, rc=0. `node tools/i18n/check-new-code-en.mjs --mode error --base b4bb94000836e27dfbe3c399d94e2ef7c046a61a` → 0 hit(s), 0 warning(s), rc=0 (662 linii in-scope w 8 plikach; liczba większa niż w 14-operator-r2, bo zakres obejmuje późniejsze commity raportów). `git diff --check b4bb940 HEAD` → rc=0. Dodatkowo `node tools/rust-lint-coverage.mjs` → pokryte=7 wyjatki=1 brak=0 nieaktualne=0, rc=0. | spełnione |

Zakres i plan testów z dispatchu: cargo niepotrzebne (zmiany tylko YAML i JS); katalog .target nie powstał (sprawdzone `ls -d .target` → brak).

NIEZMIERZALNE (osobno, z powodem):
1. Zachowanie warunków GitHub Actions w CI (C1, C2, C3 w skutku): że testy biegną po czerwonym fmt/Clippy, że czerwony krok czerwieni job, że krok nie biegnie po nieudanym checkout lub instalacji Rust. Lokalnie da się zmierzyć tylko YAML i actionlint; actionlint sprawdza składnię i istnienie id, nie semantykę warunku. Potwierdzi to dopiero przebieg CI po push. Agenci nie pushują (dispatch, GRANICE). Zgodnie z regułą przeciw samooszukiwaniu raport nie twierdzi tego jako zmierzonego faktu.
2. Czas ścieżki czerwonej (C4): nie istnieje przebieg CI z czerwonym Clippy na nowym kodzie. Zmierzono tylko ścieżkę zieloną, która wykonuje te same kroki; czerwona ścieżka jest wnioskiem, zapisanym w komentarzu rust-renderer.yml jako przewidywanie.

ZARZUTY (numer = numer zarzutu z dispatchu rundy 2):

1. NAPRAW (już wykonane w 7f7f2b676, zweryfikowane).
   Zarzut trafny. C3 mówi o „wcześniejszym, niezależnym kroku, który ukrywa wynik późniejszego”, a nie tylko o testach, więc uzasadnienie z 14-operator-r2 BLOKADY pkt 3 („klasa nie dotyczy testów”) było błędne. Dwa cargo check są niezależne.
   Stan: msrv.yml:85 i msrv.yml:139 — `id: rust` na instalacjach Rust (engine i src-tauri). msrv.yml:98 — warunek na „Check bridge contract target” (engine). msrv.yml:153 — `if: (success() || failure()) && steps.rust.outcome == 'success'` na „Check feature gpu3d” (l.152). Numery z zarzutu (148–149) były sprzed poprawki.
   Ścieżki: czerwony „Check default features” (l.146) → gpu3d biegnie. Nieudana instalacja Rust (outcome failure/skipped) → gpu3d nie biegnie, więc nie dokłada drugiego błędu. actionlint rc=0.
   Orzeczenie: NAPRAW.

2. NAPRAW (już wykonane w 7f7f2b676, zweryfikowane).
   Zarzut trafny: krok „Test leaves the repository unchanged” biegł po nieudanym checkout i instalacjach, a „git status czysty” z 14-operator-r2 nie było zmierzone.
   Stan: bridge-contract.yml:94 — `id: bridge` na kroku testu mostu. bridge-contract.yml:102 — `if: (success() || failure()) && steps.bridge.outcome != 'skipped'`. Komentarz l.96–100 opisuje warunek.
   Ścieżki: checkout padł → bridge skipped → kontrola skipped. Instalacja Rust lub fetch padły → bridge skipped → kontrola skipped. Test mostu czerwony → outcome failure → kontrola biegnie (zamierzone: kontrola ma działać po czerwonym teście). Anulowanie → success() i failure() fałszywe → kontrola skipped.
   Wybór `!= 'skipped'` zamiast `== 'success'` jest uzasadniony celem kroku. Samo `id` na Checkout nie wystarczyłoby, bo krok puszczałby się po nieudanej instalacji Rust i fetchu.
   Dowód: actionlint rc=0. Mutacja `steps.brdige.outcome` na kopii → actionlint rc=1 (`property "brdige" is not defined`), czyli id są sprawdzane.
   Orzeczenie: NAPRAW.

NOTES (nie blokują integracji, defenseNeeded=false):
N1. Poza tym tematem, sprzed zmiany (pre-existing): rust-engine.yml Clippy (l.101 linux, l.147 i18n, l.219 windows) i Benchmark profile compile (l.105 linux, l.223 windows) mają `success() || failure()` bez steps.rust.outcome. Po nieudanej instalacji Rust dają drugi, mylący błąd. Nie ukrywają wyniku, więc nie są klasą C3. Kandydat do osobnego tematu (rozszerzenie opisu o i18n i windows, których 14-operator-r2 nie wymienia osobno).
N2. Strażnik sprawdza tylko pary LINT → TEST. Pary LINT → LINT (Clippy po Format check w rust-lint.yml i rust-engine.yml) nie są objęte strażnikiem; zmiany w rust-lint.yml są zweryfikowane przeglądem i actionlint. Do ewentualnego rozszerzenia w osobnym temacie.
N3. Zakres CI strażnika: job guard w rust-engine.yml i rust-renderer.yml uruchamia się przy zmianach ścieżek renderera, silnika i samego strażnika. Zmiana innego workflow (np. msrv.yml) nie uruchamia guardu w CI; kontroluje to tylko bramka lokalna rust-testy-po-lint (opisane w 10-operator-r1 BLOKADY pkt 5).
N4. rust-lint.yml jest we wspólnym obszarze z poz. 72. Dispatch dopuszcza dotknięcie pliku tylko wtedy, gdy C3 tego wymaga. Zmiany mieszczą się w klasie C3 (Format check ukrywa Clippy, ten sam warunek), ale przy scalaniu z poz. 72 trzeba sprawdzić konflikt.
N5. Liczby w 14-operator-r2 (KOD-EN: 610 linii, 4 pliki) nie zgadzają się z obecnym pomiarem (662, 8 plików), bo zakres obejmuje późniejsze commity raportów. Wynik (0 trafień) jest ten sam. Bez wpływu na werdykt.
N6. Trailer Co-Authored-By w commitach to „Claude Haiku 5.5” (zgodnie z regułą atrybucji sesji), a nie wiersz literalny z dispatchu. Nie jest kryterium K1; operator zaznaczył to w raporcie.
N7. Krok „Windows runner and toolchain readback” (rust-engine.yml l.191–197) nie jest niezależnym testem: jego awaria oznacza zepsuty toolchain, który i tak wywróciłby fmt i testy. Pozostawiony bez warunku, świadomie.

ORZECZENIA ZBIORCZE:
- Zarzut 1: NAPRAW. Zarzut 2: NAPRAW.
- Kryteria K1: C1–C6 spełnione na pomiarze (C1 i C2 statycznie; C4 dla ścieżki zielonej). Część skutków CI niezmierzalna lokalnie (sekcja NIEZMIERZALNE), nie jest to wada kodu.
- Werdykt: PASS-WITH-NOTES. defenseNeeded=false, bo żadna uwaga nie wymaga poprawki przed integracją.

TESTY: patrz tabela K1 (actionlint rc=0; node --test 263/263 rc=0; guard 23/23 rc=0; guard na repo violations=0 rc=0; mutacje m1–m3 rc=1 każda; KOD-EN 0 hit rc=0; git diff --check rc=0; rust-lint-coverage rc=0). Cargo nie uruchamiano (zbędne), natywnej aplikacji nie uruchamiano, npm nie uruchamiano.

BLOKADY: brak blokad badania. Potwierdzenie zachowania warunków w CI wymaga push (decyzja właściciela, poza tym raportem). Nie wykonano pushu, merge'a, PR ani rerunu CI.

RUNDY: 2/5
NASTĘPNY KROK: Orkiestrator decyduje o dalszej bramce po READY_FOR_DEPLOY (integracja wg obiegu). Potwierdzenie przebiegiem CI wymaga osobnej decyzji właściciela (push). Opcjonalnie osobny temat dla N1.
DEPLOY/PUSH: NIE WYKONANO
