# RAPORT — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

Runda 4 (Operator), poprawki po FC r3 (ustalenia 1–4). Wynik odczytu K1–K5 z oznaczeniem stanu (SHA) przy każdym wyniku.
Wszystkie godziny w UTC. Odczyt GitHub wyłącznie przez `gh api` (GET), bez rerunów i bez pushów.

## Stany i odniesienia (legenda)

| Oznaczenie | SHA | Co to jest |
|---|---|---|
| **S-tip** | `4a0c6d4dc` | Tip `origin/rust-port-wip/civ3-claude-20261220` w odczycie 2026-12-23 11:11:17Z (`git fetch` w tej rundzie). Commit: `dispatch: MIASTA-ROZMIAR RUNDA 3`. |
| **S-fix** | `9f0fa1973` | Naprawa WORK-TAX-ZERO (`js_max0` zamiast `max(0.0)` w `rust-port/engine/src/domain/work_tax.rs`, plus test `-0.0`). Jest przodkiem S-tip (sprawdzone `git merge-base --is-ancestor`). |
| **S-cargo-default** | `dcd8d41cc` (src-tauri = `e6bc726a2`) | Gałąź tematu po Obronie r1. Różnica `e6bc726a2..dcd8d41cc` to wyłącznie 3 pliki w `runs/` tematu, więc drzewo `src-tauri` jest identyczne z `e6bc726a2`. |
| **S-gpu** | `03d5c365d` | Drzewo, na którym zmierzono FAIL `--features gpu3d` na Windows (kopia `git archive`). |
| **Tip-r4** | `7decf476a` | Tip `origin/rust-port-wip/civ3-claude-20261220` w odczycie Operatora r4 2026-12-23 12:03:33Z (`git fetch` w tej rundzie). Zawiera S-tip, e81046337 i `da194181c` (`--locked` w `tauri-windows.yml`). `src-tauri` = `e3e28a87` (poza `cca080c0` dochodzą `gpu3d/e2e_tests.rs` +543 i `gpu3d/mod.rs` +2, oba w gałęzi `#[cfg(test)]` / za feature). Stan CI tego tipu nie był jeszcze mierzony (zob. „Metoda i ograniczenia”). |

## Wynik w skrócie

- **K1.** Żaden z 5 ostatnich zakończonych przebiegów z zakończonym wynikiem Windows nie obejmuje naprawy S-fix. Przebieg z naprawą (51305519683, `ead7da9fe`) został anulowany w 42 min, bez wyniku końcowego Windows. Przebieg 51313722316 (`f4e4568f0`, zawiera S-fix) był w toku w odczycie 11:11:17Z (ok. 21 min od startu joba Windows); został anulowany 11:23:20Z bez wyniku końcowego (przed anulowaniem Windows: 3247 ok, 0 FAILED), zob. wiersz w tabeli K1 i korekta pod nią.
- **K2.** Czerwień jest wspólna dla Linux i Windows. W ostatnim przebiegu z zakończonymi obydwoma jobami (51279417140, `5f44dc5ba`) wyniki testów są identyczne: 4846 ok, 1 FAILED, 2 ignored na obu systemach. Jedyny FAILED to `edge_tax_for_work_amount_bitexact`. Przyczyna: znak zera w podatku pracy (`civ-engine`), `w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0`.
- **K3.** Ostatni przebieg `tauri-windows.yml` to 50624195667 na `659faae09` (2026-12-20). Od tego czasu w `src-tauri` zmieniło się 351 plików (drzewa, `659faae09`→S-tip). Plik workflow się nie zmienił, a push na wip go nie uruchamia. Najnowszy przebieg tego workflow w repo to 51320144112 (`3e55584ee`, gałąź `rust-port-wip/claude-d5-cargo-lock-fc`, success, 11:23:55Z→11:47:03Z); jego `src-tauri` jest identyczne z S-tip, a jego `tauri-windows.yml` różni się od S-tip tylko flagą `-- --locked` w kroku build (zob. K3).
- **K4.** `cargo check` z domyślnymi features dla `x86_64-pc-windows-msvc` przeszedł na S-cargo-default (wynik FC r1; powtórzenie FC r2 na 03686664d, log w scratchpadzie FC, 91 linii `Checking`) oraz na czystym targecie dla S-gpu (Obrona r1, log zachowany). `--features gpu3d` na S-gpu kończy się FAIL: 10 błędów w `wgpu-hal` (dx12). Na S-tip cargo nie uruchomiono.
- **K5.** Rekomendacje w sekcji K5. Żadne uruchomienie CI ani zmiana workflow nie zostały wykonane.

---

## K1 — rust-engine, job Windows: 5 ostatnich zakończonych przebiegów na wip

Źródło: `gh api repos/maciejsieracki/The-Game/actions/workflows/362189042/runs?branch=rust-port-wip%2Fciv3-claude-20261220` oraz `.../runs/<id>/jobs`. Logi: `.../actions/jobs/<id>/logs`, liczone skryptem z sekcji K2. Zawarcie S-fix: `gh api repos/.../compare/9f0fa1973...<SHA>` i `git merge-base --is-ancestor`.

Pięć ostatnich zakończonych (status `completed`) przebiegów na wip, od najnowszego, wg listy przebiegów w odczycie 11:36:46Z (korekta) i w odczycie Obrony r3 (`gh api`, ok. 11:50Z; lista bez zmian: 51313722316 `cancelled`, 51320021151 `in_progress`). Szósty zakończony przebieg, 51201926534, jest pod tabelą:

