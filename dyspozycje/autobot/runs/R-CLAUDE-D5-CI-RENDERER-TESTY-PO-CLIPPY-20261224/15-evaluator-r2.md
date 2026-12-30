# 15-evaluator-r2 - R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224
GOAL: Wynik testow CPU i GPU renderera jest widoczny w kazdym przebiegu, takze gdy fmt lub Clippy sa czerwone, a job nadal konczy sie czerwono.

ZMIANY/COMMIT:
- Oceniany commit: c06f1da15c0c6740518e34785f0eecb169256a08 (galaz claude-wip/d5-testy-po-clippy, HEAD). Baza: b4bb94000836e27dfbe3c399d94e2ef7c046a61a. Nic nie commitowano i nie zmieniano kodu.
- Zakres diffu wzgledem bazy (9 plikow kodu): .github/workflows/{rust-renderer,rust-engine,rust-lint,tauri-gpu3d,msrv,bridge-contract}.yml, tools/rust-testy-po-lint.mjs, tools/rust-testy-po-lint.test.mjs, tools/bramki-przed-push.map.json, katalog runu. Wszystko w allowliscie dispatchu (szesc workflow wymienionych w C3, strażnik z testem, map i katalog runu). gra/: 0 zmienionych plikow. Brak plikow spoza allowlisty.
- Ten raport (15-evaluator-r2.md) zapisany jako nieśledzony plik w worktree tematu; nie zostal zacommitowany.

