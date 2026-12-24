# 23-evaluator-r4 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Ocena rundy 4 (commit 62077c6a85244ad9954b8587e72db75b02cadbd5, gałąź claude-wip/d5-ci-cache) względem kryteriów K1–K7 z dispatchu: zakres diffu, bramki, liczby z CI i logów, spójność raportów.
ZMIANY/COMMIT: Evaluator nie zmieniał kodu i nie commitował. Diff afc919059..62077c6a8: 14 plików, wszystkie w allowliście (`.github/workflows/cargo-locked.yml`, `rust-lint.yml`, `tauri-gpu3d.yml`; `.github/scripts/ci-cargo-cache-prune.sh`; `tools/ci-cache-guard.mjs` i `.test.mjs`; raporty w runs/). Bez zmian w gra/, `timeout-minutes` (tauri-gpu3d: 30), `permissions` (contents: read), `paths`. Worktree oceny `/tmp/claude-0/s/978716030049/scratchpad/eval--CI-CACHE-CARGO-20261224-r4` (usuwany na końcu).

TESTY:
- `actionlint .github/workflows/*.yml`: rc=0.
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, rc=0; `node --test tools/ci-cache-guard.test.mjs`: 20/20.
- `node tools/cargo-locked-check.mjs`: workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0, rc=0; testy 18/18.
- `node tools/rust-lint-coverage.mjs`: pokryte=7 wyjątki=1 brak=0, rc=0.
- `node tools/msrv-spojnosc.mjs`: OK, 8 crates and 2 workflow files use MSRV 1.88, rc=0.
- `node tools/cargo-lock-wersje.mjs`: wspólnych=4 rozjazdów=0, rc=0.
- `node tools/i18n/check-new-code-en.mjs --base afc919059…`: 0 trafień, mode=warn, rc=0. Narzędzie liczy 652 dodane linie w 6 plikach; raport operatora podaje 616 (rozbieżność w liczeniu, bez wpływu na wynik).
- `git diff --check afc919059 62077c6a8`: rc=0.
- Cargo nie uruchamiano (brak zmian w kodzie Rust); prywatny CARGO_TARGET_DIR nie powstał.
- Dane CI sprawdzone przez `gh api` (started_at, completed_at, kroki) oraz logi: joby 159091276696, 159087181923, 159079430812, 159077957570, 159083450876, 159041785705, 159069206421, 158972462317 (próba 1 runu 51445199290).

Zgodne z raportem 22: czasy trzech jobów (13,6 / 17,1 / 12,5 min; apt 28 / 23 / 28 s; testy 12,4 / 15,9 / 11,3 min); wybór trzech ostatnich zielonych przebiegów (żaden inny zielony przebieg nie zakończył się między 01:43:31 a 02:13 UTC); job 159041785705 (30,3 min, apt 29,6 min); job 159069206421 (208 s, „Finished” 80 s i 20,76 s); job 159083450876 (`Fetched 92.0 MB in 12min 35s (122 kB/s)`, apt 13,4 min). Lista `APT_PACKAGES` identyczna z dawnym poleceniem install. Spełnione co do formy: K4 (`actions/cache/restore@v4` i `save@v4`, zapis tylko na push, permissions bez zmian), K5 (restore z `continue-on-error: true`), K3 (lista pakietów zachowana, testy nie są ponawiane, błąd pobrania czerwieni job).

BLOKADY:
- Decyzja właściciela: cache cargo nie jest zaimplementowany, K2 niespełnione (pozycja 7). Bez tej decyzji temat nie domknie się.
- Decyzja właściciela: próg czasu pobierania apt (pozycja 3).
- Ograniczenie pomiaru: `gh api repos/{o}/{r}/actions/cache/usage` zwraca 403 (proxy). Bieżące użycie pamięci repozytorium (punkt 2 sekcji NAJPIERW w dispatchu) nie zostało zmierzone; limit 10 GB, wygasanie po 7 dniach i wypieranie LRU pozostają niepotwierdzone w tej sesji.
- K7 (przebieg CI po pushu): NIE WYKONANO, zgodnie z dispatchem nie blokuje oceny.
- Trailer: commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session`, zgodnie z instrukcją atrybucji sesji. Dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`. Konflikt wskazany przez operatora; rozstrzyga orkiestrator, nie jest to ustalenie oceny.
- Dopiski rund: w `00-dispatch.md` na gałęzi nie znaleziono dopisków rund (jak w raporcie 22).

Ustalenia (wszystkie z numerem; plik:linia odnosi się do `.github/workflows/tauri-gpu3d.yml`, jeśli nie podano inaczej):

1. [K1, ważne] Blok K1 (`:117-118`) zakłada 6 gałęzi. Dane API: workflow `tauri-gpu3d.yml` uruchomił się od 2026-12-23 19:00 UTC na 22 różnych gałęziach (35 przebiegów, `gh api .../workflows/tauri-gpu3d.yml/runs`). Przy założeniach samego operatora (1 wpis exact + 3 partiale po 92 MB na gałąź) suma wynosi 22 × 4 × 92 MB ≈ 8,1 GB, czyli PONAD 7 GB (10 GB − 30%). Partiali nic nie ogranicza (`:122-127`: każdy nieudany push dodaje jeden, nic nie kasuje), więc K1 („suma poniżej limitu z zapasem 30%”) nie jest pokazane. Oczekiwana poprawka: przeliczyć K1 na zmierzonej liczbie gałęzi; albo ograniczyć zapisy partiali (np. zapisywać partiala tylko wtedy, gdy restore nie zwrócił partiala dla tego zestawu kluczy, z opisem skutku dla postępu pobierania), albo jawnie stwierdzić, że K1 nie jest spełnione. Usunąć „6 gałęzi (założenie)”.