| Run | SHA (head) | Start → koniec UTC (run) | Job Windows (id), wynik, czas | Krok i testy z logu Windows | Job Linux (id), wynik | Zawiera S-fix |
|---|---|---|---|---|---|---|
| 51313722316 | `f4e4568f0` (przodek S-tip, zawiera S-fix) | 10:50:18 → 11:23:32, `cancelled` | 158519376291, `cancelled`, 10:50:36 → 11:23:20 (32 min 44 s). Przerwany w kroku „All engine targets” (start 10:55:29). | Przed anulowaniem: **3247 ok, 0 FAILED**, 1 ignored; `edge_tax_for_work_amount_bitexact` nie występuje w logu. Brak wyniku końcowego. | 158519376328, `cancelled`, 10:50:41 → 11:23:31. Przed anulowaniem: 3158 ok, 0 FAILED, 1 ignored. | **tak** (S-fix jest przodkiem `f4e4568f0`, sprawdzone `git merge-base --is-ancestor`) |
| 51305519683 | `ead7da9fe` | 10:07:34 → 10:50:34, `cancelled` | 158491127638, `cancelled`, 10:07:42 → 10:50:23 (42 min 41 s). Przerwany w kroku „All engine targets”. | Przed anulowaniem: **3817 ok, 0 FAILED**, `edge_tax_for_work_amount_bitexact ... ok`. Brak wyniku końcowego. | 158491127950, `cancelled`, 10:07:46 → 10:50:33, przerwany w „Benchmark profile compile”. Przed anulowaniem: 4845 ok, 0 FAILED, 2 ignored. | **tak** (S-fix jest przodkiem `ead7da9fe`, compare `ahead`) |
| 51293765484 | `374e39ca8` | 09:06:10 → 10:07:41, `cancelled` | 158451284038, `cancelled`, 09:06:14 → 10:07:40 (61 min 26 s). Przerwany w „All engine targets”. | Przed anulowaniem: 4642 ok, **1 FAILED** (`edge_tax_for_work_amount_bitexact`), 2 ignored. | 158451283335, `failure`, 09:06:16 → 09:49:59, krok „All engine targets”, exit 101. Wynik: 4847 ok, **1 FAILED** (`edge_tax...`), 2 ignored. | nie (`diverged`, behind 2) |
| 51279417140 | `5f44dc5ba` | 07:47:08 → 08:40:22, `failure` | 158403135171, `failure`, 07:47:11 → 08:33:39 (46 min 28 s). Krok „All engine targets”, exit 1. | 4846 ok, **1 FAILED** (`edge_tax...`), 2 ignored. | 158403135279, `failure`, 07:47:16 → 08:40:22 (53 min 06 s). Krok „All engine targets”, exit 101. Wynik: 4846 ok, **1 FAILED** (`edge_tax...`), 2 ignored. | nie (`diverged`, behind 2) |
| 51204577778 | `f668ff23a` | 00:06:25 → 00:50:17, `failure` | 158155870167, `failure`, 00:06:43 → 00:50:16 (43 min 33 s). Krok „All engine targets”. | 4845 ok, **1 FAILED** (`edge_tax...`), 2 ignored. | 158155870633, `failure`, 00:06:58 → 00:45:49 (38 min 51 s). Wynik: 4845 ok, **1 FAILED** (`edge_tax...`), 2 ignored. | nie (behind 87) |

Poza tabelą: 51201926534 (`00da6cc8b`, `cancelled`, 23:51:27 → 00:06:41) to szósty zakończony przebieg na wip w odczycie 11:36:46Z; przed anulowaniem Windows 158146875918 miał 11 ok, Linux 158146876458 miał 64 ok, 0 FAILED. Dalej, dla porządku: 51102995567 (`d25b58ca1`, failure) zawiera dwa czerwone testy, w tym `tauri_shell_wires_the_same_command_and_event_contract` (bridge_contract.rs:1522). Jako FAILED wystąpił tylko w 51102995567 (job 157802887367); w pozostałych zmierzonych przebiegach przechodzi (ok). Odczyt r3 przez `gh api .../actions/jobs/<id>/logs` i grep po nazwie testu: `ok` w 158403135171, 158491127638, 158155870633, 158451284038; `FAILED` w 157802887367.

**Przebieg w toku w odczycie 11:11:17Z (stan S-tip odniesiony do najnowszego przebiegu; stan późniejszy w korekcie poniżej):**

| Run | SHA (head) | Stan w odczycie 11:11:17Z | Joby |
|---|---|---|---|
| 51313722316 | `f4e4568f0` (przodek S-tip, zawiera S-fix) | `in_progress`, start 10:50:18 | civ-i18n: success. Windows 158519376291: `in_progress` od 10:50:36 (ok. 21 min). Linux 158519376328: `in_progress` od 10:50:41. |

**Korekta stanu w odczycie 2026-12-23 11:36:46Z (`gh api`, po FC r2):** przebieg 51313722316 zakończył się jako `cancelled`. Windows 158519376291: `cancelled`, 10:50:36 → 11:23:20Z; krok „All engine targets” 10:55:29 → 11:23:16Z przerwany. Linux 158519376328: `cancelled`, 10:50:41 → 11:23:31Z. Dla S-fix nie ma więc zakończonego wyniku Windows. Bieżący przebieg dla wip: **51320021151**, head `88949756d` (zawiera S-fix: `9f0fa1973` jest jego przodkiem wg `git merge-base --is-ancestor`), `in_progress` od 11:23:16Z. civ-i18n 158540732019: `success`. Windows 158540732232: `in_progress` od 11:23:34Z. Linux 158540731525: `in_progress` od 11:23:53Z. Wynik Windows dla S-fix będzie dostępny dopiero po zakończeniu 158540732232.

