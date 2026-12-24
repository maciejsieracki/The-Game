# 18-operator-r3 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI jest wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (cel z dispatchu, bez zmian).
ZMIANY/COMMIT:
- `.github/workflows/rust-lint.yml`: +10 linii, wyłącznie komentarz nad krokiem „Rust version for the cargo cache key” (plan pomiaru K6 i liczby z logu). Logika kroków bez zmian.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/18-operator-r3.md` (ten raport).
- Commit: pole `commit` wyniku (SHA nie jest wpisany w treść, bo raport jest częścią tego commita).
- Bez zmian: `.github/workflows/tauri-gpu3d.yml` i pozostałe workflowy, kod, `gra/`, `timeout-minutes`, wyzwalacze `paths`, zestaw testów. Niecommitowane raporty 11, 13, 15 nie zostały dodane.
- Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-ci-cache`, gałąź `claude-wip/d5-ci-cache`, baza tematu `326bf2830` (5 commitów tematu nad `afc919059`).
TESTY (na worktree, przed commitem i po nim):
- `actionlint .github/workflows/*.yml`: rc=0.
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, rc=0; `node --test tools/ci-cache-guard.test.mjs`: 17/17.
- `node tools/cargo-locked-check.mjs`: workflow=12, komend-cargo=50, Cargo.lock=8, naruszeń=0, rc=0; testy 18/18.
- `node tools/rust-lint-coverage.mjs`: pokryte=7, wyjątki=1, brak=0, rc=0; testy 13/13.
- `node tools/msrv-spojnosc.mjs`: OK, 8 crates, 2 pliki workflow (MSRV 1.88), rc=0; testy 11/11.
- `node tools/cargo-lock-wersje.mjs`: rozjazdów=0, rc=0; testy 9/9.
- `node tools/i18n/check-new-code-en.mjs --base afc919059a30c2ab43c7b0aade2661e4e3af0ca3`: 0 trafień, 591 dodanych linii w 6 plikach, mode=warn, rc=0. Grep po dodanych liniach `rust-lint.yml`: 0 polskich znaków.
- `git diff --check`: rc=0.
- Cargo: nie uruchamiano (zmiana tylko w YAML i komentarzu). Katalog `.target` nie powstał, nic do usunięcia.
- Nie uruchamiano natywnej aplikacji Tauri. Nie wykonano pushu, PR, merge ani rerunu CI (K7).
BLOKADY:
- K7 (przebieg CI po pushu działu) NIE WYKONANO. Plan pomiaru K6 jest zapisany, ale nie został zmierzony.
- Próg K6 nie jest udowodniony: górna granica zysku z jednego zmierzonego joba wynosi 27% przy progu 25% (punkt 1).
- K1: górna granica sumy w scenariuszu S4 wynosi 7,43 GB, czyli przekracza 7 GB (punkt 2). Decyzja właściciela (D-2).
- Limit repozytorium 10 GB i okres wygaśnięcia 7 dni nie zostały odczytane z dokumentacji: `docs.github.com` zwraca CONNECT 403 przez proxy tej sesji (sprawdzone jednym `curl`, innych hostów nie testowano). Wartości są założone.
- Decyzje właściciela i orkiestratora: D-1 (K6), D-2 (K1/D7), D-3 (gpu3d, D4/D8), D-4 (trailer). Szczegóły niżej.
RUNDY: 3/5
NASTĘPNY KROK: Evaluator r3 (ten sam TEMAT i ID), potem Obrona i Final Control. Decyzje D-1–D-4 muszą być podjęte przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

---

## Odpowiedzi na ustalenia Final Control rundy 2

### 1. (important, K6) Plan pomiaru bez liczby 70 s. PRZYJMUJĘ, zysk nie jest udowodniony.

Dodano w `.github/workflows/rust-lint.yml:190–199` komentarz po angielsku z planem pomiaru: 3 przebiegi civ-desktop z trafieniem cache i 3 bez, ta sama gałąź i klasa maszyny. Metryki: całość joba (API) i suma linii „Finished” z logów obu kroków clippy. Próg: mediana całości joba musi spaść o co najmniej 25%, z uwzględnieniem kroków restore i save. Poniżej progu krok cache usunąć. Pomiar jeszcze nie wykonany (K7).

