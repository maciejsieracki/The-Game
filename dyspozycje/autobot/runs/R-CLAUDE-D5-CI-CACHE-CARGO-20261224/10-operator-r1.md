# 10-operator-r1 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI jest wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test.
ZMIANY/COMMIT: patrz sekcja 4 (allowlista). Commit w gałęzi `claude-wip/d5-ci-cache` (SHA w polu `commit` wyniku etapu).
TESTY: patrz sekcja 5.
BLOKADY: patrz sekcja 7.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (11-evaluator-r1.md), następnie Obrona i Final Control. Bramka CI po pushu (K7) należy do działu, nie do agentów.
DEPLOY/PUSH: NIE WYKONANO

Baza: afc919059a30c2ab43c7b0aade2661e4e3af0ca3 (wip + poz. 49, 37, 24). Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-ci-cache`.

## 0. Pliki przeczytane

- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/00-dispatch.md` (przez `git show claude-wip/d5-ci-cache:...`)
- `.github/workflows/tauri-gpu3d.yml`, `rust-lint.yml`, `rust-renderer.yml`, `rust-engine.yml`, `cargo-locked.yml`, `bridge-contract.yml`
- `tests/bridge_contract.cjs` (tylko `grep` na miejsca tworzenia katalogu target: linie 12, 283, 371)
- Logi jobów CI (pobrane przez `gh api repos/maciejsieracki/the-game/actions/jobs/<id>/logs`), lista w sekcji 1
- Lockfile: `src-tauri/Cargo.lock`, `rust-port/renderer/Cargo.lock`

Skrypty analizy logów (`tools/analyze.py`) i surowe logi są poza repo: `/tmp/claude-0/s/978716030049/scratchpad/ci-d5-cache/`.

## 1. Pomiar PRZED (z logów CI)

Uwaga o numerze z dispatchu: `51445199290` to ID **runu**, nie joba. Jego próba 1 (job `158972462317`) trwała 21:44:09 do 22:14:25, czyli 30 min 16 s, i została anulowana przez timeout. Krok apt zajął 21:44:54 do 22:13:08 (ok. 28 min). Log: `Fetched 92.0 MB in 27min 20s (56.1 kB/s)`. Próba 2 (job `159019445246`) anulowana po 23 s.

Joby kompilujące Rust, trzy ostatnie zielone przebiegi na gałęzi wip. Czasy w minutach z API (`started_at` do `completed_at`). Fazy z logów, w sekundach.