**Korekta stanu w odczycie Operatora r4, 2026-12-23 12:03:33Z (`gh api`, GET; tip wip = `7decf476a`, zob. legenda):** przebieg 51320021151 nadal `in_progress` (head `88949756d`). Linux 158540731525 (Public parity): `success`, zakończony 12:02:49Z. Skrypt liczący wyniki (grep po `^test .+ \.\.\. (ok|FAILED|ignored)`, log `/tmp/claude-0/s/978716030049/scratchpad/d5-r4-lin-88949756.log`): **4849 ok, 0 FAILED, 2 ignored**; `edge_tax_for_work_amount_bitexact ... ok`. Windows 158540732232: nadal `in_progress` od 11:23:34Z (ok. 39 min w chwili odczytu), bez wyniku. Dla S-fix jest więc wynik Linux (zielony), a Windows nadal bez wyniku. W liście przebiegów na wip (`per_page=8`, 12:03:33Z) nie ma przebiegu dla tipu `7decf476a`.

Wnioski K1 (stan S-tip / S-fix):
1. **Naprawa S-fix nie ma zakończonego wyniku na Windows.** Przebieg 51305519683 z S-fix został anulowany o 10:50 UTC przez nowszy push. Przed anulowaniem Windows miał 3817 ok i 0 FAILED, a `edge_tax_for_work_amount_bitexact` przeszedł. Nie jest to dowód pełnego przebiegu.
2. Ostatni przebieg z zakończonymi obydwoma jobami to 51279417140 (`5f44dc5ba`). Nie zawiera S-fix, a edge_tax na nim pada na obu systemach.
3. Na Windows 3 z 4 przebiegów z testami pokazują `edge_tax_for_work_amount_bitexact` jako FAILED (51293765484, 51279417140, 51204577778). Czwarty (51305519683) został przerwany przed końcem.
4. Dla S-tip nie ma osobnego przebiegu `rust-engine`. Między `f4e4568f0` a `4a0c6d4dc` nie zmienił się żaden plik w `rust-port/engine/**`, `rust-port/i18n/**` ani w `rust-engine.yml` (sprawdzone `git diff --name-only`). Engine zależy jednak też od `rust-port/view-model` (`rust-port/engine/Cargo.toml:11`, `civ-view-model = { path = "../view-model" }`), a ta ścieżka nie jest w filtrze workflow. `git diff --name-only f4e4568f0 4a0c6d4dc -- rust-port/view-model` daje 0 plików, więc view-model na S-tip jest bez zmian. Zmienione `locales/{en,pl}/session.ftl` nie są czytane przez engine: `rust-port/engine/Cargo.toml` nie zależy od `civ-i18n`, a `git grep session.ftl 4a0c6d4dc -- rust-port` nie daje wyników. Wynik 51313722316 na Windows dotyczy więc kodu engine S-tip wraz z view-model.
5. Czas joba Windows (`Native Windows parity`) w ostatnich przebiegach z testami: 42 min 41 s – 61 min 26 s (wartości z tabeli: 46 min 28 s, 61 min 26 s, 43 min 33 s; 42 min 41 s dotyczy przebiegu anulowanego, który miał wynik testów). Czas samego kroku „All engine targets”: zob. K5 pkt 5. Limit joba Windows: `timeout-minutes: 90` (`rust-engine.yml:131`; linia 29 dotyczy joba Linux).

---

## K2 — różnice Linux/Windows w ostatnim wspólnym przebiegu

Ostatni przebieg z zakończonymi obydwoma jobami testów: **51279417140, SHA `5f44dc5ba`** (Windows 158403135171, Linux 158403135279).

Metoda (odtwarzalna, skrypt w scratchpadzie `/tmp/claude-0/s/978716030049/scratchpad/k2-r2/k2.py`, uruchomiony `python3 -I`):
1. Z pliku logu usunięty BOM, końce linii CR i prefiks czasu `YYYY-MM-DDTHH:MM:SS.nnnnnnnZ `.
2. Wystąpienia wyników: linie `^test (.+) \.\.\. (ok|FAILED|ignored)\b`.
3. Sumy: linie `^test result: ... N passed; N failed; N ignored`.
4. Unikalne nazwy = unikalne pary (nazwa, status), bo każda nazwa ma jeden status.

| Pomiar | Windows 158403135171 | Linux 158403135279 |
|---|---|---|
| ok | 4846 | 4846 |
| FAILED | 1 | 1 |
| ignored | 2 | 2 |
| wystąpienia wyników (ok+FAILED+ignored) | 4849 | 4849 |
| sumy `test result:` (passed / failed / ignored) | 4846 / 1 / 2 | 4846 / 1 / 2 |
| unikalne nazwy testów (= unikalne pary nazwa+status) | **4674** | **4674** |

Porównanie:
- Nazwy testów tylko na Windows: 0. Tylko na Linux: 0.
- Pary nazwa+status tylko na Windows: 0. Tylko na Linux: 0. Różnice statusu: 0.
- Jedyny FAILED na obu systemach: `edge_tax_for_work_amount_bitexact` (`tests/p6_repin_d_work_tax_edge.rs:40:9`).

Uwaga o liczbach z raportu Operatora r1: liczba **4673** z tamtego raportu odnosi się do pary `f668ff23a` (51204577778, Windows 158155870167 i Linux 158155870633), a nie do `5f44dc5ba`. Ponowny pomiar tej pary: 4845 ok, 1 FAILED, 2 ignored, 4848 wystąpień, **4673** unikalne nazwy, zero różnic nazw i statusów. Liczba 4828 z raportu r1 była błędna.

**Czerwień jest wspólna dla Linux i Windows, nie tylko Windows.** Job Linux „Public parity, tests, clippy and benchmarks” pada na tym samym teście w przebiegach `5f44dc5ba` (51279417140), `374e39ca8` (51293765484) i `f668ff23a` (51204577778). Przyczyna (wg logu Windows 158403135171, linia po panic): `w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0`. To znak zera w podatku pracy w `civ-engine`. Naprawa S-fix tę przyczynę usuwa.

