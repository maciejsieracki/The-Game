# 21 Final Control r3 — R-CLAUDE-D5-CI-GPU3D-CZAS-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
GOAL: Job testów gpu3d w CI kończy się z co najmniej 10 min zapasu do swojego limitu, przy tym samym zestawie testów i tej samej surowości (00-dispatch.md, GOAL).
ZMIANY/COMMIT: a1cad33bfd4b71ad64cd03cf753106c0664adc76 (gałąź claude-wip/d5-gpu3d-czas). Baza fa22f255a14f12b18d7274d37764c2d2595c98cc (merge-base potwierdzony). Zakres = allowlista: `.github/workflows/tauri-gpu3d.yml` (+59/-8) oraz katalog runu (6 plików, bez 21-*). Brak zmian w `*.rs`, `Cargo.toml`, `src-tauri/`, `rust-port/`, `gra/`. Zmiana: w jobie zmienne środowiskowe `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_PROFILE_TEST_OPT_LEVEL=1` plus komentarz; `timeout-minutes: 30` bez zmian.
TESTY: patrz sekcje 3 i 4 (tabela K1, pomiary FC).
BLOKADY: (1) G1 niespełnione literalnie, nie da się zmierzyć z CI bez pusha (zarzut 3, DO DECYZJI CZŁOWIEKA). (2) G5 niespełnione literalnie, brak nowego limitu (zarzut 2, DO DECYZJI CZŁOWIEKA). (3) GOAL przewidywany, nie zmierzony w CI. (4) Dispatch 00-dispatch.md ma 44 linie, nagłówek RUNDA 1/5 i nie zawiera osobnych dopisków rund; kryteria oceniono z jego sekcji KRYTERIA G1–G6. Katalog raportów nie był czytany (zgodnie z zakazem w zleceniu).
RUNDY: 3/5. Ostatni werdykt: brak (to rozstrzygnięcie FC). Decyzja wymagana: tak, właściciel: (a) próg limitu G5, (b) czy wybór (b)+(c) spełnia G1 jako „najprostszy wariant”.
NASTĘPNY KROK: Właściciel rozstrzyga zarzuty 2 i 3. Rekomendacja FC: zostawić limit 30 min do pierwszego odczytu CI (zgodnie z komentarzem Obrony). Po integracji (osobna decyzja orkiestratora) odczytać pierwszy przebieg CI przez `gh api` i porównać z przewidywaniem 15,6–16,3 min.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Weryfikacja zakresu i bazy

- `git fetch origin rust-port-wip/civ3-claude-20261220` wykonany. Dispatch odczytany przez `git show claude-wip/d5-gpu3d-czas:...00-dispatch.md` (44 linie).
- Świeży worktree FC: `a1cad33` (detached), usunięty na końcu.
- `git merge-base a1cad33 fa22f255` = `fa22f255`, zgodnie z polem BAZA.
- `git diff --name-only fa22f255 a1cad33`: workflow oraz 6 plików katalogu runu (00-dispatch, 10, 12, 14, 18, 20). Zero plików `*.rs`, `Cargo.toml`, `rust-port/`, `src-tauri/`, `gra/`. Zakres mieści się w allowlist.
- Blob `.github/workflows/tauri-gpu3d.yml` jest identyczny (`7c98317f`) na commitach CI `fd892f9` i `772bb221` (sprawdzone lokalnie).

## 2. Zarzuty

**Zarzut 1 (komentarz opt-level, workflow linie 109–113): NAPRAW (wykonane w a1cad33).**
Zmierzone przez unit-graph Cargo (`cargo test --locked --features gpu3d --unit-graph -Z unstable-options --no-run`, bez kompilacji, z tymi samymi zmiennymi co CI):
- 622 jednostki. Profil test, kompilacja: 68 build-scriptów + 190 bibliotek build-deps + 27 proc-macro = 285 jednostek na opt-level 0. Zgadza się z liczbą z zarzutu.
- 254 zależności normalne i crate'y workspace (civ-client, civ-i18n, civ-renderer, civ-view-model, civ-desktop) na opt-level 1.
- civ-engine na opt-level 2 (`[profile.dev.package.civ-engine]`, Cargo.toml linia 46).
- Teza komentarza „build scripts and build-dependencies stay at opt-level 0” jest prawdziwa. Brak `build-override` w Cargo.toml potwierdzony grep-em.
- Nit nieblokujący (bez poprawki przed integracją): (i) komentarz mówi „normal dependencies”, a 27 proc-macro (też zależności normalne w Cargo.toml) zostaje na opt-level 0 i nie jest wymieniony. Można dopisać „proc-macros”. (ii) Linia 114 „Locally this cuts the serial test step by about 60%”: 60% jest zmierzone dla samego opt-level przy debuginfo wyłączonym w obu przebiegach (995 s → 374 s). Wpływ debuginfo nie był mierzony osobno (sam komentarz to przyznaje w liniach 61–62). Dla pełnej konfiguracji vs baza takiego pomiaru nie ma.

**Zarzut 2 (timeout-minutes: 30, linia 101): DO DECYZJI CZŁOWIEKA.**
- Fakt: limit pozostaje 30 min. G5 literalnie wymaga „nowego limitu opartego na pomiarze”, a pomiaru CI na tym kodzie nie ma i nie może być bez pusha.
- Dispatch wymienia „zmianę progu” jako przypadek DECISION_REQUIRED, więc decyzja należy do właściciela. FC nie ustawia progu.
- Arytmetyka FC: przy przewidywaniu 16,3 min (sekcja 4) limit poniżej ok. 26,3 min nie dawałby nawet 10 min zapasu w przewidywaniu. Limit 30 daje zapas ok. 13,7 min. Rekomendacja FC: 30 do pierwszego odczytu CI.

**Zarzut 3 (G1, warianty): DO DECYZJI CZŁOWIEKA.**
- Przyjmuję fakt: G1 nie jest spełnione literalnie. Wariant (a) nie zmierzony (tylko przewidywanie). Wariant (b) nie wyizolowany. Wariant (d) pusty. Odczyt z CI jest niemożliwy bez pusha, który jest zakazany.
- FC zmierzył lokalnie wybraną konfigurację (b)+(c), co wzmacnia dane, ale nie zastępuje CI (sekcja 4).
- Czy (b)+(c) jest „najprostszym wariantem spełniającym cel”, rozstrzyga właściciel. FC zauważa: (b)+(c) jest prostsze od (a) (dwa joby, podwójna kompilacja, przewidywane 11,8 min wall clock) i nie zmienia Cargo.toml, więc kierunek jest zgodny z regułą. Że cel jest spełniony, na razie wynika tylko z przewidywania.