| Workflow / job (ID przebiegu) | Całość, min | Apt | Pobranie crate'ów | Kompilacja zależności (zakres) | Kompilacja własnego kodu | Udział zależności w jobie |
|---|---|---|---|---|---|---|
| tauri-gpu3d (51459139392, 51432787344, 51425184084) | 15, 14, 14 | 23,0 / 31,2 / 24,8 s | 1,3–1,5 s (383) | 148 / 140 / 167 s (356 crate'ów) | 52–65 s (6 lokalnych); `Finished test` 5m54 / 5m37 / 6m52 | 16–20% |
| rust-lint, job src-tauri / civ-desktop (51445199281, 51432787355, 51431698928) | 3, 11, 3 | 22–24 s; w 51432787355 **527 s** | 82–108 s | 112 / 86 / 85 s (243 crate'y) | 36–42 s | 47–62% (przy zwykłym apt) |
| rust-renderer, job linux (51459139278, 51445199260, 51432787428) | 12, 16, 11 | 77 s (osobny krok mesa) | 19–23 s (113 linii `Downloaded`) | 334 / 400 / 261 s (150 crate'ów) | 210–341 s (civ-renderer, civ-view-model, linkowanie binarek testowych) | 40–46% |
| rust-renderer, job msrv (51459139278, 51445199260, 51432787428) | 14, 13, 13 | 12–29 s | 0,4–0,7 s | 37 / 45 / 47 s (108) | 2 s; `Finished test` 6m43 (linkowanie z debuginfo) | 4–6% |
| rust-renderer, job web-compare (51459139278, 51445199260, 51432787428) | 11, 8, 9 | 13–20 s | 0,3–0,5 s | 43 / 46 / 47 s | 2 s | 7–9% |
| rust-lint, job civ-client / civ-view-model | 1 / 0 | 0 | 0,1–0,3 s | 7–11 s / 2–9 s | 0 | poniżej progu |
| rust-engine, job linux (51459139628, 51445199194, 51371140340) | 58, 59, 54 | 0 | brak | krok `parity_suite` 165–188 s (34 crate'y) | krok `cargo test --all-targets` 2734–2946 s | ok. 5% |
| rust-engine, job windows | 80, 63, 62 | brak | brak | nie pobrano logu | nie pobrano logu | nie zmierzono |
| bridge-contract (51459139334, 51445199313, 51432787366) | 9, 12, 15 | 20–36 s | 2,8–4,2 s | 436 / 595 / 720 s (335 crate'ów) | krok `node tests/bridge_contract.cjs` 506–852 s | 80–83% |
| tauri-windows-check (cargo check Windows) (51459139540, 51445199266, 51432787383) | 4, 3, 4 | brak (Windows) | n/d (analizator nie rozdzielił pobierania od kompilacji) | 137 / 180 / 169 s | 59–75 s | 70–76% |

Dodatkowe fakty z logów: w kroku `cargo test` gpu3d `test result` = 178 passed, 2 ignored, `finished in 490.50s` (job `159019739398`). Build testów gpu3d używa `debuginfo` (job nie ustawia `CARGO_PROFILE_TEST_DEBUG=0`), dlatego linkowanie binarki `civ-desktop` zajmuje ok. 3 min po ostatnim `Compiling`.

## 2. Limity i widoczność (GitHub)

- Wywołania `actions/cache/usage` i `actions/caches` są zablokowane (403), jak zapisano w dispatchu. Nie obchodziłem blokady. Limit 10 GB na repozytorium, eviction LRU i usuwanie po 7 dniach nieużycia pochodzą z dokumentacji GitHub. Nie zweryfikowano ich przez API.
- `GH_TOKEN` w środowisku jest nieważny (`gh` zwraca „token is invalid”). Repo jest publiczne, więc odczyty działają anonimowo (`env -u GH_TOKEN`).
- Widoczność: przebieg na gałęzi `rust-port-wip/civ3-claude-20261220` widzi cache własnej gałęzi i gałęzi domyślnej (`main`). Pull request do wip czyta cache bazy wip. Zapis przez `push` trafia do zakresu gałęzi, z którego przyszedł push.

## 3. Decyzje per job (K1, K6)

Próg z K6: przechowywać, jeśli zależności stanowią co najmniej 25% czasu joba (albo zysk to usunięcie pobierania apt). Liczba pochodzi z tabeli w sekcji 1.

| Job | Decyzja | Uzasadnienie |
|---|---|---|
| rust-lint / src-tauri (civ-desktop) | **PRZECHOWYWAĆ** (cache target + rejestr) | 47–62% czasu joba w kompilacji zależności. Symulacja trafienia lokalnie: clippy 170 s → 52 s, 0 zależności przebudowanych. |
| rust-renderer / linux | **PRZECHOWYWAĆ** (cache target + rejestr) | 40–46%. Symulacja trafienia lokalnie: `cargo test --all-targets --no-run` 0 zależności przebudowanych, 2 lokalne crate'y. |
| tauri-gpu3d (target) | **NIE** | 16–20% (poniżej progu K6). Zysk jest mniejszy, więc nie włączono. |
| tauri-gpu3d (apt) | **TAK** (ponowienia, timeouty, pamięć pakietów) | Wymóg K3. Jedyny zmierzony przypadek wolnego archiwum: 28 min apt, który zabił próbę 1. |
| rust-renderer / msrv | NIE | 4–6%. Czas idzie w linkowanie z debuginfo, nie w zależności. |
| rust-renderer / web-compare | NIE | 7–9%. Ma osobny `CARGO_TARGET_DIR`. |
| rust-lint / civ-client, civ-view-model | NIE | Całość 0–1 min. Koszt przywrócenia cache byłby porównywalny z zyskiem. |
| rust-lint / web-compare-engine-inputs | NIE (w tej rundzie) | Nie pobrano logu, brak pomiaru. |
| rust-engine / linux | NIE | ok. 5%. Czas to testy (46–49 min), a nie kompilacja. |
| rust-engine / windows | NIE (w tej rundzie) | Nie pobrano logu. |
| bridge-contract | **NIE w tej rundzie** (zysk ok. 80%, zablokowany) | Harness `tests/bridge_contract.cjs` (poza allowlistą) tworzy target w `mkdtemp` (linia 12) i sondę w `<root>/cargo-target` (linia 283). Cache na poziomie workflow nic tam nie trafi. Do włączenia potrzebna jest zmiana harnessu, czyli decyzja właściciela o rozszerzeniu allowlisty. Najwyższy zmierzony zysk ze wszystkich jobów. |
| tauri-windows-check (cargo check) | NIE w tej rundzie (zysk 70–76%) | Wymaga walidacji ścieżek i prune na Windows, czego nie da się zrobić lokalnie. Kandydat na rundę 2. |

### Polityka rozmiaru i wypierania (K1)

Pomiar po pruningu, nieskompresowany i gzip -6 (górna granica; GitHub liczy zstd, który zwykle daje mniej):

| Wpis cache | Nieskompresowany | gzip -6 | Uwagi |
|---|---|---|---|
| src-tauri target (po prune) | 909 MB (przed prune 1003 MB) | 279 MB | zależności, bez artefaktów civ-* |
| src-tauri rejestr: `.crate` (477 pakietów) | 68 MiB | (nieściśliwe) | `registry/src` (583 MiB) pominięty, rozpakowuje się z `.crate` (zweryfikowane) |
| renderer target (po prune) | 1,1 GB (przed prune **21 GB**, z debuginfo) | 277 MB | |
| renderer rejestr: `.crate` (60 pakietów) | 3,9 MB | (nieściśliwe) | |
| indeks rejestru (`registry/index`, całego hosta) | 37 MiB | | górna granica, w CI mniejszy |
| apt (`apt-debs`, gpu3d) | 92 MB | | z logu próby 1 |

Suma na jeden zestaw (jeden lockfile, jeden job): ok. 384 MB (src-tauri) + ok. 318 MB (renderer) + 92 MB (apt, tylko gpu3d) ≈ 0,8 GB. Limit repozytorium 10 GB z zapasem 30% daje budżet 7 GB, czyli ok. 8 równoległych zestawów (gałąź × lockfile). Polityka wypierania: klucz zawiera hash lockfile, więc każda zmiana lockfile tworzy nowy wpis, a stare wpisy wypiera GitHub (LRU, 7 dni nieużycia). Zapis tylko na `push`, a przy trafieniu (`cache-hit`) zapis i prune są pomijane. Gdy działów jest więcej niż ok. 8 aktywnych, GitHub wypiera najdawniej używane wpisy. Skutkiem jest zimna kompilacja (K5), nie błąd.

## 4. Zmiany (allowlista)

Pliki zmienione i nowe, wszystkie w allowliście:

- `.github/workflows/rust-lint.yml`: job `src-tauri`. Kroki: wersja rustc (`id: rustc`), restore (`id: cargo-cache`), prune (`id: prune`, `continue-on-error`), save (push, cache miss, prune ok, `continue-on-error`). Na końcu jobu.
- `.github/workflows/rust-renderer.yml`: job `linux`, te same kroki. Pozostałe joby bez zmian (msrv, web-compare mają własną konfigurację).
- `.github/workflows/tauri-gpu3d.yml`: tylko krok apt. Ta sama lista pakietów i wersje. `Acquire::Retries=3`, `Acquire::http(s)::Timeout=30`, 3 próby z 20 s przerwy. Błąd po 3 próbach kończy krok błędem (job czerwony). Restore przed instalacją, save natychmiast po instalacji (push, cache miss), żeby pobrane pakiety zostały zapisane nawet przy późniejszej awarii. Testy nie są ponawiane.
- `.github/workflows/cargo-locked.yml`: dwa kroki (self-test i strażnik `tools/ci-cache-guard.*`). Wyzwalacze `paths` bez zmian.
- `.github/scripts/ci-cargo-cache-prune.sh` (nowy, +x): usuwa artefakty pakietów lokalnych (`cargo metadata`, `source == null`) przez `cargo clean -p`, a potem sprawdza, czy nie zostały pliki w `.fingerprint`, `deps` i `build`.
- `tools/ci-cache-guard.mjs` i `tools/ci-cache-guard.test.mjs` (nowe): strażnik reguł K2 i K4 na tekście workflow, 13 testów.

Spełnienie kryteriów:

- **K1** (decyzja per job, suma < 7 GB): sekcja 3. Pomiary w sekcji 1 i 3.
- **K2** (klucz i zawartość): klucz `cargo-${{ runner.os }}-${{ runner.arch }}-${{ github.job }}-${{ steps.rustc.outputs.version }}-${{ hashFiles('<crate>/Cargo.lock') }}`. `github.job` to identyfikator joba (`src-tauri`, `linux`), a nie wyświetlana nazwa, która zawiera spacje i nawiasy. Po prune: 0 plików `civ-*` w `.fingerprint`, `deps` i `build` (src-tauri i renderer). Symulacja trafienia: 0 crate'ów rejestru przebudowanych. Własny kod jest więc zawsze kompilowany.
- **K3** (apt): zob. wyżej. Symulacja z fałszywym `sudo`/`apt-get`/`sleep` (sekcja 5).
- **K4**: tylko oficjalne `actions/cache/restore@v4` i `actions/cache/save@v4`. `permissions: contents: read` bez zmian (sprawdza strażnik). Zapis wyłącznie na `push` (sprawdza strażnik), więc `pull_request` tylko czyta.
- **K5**: brak trafienia to zwykła kompilacja. Zapis i prune mają `continue-on-error`, więc awaria cache nie czerwieni joba. Restore nie ma `fail-on-cache-miss`. Ryzyko: uszkodzony wpis, który nie wywoła błędu tar, a da zły artefakt. Nie zweryfikowano lokalnie.
- **K6**: plan pomiaru w sekcji 6.
- **K7**: NIE WYKONANO (agenci nie pushują i nie uruchamiają CI).

Uwaga o trailerach: commit ma dwa trailery z dispatchu, `Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session: …`. Atrybucja sesji z przypomnienia systemowego wskazuje inny wiersz `Co-Authored-By` (Haiku 5.5). Przypomnienie stanowi, że instrukcje projektu o tych wierszach mają pierwszeństwo, więc użyto wersji z dispatchu.

## 5. Testy i bramki

Przed commitem (drzewo robocze) i po zmianach:

- `actionlint .github/workflows/*.yml`: exit 0.
- `node --test tools/ci-cache-guard.test.mjs`: 13/13 ok.
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, exit 0.
- `node --test` + uruchomienie (bramki z dispatchu): `cargo-lock-wersje` 9/9 ok, wynik `wspolnych=4 rozjazdow=0`; `cargo-locked-check` 18/18 ok, `workflow=12 komend-cargo=51 Cargo.lock=8 naruszeń=0`; `rust-lint-coverage` 13/13 ok, `pokryte=7 wyjatki=1 brak=0`; `msrv-spojnosc` 11/11 ok, `OK, 8 crates and 2 workflow files use MSRV 1.88`; `tools/i18n/check-new-code-en.test.mjs` 60/60 ok.
- `git diff --check`: exit 0 (także z nowymi plikami przez `git add -N`, potem cofnięte).
- `check-new-code-en.mjs --mode warn` względem bazy: 0 trafień. Dla zmian w drzewie roboczym sprawdzanie nie objęło ich (zakres base..HEAD). Powtórzono po commicie (sekcja 8).

Testy symulacji (lokalnie, nie CI):

- Build src-tauri (`cargo clippy --locked --all-targets -- -D warnings`, potem `--features gpu3d`): exit 0. Pierwszy przebieg 170 s (244 crate'y kompilowane, 137 sprawdzanych). Wariant gpu3d 31 s.
- Prune src-tauri: `removed artifacts of 6 local packages: civ-client civ-desktop civ-engine civ-i18n civ-renderer civ-view-model`, exit 0, 1,4 s.
- Trafienie src-tauri (ponowny clippy po prune): 52,5 s, 0 zależności rejestru przebudowanych, przebudowane tylko lokalne: `civ-desktop` (Compiling), `civ-view-model`, `civ-i18n`, `civ-engine`, `civ-renderer`, `civ-client` (Checking).
- Build renderera (ten sam tryb co job linux, osobny target): clippy 26 s, clippy gpu 65 s, `test --no-run` 83 s, `test --features gpu --no-run` 204 s, wszystkie exit 0.
- Prune renderera: 2 pakiety lokalne, exit 0. Trafienie (`cargo test --all-targets --no-run`): 0 zależności rejestru przebudowanych, 2 lokalne, 100 s. Czasy lokalne są pod obciążeniem innych tematów i nie są estymacją CI. Dowodem poprawności jest liczba przebudowanych zależności (0).
- Apt (krok z workflow wyciągnięty skryptem, `sudo`/`apt-get`/`sleep` zastąpione atrapami, ścieżka archiwum przekierowana do katalogu testowego):
  - A (deb z cache, pierwsza próba OK): exit 0, deb przywrócony do archiwum, 1 `install`, 0 sleep, deby zapisane.
  - B (jedna awaria install): exit 0, 2 `install`, 1 sleep, deby zapisane.
  - C (awaria za każdym razem): exit 1, `::error::apt install failed after 3 attempts`, 3 `install`, nic nie zapisane.
- Format klucza rustc: `rustc_1.97.0__2d8144b78_2026-07-07_`.
- Izolowany `CARGO_HOME` z samym `cache`+`index` (bez `src`): `cargo fetch --locked --offline` exit 0, rozpakowane źródła. Uzasadnia pominięcie `registry/src`.

Gdzie były błędy testu (naprawione, nie w produkcie): strażnik uznawał komentarz z nazwą skryptu za krok prune (naprawiono: liczą tylko linie niebędące komentarzem); fixture w teście miał złą kotwicę (naprawiono); harness apt miał zły `sed` (naprawiono). Ostatni z tych błędów był w harnessie, nie w workflow.

## 6. Plan pomiaru w CI dla działu (K6)

Porównać, na gałęzi wip:

- rust-lint / src-tauri: 3 ostatnie zielone przebiegi sprzed zmiany (mediana 3 min całego joba, kroki clippy 83–109 s + 23–28 s) z 3 przebiegami po pierwszym pushu, w których w logu jest `Cache restored` (`cache-hit`). Próg zysku: co najmniej 25% czasu joba, czyli ok. 45 s. Kontrola: w przebiegu z trafieniem brak `Compiling`/`Checking` dla crate'ów rejestru.
- rust-renderer / linux: 3 przebiegi sprzed (mediana 12 min) z 3 po trafieniu. Próg: co najmniej 25%, czyli ok. 3 min. Kontrola jak wyżej.
- tauri-gpu3d / apt: krok „Install Tauri system libraries” w przebiegu z trafieniem (oczekiwane: pomija pobieranie archiwum, czyli kilka sekund zamiast 23–31 s). Przebieg bez trafienia ma czas taki jak dotąd. Zysk: usunięcie ryzyka awarii 28 min.
- Dla wszystkich: czas kroku prune (oczekiwany poniżej 5 s) i brak zapisu przy `pull_request`.

Jeśli zysk jest poniżej progu, wyłączyć cache dla danego joba. Nie zmieniać progów timeout-minutes.

## 7. Blokady i ryzyka

1. **Bridge-contract nie objęty** (zysk ok. 80%): wymaga zmiany `tests/bridge_contract.cjs` (poza allowlistą). Decyzja właściciela: rozszerzyć allowlistę o ten plik, żeby harness honorował `CARGO_TARGET_DIR`? Do tego czasu bridge nie korzysta z cache.
2. **Windows cargo check nie objęty** (zysk 70–76%): wymaga walidacji na Windows. Kandydat na rundę 2.
3. **K7 (przebieg CI po pushu) nie wykonane** z założenia. Realne działanie `actions/cache` (restore, save, `cache-hit`) i wolnego archiwum apt nie zostało sprawdzone w CI. Sprawdzono je tylko przez actionlint, strażnika i symulację kroków.
4. **Wolne archiwum apt nie odtworzone**: symulowano awarie atrapą `apt-get`. Mechanizm pamięci pakietów działa dopiero po pierwszym udanym zapisie. Pierwszy przebieg po zmianie nadal ma pełne pobranie.
5. **Uszkodzony wpis cache** (K5): nie zweryfikowano. Zależy od zachowania `tar` w `actions/cache`.
6. **Pierwotny rozmiar target renderera ok. 21 GB** (z debuginfo, job nie ustawia `CARGO_PROFILE_*_DEBUG=0`): to obserwacja o zużyciu dysku na runnerze, nie wpływa na cache (zapisywany jest wynik po prune).
7. **Linkowanie z debuginfo** dominuje w gpu3d (`Finished` 5m37–6m52, z czego ok. 3 min po ostatnim `Compiling`) i w msrv renderera (6m43). Ustawienie `CARGO_PROFILE_TEST_DEBUG=0` (jak w rust-engine i rust-lint) to osobna, prostsza dźwignia. Nie wprowadzano jej, bo nie jest częścią cache. Kandydat na kolejną rundę.
8. **Istniejące zewnętrzne akcje bez przypięcia** (np. `dtolnay/rust-toolchain@stable` we wszystkich workflow): reguła K4 dotyczy nowych kroków cache (użyto tylko `actions/*`). Poza zakresem tej rundy, zapisane jako ustalenie.
9. **Ryzyko zapisu nieprzetestowanego w CI**: strażnik sprawdza reguły na tekście YAML, nie na wykonaniu. Dlatego K6 wymaga pomiaru po pushu.

## 8. Commit i kontrola po commicie

- Commit w `claude-wip/d5-ci-cache` (worktree tematu, bez `git add -A`), wiadomość po polsku, trailery z dispatchu.
- Po commicie: `check-new-code-en` z bazą `338c31162` (HEAD przed commitem) oraz `git diff --check` na zakresie commita. Wynik w polu `summary` wyniku etapu.
- Worktree tematu nie został usunięty. Katalogi target i tymczasowy `CARGO_HOME` w worktree (`.target`, `.target-renderer`, `.tmp-cargo-home`) usunięto po bramkach, zgodnie z dispatchem. Nie są w commicie.