---

## K3 — tauri-windows.yml: ostatni przebieg i zmiany od niego

**Ostatni przebieg:** 50624195667, `workflow_dispatch`, branch wip, SHA `659faae09`, `success`. Start 2026-12-20 12:19:05Z (zweryfikowane w API), koniec 12:42:52Z (wg odczytu FC r1). Inne przebiegi tego workflow w repo: 51320144112 (`3e55584ee`, gałąź `rust-port-wip/claude-d5-cargo-lock-fc`, `workflow_dispatch`, success, 11:23:55Z→11:47:03Z) — to nie jest przebieg na wip i nie dowodzi stanu wip; dwa przebiegi `push` (`dca614185`, `78d494c7a`) są z 2026-09 na gałęzi `autobot/real24-staging`. **Drzewo `src-tauri` w `3e55584ee` jest identyczne z S-tip** (`git rev-parse 3e55584ee:src-tauri` = `4a0c6d4dc:src-tauri` = `cca080c0`); Zakres `src-tauri` między `3e55584ee` a S-tip jest pusty (`git diff --stat 3e55584ee 4a0c6d4dc -- src-tauri`). Pełny `git diff --stat 3e55584ee 4a0c6d4dc` to 22 pliki (409 wstawień, 929 usunięć): `.github/workflows/tauri-windows.yml` (2 linie; krok build: w `3e55584ee` `cargo tauri build --bundles msi,nsis --ci -- --locked`, linia 62, w S-tip bez `-- --locked`, linia 62), `.github/workflows/rust-engine.yml` (8 linii, kroki cargo bez `--locked`, zob. „Flagi `--locked`” niżej), `.github/workflows/cargo-locked.yml` (usunięty, −48), `.github/workflows/actionlint.yml` (nowy, +76), `tools/cargo-locked-check.mjs` i `tools/cargo-locked-check.test.mjs` (usunięte, −233 i −165) oraz pliki `dyspozycje/`. `3e55584ee` nie jest przodkiem S-tip (`git merge-base --is-ancestor 3e55584ee 4a0c6d4dc` = nie; to inna gałąź, `rust-port-wip/claude-d5-cargo-lock-fc`); oba są przodkami `7decf476a`. Ten przebieg potwierdza więc bundle Windows dla drzewa `src-tauri` S-tip (z flagą `--locked`), ale nie dla pliku workflow S-tip; czy brak `--locked` zmienia wynik, nie zmierzono (hipoteza: cargo mógłby zmienić `Cargo.lock`).

**Stan workflow (S-tip):**
- Plik `.github/workflows/tauri-windows.yml` ma ten sam blob `b2f7af8e7` na `659faae09` i na S-tip, czyli się nie zmienił.
- Na tipie `7decf476a` (odczyt r4 12:03:33Z) blob to `bb8992a54`. Zmianę wprowadził commit `da194181c` („D5 cargo-lock: --locked we wszystkich komendach cargo w CI i strażnik”): w kroku build dopisano `-- --locked` (`cargo tauri build --bundles msi,nsis --ci -- --locked`). Wyzwalacze się nie zmieniły. Ta zmiana usuwa rozbieżność z S-tip opisaną w K4 i K5 (brak `--locked`), ale nie została jeszcze zmierzona przebiegiem na tipie.
- Wyzwalacze: `workflow_dispatch` oraz `push` tylko na `autobot/real24-staging` przy zmianie `src-tauri/**` lub samego pliku. Push na wip go nie uruchamia.
- **Flagi `--locked` w `.github/workflows/rust-engine.yml` na S-tip (`4a0c6d4dc`):** cztery kroki `run: cargo ...` bez `--locked`: linia 83 (`cargo clippy --all-targets -- -D warnings`, job Linux), linia 87 (`cargo bench --bench engine_modules --no-run`, job Linux), linia 193 (`cargo clippy --all-targets -- -D warnings`, job „Native Windows parity”), linia 197 (`cargo bench --bench engine_modules --no-run`, job „Native Windows parity”). Pozostałe kroki `cargo test`, `cargo clippy` i `cargo bench` na S-tip mają `--locked` (np. linie 74, 79, 94, 184, 189, 201); kroki `cargo fmt` (linie 71, 119) nie są objęte tą flagą. Na `3e55584ee` i `7decf476a` te cztery kroki mają `--locked` (sprawdzone `git show <SHA>:.github/workflows/rust-engine.yml`). Strażnik `.github/workflows/cargo-locked.yml` nie istnieje na S-tip (`git cat-file -e 4a0c6d4dc:.github/workflows/cargo-locked.yml` = brak); istnieje na `3e55584ee`, `88949756d` i `7decf476a` (na tipie wprowadzony w `da194181c`).
- `timeout-minutes: 30` (linia 23). Krok budowy: `cargo tauri build --bundles msi,nsis --ci` (linia 62), **bez `--features`**.

**Zmiany `src-tauri` (porównanie drzew, nie zakres commitów):**

| Porównanie | Liczba plików | Uwaga |
|---|---|---|
| `659faae09` → `03d5c365d` | 347 | Drzewa. |
| `659faae09` → `be1bb4e2b` | 347 | Drzewa. |
| `659faae09` → S-tip `4a0c6d4dc` | **351** | Drzewa. |