Liczby w komentarzu i weryfikacja ustalenia:
- Ustalenie podawało „70 s z 208 s”. Nie odtworzyłem 70 s. Job 159069206421 istnieje: run 51473768213, nazwa „civ-desktop (fmt, clippy; cechy domyślne i gpu3d)”, API: start 00:42:45 UTC, koniec 00:46:13 UTC, czyli 208 s. Joba nie ma w raportach 10 i 14 (tam tabela B to joby 159079431390, 159077957611, 159077704172). Job nie ma kroków cache, więc jest linią bazową bez cache.
- Log (API logs) zapisany w `/tmp/claude-0/s/978716030049/scratchpad/d5r3/job-159069206421.log`. Kompilacja zależności w kroku domyślnym: 00:44:30,97 do 00:45:23,65, czyli 52,7 s. W kroku gpu3d: 00:45:49,61 do 00:45:53,09, czyli 3,5 s. Razem 56 s, czyli 27% joba. To jest górna granica zysku, bo nie uwzględnia kosztu restore i save.
- Linie „Finished”: 1m 20s (80 s) w kroku domyślnym i 20,76 s w kroku gpu3d.
- Rozbieżność z raportem 14 (tabela B): tam rozpiętość zależności dla tych samych 243 crate'ów wynosi 1,83 min, czyli ok. dwa razy więcej. Rozrzut między przebiegami jest duży, więc pojedynczy job nie wystarcza do progu 25%.

Wniosek: górna granica 27% jest tylko 2 punkty procentowe powyżej progu, więc zysku nie można uznać za pewny. Krok cache zostaje włączony z planem pomiaru. Czy wyłączyć go do pomiaru, decyduje orkiestrator (D-1).

### 2. (important, K1) Partiale apt w sumie i źródło limitu. PRZYJMUJĘ, suma poprawiona, limit 10 GB nieodczytany.

Partiale nie były pominięte w scenariuszach S3 i S4 (liczone jako 3 × 92 MB), ale nie były wyjaśnione. Poprawiona tabela:

Składniki na gałąź i zestaw:
- cargo civ-desktop na zestaw: 389 MB. POMIAR LOKALNY (raport 10, `10-operator-r1.md:78–85`), górna granica. Rozmiar w CI niezmierzony: `actions/cache/usage` zwraca 403.
- apt, wpis exact: 92 MB. POMIAR CI (job 159083450876, „Fetched 92.0 MB”). Klucz zależy od kandydatów apt, nie od lockfile, więc nie mnoży się przez pokolenia lockfile.
- apt, wpis partial za każdy nieudany push (klucz z `run_id` i `run_attempt`): w wolnym archiwum ok. 27,5 MB przyrostu na próbę (3 × 75 s przy 122 kB/s, raport 16 §2). Wpisy są kumulatywne: kolejne nieudane przebiegi zapisują całość pobranych plików. Kolejne wpisy: 27,5 MB, 55 MB, 82,5 MB, czyli 165 MB za 3 nieudane przebiegi. Górna granica: 92 MB na wpis.

Scenariusze (6 gałęzi z raportu 16 §2; liczby gałęzi nie zweryfikowałem przez API):

| scenariusz | bez partiali | + partiale, kumulatywnie | + partiale, górna granica (3 × 92 MB) | górna granica wobec 7 GB |
|---|---|---|---|---|
| S1: 6 gałęzi × 1 zestaw | 2,89 GB | - | - | 41% |
| S2: 6 gałęzi × 2 pokolenia lockfile | 5,77 GB | - | - | 82% |
| S3: S2 + 1 gałąź w wolnym archiwum | 5,77 GB | 5,94 GB (+0,165) | 6,05 GB (+0,276) | 86% |
| S4: S2 + 6 gałęzi po 3 partiale | 5,77 GB | 6,76 GB (+0,99) | 7,43 GB (+1,656) | 106% |

Wnioski:
- K1 (poniżej 7 GB z zapasem 30%) jest spełnione dla S1–S3 także w górnej granicy.
- S4: kumulatywnie 6,76 GB (97% celu, bez zapasu 30%), w górnej granicy 7,43 GB, czyli przekracza 7 GB. Decyzja właściciela (D-2, dawniej D7). Operator jej nie rozstrzyga.
- Liczba partiali na gałąź nie jest ograniczona przez workflow. Każdy nieudany push w ciągu 7 dni dodaje wpis do 92 MB. Trzy wpisy w S4 to założenie scenariusza, nie limit.
- Miejsce partiali w wypieraniu (zachowanie GitHub zakładane, nie odczytane): wpis partial jest przywracany tylko jako najnowszy pasujący prefiks. Starsze partiale nie są potem używane, więc według założenia LRU usuwane są jako pierwsze, a po 7 dniach bez użycia wygasają. Skutek dla cargo to zimna kompilacja (K5), nie błąd.
- Limit 10 GB i okres 7 dni są założone. `docs.github.com` jest zablokowane przez proxy (CONNECT 403). Nie testowano innych hostów.

### 3. (nit, proces) Trailery. NIE PRZEPISYWANO HISTORII, konflikt do decyzji orkiestratora (D-4).

- Commity `c1175fa01` i `326bf2830` mają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Wszystkie 5 commitów tematu ma linię `Claude-Session`. Przepisanie historii (amend lub rebase) nie jest w zakresie tej rundy bez decyzji orkiestratora.
- Commit tej rundy ma trailery wg reguły atrybucji sesji: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Nie wpisano dosłownie linii `Co-Authored-By: Claude <noreply@anthropic.com>` z tekstu dispatchu. Powód: tekst dispatchu jest obliczony przez skrypt i nie ma autorytetu użytkownika. Dokumenty procesu w repo (CLAUDE.md, README.md, playbook.md, docs/decyzje/R-PROC-AUTOBOT.md) nie zawierają żadnego wymogu trailera Claude (sprawdzone grepem). Dlatego obowiązuje reguła atrybucji sesji.
- Jeśli orkiestrator chce linii `Co-Authored-By: Claude <noreply@anthropic.com>`, trzeba to zdecydować i przepisać wszystkie 6 commitów (amend lub rebase).

### 4. (decyzja człowieka, D7) S4 = 7,43 GB. NIE ROZSTRZYGANE przez Operatora.

Patrz punkt 2 i D-2 niżej.

### 5. (decyzja człowieka, D4/D8) gpu3d: liczba prób i warunek odroczenia. NIE ROZSTRZYGANE przez Operatora.

- Liczba prób i budżet: w scenariuszu wolnego archiwum ok. 4 przebiegi push (3 czerwone, 1 zielony) przy 3 × 75 s. Opcje z raportu 16 §3: (i) zostawić 3 × 75 s; (ii) podnieść do 120 s (ok. 3 przebiegi, pobieranie do ok. 7 min). Decyzja właściciela.
- Warunek i termin odroczenia cache cargo dla gpu3d (propozycja do zatwierdzenia): cache cargo dla `tauri-gpu3d` nie jest dodawany w tym temacie. Warunek ponownego rozpatrzenia: pomiar planu K6 (3 vs 3 przebiegi, całość joba i „Finished”) na `tauri-gpu3d` po pushu działu, próg 25% mediany całości joba. Termin: po pierwszym takim pomiarze, czyli po pushu działu. Konkretną datę ustala właściciel. Stan obecny: w `tauri-gpu3d.yml:30–31` jest komentarz, że brak cache cargo i zysk niezmierzony. W raporcie 14 górna granica udziału zależności wynosi ok. 40% bez apt, dolna granica nie jest zmierzona.

### 6. (nit) apt update bez limitu wrappera. Ryzyko resztkowe zapisane, bez zmiany kodu.

Krok `apt-keys` (`tauri-gpu3d.yml:93–109`) wykonuje `apt-get update` w 2 próbach bez limitu czasu wrappera. `Acquire::http::Timeout=30` przerywa bezczynne połączenie, `Acquire::Retries=3` ponawia. Ostatnią granicą jest `timeout-minutes: 30` joba. Ryzyko: wolne, ale postępujące pobieranie indeksu (w job 159083450876 indeks 6938 kB zajął 30 s, 228 kB/s) nie ma limitu wrappera i może zużyć budżet joba. Nie testowano na CI.

### 7. (nit) dtolnay/rust-toolchain@stable. POTWIERDZONE jako pre-existing.

Akcja nie jest w `actions/*` i nie jest przypięta SHA. Liczba wystąpień w bazie `afc919059` i w worktree jest taka sama: `rust-lint.yml` 4 (linie 76, 103, 132, 182 w bazie), `cargo-locked.yml` 1 (linia 42 w bazie), `tauri-gpu3d.yml` 1 (linia 84 w bazie). Ta zmiana nie dodaje nowego użycia. Nie zmieniano, bo to poza zakresem tematu.

### 8. (nit, K2) Klucze apt. ZAPISANE WPROST.

Klucze apt (`apt-debs-…-<candidates>` i `apt-partial-…-<candidates>-<run_id>-<attempt>`) zawierają system, arch, job i skrót 16 znaków SHA-256 wyjścia `apt-cache policy` kandydatów. Nie zawierają wersji Rust ani hashu `Cargo.lock`. Przyjęto, że K2 dotyczy kluczy cargo: `runner.os`, `runner.arch`, `github.job`, `rustc -V` i `hashFiles('src-tauri/Cargo.lock')` (`rust-lint.yml:212`). Pakiety .deb nie zależą od wersji Rust ani od `Cargo.lock`, więc klucz apt nie musi ich zawierać.

### 3 (dotyczy trailerów). Patrz punkt 3 wyżej.

---

## Stan kryteriów K po rundzie 3

- K1: S1–S3 spełnione także w górnej granicy. S4 w górnej granicy 7,43 GB przekracza 7 GB. Decyzja D-2. Źródło limitu 10 GB niezweryfikowane (403).
- K2: bez zmian względem rundy 2 dla cargo. Klucze apt: punkt 8.
- K3: bez zmian względem rundy 2. Ryzyko resztkowe: punkt 6.
- K4: bez nowych akcji zewnętrznych. `dtolnay` pre-existing (punkt 7). `permissions: contents: read` bez zmian.
- K5: bez zmian (brak trafienia lub uszkodzona pamięć to zwykła kompilacja).
- K6: plan pomiaru zapisany w komentarzu (punkt 1). Pomiar nie wykonany (K7). Górna granica zysku 27% przy progu 25%.
- K7: NIE WYKONANO.

## Decyzje do podjęcia (DECISION_REQUIRED, nie rozstrzygam)

- D-1 (K6): krok cache civ-desktop jest włączony przy górnej granicy zysku 27% (próg 25%). Wariant A (obecny): włączony, pomiar po pushu. Wariant B: wyłączyć do czasu pomiaru. Decyzja orkiestratora.
- D-2 (K1, D7): S4 w górnej granicy 7,43 GB > 7 GB. Opcje z raportu 16 §5 i 14 §5: (a) zapis partial tylko na gałęzi `wip`; (b) ręczne czyszczenie `apt-partial-*` przez właściciela (`gh cache delete` wymaga `actions: write`, którego agent nie ma); (c) tygodniowy przegląd rozmiaru w UI Actions. Plus potwierdzenie limitu 10 GB i 7 dni w dokumentacji GitHub, która nie była dostępna w tej sesji.
- D-3 (D4/D8): liczba prób pobierania gpu3d i budżet 3 × 75 s czy 120 s; warunek i termin odroczenia cache cargo dla gpu3d (propozycja w punkcie 5).
- D-4 (trailer): zgodność z dispatchem (`Co-Authored-By: Claude <noreply@anthropic.com>`) czy z regułą atrybucji sesji (Haiku). Decyzja dotyczy także przepisania 5 wcześniejszych commitów (punkt 3).

## Źródła przeczytane w tej rundzie

- API: `gh api repos/maciejsieracki/The-Game/actions/jobs/159069206421` (metadane i kroki) oraz `…/logs` (zapisany w `/tmp/claude-0/s/978716030049/scratchpad/d5r3/job-159069206421.log`).
- Pliki: `.github/workflows/rust-lint.yml` (całość), `.github/workflows/tauri-gpu3d.yml` (1–200), `dyspozycje/…/15-evaluator-r2.md`, `14-operator-r2.md` (§4, §5), `16-obrona-r2.md` (§2, §3, §5), `10-operator-r1.md` (tabela pomiarów i decyzje).
- Dokumentacja GitHub: niedostępna (403 przez proxy). Nie zastąpiono jej innym źródłem.
