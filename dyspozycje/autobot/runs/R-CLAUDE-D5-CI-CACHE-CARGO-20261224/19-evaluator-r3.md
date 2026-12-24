# 19-evaluator-r3 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (dispatch, sekcja GOAL).
ZMIANY/COMMIT: Oceniany commit b868cce855e31ac53fdf772284aec55314f013f2 (gałąź claude-wip/d5-ci-cache). Diff względem bazy afc919059a30c2ab43c7b0aade2661e4e3af0ca3: 12 plików, wszystkie w allowliście (`.github/workflows/{cargo-locked,rust-lint,tauri-gpu3d}.yml`, `.github/scripts/ci-cargo-cache-prune.sh`, `tools/ci-cache-guard.mjs`, `tools/ci-cache-guard.test.mjs`, `runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/*.md`). Brak zmian w `gra/`. Ewaluator nie commitował i nie zmieniał kodu.
TESTY:
- `actionlint .github/workflows/*.yml`: rc=0, bez komunikatów.
- `node --test tools/ci-cache-guard.test.mjs`: 17/17 pass.
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, rc=0.
- `node tools/cargo-locked-check.mjs`: workflow=12, komend-cargo=50, Cargo.lock=8, naruszeń=0; testy 18/18.
- `node tools/rust-lint-coverage.mjs`: pokryte=7, wyjątki=1, brak=0; testy 13/13.
- `node tools/msrv-spojnosc.mjs`: OK, 8 crates, 2 workflow (MSRV 1.88); testy 11/11.
- `node tools/cargo-lock-wersje.mjs`: rozjazdów=0; testy 9/9.
- `node tools/i18n/check-new-code-en.mjs --base afc919059a30c2ab43c7b0aade2661e4e3af0ca3`: 0 trafień, 601 dodanych linii w 6 plikach, mode=warn, rc=0.
- `git diff --check afc919059a30c2ab43c7b0aade2661e4e3af0ca3 b868cce85`: rc=0.
- Prune na prawdziwym buildzie (fixture poza repo: crate lokalny `civ-libone` jako path-dep, `civ-app` jako binarka, zależności z rejestru `itoa`, `serde_json`; `cargo build` rc=0, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`). Po `ci-cargo-cache-prune.sh Cargo.toml` (rc=0, „removed artifacts of 2 local packages: civ-app civ-libone”): `find target` nie zwraca żadnego pliku `civ*`/`civ_*`, w `target/debug/deps` zostają `libitoa-*.rlib/.rmeta`, `libserde_json-*.rlib/.rmeta`, a w `.fingerprint` tylko `itoa-*`. Mechanizm K2 działa. Fixture usunięty.
- Cargo w repo nie był uruchamiany (brak zmian w Rust; prywatny `CARGO_TARGET_DIR` nie powstał).
- Pomiary CI sprawdzone w logach i metadanych API (`gh api …/actions/jobs/<id>` i `…/logs`):
  - job 159069206421 (civ-desktop, run 51473768213): 00:42:45–00:46:13 = 208 s, zgodnie z raportem; linie „Finished” 1m 20s (80 s) i 20.76s; pierwsze „Compiling” 00:44:30.97, ostatnie zależności przed `civ-desktop` ok. 00:45:53 — zgodnie z raportem 18 §1.
  - job 159083450876 (gpu3d): 01:00:33–01:29:22 = 28,8 min; „Fetched 6938 kB in 30s (228 kB/s)” (log linia 236); „Fetched 92.0 MB in 12min 35s (122 kB/s)” (log linia 551) — zgodnie z raportami.
  - job 159041785705 (gpu3d): conclusion „cancelled”, 23:40:42–00:10:57 = ok. 30,3 min — zgodnie z komentarzem w `tauri-gpu3d.yml`.
- Lista pakietów apt w `APT_PACKAGES` identyczna z listą `apt-get install` z bazy `afc919059` (porównanie posortowanych tokenów).
- Nie uruchamiano natywnej aplikacji Tauri. Nie wykonano pushu, PR, merge ani rerunu CI (K7).
BLOKADY:
- Źródło `actions/cache` (zachowanie `restore` przy uszkodzonym wpisie) niedostępne w tej sesji: `gh api repos/actions/cache/…` → 403 „GitHub access to this repository is not enabled for this session”. Punkt 3 jest wnioskiem z zachowania akcji, nie z jej kodu.
- Limit repozytorium 10 GB i retencja 7 dni (GitHub) nie zweryfikowane w tej sesji; wartości zakładane, zgodnie z raportami 16/18.
- `actions/cache/usage` → 403 (dostęp proxy), rozmiary wpisów CI niezmierzone.
- K7 (przebieg CI po pushu działu) NIE WYKONANO — nie jest blokadą wg dispatchu.
RUNDY: 3/5
NASTĘPNY KROK: Operator, runda 4/5 (ten sam TEMAT i ID), wykonuje poprawki pkt 1–3 poniżej (plik:linia + poprawka); potem Evaluator r4 i Final Control. Obrona zgodnie z dispatchem, jeśli orkiestrator ją uruchamia (defenseNeeded=true).
DEPLOY/PUSH: NIE WYKONANO

---

## Ustalenia (wady w zakresie tematu)

1. (important, K6) `.github/workflows/rust-lint.yml:190-197` (komentarz planu i baseline) oraz kroki `:204-212` (restore cargo-cache), `:226-237` (prune i save) — krok cache dla `civ-desktop` jest włączony bez dowodu, że zysk spełnia próg K6. Jedyna liczba to górna granica 27%: 56 s zależności z 208 s joba (job 159069206421, log potwierdzony), i ta liczba NIE uwzględnia kosztu restore ani save (raport 18 §1 sam to zaznacza). K6 mówi wprost: „jeśli dla joba zysk jest mniejszy, nie włączaj”. Próg 25% leży 2 punkty pod górną granicą, więc zysk netto nie jest wykazany. Oczekiwana poprawka: wyłączyć krok civ-desktop do pomiaru (wariant B z raportu 18, D-1: usunąć kroki `Rust version…`, `Restore…`, `Prune…`, `Save…` w jobie `src-tauri`, plan pomiaru zostaje jako komentarz), albo dołożyć szacunek netto z restore/save pokazujący co najmniej 25% i wpisać go do raportu. Decyzja „włączyć mimo to” należy do orkiestratora i musi być jawna w raporcie; bez tego ta wada zostaje.

2. (important, K1, błąd w raportach) `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/18-operator-r3.md:56,64,66` i `16-obrona-r2.md:55,57` — tabela scenariuszy mnoży wpisy apt przez 2 pokolenia lockfile (12 × 92 MB w S2 i S4). Sam raport pisze w `18-operator-r3.md:56`, że klucz apt „nie mnoży się przez pokolenia lockfile”. Spójne przeliczenie (cargo 6 gałęzi × 2 pokolenia × 389 MB + apt 6 × 92 MB + partiale 6 × 3 × 92 MB):
   - S2 bez partiali: 5,22 GB (raport podaje 5,77 GB);
   - S4 w górnej granicy: 6,88 GB (raport podaje 7,43 GB), czyli pod progiem 7 GB z zapasem ok. 124 MB (1,8%), a nie „przekracza 7 GB”;
   - S4 kumulatywnie: 6,21 GB.
   Wniosek „S4 przekracza 7 GB” i decyzja D-2 opierają się na błędnej tabeli. Oczekiwana poprawka: przeliczyć tabele w raporcie obrony (nowy raport, bez przepisywania 16/18), zapisać wynik K1 z jawnym cienkim zapasem i z zaznaczeniem, że 10 GB i 7 dni są niezweryfikowane. Zmiana kodu nie jest potrzebna dla K1, jeśli wynik ma być „spełnione z cienkim zapasem”. Jeśli Operator chce większego zapasu, opcja (a) z raportu 18 (partiale tylko na gałęzi wip) ogranicza S4 do wariantu S3.

3. (important, K5, PLAUSIBLE) `.github/workflows/rust-lint.yml:204-212` (Restore cargo cache) i `.github/workflows/tauri-gpu3d.yml:111-118` (Restore apt package cache) — kroki `actions/cache/restore@v4` nie mają `continue-on-error: true`. K5 wymaga, żeby brak trafienia albo uszkodzona pamięć była zwykłą kompilacją, nie błędem. Jeśli akcja zgłasza błąd przy nieczytelnym wpisie, job czerwienieje przed kompilacją. Stan źródła akcji nie został zweryfikowany (patrz BLOKADY). Oczekiwana poprawka: dodać `continue-on-error: true` do obu kroków restore; rozszerzyć `tools/ci-cache-guard.mjs` o regułę „restore steps must be continue-on-error” i dodać przypadek do `tools/ci-cache-guard.test.mjs`. Wpływ na logikę: przy błędzie restore `cache-hit` nie jest `'true'`, więc prune i save się uruchomią; save na istniejący klucz kończy się ostrzeżeniem, a save ma już `continue-on-error`.

## Uwagi bez wymogu poprawki (nit lub decyzja właściciela)

- Trailer commitu `b868cce`: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`, zgodnie z regułą atrybucji sesji. Dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`. Konflikt zostaje dla decyzji właściciela (D-4 w raporcie 18). Nie jest wadą kodu.
- `cargo-locked.yml` (`paths`): zmiany wyłącznie w `.github/scripts/*` lub `tools/ci-cache-guard*.mjs` nie uruchamiają strażnika. Operator udokumentował to jako decyzję właściciela (zmiana filtrów jest poza allowlistą). Nit.
- `tauri-gpu3d.yml`, krok `apt-keys`: `apt-get update` bez limitu czasu wrappera (`Acquire::http::Timeout=30`, `Retries=3`). Ryzyko przyjęte w raporcie 16 §1 pkt 4 i 18 pkt 6; ostatnia granica to `timeout-minutes: 30`, niezweryfikowana na CI. Nit.
- Cache cargo dla `tauri-gpu3d` nie został dodany; odroczenie z warunkiem (pomiar K6 po pushu) jest opisane w raporcie 16 §3 i 18 §5. Zgodne z K1 (decyzja per job z liczbą).
- Klucze apt zawierają system, arch, job i skrót `apt-cache policy`, bez wersji Rust i `Cargo.lock`. Zgodne z K2 po uzasadnieniu w raporcie 18 pkt 8: K2 dotyczy kluczy cargo, a pakiety .deb od tych wartości nie zależą.
- Działa: `permissions: contents: read` w obu workflow z cache; zapisy tylko na `push` i po `success()` z `continue-on-error`; partial save tylko po `failure()` kroku install; `dtolnay/rust-toolchain@stable` pozostaje (4 wystąpienia w bazie i w commicie, bez nowego użycia; pre-existing).
- Prune nie kasuje artefaktów rejestru (potwierdzone na fixture), kasuje lokalne crate'y i ich cele; `cargo clean -p` obejmuje wszystkie features.

## Kryteria K po rundzie 3

- K1: wynik niepoprawny w raportach (ustalenie 2). Kod: lista pakietów i kluczy zgodna z wymaganiami; sumy wymagają przeliczenia.
- K2: spełnione dla cargo (klucz z os, arch, job, rustc, hash `src-tauri/Cargo.lock`; prune potwierdzony na fixture). Klucze apt: uzasadnione w raporcie 18 pkt 8.
- K3: spełnione (75 s × 3 próby, pakiety i wersje bez zmian, błąd pobrania czerwieni job, brak ponawiania testów). Ryzyko update bez limitu: nit.
- K4: spełnione dla nowych kroków (tylko `actions/cache/restore|save@v4`; `contents: read`; zapis tylko na push). `dtolnay` pre-existing.
- K5: NIE spełnione w pełni (ustalenie 3, PLAUSIBLE).
- K6: NIE spełnione (ustalenie 1): krok włączony bez wykazanego zysku ≥25%.
- K7: NIE WYKONANO (nie blokuje wg dispatchu).

## Ocena

STATUS FAIL z trzema wadami do poprawki (ustalenia 1–3). Ustalenia 1 i 3 wymagają zmiany w workflow i w strażniku; ustalenie 2 wymaga poprawy raportu. Po poprawkach: Evaluator r4 na nowym commicie, potem Final Control.
