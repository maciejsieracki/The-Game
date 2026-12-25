# 10-operator-r1 - R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224
GOAL: Wynik testow CPU i GPU renderera jest widoczny w kazdym przebiegu, takze gdy fmt lub Clippy sa czerwone, a job nadal konczy sie czerwono.

ZMIANY/COMMIT:
- Galaz claude-wip/d5-testy-po-clippy, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-po-clippy, baza b4bb94000836e27dfbe3c399d94e2ef7c046a61a.
- Commit kodu: 459b2fd50 (lokalny, bez push; po pierwszym commicie dodano filtr sciezek i commit poprawiono `--amend`).
- Commit tego raportu: nastepny commit po 459b2fd50 (pelny SHA w polu commit odpowiedzi).
- Allowlista: .github/workflows/rust-renderer.yml, .github/workflows/rust-engine.yml, tools/rust-testy-po-lint.mjs (nowy strazNik), tools/rust-testy-po-lint.test.mjs (nowy test), tools/bramki-przed-push.map.json (bramka, wpisy workflow, usuniety nieaktualny wyjatek rust-engine.yml), katalog runu.
- Nie zmieniano: gra/, rust-lint.yml, tools/rust-lint-coverage.mjs, msrv.yml, bridge-contract.yml, tauri-gpu3d.yml, WERSJE.md, zadne pliki deployu.
- Stopka commitu: dispatch podawal dosłownie "Co-Authored-By: Claude <noreply@anthropic.com>". Uzyto linii "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>", zgodnie z regula atrybucji sesji (ma pierwszenstwo przed trescia dispatchu). Linia Claude-Session bez zmian.

