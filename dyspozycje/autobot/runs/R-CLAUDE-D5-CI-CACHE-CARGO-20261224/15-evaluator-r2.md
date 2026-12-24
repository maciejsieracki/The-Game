# 15-evaluator-r2 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (dispatch, sekcja GOAL).
ZMIANY/COMMIT: Oceniany commit c1175fa010b7effb26a4039d4e49681467063318 (gałąź claude-wip/d5-ci-cache, baza afc919059). Diff względem bazy: 11 plików, +1053/−11. Allowlista zachowana: `.github/workflows/*.yml` (cargo-locked, rust-lint, rust-renderer, tauri-gpu3d), `.github/scripts/ci-cargo-cache-prune.sh`, `tools/ci-cache-guard.mjs`, `tools/ci-cache-guard.test.mjs`, raporty w `runs/<ID>/` (00, 10, 12, 14). Brak zmian w gra/, w timeout-minutes, w wyzwalaczach paths tauri-gpu3d i w zestawie testów. Brak zmian w kodzie Rust.
RUNDA: 2/5 (ocena: oceniany commit c1175fa01; raport zapisany w worktree tematu, bez commitu)

## 1. Wynik

Status FAIL. Dwa ustalenia łamią kryteria z dispatchu w samym commicie: cache cargo w `rust-renderer` jest włączony, choć K6 zabrania włączania dla joba z zyskiem poniżej 25% (a raport operatora sam mierzy 22% i rekomenduje usunięcie); K1 nie jest spełnione liczbowo (suma rozmiarów niezmierzona, a decyzja dla joba wyzwalacza `tauri-gpu3d` odroczona). Pozostałe ustalenia są do poprawy lub do decyzji właściciela. Zakres diffu, bramki i mechanizmy (prune, klucze, strażnik) są w porządku.

## 2. Kryteria końca (pomiar własny w worktree c1175fa01)

| kryterium | wynik | dowód |
|---|---|---|
| K1 decyzja per job z liczbą; suma < 7 GB z zapasem 30% | NIE SPEŁNIONE | Sum nie sprawdzono (ustalenia 2, 3). `actions/cache/usage` zwraca 403 przez proxy (sprawdzone `gh api`), więc sumy CI nie da się zmierzyć z tej sesji. |
| K2 klucz: system, rustc, hash Cargo.lock, job; własny kod nie z pamięci | SPEŁNIONE (mechanizm) | Klucze rust-lint.yml:202, 230 i rust-renderer.yml:86, 129 zawierają runner.os, runner.arch, github.job, `steps.rustc.outputs.version` i hashFiles Cargo.lock. Fixture (crate `civ-k2-fx`: lib, bin, test, zero zależności): po `ci-cargo-cache-prune.sh` exit 0, `removed artifacts of 1 local packages`, 35 → 0 plików z `civ` w `CARGO_TARGET_DIR`; następny `cargo test --locked --no-run` kompiluje `civ-k2-fx` od nowa. Fixture nie zawiera zależności z rejestru, więc część „zależności zostają w pamięci” nie jest tym testem pokryta. |
| K3 apt: odporne pobranie, ta sama lista pakietów, błąd czerwieni job, bez ponawiania testów | CZĘŚCIOWO | Lista `APT_PACKAGES` identyczna z bazą (porównano z `afc919059:.github/workflows/tauri-gpu3d.yml`). Pobranie: 3 próby × `timeout 75`, pauza 15 s, błąd po 3 próbach czerwieni job (tauri-gpu3d.yml:131–141). Testy bez ponawiania. Zastrzeżenia: ustalenia 4 i 5. |
| K4 tylko actions/* albo przypięte SHA; `contents: read`; zapis cache tylko na push | SPEŁNIONE | Nowe `uses:` to wyłącznie `actions/checkout@v4`, `actions/cache/restore@v4`, `actions/cache/save@v4`. `permissions: contents: read` w czterech plikach (cargo-locked, rust-lint, rust-renderer, tauri-gpu3d). Każdy zapis ma `github.event_name == 'push'` (potwierdzone strażnikiem i grepem). `dtolnay/rust-toolchain@stable` jest w bazie, nie nowy. |
| K5 brak trafienia lub uszkodzona pamięć = zwykła kompilacja | SPEŁNIONE w kodzie, niezweryfikowane na CI | Zapisy mają `continue-on-error: true`; restore bez `fail-on-cache-miss`. Zachowanie przy uszkodzonym wpisie nie jest sprawdzone na CI. |
| K6 plan pomiaru; próg 25%; jeśli zysk mniejszy, nie włączaj | NIE SPEŁNIONE | rust-renderer włączony mimo górnej granicy 22% (ustalenie 1). Dla gpu3d cargo (górna granica 40%) decyzji brak (ustalenie 3). Plan pomiaru jest (14-operator-r2.md:90–91). |
| K7 przebieg CI po pushu przez dział | NIE WYKONANO | Zgodnie z dispatchem; nie jest powodem DECISION_REQUIRED. |

## 3. Ustalenia

1. [important, K6] `.github/workflows/rust-renderer.yml:73–130` (job `linux`): dodano cache cargo (restore 78–86, prune 114–119, save 120–130). Raport 14-operator-r2.md §4 (wiersz rust-renderer, linia 86) mierzy górną granicę zysku 22% (mediana), a §8 D5 (linia 131) sam rekomenduje usunięcie. K6 mówi wprost: „jeśli dla joba zysk jest mniejszy, nie włączaj”. Poprawka: usunąć bloki komentarza, restore, prune i save z jobu `linux` (rust-renderer.yml:73–130), zachowując resztę pliku; po usunięciu uruchomić `node tools/ci-cache-guard.mjs` i `node --test tools/ci-cache-guard.test.mjs`. Jeśli orkiestrator chce świadomie odejść od K6, ma to być DECISION_REQUIRED z zapisem odstępstwa, a nie stan domyślny w commicie.

2. [important, K1] `14-operator-r2.md:95–97` i `:133`, `:138`: raport podaje, że rozmiary cargo są „niezmierzone”, i nie sprawdza sumy. Pomija natomiast pomiar lokalny z rundy 1 (`10-operator-r1.md:78–85`: src-tauri 279 MB, renderer 277 MB, ok. 0,8 GB na zestaw, budżet ok. 8 zestawów przy limicie 10 GB). Ten pomiar jest lokalny, nie z CI, i raport powinien to rozróżnić. Poprawka: w §5 podać oba pomiary z etykietą źródła (lokalny vs CI), policzyć sumę dla realnej liczby gałęzi (dział: d1, d2, d3, d5, civ3, oraz gałąź wip) z zapasem 30%, a brak pomiaru CI zapisać jako otwartą pozycję po pushu (K7). Pomiar CI sum nie jest możliwy z tej sesji (403).

3. [important, K1/K6] `.github/workflows/tauri-gpu3d.yml` (job `gpu3d`, brak kroku cargo): cargo to 6,2 min z mediany 15,2 min joba (14-operator-r2.md:38, 41). Raport daje górną granicę 40% (linia 87), czyli powyżej progu 25%, a decyzja to „NIE w tej rundzie” (linie 87, 132) z powodem „brak pomiaru dolnej granicy”. Jest to odroczenie bez decyzji, a job wyzwalacza zostaje bez cache zależności. Poprawka: albo dodać do `tauri-gpu3d.yml` cache cargo według wzorca rust-lint.yml (klucz z runner.os, runner.arch, github.job, rustc, hash `src-tauri/Cargo.lock`; prune przed zapisem; zapis tylko na push i po sukcesie; `working-directory` joba to `src-tauri`, więc ścieżka prune to `../.github/scripts/...`), albo zapisać decyzję orkiestratora o odroczeniu z terminem i warunkiem.

4. [important, regresja względem bazy] `.github/workflows/tauri-gpu3d.yml:94–104`: krok `Apt candidate versions` ma teraz limit 2 × `timeout 75` na `apt-get update`. Baza (`afc919059`, krok z `sudo apt-get update` bez `timeout`) nie miała limitu. W zmierzonym wolnym przebiegu job 159083450876 index (6938 kB) zajął 30 s (log, linia 236: `Fetched 6938 kB in 30s (228 kB/s)`). Próg 75 s odpowiada ok. 92 kB/s; serwer wolniejszy na samym indeksie czerwieni job po ok. 3 min, choć baza przeszłaby wolno. Dispatch K3 wymaga limitu dla pobierania pakietów, nie dla indeksu. Poprawka: usunąć limit z `update` (zostawić `Acquire::Retries`/timeouty apt) albo podnieść go i zapisać jako akceptowane ryzyko w raporcie z liczbą 92 kB/s.

5. [important, decyzja właściciela, K3 „odporny”] `.github/workflows/tauri-gpu3d.yml:117–121` i `14-operator-r2.md:134` (D8): przy 122 kB/s (job 159083450876, log linia 551: `Fetched 92.0 MB in 12min 35s`) jedna próba pobrania przynosi ok. 27 MB (3 × 75 s), więc pełne 92 MB wymaga ok. 4 przebiegów push. PR-y nie zapisują częściowego cache (tauri-gpu3d.yml:164–166), więc nie postępują wcale. Ciągłość zależy od wznowienia apt (Range), które raport oznacza jako niezweryfikowane (§9). Cel GOAL „odporny na wolne archiwum” jest więc spełniony tylko warunkowo. Poprawka: w raporcie wpisać oczekiwaną liczbę czerwonych przebiegów w scenariuszu wolnego archiwum i przeprowadzić test wznowienia po pushu (K7); decyzję o liczbie prób lub budżecie czasu zostawić właścicielowi (D4/D8).

6. [nit, zgodność komentarzy z dowodami] `.github/workflows/tauri-gpu3d.yml:28–29`: komentarz stwierdza, że job 159041785705 „was cancelled at the 30 min limit”. Log tego joba (API logs, linia 527) ma wyłącznie `##[error]The operation was canceled.`, bez komunikatu o przekroczeniu limitu. Raport 14-operator-r2 §2 sam oznacza tę przyczynę jako niepotwierdzoną. Czasy (apt 29,6 min, job 30,3 min) są zgodne z API. Poprawka: „was cancelled at about 30 min (no timeout message in the log)”. Analogicznie `tauri-gpu3d.yml:118–119` („a partial file is resumed by the next attempt and … by the next run”) podaje jako fakt to, co raport zapisuje jako niezweryfikowane na CI: dopisać „(not yet verified on CI)”.

## 4. Spot-check liczb z logów (dispatch: każda liczba z numerem joba)

- Job 159083450876: krok apt 01:01:16 → 01:14:39 = 13,4 min (API); całość 01:00:33 → 01:29:22 = 28,8 min (API); `Fetched 92.0 MB in 12min 35s (122 kB/s)` (log, linia 551); `Finished test profile … in 6m 10s` (log). Zgodne z tabelą A.
- Job 159041785705: apt 23:41:21 → 00:10:55 = 29,6 min; całość 23:40:42 → 00:10:57 = 30,3 min (API). Zgodne. Przyczyna: patrz ustalenie 6.
- Job 159019445246 (przebieg 51445199290): 23:01:15 → 23:01:38 = 23 s, `cancelled` (API). Korekta D1 w raporcie jest poprawna.
- Historia przebiegów `tauri-gpu3d.yml` (teraz): 40 success, 7 cancelled, 0 failure, 1 w toku, 1 w kolejce. Liczby z raportu (38/7/0) były prawdziwe w chwili pomiaru; nie ma to znaczenia dla oceny.
- Nie spot-checkowano: tabele B i C (rust-lint, rust-renderer) oraz rozpiętości „Compiling” w pozostałych jobach. Nie są potrzebne do ustaleń 1–6.

## 5. Bramki (worktree c1175fa01, bez cargo, bez zmian w plikach)

- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, rc=0.
- `node --test tools/ci-cache-guard.test.mjs`: 17/17, rc=0.
- Mutacje na kopii (5 celowych naruszeń, każde wykryte, rc=1): (a) save cargo bez `steps.prune.outcome == 'success'` w rust-lint; (b) klucz cargo bez hashFiles w rust-renderer; (c) partial apt save bez `steps.apt-install.outcome == 'failure'`; (d) exact apt save bez `github.event_name == 'push'`; (e) prune bez `cargo clean --manifest-path`. Strażnik działa.
- `actionlint .github/workflows/*.yml`: rc=0.
- `node tools/cargo-locked-check.mjs`: naruszeń=0, rc=0.
- `node tools/rust-lint-coverage.mjs`: pokryte=7, wyjątki=1, brak=0, rc=0.
- `node tools/msrv-spojnosc.mjs`: OK, rc=0.
- `node tools/cargo-lock-wersje.mjs`: rozjazdów=0, rc=0.
- `node tools/i18n/check-new-code-en.mjs --base afc919059…`: 0 trafień, 619 dodanych linii, rc=0.
- `git diff --check afc919059 c1175fa01`: rc=0.
- Cargo nie było uruchamiane na repozytorium (brak zmian w Rust). Fixture K2 użyło prywatnego `CARGO_TARGET_DIR` w scratchpadzie, usuniętego po teście.
- Probe apt (sandbox, Ubuntu 24.04): pobranie `tree` do własnego `Dir::Cache::Archives` i instalacja z tego katalogu nie usunęły pliku `.deb`. Oznacza to, że zapis exact nie jest pusty w tym środowisku. Na runnerze GitHub nie sprawdzono. Przy partial w katalogu należącym do runnera apt wypisuje ostrzeżenie `Download is performed unsandboxed as root` (W, nie błąd).

## 6. Decyzje dla orkiestratora (poza ustaleniami)

- D1 (przesłanka triggera): potwierdzona korekta operatora. Przebieg 51445199290 został anulowany po 23 s. Prawdziwy przypadek to job 159041785705 (ustalenie 6). Dispatch powinien wskazywać właściwe przebiegi.
- D2 (trailer): commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: …`, zgodnie z atrybucją sesji. Dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`. Konflikt jest po stronie orkiestratora; ewaluator nie traktuje tego jako wady kodu.
- D3 (wyzwalacze cargo-locked): zmiany `tools/ci-cache-guard*.mjs` i `.github/scripts/**` nie uruchamiają `cargo-locked.yml`. Luka jest opisana w komentarzu tego pliku i jest poza allowlistą. Decyzja właściciela.
- D4 (margines 30 min): zapas nominalny ok. 6 min. Pozostaje do decyzji właściciela.
- D5 (cache renderer): patrz ustalenie 1. Ewaluator rekomenduje usunięcie, nie decyzję odstępstwa.
- D6 (cache cargo gpu3d): patrz ustalenie 3.
- D7 (polityka wypierania): patrz ustalenie 2.
- D8 (liczba przebiegów przy wolnym archiwum): patrz ustalenie 5.

## 7. Pliki przeczytane

- `00-dispatch.md` z `claude-wip/d5-ci-cache` (git show). `git fetch origin rust-port-wip/civ3-claude-20261220` wykonane.
- Commit c1175fa01 (pełny diff względem afc919059), commity 2f94ce2fb, 886a57141 (pliki zmienione).
- `.github/workflows/tauri-gpu3d.yml` (cały, przed i po), `.github/workflows/rust-lint.yml` (job `src-tauri`, linie 139–231), `.github/workflows/rust-renderer.yml` (job `linux`, linie 47–131), `.github/workflows/cargo-locked.yml` (diff).
- `.github/scripts/ci-cargo-cache-prune.sh` (cały), `tools/ci-cache-guard.mjs` (cały).
- `14-operator-r2.md` (cały), `10-operator-r1.md` (sekcje K2, pomiary, §5), `12-obrona-r1.md` (sekcje 1–5).
- Logi API: job 159083450876 (`job159083450876.log`), job 159041785705 (`job159041785705.log`), job 159019445246 (kroki i czasy). Pliki logów w `/tmp/claude-0/s/978716030049/scratchpad/`.

## 8. Sprzątanie

- Worktree ewaluatora `eval--CI-CACHE-CARGO-20261224-r2` usunięto po ocenie.
- Katalogi scratch (`mut-ci-guard`, `apt-probe`, `k2fx`) usunięto. Pakiet `tree` został przeinstalowany w sandboxie w ramach probe apt.
- Nie wykonano żadnego commitu, pusha, PR ani zmiany w gra/.

RUNDY: 2/5
NASTĘPNY KROK: Operator, runda 3 (ten sam TEMAT i ID): usunąć cache renderera (ustalenie 1), uzupełnić K1 (ustalenie 2) i decyzję dla gpu3d (ustalenie 3), poprawić limit `update` (ustalenie 4), poprawić komentarze (ustalenie 6). Ustalenie 5 zostawić jako decyzję właściciela z zapisem w raporcie. Potem Evaluator r3 i Final Control.
DEPLOY/PUSH: NIE WYKONANO
