# 19-evaluator-r3 — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223
GOAL: Niezależna weryfikacja rundy 3 (commit 3244a3227) względem dispatchu: allowlista, kryteria K1–K5 oraz poprawki ustaleń 1–6 z Final Control r2. Bez zmian kodu, bez commitów, pushów, rerunów CI i uruchamiania natywnej aplikacji.
ZMIANY/COMMIT: Oceniany commit 3244a3227bd5e2a03a096de4a7c0982a6dbc7a03 (gałąź claude-wip/d5-ci-windows-odczyt). Zakres względem bazy e6bc726a2: 8 plików, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/` (00-dispatch.md, 10, 11, 12, 14, 16, 18 oraz RAPORT.md). Allowlista spełniona. `git diff --check` czysto (exit 0). `src-tauri/`, `rust-port/`, `locales/` i `gra/` bez zmian względem e6bc726a2. Ten raport zapisany jako nieśledzony plik w worktree operatora, bez commita.

Odczyt CI wykonany przez `gh api` (GET) o 2026-12-23 ok. 11:39–11:50Z. Stan CI zmienia się w czasie; poniższe wartości dotyczą tej chwili.

## TESTY

### Allowlista i diff
- `git diff --name-status e6bc726a2..3244a3227`: 8 plików, wszystkie `A`, wszystkie w katalogu `runs/` tematu. Zgodne.
- `git diff --check` (exit 0).
- Commit 3244a3227 jest tipem gałęzi lokalnej claude-wip/d5-ci-windows-odczyt. Worktree operatora ma tylko nieśledzone pliki 13, 15, 17 (cudze raporty FC/Evaluatora); nie są w commicie.

### K1 — przebiegi rust-engine na wip (gh api + logi)
- Lista runów na wip (11:39Z): 51320021151 (`88949756d`, in_progress), 51313722316 (`f4e4568f0`, completed/cancelled, updated_at 11:23:32Z), 51305519683, 51293765484, 51279417140, 51204577778, 51201926534 — zgodnie z RAPORT.md, z jednym wyjątkiem opisanym w ustaleniu 1.
- Joby i czasy zweryfikowane z API dla wszystkich wierszy tabeli K1 (ID jobów, konkluzje, start/koniec). Czasy joba Windows: 42 min 41 s (158491127638), 61 min 26 s (158451284038), 46 min 28 s (158403135171), 43 min 33 s (158155870167), 15 min 1 s (158146875918). Zgodne.
- Czas kroku „All engine targets”: 158403135171 36 min 47 s, 158155870167 34 min 19 s, 158491127638 36 min 29 s (przerwany). Zgodne z RAPORT.md.
- Liczby testów z logów (CR usunięty, liczenie linii `test … ... ok|FAILED|ignored`):
  - 158403135171 (Windows, 5f44dc5ba): 4846 ok, 1 FAILED, 2 ignored. Zgodne.
  - 158403135279 (Linux, 5f44dc5ba): 4846 / 1 / 2. Zgodne.
  - 158451284038 (Windows, 374e39ca8, przerwany): 4642 ok, 1 FAILED, 2 ignored. Zgodne.
  - 158451283335 (Linux, 374e39ca8): 4847 / 1 / 2. Zgodne.
  - 158491127638 (Windows, ead7da9fe, przerwany): 3817 ok, 0 FAILED, 1 ignored. Zgodne.
  - 158491127950 (Linux, ead7da9fe, przerwany): 4845 / 0 / 2. Zgodne.
  - 158155870167 (Windows, f668ff23a): 4845 / 1 / 2. Zgodne.
  - 158155870633 (Linux, f668ff23a): 4845 / 1 / 2. Zgodne.
  - 158146875918 (Windows, 00da6cc8b, przerwany): 11 ok. Zgodne. 158146876458 (Linux, przerwany): 64 ok, 0 FAILED. Zgodne.
  - 158519376291 (Windows, f4e4568f0, przerwany 11:23:20Z): 3247 ok, 0 FAILED. 158519376328 (Linux, przerwany 11:23:31Z): 3158 ok, 0 FAILED. Te dwa wyniki nie są w tabeli K1 (patrz ustalenie 1).
- Przynależność S-fix (`git merge-base --is-ancestor 9f0fa1973 <SHA>`): tak dla ead7da9fe, f4e4568f0, 88949756d, 4a0c6d4dc; nie dla 374e39ca8, 5f44dc5ba, f668ff23a, 00da6cc8b. Zgodne.
- Kroki z konkluzją failure: 158403135171 i 158403135279 „All engine targets” (exit 1 i exit 101); 158451283335 „All engine targets” (exit 101); 158155870167 i 158155870633 „All engine targets”. Zgodne.
- Run 51102995567 (`d25b58ca1`, job Windows 157802887367): FAILED dla `edge_tax_for_work_amount_bitexact` i `tauri_shell_wires_the_same_command_and_event_contract`. Zgodne z opisem „dwa czerwone testy”.
- Bridge-contract w pozostałych zmierzonych jobach: `ok` w 158403135171, 158491127638, 158155870633, 158451284038, 158403135279. Zgodne z ustaleniem 2 r3.

### K2 — różnice Linux/Windows
- Pary (nazwa, status) z logów, CR usunięty, pierwszy znacznik czasu usunięty: 5f44dc5ba 4674 unikalne nazwy po obu stronach, różnica zbiorów par = 0 linii. f668ff23a 4673 po obu stronach, różnica = 0. Zgodne z RAPORT.md.
- Panic `edge_tax_for_work_amount_bitexact`: `w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0` (log Windows 158403135171 i 158403135279). Zgodne.

### K3 — tauri-windows.yml i src-tauri
- Run 50624195667: workflow_dispatch, branch rust-port-wip/civ3-claude-20261220, head 659faae09, success, 2026-12-20 12:19:05Z–12:42:52Z. Zgodne.
- Blob `.github/workflows/tauri-windows.yml` identyczny na 659faae09 i 4a0c6d4dc (b2f7af8e7). Zgodne.
- Liczba plików zmienionych w src-tauri: 659faae09→4a0c6d4dc 351; →03d5c365d 347; →be1bb4e2b 347. Zgodne.
- Cargo.lock 770/19, Cargo.toml 19/0, frontend-v2/package.json 14/3, capabilities/map3d.json 7/0. Zgodne.
- gpu3d 03d5c365d→4a0c6d4dc: runtime.rs 465/2, scene.rs 83/2 (razem 548/4). Zgodne.
- Workflow: `timeout-minutes: 30` (linia 23), krok `cargo tauri build --bundles msi,nsis --ci` (linia 62), wyzwalacze push tylko na `autobot/real24-staging`. Zgodne.
- Dodatkowy stan (nie w raporcie): 51320144112 (tauri-windows.yml, workflow_dispatch, branch rust-port-wip/claude-d5-cargo-lock-fc, head 3e55584ee, in_progress od 11:23:55Z). Patrz ustalenie 2.

### K4 — statyczna kontrola i cargo check
- `cfg` w src-tauri/src (non-test): gpu3d/mod.rs:203, 208 (atrybuty target_os), gpu3d/mod.rs:531 (cfg! makro), lib.rs:10 i pozostałe `feature = "gpu3d"`, main.rs:1 (windows_subsystem). Brak cfg(unix)/cfg(windows) i brak sekcji `[target.*]` w Cargo.toml. Zgodne.
- Ścieżki: `"/tmp/x"` w gpu3d/mod.rs:751–752 (test za feature gpu3d); render_payload.rs:584 używa join z CARGO_MANIFEST_DIR. Zgodne.
- Zasoby: icons/icon.png i icons/icon.ico istnieją; tauri.conf.json nie ma kluczy `resources` ani `externalBin`. Zgodne.
- Drzewo src-tauri w 3244a3227 jest identyczne z e6bc726a2 i z 03d5c365d (`git diff --stat` puste), więc pomiary cargo dotyczą oceniany tree.
- cargo check (moja świeża kopia 3244a3227, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, placeholder `frontend-v2/dist/index.html` wymagany przez tauri-build, `--locked --target x86_64-pc-windows-msvc`, domyślne features):
  - EXIT 0; `Finished dev profile in 5m 38s`; real 5m38s, user 4m23s, sys 25s; load ok. 15–20 na 4 rdzeniach.
  - Jednostki: 196 `Compiling` i 90 `Checking` (razem 286), 0 errors, 2 warnings (`civ-desktop@0.1.0: GNU compiler is not supported for this target`).
  - Log FC r2 (fc-r2-logs/check-win-default-03686664.log): 195 `Compiling` / 91 `Checking` (razem 286), EXIT 0, Finished 5m31s. Podział potwierdzony logiem, ale różni się od mojego o jedną jednostkę między przebiegami.
- cargo check `--features gpu3d` (ta sama kopia, to samo drzewo):
  - EXIT 101; `could not compile wgpu-hal (lib) due to 10 previous errors`; real 2m16s.
  - Lokalizacje: wgpu-hal-30.0.2 `src/dx12/suballocation.rs` 83:71 (E0308), 299:32, 306:17, 338:32, 345:17, 377:32, 384:17 (E0277). Zgodne z RAPORT.md 4c.
  - Log operatora (d5-odczyt-logs/check-win-gpu3d.log) zgodny z moim.

### K5 — pokrycie CI na Windows
- rust-engine.yml: job `windows` (windows-latest, timeout-minutes: 90, linia 131), triggery push/PR tylko na `rust-port/engine/**`, `rust-port/i18n/**`, `rust-engine.yml`. Zgodne. Linia 29 to timeout joba Linux (ubuntu-latest). Zgodne z ustaleniem r2.
- rust-renderer.yml i frontend-v2.yml: tylko ubuntu-latest. Zgodne z K5.
- Brak joba Windows dla src-tauri (cargo check/test/clippy). Zgodne z K5.
- Zależność engine → view-model: `rust-port/engine/Cargo.toml:11` (`civ-view-model = { path = "../view-model" }`); `git diff --name-only f4e4568f0 4a0c6d4dc -- rust-port/view-model` = 0 plików. Zgodne.
- Diff f4e4568f0→4a0c6d4dc w `rust-port/engine`, `rust-port/i18n`, `rust-engine.yml`, `rust-port/view-model`: pusty. Zgodne.

### Poprawki ustaleń 1–6 FC r2
- 1 (czas wiersza 51201926534 = 15 min 1 s): zgodne.
- 2 (bridge-contract w logach): zgodne.
- 3 (91 Checking z logu FC r2): zgodne z logiem; patrz ustalenie 3 o podziale.
- 4 (K5 pkt 3, zakres kosztu): zgodne.
- 5 (czas kroku „All engine targets” z API): zgodne.
- 6 (51313722316 cancelled, 51320021151 in_progress, ancestry 9f0fa1973): zgodne; tabela K1 nie została zaktualizowana (ustalenie 1).

### Sprzątanie
- Prywatny CARGO_TARGET_DIR (1,1 GB) usunięty. Worktree ewaluatora usunięty (`git worktree remove --force`, `git worktree prune`). Logi CI i cargo zostały w scratchpadzie (poza repo).

## USTALENIA

1. RAPORT.md:29–37 (K1, tabela „Pięć ostatnich zakończonych”) — lista nie odpowiada kryterium K1 na godzinę korekty 11:36:46Z, którą raport podaje. Przebieg 51313722316 (`f4e4568f0`, zawiera S-fix, completed/cancelled, updated_at 11:23:32Z) jest najnowszym zakończonym przebiegiem na wip i nie ma wiersza; piątym wierszem jest 51201926534. Korekta w RAPORT.md:45 i :47 mówi o nim wyłącznie prozą. Oczekiwana poprawka: dodać wiersz 51313722316 do tabeli K1 z danymi: Windows 158519376291, cancelled, 10:50:36 → 11:23:20Z, krok „All engine targets”, 3247 ok, 0 FAILED przed anulowaniem (linia `edge_tax_for_work_amount_bitexact` w logu nie występuje); Linux 158519376328, cancelled, 10:50:41 → 11:23:31Z, 3158 ok, 0 FAILED. Następnie albo zmienić nagłówek na „5 ostatnich zakończonych w odczycie 11:36:46Z” (51313722316, 51305519683, 51293765484, 51279417140, 51204577778), albo jednoznacznie zaznaczyć, że tabela jest z 11:11:17Z. Wniosek K1 pkt 1 („żaden z 5 … nie obejmuje naprawy z wynikiem Windows”) pozostaje prawdziwy.

2. RAPORT.md:19 i :90 (K3), RAPORT.md K5 pkt 2 — zdanie „Dwa inne przebiegi tego workflow … są z 2026-09” jest niepełne: najnowszy przebieg `tauri-windows.yml` w repo to 51320144112 (`3e55584ee`, branch rust-port-wip/claude-d5-cargo-lock-fc, workflow_dispatch, in_progress od 11:23:55Z). To nie jest przebieg na wip, więc stwierdzenie „ostatni na wip = 50624195667” jest poprawne. Oczekiwana poprawka: dopisać w K3 jedno zdanie o tym przebiegu (inna gałąź, nie dowodzi stanu wip) i w K5 pkt 2 zaznaczyć, że bundle Windows dla innego drzewa już trwa, a jego wynik nie zastępuje odczytu S-tip. (nit)

3. RAPORT.md:142 (K4, wiersz S-cargo-default) i :206 — podział jednostek „195 Compiling / 91 Checking” jest prawdziwy dla logu FC r2, ale przy świeżym przebiegu tego samego drzewa wyszło 196/90 (suma 286 w obu). Oczekiwana poprawka: w tabeli K4 i w uwadze na końcu podać sumę (286 jednostek, 0 errors, EXIT 0) jako wynik stabilny i zaznaczyć, że podział `Compiling`/`Checking` różni się o jedną jednostkę między przebiegami. (nit)

## BLOKADY
- Brak blokad oceny. Ocena wykonana na commicie 3244a3227.
- Wynik Windows dla naprawy S-fix (9f0fa1973) nadal nie istnieje: 51320021151 (head 88949756d) jest in_progress, Windows 158540732232 od 11:23:34Z. Raport musi to zostawić jako otwarte, zgodnie z K5 pkt 1.
- S-tip 4a0c6d4dc nie był kompilowany przez cargo w tej rundzie (zgodnie z raportem, poza zakresem).

RUNDY: 3/5

NASTĘPNY KROK: Obrona r3 usuwa ustalenia 1–3 (plik:linia jak wyżej) na tym samym ID; następnie Final Control r3 na tym samym ID. Ustalenia 1 i 2 są jedynymi w zakresie, który wymaga zmiany tekstu raportu przed FC; ustalenie 3 jest kosmetyczne.

DEPLOY/PUSH: NIE WYKONANO
