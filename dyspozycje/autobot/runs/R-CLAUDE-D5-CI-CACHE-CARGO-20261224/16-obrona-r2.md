# 16-obrona-r2 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (dispatch, sekcja GOAL).
ZMIANY/COMMIT: Baza c1175fa010b7effb26a4039d4e49681467063318 (gałąź claude-wip/d5-ci-cache). Commit tej rundy: pełny SHA w polu `commit` wyniku. Zmienione pliki (allowlista `.github/workflows/*.yml`, `runs/<ID>/`): `.github/workflows/rust-renderer.yml` (usunięte 32 linie cache jobu linux), `.github/workflows/tauri-gpu3d.yml` (update apt bez zewnętrznego timeout, komentarze), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/16-obrona-r2.md` (ten raport). Bez zmian: gra/, kod Rust, timeout-minutes, wyzwalacze paths, zestaw testów, `tools/`, `.github/scripts/`. Nieśledzone 11-, 13-, 15-evaluator/final-control nie zostały dodane.
RUNDA: 2/5
NASTĘPNY KROK: Evaluator, runda 3 (ten sam TEMAT i ID), na commicie tej rundy. Decyzje z sekcji 3 (D3, D4, D5, D7, D8, D2) przed integracją albo jawnie odłożone przez orkiestratora. Pomiar CI sum i test wznowienia apt po pushu przez dział (K7).
DEPLOY/PUSH: NIE WYKONANO

## 1. Odpowiedzi na zarzuty 15-evaluator-r2

1. **PRZYJMUJĘ.** Usunięto cache cargo z jobu `linux` w `.github/workflows/rust-renderer.yml` (krok `Rust version for the cargo cache key`, `Restore cargo cache`, `Prune own crates`, `Save cargo cache`, komentarz nagłówka). Dowód: `git diff --stat -- .github/workflows/rust-renderer.yml` → `1 file changed, 32 deletions(-)`; `git diff` pokazuje wyłącznie linie `cargo-cache`, `prune`, `rustc`, `actions/cache/*`; `grep -n cache .github/workflows/rust-renderer.yml` nie zwraca nic. Kroki `Format check`, `Clippy`, `Tests`, `Mesa lavapipe`, `Tests (feature gpu…)` zostały bez zmian. Uwaga procesowa: pierwsza próba `sed` usunęła też kroki fmt/clippy/test (zakres 73–130 był za szeroki). Wykrył to `tools/rust-lint-coverage.mjs` (`BRAK rust-port/renderer/Cargo.toml`, brak=1). Plik przywrócono z kopii commita bazowego i usunięto wyłącznie bloki cache (linie 114–130, potem 73–87). Końcowy diff to same usunięcia cache. Bramki po poprawce: `node tools/ci-cache-guard.mjs` rc=0 („all cache rules hold”); `node --test tools/ci-cache-guard.test.mjs` 17/17 rc=0. Pozostałe bramki w sekcji 5.

2. **PRZYJMUJĘ.** Sumy K1 policzone w sekcji 2 tego raportu, z etykietą źródła (lokalny vs CI) i z sumą dla sześciu gałęzi (d1, d2, d3, d5, civ3, wip) i zapasem 30%. Brak pomiaru CI zapisany jako otwarta pozycja po pushu (sekcja 4). Ponownie sprawdzone z tej sesji: `gh api repos/maciejsieracki/The-Game/actions/cache/usage` oraz `gh api "repos/maciejsieracki/The-Game/actions/caches?per_page=1"` → HTTP 403 („Access to this GitHub Actions path is not permitted through this proxy”). Raport 14-operator-r2.md nie został zmieniony (historia); jego §5 jest zastąpiony sekcją 2 tego raportu.

3. **DO DECYZJI CZŁOWIEKA.** W tej rundzie nie dodano cache cargo do `tauri-gpu3d.yml`. Powód z dowodów: K6 wymaga zysku co najmniej 25% czasu joba. Dla gpu3d cargo (faza „Finished”, mediana 6,2 min z 15,2 min całości joba, zob. 14-operator-r2.md §3, tabela A) górna granica to 40%, a dolnej brak. Nie ma więc dowodu, że zysk przekracza próg, a dodanie kroku bez tego dowodu jest włączeniem wbrew K6. Zarzut daje dwie możliwości; wybór należy do orkiestratora. Proponowane odroczenie z warunkiem (do zatwierdzenia): (a) warunek: po pushu działu pomiar 3 przebiegów z trafieniem i 3 bez trafienia na tej samej gałęzi i klasie maszyny, metryka „Finished” i całość joba, próg 25% mediany całości joba; (b) jeśli próg spełniony, osobna runda dodaje krok według wzorca `rust-lint.yml` (klucz: runner.os, runner.arch, github.job, rustc, hash `src-tauri/Cargo.lock`; prune przed zapisem; zapis tylko na push i po sukcesie); (c) jeśli nie, cache zostaje wyłączony. Termin: wyznacza orkiestrator (proponowany: pierwszy przegląd po pushu działu, K7). W komentarzu nagłówka `tauri-gpu3d.yml` (linie 30–31) dopisano, że zysk nie jest jeszcze zmierzony i że decyzja czeka w raporcie.

4. **PRZYJMUJĘ.** Usunięto `timeout --kill-after=10 75` z `apt-get update` w kroku `apt-keys`. Dowód: `.github/workflows/tauri-gpu3d.yml:98`: `if sudo apt-get -o Acquire::Retries=3 -o Acquire::http::Timeout=30 -o Acquire::https::Timeout=30 update; then`. `grep -n timeout` w pliku: pozostał tylko limit pobierania pakietów (linia 136, `timeout --kill-after=10 75 apt-get … -d -y install`) i `timeout-minutes: 30` (linia 69). Zostaje pętla 2 prób z pauzą 15 s, czyli ponowienie, bez limitu. Dlaczego to wystarcza: w wolnym przebiegu 159083450876 index 6938 kB zajął 30 s (log, linia 236, 228 kB/s); limit 75 s odrzucałby indeks już przy ok. 92 kB/s. Stalled połączenie ogranicza apt sam: `Acquire::http::Timeout=30` przerywa bezczynne połączenie, a `Acquire::Retries=3` je ponawia. Ryzyko przyjęte: wolne, ale postępujące pobieranie indeksu nie ma limitu wrappera; ostatnią granicą jest `timeout-minutes: 30` (jak w bazie afc919059, gdzie update nie miał limitu). Komentarz przy `apt-keys` (linie 86–90) opisuje nowy stan.

5. **DO DECYZJI CZŁOWIEKA (liczba prób i budżet, D4/D8).** Część raportowa wykonana: w scenariuszu wolnego archiwum liczba przebiegów push wynosi ok. 4 (3 czerwone i 1 zielony), przy założeniu, że pełne pliki `.deb` przeżywają każde zabicie i są zapisywane w pamięci partial. Obliczenie:
   - tempo z jobu 159083450876 (log, linia 551): 92,0 MB w 12 min 35 s = 122 kB/s;
   - jeden przebieg push pobiera najwyżej 3 × 75 s = 225 s, czyli ok. 225 × 122 kB/s ≈ 27,5 MB;
   - 92,0 MB / 27,5 MB ≈ 3,35, więc 4 przebiegi push (3 czerwone, 1 zielony); jeśli przy każdym zabiciu tracony jest plik w toku, 4–5 przebiegów;
   - jeśli pełne pliki nie są zachowywane, zbieżności nie ma: czerwono bez końca;
   - przebiegi PR nie zapisują pamięci (`tauri-gpu3d.yml`, krok `Save partial apt…` ma `github.event_name == 'push'`), więc PR-y nie postępują wcale;
   - wznowienie przez `Range` i zachowanie plików po SIGTERM są niezweryfikowane na CI (oznaczone w pliku jako „not yet verified on CI”, linia 123).
   Opcje dla właściciela (decyzja, nie zmieniono kodu): (i) zostawić 3 próby po 75 s (4 przebiegi push do zielonego, 3 z nich czerwone); (ii) podnieść limit próby do 120 s (ok. 44 MB na przebieg, ok. 3 przebiegi, a krok pobierania do ok. 7 min, co zmniejsza zapas budżetu o ok. 2,3 min). Test wznowienia zaplanowany po pushu działu (K7, NIE WYKONANO).

6. **PRZYJMUJĘ.** Komentarze poprawione:
   - `.github/workflows/tauri-gpu3d.yml:28–29`: „Job 159041785705 was cancelled at about 30 min (no timeout message in the log) during an apt download that had not finished after 29.6 min.” Zgodne z ustaleniem: log ma tylko `##[error]The operation was canceled.`.
   - `.github/workflows/tauri-gpu3d.yml:122–123`: „…and, through the partial cache entry, by the next run (not yet verified on CI).”

## 2. K1 — sumy rozmiarów cache (zarzut 2)

Wpisy cache w commicie po tej rundzie (cargo tylko w `rust-lint.yml` job `src-tauri`, apt tylko w `tauri-gpu3d.yml`; `rust-renderer.yml` nie ma już cache):

| wpis | źródło | rozmiar |
|---|---|---|
| cargo civ-desktop: `src-tauri/target` po prune | POMIAR LOKALNY (10-operator-r1.md:78–85), gzip -6, górna granica | 279 MB (909 MB bez kompresji) |
| cargo civ-desktop: rejestr `.crate` (477 pakietów) | POMIAR LOKALNY (10-operator-r1.md:78–85), nieściśliwe | 68 MiB ≈ 71 MB |
| cargo civ-desktop: indeks rejestru (cały host) | POMIAR LOKALNY (10-operator-r1.md:78–85), górna granica | 37 MiB ≈ 39 MB |
| **cargo civ-desktop, razem na zestaw** | suma lokalna | **389 MB** |
| apt `apt-debs` (tauri-gpu3d, pełny zestaw) | POMIAR CI: log job 159083450876, „Fetched 92.0 MB” | 92 MB |
| apt partial, jeden przebieg push z błędem | POMIAR CI (górna granica = pełny zestaw) | ≤ 92 MB na przebieg |
| cargo rust-renderer linux | usunięty w tej rundzie | 0 |
| rozmiary wpisów CI (cargo) | NIEZMIERZONE: `actions/cache/usage` i `actions/caches` → HTTP 403 | otwarte |

Zestaw (jedna gałąź × jeden lockfile) bez partiali: 389 + 92 = **481 MB**. Liczba gałęzi: 6 (d1, d2, d3, d5, civ3, wip). Limit repozytorium 10 GB (wartość zakładana, nie odczytana z API). Cel z zapasem 30%: 7 GB.

| scenariusz | suma | wobec 7 GB (zapas 30%) |
|---|---|---|
| S1: 6 gałęzi × 1 zestaw, bez partiali | 2,89 GB | mieści się (41% celu) |
| S2: 6 gałęzi × 2 pokolenia lockfile, bez partiali | 5,77 GB | mieści się (82% celu) |
| S3: S2 + jedna gałąź w wolnym archiwum (3 partiale po 92 MB) | 6,05 GB | mieści się |
| S4: S2 + wszystkie 6 gałęzi po 3 partiale | 7,43 GB | **przekracza 7 GB**, poniżej 10 GB |

Wniosek: K1 spełnione dla S1–S3. S4 przekracza zapas 30% i jest decyzją właściciela (D7, sekcja 3). Kompresja GitHub (zstd) zwykle daje mniej niż gzip -6, więc liczby są górną granicą.

**Polityka wypierania** (opis zamiast zakładania): wpisy są zakresowane do gałęzi, która je zapisała, i są widoczne dla jej PR-ów oraz gałęzi domyślnej. GitHub usuwa najdawniej używane wpisy (LRU), gdy repozytorium przekroczy 10 GB, a wpisy nieużywane 7 dni wygasają (zachowanie GitHub, zakładane). Workflow nie kasuje wpisów (`permissions: contents: read`, brak `actions: write`). Każda zmiana `Cargo.lock` tworzy nowy klucz cargo, a każdy push z błędem apt tworzy nowy partial. Skutek wypierania to zimna kompilacja (K5), nie błąd. W S1–S3 wypieranie nie jest potrzebne.

## 3. Decyzje dla orkiestratora i właściciela (poza zarzutami)

- **D2 — trailer commitu (konflikt, nie zmieniano).** Dispatch rundy 2 wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Instrukcja atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Commit ma linię z instrukcji sesji (priorytet nad tekstem skryptu) oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Decyzja orkiestratora.
- **D3 — cache cargo gpu3d** (zarzut 3): patrz odpowiedź 3.
- **D4 — margines 30 min.** Budżet po zmianach: pobieranie ≤ 4,75 min (3 × 85 s + 2 × 15 s), instalacja ok. 0,3 min, update bez limitu wrappera (typowo 0,5 min, job 159083450876), pozostałe kroki 9,8–15,4 min (zmierzone). Suma w górnej zmierzonej wartości: 15,4 + 4,75 + 0,3 + 0,5 ≈ 21 min; przy maszynie 40% wolniejszej: 21,6 + 4,75 + 0,3 + 0,7 ≈ 27 min. Oba wyniki mieszczą się w 30 min. Podniesienie `timeout-minutes` to decyzja właściciela.
- **D5 — cache renderera:** wykonane w tej rundzie (usunięty; zarzut 1).
- **D7 — polityka wypierania przy S4:** patrz sekcja 2. Opcje: zapis partial tylko na gałęzi `wip`; ręczne czyszczenie `apt-partial-*` przez właściciela (`gh cache delete` wymaga `actions: write`, którego agent nie ma); tygodniowy przegląd rozmiaru w UI Actions.
- **D8 — liczba prób apt:** patrz odpowiedź 5.

## 4. Otwarte pozycje po pushu (K7, NIE WYKONANO)

- Odczyt `actions/cache/usage` i listy wpisów po pierwszym przebiegu na gałęzi (dostęp z tej sesji: 403).
- Pomiar K6: 3 przebiegi z trafieniem i 3 bez, dla rust-lint civ-desktop (zysk górny 64%) i dla gpu3d (decyzja D3).
- Test wznowienia apt: przebieg z wymuszonym błędem pobierania (np. limit 75 s przy tempie 122 kB/s) i sprawdzenie, czy następny push wznawia pliki `partial/` i `Range`.

## 5. Bramki (worktree po poprawkach, bez cargo)

Wszystkie wyniki z kodem wyjścia pobranym bezpośrednio (bez potoku):
- `/usr/local/bin/actionlint .github/workflows/*.yml`: rc=0.
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, rc=0.
- `node --test tools/ci-cache-guard.test.mjs`: pass 17, fail 0, rc=0.
- `node tools/cargo-locked-check.mjs`: naruszeń=0, rc=0.
- `node tools/rust-lint-coverage.mjs`: pokryte=7, wyjątki=1, brak=0, rc=0.
- `node tools/msrv-spojnosc.mjs`: OK, 8 crates, 2 workflow files, rc=0.
- `node tools/cargo-lock-wersje.mjs`: rozjazdów=0, rc=0.
- `node tools/i18n/check-new-code-en.mjs --base afc919059a30c2ab43c7b0aade2661e4e3af0ca3`: 0 trafień, 619 dodanych linii, rc=0.
- `git diff --check`: rc=0.

Cargo nie był uruchamiany (brak zmian w kodzie Rust). Katalog `CARGO_TARGET_DIR` nie został utworzony. Do sprzątania: usunięto omyłkowo utworzoną kopię `/tmp/x` (poza scratchpadem). Kopia robocza `rust-renderer.yml` z commita bazowego: `/tmp/claude-0/s/978716030049/scratchpad/ci-cache-r2-backup-rust-renderer.yml`.

## 6. Pliki przeczytane

- `15-evaluator-r2.md` (cały), `14-operator-r2.md` (cały), `00-dispatch.md` (z gałęzi `claude-wip/d5-ci-cache`), `10-operator-r1.md:70–90` (pomiary lokalne).
- `.github/workflows/tauri-gpu3d.yml` (cały, po zmianach), `.github/workflows/rust-renderer.yml` (przed i po), `.github/workflows/rust-lint.yml:184–231` (wzorzec cache), `.github/scripts/ci-cargo-cache-prune.sh` (1–40), `tools/ci-cache-guard.mjs` (1–163).
- Zewnętrzne: `gh api` cache/usage i caches → 403; logi CI cytowane z raportów 14 i 15 (joby 159083450876, 159041785705); nie odczytywano ponownie logów w tej rundzie.

RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO
