# 17 — Final Control, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (dispatch, GOAL).
Stan zweryfikowany: 326bf2830fe343e58c0e77f1b03edc44e8b7dc8b (claude-wip/d5-ci-cache), baza afc919059. Świeży worktree `fc--CI-CACHE-CARGO-20261224-r2`, usunięty po raporcie.
Nie czytano katalogu raportów poza 00-dispatch (przez git show, zgodnie z dispatchem). Liczby z raportów 10/14/16 nie zostały odtworzone; ich użycie opisano w tabeli zarzutów.

ZMIANY/COMMIT: FC nic nie zmieniło i nie commitowało. Zakres względem bazy: 11 plików = .github/workflows/{cargo-locked,rust-lint,tauri-gpu3d}.yml, .github/scripts/ci-cargo-cache-prune.sh, tools/ci-cache-guard.mjs + .test.mjs, 5 plików runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/ (00, 10, 12, 14, 16). Allowlista zachowana. gra/: brak zmian. rust-renderer.yml: zero zmian netto względem bazy (usunięcie cache jest względem c1175fa01, a nie bazy).

TESTY (bramki, wszystkie na 326bf2830):
- actionlint 1.7.12 wszystkich .github/workflows/*.yml: rc=0.
- node tools/cargo-locked-check.mjs: rc=0, naruszeń=0 (workflow=12, komend-cargo=50, Cargo.lock=8).
- node tools/rust-lint-coverage.mjs: rc=0, pokryte=7, wyjątki=1 (spike-gpu-embed, udokumentowany), brak=0.
- node tools/msrv-spojnosc.mjs: rc=0, OK (8 crate'ów, 2 workflow, MSRV 1.88).
- node tools/cargo-lock-wersje.mjs: rc=0, rozjazdów=0; test: pass 9, fail 0.
- testy cargo-locked-check, rust-lint-coverage, msrv-spojnosc, ci-cache-guard: pass 59, fail 0; ci-cache-guard.test.mjs osobno pass 17/17.
- node tools/ci-cache-guard.mjs: rc=0, "all cache rules hold".
- node tools/i18n/check-new-code-en.mjs --base afc919059: rc=0, 0 trafień, 591 dodanych linii w 6 plikach; test pass 60, fail 0. (Bez --base skrypt kończy się rc=2, co jest zachowaniem wejścia, nie błędem kodu.)
- git diff --check afc919059 HEAD: rc=0.
- Synthetic test prune (K2, poza repo): crate local-a (path dep local-b, registry libc, serde 1.0.230). Po cargo build i ci-cargo-cache-prune.sh: rc=0; brak artefaktów local-a/local-b (local_a-*, local_b-*, liblocal_*); artefakty rejestru libc-* i serde-* zostają w target/debug/deps.

## 1. Tabela zarzutów (numer = numer zarzutu)

1. NAPRAW (potwierdzone). Cache cargo usunięty z joba linux rust-renderer.yml. `git diff c1175fa01 326bf2830 -- rust-renderer.yml`: 32 deletions, 0 insertions; `git diff afc919059 326bf2830 -- rust-renderer.yml`: pusto; grep cache w pliku: brak. Guard rc=0, testy 17/17.

2. NAPRAW (częściowo; reszta do decyzji). Potwierdzone:
- Jednostki i suma per zestaw: 279 MB + 68 MiB + 37 MiB = 279 + 71,3 + 38,8 = 389,1 MB, zgodnie z odpowiedzią. Nie odtworzono pomiaru lokalnego (pełny build src-tauri poza zakresem tej rundy), wartość przyjęta z raportu 10.
- apt: "Fetched 92.0 MB in 12min 35s (122 kB/s)", log job 159083450876, linia 551.
- Per zestaw 389 + 92 = 481 MB; 6 × 481 = 2,89 GB; 12 × 481 = 5,77 GB; 14 × 481 = 6,73 GB (poniżej 7 GB); 15 × 481 = 7,22 GB (powyżej 7 GB).
- Pomiar CI sum niemożliwy z tej sesji: `gh api repos/maciejsieracki/The-Game/actions/cache/usage` zwraca HTTP 403 (potwierdzone).
Nie da się odtworzyć: S3 = 6,05 GB i S4 = 7,43 GB nie wynikają z 481 MB na zestaw (S4 ≈ 15,4 zestawu); skład scenariuszy jest w raporcie, którego nie czytano. S4 przekracza próg 7 GB (70% limitu 10 GB) — to jest D7, decyzja człowieka.
Brak w sumie (N3): każdy nieudany przebieg push zapisuje osobny wpis partial (klucz z run_id i run_attempt), kumulatywny: ok. 27, 55, 82 MB w scenariuszu wolnego archiwum, a pełny wpis 92 MB. Te wpisy nie są wliczone w 481 MB i nie zmieniają obrazu, ale powinny być w §2 sumy.
Limit 10 GB: nie zweryfikowano w tej sesji (docs.github.com niedostępne przez proxy, WebFetch ENOTFOUND). Przyjęto jako założenie.

3. DO DECYZJI CZŁOWIEKA. Potwierdzone: tauri-gpu3d.yml nie ma żadnego kroku cache cargo (grep: 0 wpisów; jedyne cache to apt). Brak dowodu zysku ≥25% (w komentarzu nagłówkowym: "the gain is not measured yet"). Zgodnie z K6 nieuruchomienie jest zachowawcze. Odroczenie z warunkiem (pomiar 3 vs 3 po pushu, próg 25% mediany joba) i terminem wymaga decyzji orkiestratora (D4/D8). Warunek nie jest wpisany do wytworu, tylko w odpowiedzi.

4. NAPRAW (potwierdzone). Krok `sudo apt-get update` w gpu3d nie ma już timeout 75 s (linia 98: samo `apt-get -o Acquire::Retries=3 -o Acquire::http::Timeout=30 -o Acquire::https::Timeout=30 update` w pętli 2 prób). Baza (afc919059) miała zwykłe `sudo apt-get update` bez wrappera, więc nie ma regresji względem bazy. Dowód zasadności: "Fetched 6938 kB in 30s (228 kB/s)", log 159083450876, linia 236. Ryzyko resztkowe (N5, nit): indeks nie ma limitu na próbę, ostatnią granicą jest timeout-minutes: 30 (niezmieniony).

5. DO DECYZJI CZŁOWIEKA. Liczby zweryfikowane: 92,0 MB w 12 min 35 s = 122 kB/s (log 159083450876, linia 551). Scenariusz: 3 próby × 75 s × 122 kB/s ≈ 27,5 MB na przebieg, więc 92 MB wymaga 4 przebiegów push (3 czerwone, 1 zielony); partial zapisywany tylko na push i tylko przy porażce (linie 168-171), więc PR-y nie postępują. Wznowienie (Range) niezweryfikowane na CI, co jest oznaczone w kodzie (linia 123). Liczba prób i budżet to D4/D8, decyzja człowieka. Test po pushu: K7, NIE WYKONANO.

6. NAPRAW (potwierdzone). Komentarz nagłówkowy: linie 28-29 "Job 159041785705 was cancelled at about 30 min (no timeout message in the log)". Log 159041785705 (543 linii): jedyny wpis to linia 527 "##[error]The operation was canceled."; grep "timed out|timeout" bez trafień. Czas joba z API: 23:40:42 → 00:10:57 = 30,25 min. Krok apt (update) start 23:41:21, anulowanie 00:10:55 = 29,6 min, zgodnie z komentarzem. Linia 123: "(not yet verified on CI)" przy wznowieniu partial.

Dodatkowe liczby z komentarza nagłówkowego gpu3d (zweryfikowane przez API jobów, czas = completed − started): 159083450876 = 28,8 min; 159077704075 = 15,2 min; 159069206820 = 10,2 min; mediana 15,2; apt 0,4–13,4 min (13,4 = 01:01:16 → 01:14:39 w 159083450876); 9,8–15,4 min po odjęciu apt. Zgodne.

## 2. Kryteria końca (K1–K7 z dispatchu, pomiar na 326bf2830)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: decyzja per job z liczbą; suma poniżej limitu z zapasem 30%, także przy kilku gałęziach; polityka wypierania | grep actions/cache: rust-lint.yml 2 kroki (job src-tauri = civ-desktop, linie 196, 224); tauri-gpu3d.yml 3 kroki (apt, linie 113, 160, 171); cargo w gpu3d: 0. Suma: 481 MB/zestaw; 6 zestawów 2,89 GB, 14 zestawów 6,73 GB. Limit 10 GB przyjęty, nie zweryfikowany. CI cache/usage: HTTP 403. | CZĘŚCIOWO. Decyzje per job są w kodzie. Suma poniżej 7 GB do ok. 14 zestawów; S4 = 7,43 GB > 7 GB (D7, decyzja człowieka). Brak partial w sumie (N3). Polityka wypierania opisana w raporcie, nieczytana. Pomiar lokalny 389 MB i sumy S3/S4 nieodtworzone (patrz zarzut 2). |
| K2: klucze z systemem, wersją Rust, hashem Cargo.lock i nazwą joba; własny kod nie z pamięci; pokazane na zawartości katalogu | rust-lint.yml: key = cargo-${runner.os}-${runner.arch}-${github.job}-${steps.rustc.outputs.version}-${hashFiles('src-tauri/Cargo.lock')}. Klucze apt: os, arch, job, candidates (bez Rust i Cargo.lock, bo to pakiety apt; przyjęto takie czytanie K2 dla kluczy cargo). Prune: ci-cargo-cache-prune.sh, cargo clean -p dla pakietów source==null. Test syntetyczny: local artefakty usunięte, libc/serde zostały (rc=0). Brak rozbieżności ścieżki: src-tauri/Cargo.toml bez [workspace], brak Cargo.toml w korzeniu, brak CARGO_TARGET_DIR w rust-lint. | SPEŁNIONE z zastrzeżeniem: test na crate syntetycznym, nie na pełnym src-tauri (pełny build poza zakresem). |
| K3: apt odporny na wolny serwer (krótki limit na próbę i ponowienie); lista i wersje bez zmian; błąd pobrania czerwieni job; bez ponawiania testów | Lista APT_PACKAGES porównana z bazą: identyczna. Faza pobrania: timeout --kill-after=10 75, 3 próby, pauzy 15 s (ok. 4,8 min). exit 1 po 3 próbach. Install bez limitu (tylko pliki lokalne). Testy bez retry. Update: bez wrappera, apt Timeout=30 + Retries=3, 2 próby. | SPEŁNIONE dla pobrania pakietów. Indeks (update) bez limitu na próbę (N5, nit), ostatnia granica timeout-minutes 30. |
| K4: akcje oficjalne lub przypięte SHA; permissions contents: read bez zmian; pull_request nie zapisuje cache | Nowe akcje: actions/cache/restore@v4, actions/cache/save@v4 (oficjalne), actions/checkout@v4 (bez zmian). dtolnay/rust-toolchain@stable jest w bazie (gpu3d, rust-lint, cargo-locked), nie wprowadzony tą zmianą, bez SHA (N6, nit). permissions: contents: read w rust-lint.yml:28-29 i tauri-gpu3d.yml:58-59, bez zmian w diffie. Wszystkie save: warunek github.event_name == 'push' (gpu3d 158, 169; rust-lint 222 w warunku kroku save z linii 224). | SPEŁNIONE (dtolnay: pre-existing, nit). |
| K5: brak trafienia lub uszkodzona pamięć = zwykła kompilacja, nie błąd | Save i prune mają continue-on-error: true. Restore bez continue-on-error (błąd restore to ostrzeżenie w actions/cache, zgodnie z zachowaniem działania, nie zweryfikowane na CI). Brak trafienia: prune/save pominięte warunkiem cache-hit. Uszkodzony .deb: apt pobiera ponownie przy niezgodnym hashu (zachowanie apt, nie zweryfikowane na CI). Partial wznowienie: "not yet verified on CI". | SPEŁNIONE w kodzie; dowód wykonania na CI poza sesją (K7). |
| K6: plan pomiaru w CI dla działu (które przebiegi, próg 25% lub usunięcie apt); jeśli zysk mniejszy, nie włączaj | gpu3d apt: trafienie usuwa pobieranie (klauzula "usunięcie pobierania apt" spełniona); zysk przy normalnym archiwum to ok. 6 s z ok. 15 min (log 159077704075: "Fetched 92.0 MB in 6s"), przy wolnym archiwum duży; plan w odpowiedzi, w kodzie "gain not measured yet". gpu3d cargo: nie włączono (zgodnie z K6). civ-desktop cargo cache (rust-lint): jeden pomiar bez cache, job 159069206421 (run 51473768213): 00:42:45 → 00:46:13 = 208 s; kompilacja zależności w clippy (Checking, 00:44:39 → 00:45:49) ok. 70 s = górna granica ok. 34% przed kosztem restore/save (nie zmierzonym). Brak w wytworze planu pomiaru i progu dla tego joba. | NIESPEŁNIONE w wytworze dla civ-desktop (N1): górna granica powyżej 25%, ale bez planu i progu w kodzie/odpowiedziach. Dla gpu3d cargo: zgodnie z K6 nieuruchomione. |
| K7: przebieg CI po pushu; NIE WYKONANO w raportach agentów; nie jest powodem DECISION_REQUIRED | Wymaga pusha; push zabroniony. | NIEMIERZALNE w tej sesji (K7, NIE WYKONANO). Nie traktowane jako DECISION_REQUIRED. |

Kryteria niemierzalne w tej sesji (wymienione osobno): sumy CI (cache/usage 403); limit 10 GB (docs niedostępne); polityka wypierania i skład S3/S4 (raport nieczytany); przebieg po pushu (K7); wznowienie partial i zachowanie apt przy uszkodzonym cache (dowód dopiero na CI).

## 3. Ustalenia (findings) do Obrony i do decyzji człowieka

1. (important, K6) civ-desktop (job src-tauri, rust-lint.yml:142-): cache cargo włączony bez planu pomiaru i progu w wytworze. Jedyny dowód: job 159069206421, dependency check ok. 70 s z 208 s (≤34%, bez kosztu restore/save). Poprawka: w komentarzu przy kroku cache dopisać plan pomiaru (np. 3 vs 3 po pushu, mediana całego joba, próg 25%) albo zapisać DECISION_REQUIRED, jeśli zysk nie jest uznany.
2. (important, K1) Suma cache w §2 raportu 16 pomija wpisy partial (kumulatywne, osobne klucze po run_id): ok. 27, 55, 82 MB w scenariuszu wolnego archiwum. Poprawka: dopisać je do sumy albo wyjaśnić, że są w ramach limitu LRU. Podać źródło limitu 10 GB.
3. (nit, proces) Trailery: commity c1175fa01 i 326bf2830 mają "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>"; wszystkie 5 commitów ma linię Claude-Session. Dispatch wymaga wyłącznie "Co-Authored-By: Claude <noreply@anthropic.com>". Konflikt z atrybucją sesji: decyzja orkiestratora; jeśli dispatch ma obowiązywać, poprawka przez amend (poza zakresem FC).
4. (decyzja człowieka, D7) S4 = 7,43 GB > 7 GB przy 30% zapasie na 10 GB: wymaga decyzji o liczbie działów równoległych albo o polityce.
5. (decyzja człowieka, D4/D8) gpu3d: liczba prób w wolnym archiwum (4 przebiegi push, 3 czerwone) i budżet 3×75 s vs 120 s; warunek i termin odroczenia cache cargo gpu3d (zarzut 3).
6. (nit) apt update (indeks) bez limitu na próbę; ostatnia granica timeout-minutes 30. Zapisać jako ryzyko resztkowe (zarzut 4 odpowiedź to już robi).
7. (nit) dtolnay/rust-toolchain@stable nie jest oficjalnym actions/* ani przypięty SHA. Pre-existing, nie wprowadzony tą zmianą.
8. (nit, K2) Klucze apt nie zawierają wersji Rust ani hashu Cargo.lock; przyjęto czytanie K2 tylko dla kluczy cargo. Wpisać to wprost w raporcie.

## 4. Werdykt per zarzut

1 NAPRAW (potwierdzone); 2 NAPRAW (częściowo; S4 do D7); 3 DO DECYZJI CZŁOWIEKA; 4 NAPRAW (potwierdzone); 5 DO DECYZJI CZŁOWIEKA; 6 NAPRAW (potwierdzone).

## 5. Werdykt końcowy

PASS-WITH-NOTES. Brak realnej wady kodu w zakresie tematu: testy i bramki zielone, zmiany ograniczone do allowlisty, zarzuty 1, 4 i 6 zweryfikowane w wytworze i logach, liczby z logów zgodne. Defense potrzebna (defenseNeeded=true) na findings 1, 2 i 3. Findings 4 i 5 to decyzje człowieka i nie są do naprawy przez Obronę. K7 nie blokuje, bo jest poza zakresem tej sesji.

RUNDY: 2/5
NASTĘPNY KROK: Obrona (runda 3) dla findings 1–3; decyzje człowieka dla D7, D4/D8 (gpu3d) i zarzutu 3 (odroczenie z warunkiem); po pushu działu test K7 (wznowienie partial, pomiar 3 vs 3).
DEPLOY/PUSH: NIE WYKONANO
