# 12-final-control-r1 — R-CLAUDE-D5-ENV-VULKAN-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223
GOAL: W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.
ZMIANY/COMMIT: Oceniany commit 2ead702b7e3afbb27d1c4a7e0aea40a72c49258f (gałąź claude-wip/d5-env-vulkan). Zakres względem bazy d2d838efc9d26064b290a5962db3d19c51da1184 (merge-base = baza, bez zmian): `.github/workflows/rust-renderer.yml` (trzy hunki: nagłówek, job linux, job msrv; job web-compare nietknięty), `dyspozycje/autobot/runs/R-CLAUDE-D5-ENV-VULKAN-20261223/00-dispatch.md` i `10-operator-r1.md` (katalog runs/ tematu). Poza allowlistą: brak (`rust-port/renderer/**`, `gra/`, WERSJE.md nietknięte). `git diff --check`: czysto. Commit mergeuje się bez konfliktu z aktualnym tipem bazy (dac14cdf; 74 commity po bazie dispatchu, żaden nie zmienia rust-renderer.yml ani rust-port/renderer).

## Weryfikacja punkt po punkcie (własny worktree, odtworzony i usunięty)

- Merge-base z bazą dispatchu: OK. Zakres diffu = allowlista: OK.
- K1 PRZED (odczyt CI, gh api, tylko odczyt): run 51281450152 (gałąź civ3, 2026-12-23 07:59Z). Job linux (158409893245): 53 linie `SKIPPED ... no GPU adapter`, czas 13m (07:59:14 → 08:12:13). Job msrv (158409893622): 53 linie, 8m16s. Job web-compare (158409893676): 0 linii skip, 33 linie llvmpipe. Dwie pozostałe trafienia słowa SKIPPED w web-compare to echo samego strażnika w kodzie workflow, nie log skipu. ZGODNE z raportem Operatora.
- K2 workflow: lavapipe (mesa-vulkan-drivers libvulkan1) w jobach linux i msrv przed testami gpu; `set -o pipefail` + `cargo test ... 2>&1 | tee`; strażnik `grep -qE 'SKIPPED.*no GPU adapter'` → `::error::` i exit 1. Pipefail zweryfikowany replayem: cargo rc=101 przechodzi jako 101, czysty log jako 0. OK. Job web-compare nie zmieniony (poza zakresem D1).
- K3 PO (lokalnie, lavapipe, dokładna komenda z workflow `cargo test --locked --all-targets --features gpu`, CARGO_INCREMENTAL=0, CARGO_PROFILE_{DEV,TEST}_DEBUG=0, prywatny CARGO_TARGET_DIR, usunięty): EXIT=0, 922 passed, 0 failed, 2 ignored, 0 linii `no GPU adapter`, 0 linii SKIPPED, 51 linii llvmpipe. Wynik zgodny co do liczby z raportem Operatora (922/0/2). Dwa ignored: `upload_and_read_back_every_level` (atlas_gpu.rs, #[ignore] celowe, bieg na maszynie właściciela wg spike P4-15) i jeden test czasowy. Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/cargo-gpu-test.log.
- K6 strażnik w obie strony: log z linią `SKIPPED: no GPU adapter` i `SKIPPED [gpu_rivers]: no GPU adapter` → grep rc=0 (krok czerwony); log czysty → rc=1 (krok zielony); realne logi CI linux i msrv: 53/53 trafień; lokalny log PO: 0. Pipefail: OK.
- K7 actionlint v1.7.7 (binarka z scratchpad/tools-bin, poza repo) na nowym pliku: rc=0; na bazowym: rc=0. Komentarz nagłówkowy i nazwy kroków zaktualizowane (nie mówią już, że testy GPU są pomijane).
- Czego nie sprawdzono: K8 (przebieg CI na gałęzi, wymaga pushu, poza zakresem); MSRV 1.87 (w kontenerze jest tylko toolchain stable 1.97.0; nie zainstalowano 1.87).

## Ustalenia i werdykty

1. K5 — czas joba linux (limit timeout-minutes: 20). Werdykt: DO DECYZJI CZŁOWIEKA.
   Teza raportu „≈16–17 min, margines 3 min” jest oparta na złej bazie. Raport liczy przyrost od biegu PRZED (214 s), a ten bieg padał na błędach GL (50 FAILED), nie był biegiem ze skipami. Właściwy przyrost to pełny czas biegu testów GPU z lavapipe, bo bieg ze skipami jest pomijalny. Mierzone: suma czasów binarek testowych w moim biegu PO = 312,6 s (~5,2 min), w raporcie Operatora 331 s wall. Do tego apt ~0,5–1 min. Szacunek: 13,5 + ~1 + ~5 ≈ 19–20 min wobec limitu 20 min. Ryzyko przekroczenia jest realne. Przekroczenie daje czerwony job (timeout), nie ciche pominięcie, więc nie jest to wada kodu. Szacunek jest też liczony na tej zajętej maszynie (4 rdzenie współdzielone z innymi tematami), a CI ma inny sprzęt; liczba nie jest pomiarem CI.
   Decyzja właściciela (zmiana progu): (a) podnieść timeout-minutes joba linux (np. do 25–30) w tym samym commicie, albo (b) przyjąć ryzyko i zweryfikować w K8 po pushu. Nie rozstrzygam tego sam.
   Do poprawy w raporcie Operatora (bez zmiany kodu): przeliczyć K5 na właściwej bazie i podać wynik jako szacunek z niepewnością.

2. N1 — gpu_battle_lights.rs:148 `eprintln!` skip jest przechwytywany przez libtest. Werdykt: ODDAL.
   Strażnik nadal czerwieni job: bez adaptera skipują wszystkie pozostałe testy GPU przez `report()` (stderr bez przechwytywania, ponad 20 plików), więc luka nie prowadzi do cichego zielonego joba. Pełne domknięcie wymaga zmiany poza allowlistą. Kandydat do D1.

3. N2 — nazwa joba linux „Format, clippy and tests (no GPU)”. Werdykt: ODDAL.
   Nazwa nadal jest prawdziwa dosłownie (runner nie ma GPU sprzętowego; lavapipe to software). Zmiana nazwy zmienia nazwę wymaganego checku. Decyzja właściciela, bez wpływu na cel tematu.

4. N3 — atlas_gpu.rs:101, komunikat #[ignore] „none in the container” nieaktualny; plik poza allowlistą. Werdykt: ODDAL.
   Pre-existing. Uwaga do wiadomości: test #[ignore] nie biegnie w CI ani w cargo test bez --ignored. To celowe wyłączenie (spike P4-15), nie pominięcie przez brak adaptera, więc nie łamie celu, ale warto je zapisać w rejestrze.

5. N4 — MSRV 1.87 z lavapipe nie uruchomiony lokalnie. Werdykt: ODDAL do K8 (po pushu).
   Commit nie jest wadliwy. Ryzyko jest nowe: testy GPU na msrv po raz pierwszy wykonają się na prawdziwym adapterze (wcześniej były pominięte). Gdyby któryś padł na 1.87, będzie to czerwony krok, nie cicha zielona. Weryfikacja wymaga toolchaina 1.87 i pushu.

6. K8 — przebieg rust-renderer na gałęzi bez linii SKIPPED w linux. Status: NIE WYKONANO (wymaga pushu, poza zakresem tego etapu).

## Podsumowanie
Zmiana jest poprawna w zakresie tematu: allowlista zachowana, strażnik działa w obie strony, lokalny bieg na lavapipe daje 922 passed, 0 failed, 0 skip, a baseline CI potwierdza 53 skipy w jobach linux i msrv. Jedyny otwarty punkt wymagający decyzji to limit czasu joba linux (K5, ~19–20 min wobec 20 min). Reszta to odnotowane nity i ODDAL.

BLOKADY:
- Decyzja właściciela: limit czasu joba linux (K5). Propozycja: podnieść timeout-minutes lub przyjąć ryzyko do potwierdzenia w K8.
- K8 wymaga pushu (poza zakresem).
- MSRV 1.87 nie zweryfikowany lokalnie.

RUNDY: 1/5
NASTĘPNY KROK: Decyzja właściciela w sprawie K5 (limit czasu linux). Potem integracja orkiestratora (poza Final Control). Ewentualna korekta szacunku K5 w raporcie Operatora bez zmiany kodu.
DEPLOY/PUSH: NIE WYKONANO

## Ścieżki
- Raport: /tmp/claude-0/s/978716030049/scratchpad/wt-env-vulkan/dyspozycje/autobot/runs/R-CLAUDE-D5-ENV-VULKAN-20261223/12-final-control-r1.md
- Log biegu lavapipe (FC): /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/cargo-gpu-test.log
- Logi CI (base, odczyt): /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/job-158409893245.log, job-158409893622.log, job-158409893676.log
- Workflow oceniany: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/new-rust-renderer.yml