Rozkład dla `659faae09` → S-tip (wg odczytu FC r1, suma zgodna z 351): `frontend-v2/src` 198, `frontend-v2/tools` 128, `src-tauri/src/gpu3d` 12, `frontend-v2/public` 2, pojedyncze pliki 11 (`src/lib.rs`, `src/settings.rs`, `src/render_payload.rs`, `src/render_payload_fog_tests.rs`, `frontend-v2/package.json`, `frontend-v2/package-lock.json`, `frontend-v2/README.md`, `frontend-v2/.gitignore`, `capabilities/map3d.json`, `Cargo.toml`, `Cargo.lock`).

**Pliki wpływające na build Windows (S-tip względem `659faae09`, zweryfikowane `git diff --numstat`):**
- `src-tauri/Cargo.toml`: +19/−0. `[features] default = []`, `gpu3d = ["dep:civ-renderer", "dep:pollster"]`, path-deps `civ-view-model` i `civ-i18n` (linie 24–25), `[profile.dev.package.civ-engine] opt-level = 2` (linia 39). Sekcji `[target.*]` brak.
- `src-tauri/Cargo.lock`: +770/−19 (taka sama liczba na `659faae09`→`03d5c365d` i na `659faae09`→S-tip; lock nie zmienił się po `03d5c365d`).
- `src-tauri/frontend-v2/package.json`: +14/−3.
- `src-tauri/capabilities/map3d.json`: +7/−0.
- `src-tauri/tauri.conf.json`: bez zmian. `bundle.resources` i `externalBin` puste. Ikony `icons/icon.png` i `icons/icon.ico` są w repo.
- **Zależność ścieżkowa spoza `src-tauri`:** `src-tauri/src/lib.rs:8` zawiera `#[path = "../../rust-port/engine/src/bridge.rs"] pub mod bridge;`, więc bundle Windows kompiluje plik `rust-port/engine/src/bridge.rs` (sprawdzone `git show 4a0c6d4dc:src-tauri/src/lib.rs`, linia 8; plik istnieje na S-tip i na tipie 7decf476a). Zmiany w tym pliku nie zmieniają drzewa `src-tauri`, więc nie są widoczne w liście zmian `src-tauri` powyżej (`git diff --name-only ... -- src-tauri`). Trzeba je sprawdzać osobno, zob. K5.

**Hipotezy (niepotwierdzone):**
- **H1.** Zmiany `frontend-v2` (`package.json` +14/−3, `npm ci` i `beforeBuildCommand` = `npm run build`) oraz nowe zależności Cargo mogą wpłynąć na build Windows. Dla drzewa `src-tauri` identycznego z S-tip bundle Windows przeszedł w 51320144112 (success, `3e55584ee`, zob. wyżej). Niepotwierdzone pozostaje sam plik workflow S-tip (bez `--locked`) i commit S-tip; to wymaga przebiegu `tauri-windows.yml` na S-tip. Na Linuksie `npm ci --ignore-scripts` i `npm run build` przeszły (raport r1, bez odczytu CI Windows).
- **H2.** `capabilities/map3d.json` odnosi się do okna `map3d`, które istnieje tylko z feature `gpu3d`. W buildzie domyślnym to nie powinno szkodzić. Nie zweryfikowano bundlem.
- **H3 (potwierdzone pokryciem CI, nie hipoteza).** Zmiany w `src-tauri/src/gpu3d` nie wchodzą do buildu `tauri-windows`, bo ten build nie włącza `gpu3d`.

---

## K4 — statyczna kontrola ryzyk Windows w src-tauri i cargo check

### 4a. Kontrola statyczna

Wykonana na S-tip (`git grep` na obiekcie, bez checkoutu). Dla S-gpu wynik ten sam dla linii `cfg`.

- **`cfg` związane z platformą w `src-tauri/src`:**
  - `gpu3d/mod.rs:203` `#[cfg(target_os = "linux")]` (atrybut, funkcja `make_instance`).
  - `gpu3d/mod.rs:208` `#[cfg(not(target_os = "linux"))]` (atrybut, ta sama funkcja).
  - `gpu3d/mod.rs:531` `cfg!(target_os = "linux")` (makro, przekazywane jako wartość bool do `surface::deferred`, nie jest atrybutem).
  - `main.rs:1` `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]`. To ustalenie nowe względem raportu r1. Wpływa na podsystem okna w buildzie release na Windows; nie wpływa na `cargo check`. Obecne też na S-gpu (`git show 03d5c365d:src-tauri/src/main.rs`).
  - `cfg(unix)` i `cfg(windows)`: brak.
  - Moduł `gpu3d` jest za `#[cfg(feature = "gpu3d")]` w `lib.rs:10`.
- **Zależności tylko dla Linux:** brak sekcji `[target.*]` w `src-tauri/Cargo.toml`. Brak `libc`, `nix`, `std::os::unix` (wg r1 i FC r1).
- **Ścieżki z `/`:** literał `"/tmp/x"` w testach `gpu3d/mod.rs:751–752` (za feature `gpu3d`). W `render_payload.rs` ścieżka składana przez `join("frontend-v2/src/rendering/fixtures")` w teście (wg r1 i FC r1). Brak ręcznego dzielenia po `/`.
- **Zasoby z `tauri.conf.json`:** `icons/icon.png` i `icons/icon.ico` istnieją w repo. `frontendDist = frontend-v2/dist` generuje `npm run build`.

### 4b. cargo check dla x86_64-pc-windows-msvc