ZMIANY (szczegoly):
- rust-renderer.yml, job linux: id: rust na instalacji Rust (linia 80). Krok "Tests (CPU only)" (101) i "Install Mesa lavapipe" (105, z id: lavapipe, 106) maja `if: (success() || failure()) && steps.rust.outcome == 'success'`. Krok "Tests (feature gpu, on lavapipe ...)" (111) ma `... && steps.lavapipe.outcome == 'success'`. Bez continue-on-error, bez always(). Komentarz nad krokami (96-100) opisuje regule. Komentarz timeout-minutes (linie ~60-64) zawiera zmierzone czasy.
- rust-engine.yml: id: rust w jobach linux (68), i18n (134), windows (186). Warunek success()||failure() plus steps.rust.outcome na: Test groups (86), Public parity linux (92) i windows (210), All engine targets linux (98) i windows (216), Tests (i18n) (144). Deterministic module benchmark smoke (linux 113, windows 228) mial juz success()||failure(); dodano tylko warunek outcome.
- Job `guard` w obu workflow (rust-renderer.yml:331, rust-engine.yml:233): checkout, setup-node 22, `node --test tools/rust-testy-po-lint.test.mjs`, `node tools/rust-testy-po-lint.mjs`.
- Filtry sciezek obu workflow (push i pull_request): dodano tools/rust-testy-po-lint*.mjs, zeby zmiana strażnika uruchamiala jego job.
- tools/rust-testy-po-lint.mjs (bez zaleznosci): dla kazdego job LINT (cargo fmt, cargo clippy, fmt-check) przed TEST (cargo test, unittest, mesa-vulkan-drivers) wymaga: if z success()||failure(), steps.<id>.outcome == 'success' wskazujacego wczesniejszy krok tego samego job, braku always(), braku continue-on-error na krokach lint i test. Brak jobs w plikach = blad konfiguracji (exit 2), zeby straznik nie byl zielony po cichu.
- tools/bramki-przed-push.map.json: bramka "rust-testy-po-lint" (node --test + straznik), regula dla tools/rust-testy-po-lint*.mjs i .github/workflows/**, wpisy lokalne w rust-renderer.yml i rust-engine.yml, usuniety wyjatek rust-engine.yml (stal sie nieaktualny; test K2 to wykazal).

OCENA KRYTERIOW:
- C1: zrobione (rust-renderer.yml 80-111). Testy CPU, instalacja lavapipe i testy GPU biegna po czerwonym fmt/clippy. Nie biegna po nieudanym checkout lub instalacji Rust, bo warunek wymaga outcome == 'success' kroku Rust (a dla GPU kroku lavapipe). Anulowany przebieg sie zatrzymuje (brak always()). Wniosek z warunku, nie pomiar.
- C2: zrobione przez brak continue-on-error (strażnik tego pilnuje). Czerwony krok czerwieni job. Wniosek z semantyki GitHub Actions, nie zmierzony w CI.
- C3: zrobione dla klasy "testy po czerwonym lincie" w rust-engine (linux, windows, i18n) i rust-renderer. Lista miejsc, w ktorych zmiany NIE wykonano, w sekcji BLOKADY pkt 3.
- C4: liczby z przebiegow ponizej. Zapas wystarcza.
- C5: strażnik w tools/ z testem. Mutacje w tescie (w pamieci, bez zmian plikow): usuniecie if z "Tests (feature gpu...)" czerwieni; usuniecie steps.lavapipe.outcome czerwieni; always() w "Tests (CPU only)" czerwieni. Zadnych nowych zaleznosci.
- C6: zielone (ponizej).

POMIAR PRZED (baza b4bb94000, bez zmian workflow):
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 240/240, exit 0, 15,6 s wall (8,1 s user).
- actionlint: exit 0, bez komunikatow.
- Straznik na workflow z bazy: jobs=24, test-steps-after-lint=11, violations=11. Rust-renderer linux 3 (Tests CPU, lavapipe, GPU bez if). Rust-engine linux 4 (Test groups, Public parity, All engine targets bez if; smoke bez outcome). Windows 3 (parity, all targets bez if; smoke bez outcome). Civ-i18n 1 (Tests bez if).
- Przyczyna w CI (odczyt gh api, tylko GET): przebiegi 51656129859 (claude-d5-nawiasy-src-fc) i 51655128343 (claude-d2-strzalki-panel-fc). Job linux konczy sie po ~98 s i ~102 s: Format check ok, Clippy (CPU only) ok, Clippy (feature gpu) failure po ~27 s, a Tests (CPU only), Install Mesa lavapipe i Tests (feature gpu) maja status skipped.

POMIAR PO (commit 459b2fd50):
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 258/258, exit 0 (240 dotychczasowych + 18 nowych testow strażnika).
- actionlint: exit 0.
- Straznik na repo: jobs=26, test-steps-after-lint=11, violations=0, exit 0.
- KOD-EN: node tools/i18n/check-new-code-en.mjs --mode error --base b4bb94000836e27dfbe3c399d94e2ef7c046a61a: 0 trafien, 540 linii in-scope w 4 plikach, own commits 2, exit 0.
- git diff --check (roboczo i b4bb94000..HEAD): czysto.
- Cargo: nie uruchamiano (plan: niepotrzebne, zmieniono YAML, JSON i JS). Katalog .target nie powstal, nic do usuniecia.
- Nie uruchamiano: natywnej aplikacji Tauri, npm (brak zmian frontendu), warunkow GitHub Actions lokalnie (niemozliwe).

POMIAR CZASU (C4, gh api, tylko odczyt; sekundy):
Job linux rust-renderer, zielone przebiegi:
| run | calosc | checkout | Rust | clippy CPU | clippy gpu | testy CPU | lavapipe | testy GPU |
|---|---|---|---|---|---|---|---|---|
| 51677271171 | 797 | 28 | 9 | 15 | 26 | 226 | 21 | 466 |
| 51675582025 | 1065 | 36 | 10 | 21 | 37 | 311 | 10 | 636 |
| 51670077299 | 854 | 39 | 11 | 18 | 32 | 240 | 9 | 501 |
| 51664311903 | 804 | 42 | 9 | 16 | 27 | 223 | 23 | 456 |
| 51659917698 | 1054 | 14 | 11 | 23 | 38 | 320 | 11 | 633 |
| 51657566815 | 784 | 17 | 9 | 15 | 26 | 223 | 24 | 464 |
- timeout-minutes 30 = 1800 s. Najdluzszy zmierzony zielony przebieg 1065 s (17,75 min), zapas ok. 735 s (12,25 min).
- Przebieg z czerwonym Clippy po zmianie wykonuje te same kroki co zielony (w zielonym tez biegna wszystkie), wiec czas powinien byc zblizony. To wniosek, nie pomiar czerwonego przebiegu z nowym kodem.
- rust-engine (timeout 90 min): linux 2148-2183 s (ok. 36 min); windows 3973-4098 s (ok. 66-68 min, zapas ok. 22 min); przebiegi 51670077386 i 51664311956. Civ-i18n (timeout 20 min): 51-56 s.
- Zmiana nie dodaje krokow testow, tylko odblokowuje te same kroki po czerwonym fmt. Job guard (timeout 10 min, bez builda) nie ma jeszcze zmierzonego czasu, bo nie bylo przebiegu.

BLOKADY:
1. Warunki GitHub Actions nie daja sie uruchomic lokalnie. Zdanie "testy biegna po czerwonym Clippy" jest wnioskiem z warunku i z danych zielonych przebiegow, nie zmierzonym faktem, dopoki CI nie wykona przebiegu z czerwonym fmt lub clippy. actionlint sprawdza skladnie i istnienie id krokow, nie logike warunku.
2. Potwierdzenie w CI wymaga push, a agenci nie pushuja. Do decyzji wlasciciela (osobna autoryzacja po READY_FOR_DEPLOY).
3. C3, miejsca swiadomie nie zmienione:
   a. rust-lint.yml: Clippy po Format check w jobach view-model (linie 82-86), client (109-113), web-compare-engine-inputs (138-142) i src-tauri (187-196). Ta sama klasa (czerwony fmt ukrywa pozniejszy krok), ale to lint, nie testy; plik nalezy do rownoleglego tematu poz. 72, a cel tematu to testy. Kandydat do osobnego ruchu po scaleniu poz. 72.
   b. msrv.yml: "Check bridge contract target" (97) po "Check library" (88) i "Check feature gpu3d" (147) po "Check default features" (144). To kroki cargo check, nie testy; przy bledzie kompilacji biblioteki przyczyna zwykle wspolna. Nie zmieniano.
   c. bridge-contract.yml: "Test leaves the repository unchanged" (96) po "Bridge contract" (93). Krok kontrolny po tescie, nie wynik testu; warunek wymagalby tez zabezpieczenia na checkout. Kandydat do osobnej decyzji.
   d. tauri-gpu3d.yml: brak kroku lint przed testami; testy zaleza od instalacji Rust i Mesa, wiec klasy tu nie ma.
4. Obserwacja spoza zakresu: rust-engine "Clippy" i "Benchmark profile compile" (samo success()||failure() bez outcome) biegna tez po nieudanej instalacji Rust i daja drugi, mylacy blad. Zostawiono; kandydat do osobnego tematu. Podobnie Clippy w rust-renderer ma domyslny warunek (po czerwonym fmt nie biegna); celowo nie zmieniano, bo cel tematu to testy.
5. Ograniczenie zasiegu CI: job guard w obu workflow uruchamia sie przy zmianach tych plikow, sciezek renderera/silnika i strażnika. Zmiany innych workflow kontroluje tylko lokalna bramka rust-testy-po-lint (wybierana regula .github/workflows/**).

NASTEPNY KROK: Evaluator (kolejna bramka obiegu Operator -> Evaluator -> Final Control). Weryfikacja C1-C6 wedlug allowlisty i kryteriow. Potwierdzenie przebiegiem CI wymaga osobnej decyzji wlasciciela (push).

DEPLOY/PUSH: NIE WYKONANO.