2. [K6, ważne] Plan K6, wariant (b) (`:132-148`): metryka „0 linii Get:” nie obejmuje czasu kroku restore. Z logu joba 159091276696 (przebieg szybki): całe pobranie 92,0 MB trwało 7 s (`Fetched 92.0 MB in 7s`, 01:49:00 UTC), krok apt 28 s, job 13,6 min. Zysk na trafieniu to najwyżej ok. 7 s (ok. 0,9% joba), a przywrócenie 92 MB z pamięci GitHub kosztuje czas, którego plan nie liczy. Wariant (b) może być uznany za spełniony przy wydłużonym jobie. Oczekiwana poprawka: dodać do metryk czas kroku restore i zapisu; zapisać oczekiwany zysk dla mediany (poniżej 1%) i napisać wprost, że cache apt skraca ogon (przebiegi powolnego archiwum), a nie medianę.

3. [K3 / GOAL „odporny na wolny archiwum”, decyzja właściciela] Cap pobierania (`:91-98`, `:174-175`): 3 × 75 s + 2 × 15 s + kill 3 × 10 s, ok. 4,75 min. Job 159083450876 (zielony w bazie) pobierał 92 MB 12 min 35 s (122 kB/s). Przy tym capie ta sama sytuacja kończy się czerwienią po ok. 5 min, z ok. 27 MB postępu w jednym przebiegu. PR nie zapisuje partiala, więc odzysk jest tylko przez kolejne pushe. Przebieg 51445199290, próba 1, pobierał 27 min 20 s (56,1 kB/s). To jest wybór progu, więc zmiana wymaga decyzji właściciela (DECISION_REQUIRED wg dispatchu): utrzymać ok. 4,75 min (czerwień wcześnie) albo podnieść budżet pobierania, z opisem skutku dla zielonych przebiegów powolnego archiwum.

4. [raport, ważne] `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/22-operator-r4.md:62` (także `14-operator-r2.md:23` i `:127`): „Korekta danych dispatchu” jest błędna. `gh api .../actions/runs/51445199290/jobs` zwraca tylko próbę 2 (job 159019445246, 23 s). Próba 1 to job 158972462317: 21:44:09–22:14:25 UTC (30 min 16 s), krok apt 21:44:54–22:13:08 (28 min), log `Fetched 92.0 MB in 27min 20s (56.1 kB/s)`, anulowany przez timeout. Dispatch był poprawny, a poprawnie opisał to `10-operator-r1.md:28`. Oczekiwana poprawka: usunąć korektę z raportu 22 i odwołać ją w 14; w odwołaniach do przebiegów podawać numer próby (`.../attempts/1/jobs`).

5. [nit, liczby] `.github/workflows/rust-lint.yml:187-188`: „dependency compile span 56 s” nie odtwarza się z logu joba 159069206421. Pierwsze `Compiling` zależności 00:44:30,97, pierwsze `Compiling civ-desktop` 00:45:22,95, czyli 52 s (od startu kroku clippy 00:44:28,6 to 54 s). 52 s / 208 s = 25,0%, czyli dokładnie próg K6. Oczekiwana poprawka: podać zmierzone 52–54 s, przeliczyć 27% na 25–26% i opisać metodę.

6. [nit, liczby] `.github/workflows/tauri-gpu3d.yml:28-35` (nagłówek czasów): „Apt install step 0.4-0.5 min (median 0.5 min)”. Mediana z 28 s, 23 s i 28 s to 0,47 min (jak w raporcie 22). Oczekiwana poprawka: „median 0.47 min”.

7. [K2 / K1 cargo, decyzja właściciela] Cache cargo nie jest zaimplementowany. K2 (klucze z wersją Rust, hashem Cargo.lock i nazwą joba; własny kod crate'ów nie z pamięci) nie jest spełnione ani pokazane na zawartości katalogu. Skrypt `.github/scripts/ci-cargo-cache-prune.sh` nie jest wywoływany przez żaden workflow i nie został uruchomiony. Decyzja właściciela: wariant A (apt-only z odroczeniem K2 i cargo-K1) albo wariant B (cache cargo po pomiarze K6). Operator nie może tego rozstrzygnąć sam.

Zakres poza ustaleniami: nie znaleziono zmian poza allowlistą, zmian w gra/ ani naruszeń granic z R-PROC-AUTOBOT §9 (brak `git add -A`, brak zmian WERSJE.md, brak zmian `npm run build`/`dev`).

NASTĘPNY KROK: Obrona lub Operator, runda 5/5 (ostatnia): naprawić ustalenia 1, 2 i 4 (ważne) oraz 5 i 6 (nity), z tym samym ID i gałęzią. Przed Final Control potrzebna decyzja właściciela: pozycja 7 (wariant A/B) oraz pozycja 3 (próg pobierania). Po 5 rundach bez PASS: LIMIT-5-EXCEEDED.
RUNDY: 4/5 (po tym werdykcie zostaje 1 runda)
DEPLOY/PUSH: NIE WYKONANO