| Stan | Polecenie i warunki | Wynik | Źródło |
|---|---|---|---|
| **S-cargo-default** (src-tauri = `e6bc726a2`) | `cargo check --locked --target x86_64-pc-windows-msvc`, domyślne features, czysty target | **PASS**, EXIT 0, `Finished dev profile in 5m 55s` (real 5m55s, user 4m14s), 286 jednostek (Compiling+Checking; podział 195/91 w raporcie FC r1 i w logu FC r2, 196/90 w przebiegu Ewaluatora r3, zob. niżej), 0 errors, 2 warnings (`civ-desktop@0.1.0: GNU compiler is not supported for this target`, artefakt cc-rs na hoście Linux). | Wynik FC r1 (bez zachowanego logu z r1). **Odtworzone w FC r2 na 03686664d**: EXIT 0, `Finished dev profile in 5m 31s`, log `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-logs/check-win-default-03686664.log`: 195 `Compiling`, 91 `Checking` (potwierdzone `grep -c` w tej rundzie), 0 errors, 2 warnings. **Świeży przebieg Ewaluatora r3** na 3244a3227 (`src-tauri` identyczne z e6bc726a2; wg `19-evaluator-r3.md`, K4): EXIT 0, `Finished dev profile in 5m 38s`, 196 `Compiling`, 90 `Checking`, 0 errors, 2 warnings. **Wynik stabilny: 286 jednostek (Compiling+Checking), 0 errors, EXIT 0 w obu przebiegach.** Podział Compiling/Checking różni się o jedną jednostkę między przebiegami. Liczba 90 z raportu FC r2 nie zgadza się z jego logiem (91). |
| **S-gpu** (`03d5c365d`, kopia `git archive` z `locales/`, `rust-port/`, `src-tauri/`, placeholder `frontend-v2/dist/index.html`) | j.w., czysty target, `CARGO_BUILD_JOBS=2` | **PASS**, EXIT 0, `Finished dev profile in 2m 21s`, 194 Compiling, 92 Checking, **0 errors**. Czas: real 2m21.137s, user 3m20.937s, sys 23.497s. Log: `/tmp/claude-0/s/978716030049/scratchpad/obrona-check-default-cleantarget.log`. | Obrona r1, log zweryfikowany w r2. |
| **S-gpu, ciepły cache** | j.w. | `Finished dev profile in 3.03s`, tylko 3 linie `Checking` (civ-client, civ-i18n, civ-desktop), EXIT 0. Log: `/tmp/claude-0/s/978716030049/scratchpad/d5-odczyt-logs/check-win.log`. | **Nie jest dowodem świeżego stanu.** Ciepły cache z prywatnego `CARGO_TARGET_DIR` wcześniejszych przebiegów tej rundy 1; katalog został usunięty po bramce. Wynik 3.03 s nie zastępuje czystego checku. |
| **S-gpu** z `--features gpu3d` | j.w., `--features gpu3d` | **FAIL**, EXIT 101, `error: could not compile wgpu-hal (lib) due to 10 previous errors`. Log: `/tmp/claude-0/s/978716030049/scratchpad/d5-odczyt-logs/check-win-gpu3d.log`. | Log zweryfikowany w r2. |
| **S-tip** `4a0c6d4dc` | j.w. | **NIE WYKONANO** w tej rundzie (koszt na wspólnych 4 rdzeniach, zakres tematu). Pośredni dowód: przebieg `tauri-windows.yml` 51320144112 (`3e55584ee`, success, 11:47:03Z) zbudował identyczne drzewo `src-tauri` (`cca080c0`), bez gpu3d, z flagą `-- --locked` w kroku build. S-tip nie ma tej flagi (K3), więc ten przebieg nie jest dowodem dla pliku workflow S-tip. | — |

### 4c. Błąd `--features gpu3d` (S-gpu, 03d5c365d) — szczegóły z logu

10 błędów kompilacji `wgpu-hal-30.0.2` w `src/dx12/suballocation.rs`:
- E0308 (1), `mismatched types`: główne miejsce `suballocation.rs:83:71`.
- E0277 `&ID3D12Heap: Param<ID3D12Heap, InterfaceType>` (6 błędów), miejsca główne i powiązane: `suballocation.rs:299:32`, `306:17`, `338:32`, `345:17`, `377:32`, `384:17`.
- E0277 `ResourceCategory: From<&D3D12_RESOURCE_DESC>` (3 błędy), w tym powiązane miejsca w tych samych liniach.
- Łącznie 7 unikalnych lokalizacji w `suballocation.rs`: **83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17**. Linia 305 nie występuje w logu.

Błąd dotyczy backendu dx12, czyli tylko targetu Windows. Żaden job CI nie kompiluje `src-tauri` z `gpu3d`.

**Hipoteza H4 (niepotwierdzona):** rozjazd wersji crate `windows` w `Cargo.lock` (zweryfikowane w locku S-tip): `gpu-allocator 0.28.0` zależy od `windows 0.61.3`, a `wgpu-hal 30.0.2` od `windows 0.62.2`. W locku są `windows-core 0.61.2` i `0.62.2`. Błędy dotyczą typów z crate 0.61 używanych przez wgpu-hal 0.62. Przyczyna nie jest potwierdzona: nie wykonano `cargo tree -i windows-core` ani próby ze zmienionym lockiem (zmiana zależności jest poza zakresem tematu).

### 4d. Stan S-tip względem cargo

- Cargo na S-tip nie wykonano. Różnice względem S-cargo-default i S-gpu są w `src-tauri` (351 plików od `659faae09`, w tym `lib.rs`, `settings.rs`, `render_payload*.rs`, `gpu3d/runtime.rs` i `gpu3d/scene.rs`).
- Zmiany `gpu3d` między `03d5c365d` a S-tip: `src-tauri/src/gpu3d` ma **548 wstawień i 4 usunięcia** (465+2− w `runtime.rs`, 83+2− w `scene.rs`). Ta różnica jest taka sama dla `03d5c365d..be1bb4e2b` i dla `03d5c365d..4a0c6d4dc`, bo między `be1bb4e2b` a S-tip w `gpu3d` nie ma zmian (sprawdzone `git diff --numstat`).

---

## K5 — wnioski i rekomendacja (bez wykonywania)