ZMIANY (weryfikacja zakresu, przeczytany caly diff):
- rust-renderer.yml (job linux): id: rust (l.84); Clippy CPU (l.95) i Clippy gpu (l.99), Tests CPU (l.109), Install Mesa lavapipe (l.114, id lavapipe) maja `(success() || failure()) && steps.rust.outcome == 'success'`; Tests gpu (l.119) ma `steps.lavapipe.outcome == 'success'`. Brak always(), brak continue-on-error. Komentarz pomiarow l.62-70.
- rust-engine.yml: id: rust w jobach linux/i18n/windows; warunek na Test groups, Public parity, All engine targets, Tests (i18n), smoke (linux i windows). Job guard (l.~232) z node --test i straznikiem. Filtry sciezek rozszerzone o tools/rust-testy-po-lint*.mjs.
- rust-lint.yml: id: rust x4, warunek na pieciu krokach Clippy (w tym Clippy gpu3d w src-tauri).
- tauri-gpu3d.yml: id: rust, warunek na kroku Guard (l.99).
- bridge-contract.yml: warunek `success() || failure()` na "Test leaves the repository unchanged" (l.98), bez steps.<id>.outcome (patrz ustalenie 2).
- msrv.yml: id: rust (l.85, job engine), warunek na "Check bridge contract target" (l.98), bez zmian w src-tauri (patrz ustalenie 1).
- tools/rust-testy-po-lint.mjs (260 linii, bez zaleznosci): regula LINT -> TEST w jednym jobie; wymaga if z success()||failure(), steps.<id>.outcome == 'success' wskazujacego wczesniejszy krok, braku always() i continue-on-error (krok i job). Exit 2 gdy brak jobow.
- tools/bramki-przed-push.map.json: brama rust-testy-po-lint, regula dla .github/workflows/**, wpisy lokalne w obu workflow, usuniety nieaktualny wyjatek rust-engine.yml.

OCENA KRYTERIOW DISPATCHU:
- C1 (SPELNIONE): testy CPU, lavapipe i GPU w rust-renderer.yml biegna po czerwonym fmt/clippy (l.95-119). Nie biegna po nieudanym checkout ani instalacji Rust (warunek steps.rust.outcome; dla GPU steps.lavapipe.outcome). Brak always(). Potwierdzone czytaniem pliku i strażnikiem; semantyka warunkow GitHub Actions (failure() true po czerwonym kroku, cancelled -> oba false) zgodna z zalozeniem. Samo zachowanie w CI nie bylo uruchomione (wniosek z warunku, zgodnie z regula przeciw samooszukiwaniu).
- C2 (SPELNIONE): grep `continue-on-error` w .github/workflows/*.yml daje wylacznie komentarze. Strażnik lapie job-level i step-level (mutacje M3, M7, M8 ponizej: rc=1).
- C3 (CZESCIOWO, patrz ustalenia 1 i 2): lista miejsc w BLOKADY rundy 2 jest kompletna wzgledem klasy "wczesniejszy niezalezny krok ukrywa pozniejszy". Dwa miejsca zmienione niespojnie (ustalenia 1 i 2).
- C4 (SPELNIONE, liczby potwierdzone): gh api, tylko odczyt, sprawdzone ponownie:
  | run | calosc [s] | testy CPU [s] | testy GPU [s] |
  | 51677271171 | 797 | 226 | 466 |
  | 51675582025 | 1065 | 311 | 636 |
  | 51670077299 | 854 | 240 | 501 |
  | 51664311903 | 804 | 223 | 456 |
  | 51659917698 | 1054 | 320 | 633 |
  | 51657566815 | 784 | 223 | 464 |
  Zgodne z komentarzem w rust-renderer.yml l.62-70 i z 10-operator-r1.md. Limit timeout-minutes 30 (1800 s), najdluzszy zielony 1065 s. Czerwona sciezka: te same kroki (Clippy gpu, testy, lavapipe, GPU), wiec czas przewidywany ~ zielony; nie zmierzony (komentarz to oznacza jako przewidywanie, poprawnie). Dla rust-engine potwierdzone przebiegi 51670077386 (4098 s) i 51664311956 (3973 s) przy timeout-minutes 90 (job windows); linux engine (ok. 36 min wg R1) nie ponownie zmierzony.
  Czerwone przebiegi zrodlowe potwierdzone: 51656129859 (98 s) i 51655128343 (104 s): Clippy (feature gpu) failure, Tests (CPU only), Install Mesa lavapipe i Tests (feature gpu) skipped.
- C5 (SPELNIONE): strażnik i test. node --test tools/rust-testy-po-lint.test.mjs: 23/23. Strażnik na repo: jobs=26 test-steps-after-lint=11 violations=0 (rc=0).
  Mutacje wykonane na kopiach katalogu .github (nie na worktree, bez git checkout), wszystkie rc=1:
  - M1 usuniecie `if` z "Tests (CPU only)" (rust-renderer l.109): FAIL "no 'if:'".
  - M2 usuniecie `if` z "Tests (feature gpu...)" (l.119): FAIL "no 'if:'".
  - M3 job-level `continue-on-error: true` w jobie linux: FAIL "(job)".
  - M4 always() zamiast success()||failure() (l.109): FAIL x2.
  - M5 steps.rust -> steps.rustx w rust-engine windows "All engine targets": FAIL "refers to 'rustx'".
  - M6 usuniecie steps.rust.outcome z "Public parity" (rust-engine linux): FAIL.
  - M7 step-level continue-on-error na "Tests (CPU only)": FAIL.
  - M8 continue-on-error z wyrazeniem ${{ }} na tym samym kroku: FAIL.
  - M9 i M10 (zmiany bez wplywu na warunki): rc=0, zgodnie z oczekiwaniem.
  Granica strażnika (nie defekt dla tego tematu): rozpoznaje testy przez `cargo test`, `unittest`, `mesa-vulkan-drivers`; `cargo nextest` lub `cargo --locked test` nie zostalyby rozpoznane. Takich krokow w repo nie ma.
- C6 (SPELNIONE): actionlint .github/workflows/*.yml rc=0 bez komunikatow. node --test tools/*.test.mjs tools/i18n/*.test.mjs: 263/263, rc=0 (15,5 s wall, 8,0 s user). KOD-EN: `node tools/i18n/check-new-code-en.mjs --base b4bb94000836e27dfbe3c399d94e2ef7c046a61a`: 0 trafien, rc=0. git diff --check b4bb9400..HEAD: rc=0. rust-lint-coverage: 13/13, check pokryte=7 brak=0 nieaktualne=0, rc=0.
- Cargo: nie uruchamiano (zmiany tylko YAML, JS, JSON i markdown). Nie utworzono CARGO_TARGET_DIR, nic do usuniecia.

ZARZUTY TEMATU (ustalenia do naprawy przez Obrone):
1. .github/workflows/msrv.yml:148-149 (job src-tauri, "Check feature gpu3d") nie ma warunku po czerwonym "Check default features" (l.145-146). Ta sama klasa (cargo check po cargo check, czerwony wczesniejszy krok ukrywa pozniejszy) zostala w rundzie 2 zmieniona w jobie engine ("Check bridge contract target", msrv.yml:97-98). BLOKADY pkt 3 w 14-operator-r2.md uzasadnia pozostawienie tym, ze "klasa nie dotyczy testow", co nie rozroznia obu przypadkow. Oczekiwana poprawka: dodac `id: rust` do kroku "Install Rust 1.88.0" w jobie src-tauri (msrv.yml:138-139) i warunek `(success() || failure()) && steps.rust.outcome == 'success'` na l.148; albo w raporcie podac konkretna roznice miedzy obydwoma przypadkami.
2. .github/workflows/bridge-contract.yml:97-98 ("Test leaves the repository unchanged") ma `if: success() || failure()` bez `steps.<id>.outcome`. Dispatch zakazuje biegu tych krokow po nieudanym checkout lub instalacji Rust (C1, zasada mylacego drugiego bledu). Krok biegnie wiec po nieudanym Checkout (l.73-74) i po nieudanym "Install Tauri system libraries" / "Install Rust". Scenariusz: checkout padnie w polowie i zostawi czesciowy worktree; `git status --porcelain` zwroci wpisy, krok padnie z "bridge contract test changed the repository" jako drugi, mylacy blad. Twierdzenie w 14-operator-r2.md ("git status czysty", pkt 2) nie jest zmierzone. Oczekiwana poprawka: nadac id krokowi Checkout (l.73-74) i uzyc warunku `(success() || failure()) && steps.<id>.outcome == 'success'` na l.98; albo w komentarzu i raporcie jawnie uzasadnic wyjatek od reguly dispatchu. Ocena: PLAUSIBLE (scenariusz nie odtworzony w CI).

UWAGI (nie sa zarzutami; bez obowiazku zmiany w tym temacie):
- Strażnik sprawdza tylko pary LINT -> TEST. Pary LINT -> LINT (Clippy po Format check w rust-lint.yml i w rust-renderer.yml) nie sa strzezone. C5 wymaga tylko krokow testow, wiec to zgodne z dispatchem; R2 opisuje to jako limit.
- Strażnik jest nowym skryptem (260 linii) zamiast rozszerzenia istniejacego narzedzia. Dispatch C5 mowi "najlepiej w istniejacym narzedziu"; tools/cargo-locked-check.mjs juz czyta .github/workflows, ale ma inny cel. Raport nie uzasadnia wyboru. Nie blokuje.
- Job guard uruchamia sie w CI tylko przy zmianach sciezek renderera/silnika i samego strażnika. Zmiany pozostalych workflow kontroluje tylko lokalna brama rust-testy-po-lint. W czterech pozostalych zmienionych workflow nie ma pary LINT -> TEST, wiec obecnie nie ma luki. Udokumentowane w 10-operator-r1.md BLOKADY 5.
- Stan dwoch zarzutow Final Control z rundy 1 nie jest w repo (brak ich tresci); oceniono kod i raporty, nie ich sformulowania.
- Zadnych uruchomien CI, push, PR ani merge w tej rundzie.

TESTY: patrz sekcja "OCENA KRYTERIOW" (C1-C6) i mutacje M1-M10. Wszystkie polecenia zakonczone rc=0, poza mutacjami celowo czerwonymi (rc=1 zgodnie z oczekiwaniem).

BLOKADY: brak blokad uniemozliwiajacych ocene. Warunki GitHub Actions nie sa uruchamialne lokalnie; potwierdzi je pierwszy przebieg CI z czerwonym lintem (wymaga push, poza zakresem agentow).

RUNDY: 2/5
NASTEPNY KROK: Obrona rundy 2 (ustalenia 1 i 2, ewentualnie komentarz/raport o wyjatku), potem Final Control. Bez zmian w gra/.
DEPLOY/PUSH: NIE WYKONANO