## 3. Kryteria K1 (ponowny pomiar na a1cad33)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| G1 | Odczyt CI niemożliwy bez pusha. Lokalnie: build i testy wybranego wariantu (sekcja 4). Wariant (a) i (b) osobno nie zmierzone. | Niespełnione literalnie. Wymienione osobno (sekcja 5). |
| G2 | `git diff --name-only fa22f255 a1cad33 -- '*.rs' src-tauri rust-port` → 0 plików. Trzy logi testów: 308 passed + 10 ignored = 318, jeden proces, serial, bez podziału. | Spełnione (zestaw identyczny z założenia). Zastrzeżenie: strażnik sumy z G2 nie został dodany, bo nie ma podziału. |
| G3 | `git diff` nie zmienia bloku Guard (linie 141–169). Guard w tym samym jobie, `if: (success() \|\| failure()) && steps.rust.outcome == 'success'`. Skrypt Guard wyciągnięty z pliku (linie 144–167) i uruchomiony na 3 logach lokalnych: rc 0 ×3, 0 wystąpień SKIPPED. | Spełnione |
| G4 | Trzy przebiegi lokalne na lavapipe (llvmpipe, Mesa 25.2.8), toolchain 1.100.1 (jak w CI), `REQUIRE_GPU=1`, `--test-threads=1`: rc 0 ×3, 308 passed / 0 failed / 10 ignored ×3. Asercje zmiennoprzecinkowe zielone w nowej konfiguracji. Porównania liczb z wynikami konfiguracji bazowej nie wykonano. | Spełnione |
| G5 | `timeout-minutes: 30` (linia 101), bez zmian. Komentarz (linie 25–48) oparty na pomiarach, przewidywanie oznaczone PREDICTED. Brak nowego limitu. | Niespełnione literalnie. DO DECYZJI CZŁOWIEKA (zarzut 2). |
| G6 | actionlint (cały repo): rc 0. `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 272 pass, 0 fail. `node tools/rust-testy-po-lint.mjs`: violations=0, rc 0. `node tools/cargo-locked-check.mjs`: naruszeń=0, rc 0. `node tools/i18n/check-new-code-en.mjs --base fa22f255…`: 0 trafień, 51 dodanych linii, rc 0. `git diff --check fa22f255 a1cad33`: rc 0. | Spełnione |
| GOAL (zapas ≥10 min) | Nie zmierzone w CI. Przewidywanie komentarza 15,6 min. Po pomiarze FC lokalnej budowy (424 s) przewidywanie tą samą metodą ok. 16,3 min, zapas ok. 13,7 min. | Przewidywane, nie zmierzone w CI (reguła przeciw samooszukiwaniu). |

## 4. Pomiary FC (lokalnie, 4 wspólne rdzenie, inne tematy w tle)

- Unit-graph: patrz zarzut 1.
- Build: `cargo +1.100.1 test --locked --features gpu3d --no-run`, `CARGO_BUILD_JOBS=2`, `CARGO_INCREMENTAL=0`, debuginfo off, test opt-level 1. Real 424,1 s, user 793,3 s, sys 38,2 s. Komentarz podaje 387 s / 708 s; różnica wynika z obciążenia maszyny.
- Testy (serial, `REQUIRE_GPU=1`):
  - przebieg 1: rc 0, 308 passed, 0 failed, 10 ignored, finished 384,87 s, wall 446,4 s (w wall jest dodatkowy ok. 60 s, nie zbadano skąd);
  - przebieg 2: rc 0, 308 / 0 / 10, finished 383,03 s, wall 383,8 s;
  - przebieg 3: rc 0, 308 / 0 / 10, finished 374,79 s, wall 375,4 s.
  - Adapter: `e2e: name="llvmpipe (LLVM 20.1.2, 256 bits)"`, Mesa 25.2.8.
- Zgodność z komentarzem: testy 375–385 s przy średniej 374 s w komentarzu (dobrze). Build 424 s przy 387 s w komentarzu (gorzej, ale w innych warunkach).
- Przewidywanie CI tą samą metodą po podstawieniu zmierzonego buildu: build 373 × 424/362 ≈ 437 s, testy 460 s, narzut 78 s → ≈ 975 s ≈ 16,3 min (PREDICTED, nie CI).
- Baza CI (odczyt przez `gh api`, tylko odczyt):
  - przebieg 51666097318: start 21:02:01, koniec 21:28:31 → 26,5 min, zgodnie z komentarzem;
  - przebieg 51664312003: 20:50:16 → 21:16:57 → 26,7 min, zgodnie z komentarzem;
  - krok testów 21:03:15 → 21:28:27 = 1512 s (= build 373 s + testy 1139 s); checkout 39 s, apt 25 s, Rust 8 s, zgodnie z komentarzem;
  - log CI przebiegu 51666097318: 287 passed, 9 ignored, `finished in 1138,78 s`, zgodnie z komentarzem.
- Arytmetyka komentarza (linie 43–48, 50–62) sprawdzona: 399 + 460 + 78 = 937 s = 15,6 min; zakresy 14,8–17,1 min; base 27,9 min; wariant (a) 11,8 min. Zgodne.
- Lokalne odwołanie do `rust-renderer.yml` (SIGSEGV przy równoległych testach w jednym procesie, linie 46–47) potwierdzone. `rust-engine.yml` ma `CARGO_PROFILE_*_DEBUG: 0` (linie 42–43, 129–130), zgodnie z komentarzem.

## 5. Uwagi nieblokujące (bez wymogu poprawki przed integracją)

- G1 (zarzut 3): pozostaje w BLOKADACH jako częściowe. Wariant (a) nie zmierzony, (b) bez izolacji, odczyt z CI niemożliwy bez pusha. Decyzja o wyborze (b)+(c) należy do właściciela.
- G5 (zarzut 2): literalny brak nowego limitu. Decyzja o progu należy do właściciela. Jeśli właściciel obniży limit, nowa wartość powinna mieć uzasadnienie w pierwszym odczycie CI.
- GOAL: przewidywany zapas ok. 13,7–14,4 min. Dowodem będzie pierwszy przebieg CI na tym kodzie, odczytany przez `gh api`.
- Nit (komentarz, linie 110–111): dopisać „proc-macros” do listy zostających na opt-level 0.
- Nit (komentarz, linia 114): zdanie „cuts the serial test step by about 60%” przypisać do samego opt-level (debuginfo off w obu przebiegach), nie do pełnej konfiguracji.
- Przebieg 1 testów FC trwał ok. 60 s dłużej niż przebiegi 2–3 (wall 446 s vs 384 s). Przyczyny nie zbadano; nie wpływa na wynik.
- Komunikat proxy o cdn.playwright.dev pojawił się w czasie pomiaru. Dotyczył innego procesu na maszynie, nie przebiegu FC. Nie podejmowano prób dostępu do tego hosta.

## 6. Sprzątanie

- Worktree FC `/tmp/claude-0/s/978716030049/scratchpad/fc-5-CI-GPU3D-CZAS-20261225-r3` usunięty (`git worktree remove --force`, `prune`).
- Katalog kompilacji FC `wt-gpu3d-czas/.target-fc` usunięty.
- Logi pomiarów zostają w `/tmp/claude-0/s/978716030049/scratchpad/fc-r3-g4/` (run1–3.log, *.time, guard*.out) i `/tmp/claude-0/s/978716030049/scratchpad/fc-r3-analysis/` (unitgraph w `/tmp/claude-0/s/978716030049/scratchpad/fc-r3-unitgraph.json`, logi bramek, log CI `ci-51666097318.log`).
- Worktree tematu `wt-gpu3d-czas` nie został zmieniony poza tym raportem. Nie commitowano. Brak push, merge, PR i zmian w `gra/`.