**Co CI na Windows sprawdza na S-tip, a czego nie (stan 11:11Z):**
- **Sprawdzane:** `rust-engine` (job „Native Windows parity”): testy, clippy, benchmarki, fmt partiami. Uruchamiany pushem tylko przy zmianach `rust-port/engine/**`, `rust-port/i18n/**` lub `rust-engine.yml`. Dla S-tip wynik istnieje dopiero z 51313722316 (w toku).
- **Flagi `--locked` w jobie Windows:** na S-tip kroki `cargo clippy` (`rust-engine.yml` linia 193) i `cargo bench` (linia 197) w jobie „Native Windows parity” nie mają `--locked`, a strażnik `cargo-locked.yml` nie istnieje (zob. K3, „Flagi `--locked`”). Dlatego wynik K1 dla S-tip nie jest pomiarem stanu z `--locked`; przebieg 51320021151 (`88949756d`) ma `--locked` we wszystkich tych krokach.
- **Nie sprawdzane na wip:** cargo check/test/clippy `src-tauri` na Windows (brak joba); bundle MSI/NSIS (tylko `tauri-windows.yml`, który na wip nie startuje przez push); feature `gpu3d` (nie kompiluje się na Windows wg 4c, nie jest w CI); `rust-renderer` (tylko `ubuntu-latest`); `frontend-v2` (tylko `ubuntu-latest`).
- **Bundle Windows:** ostatni na wip to 50624195667 z 2026-12-20 na `659faae09`, sprzed 351 zmienionych plików w `src-tauri`. Od tego czasu bundle przeszedł w 51320144112 (`3e55584ee`, success), którego `src-tauri` jest identyczne z S-tip; jego `tauri-windows.yml` różni się od S-tip tylko flagą `--locked` w kroku build (zob. K3).
- **Luka filtra ścieżek:** `src-tauri/src/lib.rs:8` ładuje `rust-port/engine/src/bridge.rs` (zob. K3). Zmiana tego pliku uruchamia job rust-engine (`rust-engine.yml`, filtr `rust-port/engine/**`), ale nie uruchamia bundla `tauri-windows.yml` (filtr push: `src-tauri/**` i sam workflow, na gałęzi `autobot/real24-staging`), więc bundle Windows nie wykryje błędu w tym pliku; luka jest na S-tip i na tipie `7decf476a`.

**Rekomendacje (decyzje orkiestratora, nie wykonano):**
1. **Odczytać wynik bieżącego przebiegu 51320021151 (`88949756d`), Windows 158540732232**, po zakończeniu joba (odczyt r4 12:03:33Z: Linux 158540731525 `success`, Windows nadal `in_progress` od 11:23:34Z). Poprzedni 51313722316 został anulowany 11:23:20Z i nie ma wyniku. Zielony wynik zamyka dowód S-fix na Windows dla kodu engine S-tip (K1, pkt 4). Czerwony oznacza nowy defekt; wtedy log trzeba zgłosić z jego SHA, a nie przypisywać do poprzednich przebiegów.
2. **Rozważyć jednorazowy `workflow_dispatch` `tauri-windows.yml` na tipie `7decf476a`** (wcześniej: na S-tip; timeout 30 min w pliku; na `659faae09` ok. 24 min). Dla drzewa `src-tauri` zielony bundle już jest (51320144112, `3e55584ee`, identyczne drzewo `cca080c0`, bez zmian gpu3d-testów), więc dispatch na tipie daje dowód dla aktualnego pliku workflow (z `--locked`) i aktualnego `src-tauri` (`e3e28a87`); priorytet niższy niż w r2. Uruchomienie to decyzja orkiestratora; ta runda nie wykonała żadnego dispatchu.
3. **Rozważyć lekką stałą kontrolę** `cargo check --locked` dla `src-tauri` (domyślne features) na `windows-latest` na wip. Wymaga zmiany `rust-engine.yml` lub nowego joba, więc decyzja orkiestratora. Koszt: 2m21s–5m32s zegarowo na czystym targecie, zależnie od obciążenia (S-gpu, Obrona r1: 2m21s, user 3m21s; FC r2 na 03686664d: 5m32s, user 4m18s wg raportu FC r2, przy równoległej pracy innych tematów). Stan `--locked` na S-tip: `rust-engine.yml` linie 83, 87, 193, 197 bez `--locked` oraz brak `cargo-locked.yml` (zob. K3, „Flagi `--locked`”); S-tip nie ma tej kontroli ani flag `--locked` w jobie Windows, więc wynik K1 dla S-tip nie jest pomiarem stanu z `--locked`. Tip `7decf476a` ma te flagi i strażnik (`da194181c`), ale bez przebiegu CI i bez pomiaru cargo.
4. **`gpu3d` na Windows: DECISION_REQUIRED**, jeśli feature ma wejść na Windows. Wymaga ujednolicenia wersji crate `windows` w `Cargo.lock` (zmiana zależności, decyzja produktowa). Do tego czasu traktować `gpu3d` na Windows jako nieobsługiwane.
5. **Budżet czasu joba Windows:** czas całego joba z testami 42 min 41 s – 61 min 26 s (K1, czasy jobów z `gh api`; czas kroku „All engine targets” z logów `gh api .../actions/jobs/<id>` (`started_at`/`completed_at`): 158155870167 (`f668ff23a`, failure) 00:11:30 → 00:45:49 = 34 min 19 s; 158403135171 (`5f44dc5ba`, failure) 07:52:05 → 08:28:52 = 36 min 47 s; 158491127638 (`ead7da9fe`, cancelled) 10:13:50 → 10:50:19 = 36 min 29 s, przerwany, bez końca kroku) przy limicie 90 min (`rust-engine.yml:131`). Przy kolejnych testach monitorować.

---

## Korekty względem raportu Operatora r1 (`10-operator-r1.md`)

| Punkt r1 | Poprawka w r2 |
|---|---|
| K1: „5 ostatnich” zawierało 51102995567 i pomijało 51305519683. W chwili odczytu r1 (10:40Z) 51305519683 był jeszcze w toku, więc pominięcie było zgodne z odczytem, ale w odczycie r2 (11:11Z) jest już zakończony (`cancelled`) i powinien wejść do listy. | Pięć ostatnich zakończonych w odczycie r2 to 51305519683, 51293765484, 51279417140, 51204577778, 51201926534. 51102995567 jest poza tabelą. |
| Pomiar PRZED/PO: „2 commity”. | 10 commitów `03d5c365d..be1bb4e2b`: 2 merge (`6033e4121`, `95e2cedd3`), 6 commitów tematu R-CLAUDE-R3D-D2 (`ab7f07f4c`, `a9d033482`, `937901644`, `fba625974`, `f68b99f0e`, `a9a2637e1`), `d4580e9be` (ZADANIA-DZIALOW D2/D6), `be1bb4e2b` (Rejestr D1). Razem 9 plików, +899/−5. |
| K3: `Cargo.lock` +789/−19. | +770/−19. |
| K4: FAIL gpu3d „83, 299, 305–306”. | 7 lokalizacji: 83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17; 10 błędów; linii 305 brak. |
| K2: „4828 kluczy”, „4825 ok”, „4826/4827 na parę”. | 5f44dc5ba: 4846 ok / 1 FAILED / 2 ignored, 4674 unikalne nazwy. f668ff23a: 4845 / 1 / 2, 4673 nazwy. Zerowe różnice nazw i statusów. |
| K4: „cfg: tylko 2 miejsca”. | 3 wystąpienia w `gpu3d/mod.rs` (203, 208 atrybuty; 531 makro). Dodatkowo `main.rs:1` (`windows_subsystem`). |
| K3: „347 zmian od 659faae09”. | 347 to porównanie drzew `659faae09`→`03d5c365d`. `659faae09` nie jest przodkiem S-gpu, `be1bb4e2b` ani S-tip. Zakres commitów nie istnieje. Na S-tip: 351. |
| K4: „cargo check PASS” bez źródła. | Warm cache 3.03 s (nie dowód). Dowodem jest czysty target: 2m21s, 194/92/0. |
| K2/K4 wnioski: „Windows-only”. | Czerwień wspólna dla Linux i Windows (K2). |
| K4: stany mieszane. | Rozdzielone: S-cargo-default (dcd8 = e6bc726a2), S-gpu (03d5c365d), S-tip (nie wykonano). |

---

## Metoda i ograniczenia

- Odczyt FC r3, 2026-12-23 11:55:17Z (podany w ustaleniu 3 FC r3): 51320021151 nadal `in_progress` (Windows 158540732232 od 11:23:34Z). Wtedy tip wip = `e81046337` (`src-tauri` = `cca080c0`, jak S-tip). Pomiar cargo FC r3 na `5bac60a65`: 195 `Compiling` / 91 `Checking` / 0 errors, EXIT 0, real 3m23s, user 3m31s. To trzeci odczyt podziału 195/91 obok 196/90 (Ewaluator r3), co potwierdza wynik stabilny 286 jednostek. Od 12:03Z tip jest już inny (`7decf476a`, zob. Korekta w K1 i legenda Tip-r4); pomiar FC z 11:55Z dotyczy `e81046337`/`5bac60a65`, nie tipu.
- Odczyt Operatora r4, 2026-12-23 12:03:33Z (`gh api` GET, `git fetch origin rust-port-wip/civ3-claude-20261220`): tip `7decf476a`, `src-tauri` = `e3e28a87`, `tauri-windows.yml` = `bb8992a54` (`--locked`). Wyniki K1 bez zmian poza Linux 51320021151 (zob. Korekta w K1). Cargo w tej rundzie nie uruchamiano (poprawki tekstowe, bez zmian kodu).
- Odczyty CI: `gh api` (GET) w 11:11:17Z (K1, K2) oraz korekta w 11:36:46Z (51313722316 anulowany, 51320021151 w toku). Odczyt Obrony r3 (`gh api` GET, ok. 11:50Z): lista wip bez zmian względem korekty; 51320144112 (`tauri-windows.yml`) `completed`, success, 11:47:03Z; logi Windows i Linux 51313722316 (158519376291, 158519376328) ponownie policzone: 3247 ok / 0 FAILED / 1 ignored oraz 3158 ok / 0 FAILED / 1 ignored; `git merge-base --is-ancestor 9f0fa1973 f4e4568f0` = tak. Stan CI zmienia się w czasie.
- K2: skrypt `k2.py` uruchomiony `python3 -I`, logi z `/tmp/claude-0/s/978716030049/scratchpad/d5-odczyt-logs/` i `.../fc-k1/`.
- Nie uruchomiono: rerunów, `cargo test`, `cargo check` na S-tip, natywnej aplikacji Tauri, `x86_64-pc-windows-gnu`, bundla MSI/NSIS.
- Nie zmieniano kodu, workflow ani `gra/`. Pliki w `runs/` tematu.
- Wynik FC r1 dla S-cargo-default (195/91/0 errors) był bez logu w r1; FC r2 odtworzył go na 03686664d (195 Compiling, 91 Checking wg logu, 0 errors); Ewaluator r3 na 3244a3227 dał 196/90 (suma 286, 0 errors). Stabilny wynik: 286 jednostek, 0 errors, EXIT 0; podział różni się o jedną jednostkę. Liczba 90 w raporcie FC r2 nie zgadza się z jego logiem.
