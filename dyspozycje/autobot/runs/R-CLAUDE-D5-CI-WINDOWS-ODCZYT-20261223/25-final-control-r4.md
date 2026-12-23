# 25 — Final Control r4 — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223
GOAL: Stan obu ścieżek Windows (rust-engine i tauri-windows) dla wip, z przyczyną każdej czerwieni i listą tego, czego CI na Windows nie sprawdza (00-dispatch.md, kryteria K1–K5). FC r4 weryfikuje RAPORT.md (Operator r4), zarzuty 1–2 oraz ponownie mierzy K1–K5 na b20d308cf.
ZMIANY/COMMIT: brak zmian kodu, workflow i gra/; brak commitów. Badany stan: b20d308cf (claude-wip/d5-ci-windows-odczyt), baza e6bc726a2 (merge-base zgodny). Zakres b20d308 względem bazy: 11 plików, +763 linii, wszystkie w `runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/` (allowlista). `git diff --check`: czysto. Ten raport zapisany jako untracked w tym katalogu.
TESTY: Bramki: `git diff --check` OK; zakres = allowlista OK; `cargo check --locked --target x86_64-pc-windows-msvc` (domyślne features) EXIT 0; `cargo check --locked --features gpu3d --target x86_64-pc-windows-msvc` EXIT 101 (zgodne z RAPORT.md 4c). Pomiary CI: sekcja 3.
BLOKADY: brak blokad FC. Ograniczenia pomiaru: (a) CI mierzone na tipie wip (commit b20d308 jest docs-only nad bazą); (b) przebieg 51320021151 (88949756d, zawiera S-fix): Windows 158540732232 nadal `in_progress` na 12:25:39Z, wynik niedostępny; (c) cargo nie uruchomiono na S-tip 4a0c6d4dc ani na aktualnym tipie wip (poza zakresem kryterium, które wskazuje b20d308); (d) K5 to wnioski i rekomendacje, nierozstrzygalne pomiarem; zweryfikowano ich fakty.
RUNDY: 4/5
NASTĘPNY KROK: decyzja orkiestratora o przyjęciu RAPORT.md (brak ustaleń blokujących, Obrona niepotrzebna); oczekiwanie na wynik Windows 158540732232; rekomendacje K5 1–4 to decyzje orkiestratora, nie wykonano ich.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Metoda

- Dispatch: `git show claude-wip/d5-ci-windows-odczyt:dyspozycje/autobot/runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/00-dispatch.md` po `git fetch origin rust-port-wip/civ3-claude-20261220`. Dispatch zawiera nagłówek `RUNDA: 1/5` i kryteria K1–K5; nie zawiera dopisków rund. Zestaw kryteriów = K1–K5 z dispatchu.
- Świeży worktree FC na `b20d308cf` (detached), usunięty na końcu. Z katalogu `runs/` otwarto tylko RAPORT.md (wytwór) i dispatch; nazwy pozostałych plików wypisano bez otwierania.
- GitHub: wyłącznie `gh api` (żądania GET). Nie wykonano rerunów, dispatchy ani push.
- Odczyt CI: 2026-12-23, 12:19–12:28Z (UTC). Tip `origin/rust-port-wip/civ3-claude-20261220` przesunął się w trakcie: `663198b96` (start FC), `7eacb070f` (koniec). Dispatch wyraźnie nie traktuje późniejszego przesunięcia tipu jako wady.
- Logi: skrypt `measure.py` uruchomiony `python3 -I`; wyniki z linii `test … ... (ok|FAILED|ignored)`, sumy z `test result:`.
- cargo: `CARGO_TARGET_DIR` w `wt-ci-windows-odczyt/.target`, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`. Katalog usunięty po bramkach (potwierdzone).

## 2. Zarzuty (brak odpowiedzi, więc każdy liczy się jako PRZYJMUJĘ)

**Zarzut 1 — RAPORT.md:93 (K3): NAPRAW (poprawka obecna i zweryfikowana).**
- `git diff --stat 3e55584ee 4a0c6d4dc`: 22 pliki, 409 wstawień, 929 usunięć (zgodne). Pliki: `.github/workflows/tauri-windows.yml` (2 linie), `rust-engine.yml` (8), `cargo-locked.yml` (−48), `actionlint.yml` (+76), `tools/cargo-locked-check.mjs` i `.test.mjs` (usunięte), pliki `dyspozycje/`.
- `git diff 3e55584ee 4a0c6d4dc -- src-tauri`: pusty. `git merge-base --is-ancestor 3e55584ee 4a0c6d4dc`: nie jest przodkiem.
- Zdanie „dotyczy tylko tauri-windows.yml” nie występuje w RAPORT.md (grep: brak). Zdanie w l.93 jest już zawężone do src-tauri i wymienia pozostałe pliki CI.

**Zarzut 2 — RAPORT.md K3 (l.93, 97–98), K5 (l.176–178, rek. 3): NAPRAW (obecne).**
- `4a0c6d4dc:.github/workflows/rust-engine.yml`, kroki `cargo` bez `--locked`: l.83 i l.87 (job `linux`, „Public parity”, l.26–96), l.193 i l.197 (job `windows`, „Native Windows parity”, l.128+). Poza tym tylko `cargo fmt` (l.71, l.119), które nie mają flagi w żadnym tipie.
- `3e55584ee` i `7decf476a`: jedyne kroki `cargo` bez `--locked` to `cargo fmt`.
- `cargo-locked.yml`: nieobecny na `4a0c6d4dc`; obecny na `3e55584ee`, `88949756d`, `7decf476a`.
- Ujęte w RAPORT.md: K3 l.99 (flagi `--locked` i brak strażnika na S-tip), K5 l.177 (flagi na S-tip), l.183 (rek. 1: wynik 51320021151 nie mierzy S-tip), l.185 (rek. 3: S-tip nie ma kontroli ani flag `--locked` w jobie Windows).

## 3. Kryteria K1–K5 zmierzone ponownie

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| **K1** — 5 ostatnich zakończonych przebiegów na wip: SHA, wynik, czas, kroki i testy z logu; czy ostatni obejmuje naprawę WORK-TAX-ZERO | `gh api repos/maciejsieracki/The-Game/actions/workflows/362189042/runs?branch=rust-port-wip%2Fciv3-claude-20261220`; `.../runs/<id>/jobs`; `.../actions/jobs/<id>/logs`; skrypt liczący wyniki; `git merge-base --is-ancestor 9f0fa1973 <SHA>`. Pięć ostatnich zakończonych: 51313722316, 51305519683, 51293765484, 51279417140, 51204577778 (tabela 3a). S-fix (`9f0fa1973`) jest przodkiem 51313722316, 51305519683 i 51320021151, nie jest przodkiem pozostałych. | **Spełnione** (dane zebrane i zgodne z RAPORT.md). Zastrzeżenie: ostatni zakończony przebieg z S-fix (51313722316) i 51305519683 mają joby Windows anulowane przed wynikiem końcowym. Zakończonego wyniku Windows dla S-fix nie ma. |
| **K2** — różnice Linux/Windows w ostatnim wspólnym przebiegu: testy przechodzące tylko na jednym systemie; porównanie list nazw | Ostatni przebieg z zakończonymi wynikami obu jobów: 51279417140 (`5f44dc5ba`); logi `158403135171` (Windows) i `158403135279` (Linux); skrypt `compare`. Windows: 4846 ok / 1 FAILED / 2 ignored; Linux: identycznie. Unikalne nazwy 4674 i 4674; nazwy tylko Windows 0, tylko Linux 0; pary nazwa+status różne 0. Jedyny FAILED na obu: `edge_tax_for_work_amount_bitexact`. W logu Windows: `w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0`. | **Spełnione** |
| **K3** — `tauri-windows.yml`: ostatni przebieg, zmiany od niego (pliki wg katalogów), czynniki wpływające na build Windows | `gh api .../actions/workflows/362243953/runs`: ostatni 50624195667 (`659faae09`, workflow_dispatch, success, 2026-12-20 12:19:05→12:42:52Z); nowszy 51320144112 (`3e55584ee`, gałąź `rust-port-wip/claude-d5-cargo-lock-fc`, success, 11:23:55→11:47:03Z). `git diff --name-only 659faae09 4a0c6d4dc -- src-tauri`: 351 plików (frontend-v2/src 198, frontend-v2/tools 128, src-tauri/src/gpu3d 12, frontend-v2/public 2, pojedyncze 11). Numstat: `Cargo.lock` +770/−19, `Cargo.toml` +19/−0, `frontend-v2/package.json` +14/−3, `capabilities/map3d.json` +7/−0, `tauri.conf.json` bez zmian. `src-tauri/src/lib.rs:8` ładuje `rust-port/engine/src/bridge.rs` (plik istnieje). Wyzwalacze `tauri-windows`: push tylko na `autobot/real24-staging`. `timeout-minutes: 30` (l.23). | **Spełnione** (zgodne z RAPORT.md K3) |
| **K4** — statyczna kontrola ryzyk Windows w src-tauri; `cargo check` dla `x86_64-pc-windows-msvc` lub `-gnu`, jeśli wykonalne | (a) `git grep` cfg/platform w `src-tauri/src` na `4a0c6d4dc` i `b20d308cf`: `gpu3d/mod.rs:203`, `:208` (atrybuty), `:531` (makro `cfg!`), `main.rs:1` (`windows_subsystem`); brak `cfg(unix)`/`cfg(windows)`, brak `std::os::unix`, `libc`, `nix`; `Cargo.toml` bez `[target.*]` (0 wystąpień); ikony `icons/icon.png` i `icons/icon.ico` obecne. (b) `cargo check --locked --target x86_64-pc-windows-msvc` w `src-tauri` (drzewo `b20d308` = `e6bc726a2`): **EXIT 0**; 195 Compiling + 91 Checking = 286; 0 errors; 2 warnings (GNU compiler not supported, artefakt cc-rs na Linux); real 4m56.6s, user 3m54.98s, sys 22.1s. (c) `cargo check --locked --features gpu3d --target x86_64-pc-windows-msvc`: **EXIT 101**; 10 błędów w `wgpu-hal-30.0.2` w `src/dx12/suballocation.rs` na pozycjach 83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17 (7 unikalnych); real 2m14.5s, user 1m34.97s. | **Spełnione** (wszystkie punkty zmierzone; FAIL gpu3d potwierdzony na b20d308, nie tylko na S-gpu) |
| **K5** — wnioski i rekomendacja; czy uruchomić tauri-windows i czy dodać lekką kontrolę Windows; bez wykonywania | Sprawdzono fakty, na których opierają się wnioski (sekcja 4). Wszystkie wywołania `gh` w tej rundzie to GET; brak dispatchy, rerunów i push. Rekomendacje 1–4 nie są wykonywane przez FC. Rekomendacja 1 aktualna na 12:25:39Z: 51320021151, Windows 158540732232 nadal `in_progress` od 11:23:34Z, krok „All engine targets” (ok. 62 min). | **Spełnione** |

Kryteriów niedo zmierzenia: brak. Poza kryteriami nie mierzono cargo na S-tip `4a0c6d4dc` (RAPORT.md podaje NIE WYKONANO).

### 3a. Przebiegi K1 (wip, odczyt 12:19–12:25Z)

| Run (head) | S-fix | Windows: job, wynik, czas UTC | Windows: testy z logu | Linux: job, wynik, czas | Linux: testy z logu |
|---|---|---|---|---|---|
| 51313722316 (`f4e4568f0`) | tak | 158519376291, cancelled, 10:50:36→11:23:20 (32 min 44 s), przerwany w `cargo test --locked --all-targets` | 3247 ok, 0 FAILED, 1 ignored (przed przerwaniem) | 158519376328, cancelled, 10:50:41→11:23:31 | 3158 ok, 0 FAILED, 1 ignored (przed przerwaniem) |
| 51305519683 (`ead7da9fe`) | tak | 158491127638, cancelled, 10:07:42→10:50:23 (42 min 41 s), przerwany w `cargo test --all-targets` | 3817 ok, 0 FAILED, 1 ignored; `edge_tax…` ok (przed przerwaniem) | 158491127950, cancelled, 10:07:46→10:50:33, przerwany w `cargo bench --no-run` | 4845 ok, 0 FAILED, 2 ignored |
| 51293765484 (`374e39ca8`) | nie | 158451284038, cancelled, 09:06:14→10:07:40 (61 min 26 s) | 4642 ok, 1 FAILED (`edge_tax…`), 2 ignored (przed przerwaniem) | 158451283335, failure, 09:06:16→09:49:59 (43 min 43 s), exit 101 | 4847 ok, 1 FAILED (`edge_tax…`), 2 ignored |
| 51279417140 (`5f44dc5ba`) | nie | 158403135171, failure, 07:47:11→08:33:39 (46 min 28 s), exit 1 | 4846 ok, 1 FAILED (`edge_tax…`), 2 ignored | 158403135279, failure, 07:47:16→08:40:22 (53 min 06 s), exit 101 | 4846 ok, 1 FAILED, 2 ignored |
| 51204577778 (`f668ff23a`) | nie | 158155870167, failure, 00:06:43→00:50:16 (43 min 33 s), exit 1 | 4845 ok, 1 FAILED (`edge_tax…`), 2 ignored | 158155870633, failure, 00:06:58→00:45:49 (38 min 51 s), exit 101 | 4845 ok, 1 FAILED, 2 ignored |
| 51320021151 (`88949756d`), w toku | tak | 158540732232, in_progress od 11:23:34Z (12:25:39Z nadal, krok „All engine targets”) | brak wyniku | 158540731525, success, 11:23:53→12:02:49 (38 min 56 s) | 4849 ok, 0 FAILED, 2 ignored |

Dodatkowo: 51201926534 (`00da6cc8b`, cancelled): Windows 11 ok, Linux 64 ok, 0 FAILED (zgodne). Test `tauri_shell_wires_the_same_command_and_event_contract` jest `ok` we wszystkich 11 logach przebiegów objętych tabelą; FAILED tylko w 51102995567 (job 157802887367) (zgodne z RAPORT.md).

## 4. Weryfikacja innych tez RAPORT.md

Zgodne z faktami:
- K1 pkt 4: `git diff --name-only f4e4568f0 4a0c6d4dc` w `rust-port/engine`, `rust-port/i18n`, `rust-engine.yml`, `rust-port/view-model`: 0 zmian. `rust-port/engine/Cargo.toml:11` ma `civ-view-model = { path = "../view-model" }`. `session.ftl` nie jest odwoływany w `rust-port/`. Wniosek o wyniku 51313722316 dla kodu engine S-tip jest uzasadniony.
- K5 rec 1: kod engine na `88949756d` jest identyczny z `4a0c6d4dc` (diff pusty w engine, view-model, i18n), więc zielony wynik 51320021151 dla Windows zamknąłby dowód S-fix dla kodu engine S-tip.
- K3: liczby 351 i podział per katalog; liczby `Cargo.lock`, `Cargo.toml`, `package.json`, `map3d.json`; hipotezy H1–H4 oznaczono poprawnie jako niepotwierdzone; H3 zgodne z `default = []` w `Cargo.toml`.
- K4: 4 wystąpienia cfg; 7 pozycji w `suballocation.rs`; liczba 10 błędów.
- K2: liczby dla pary `f668ff23a` (4845/1/2, 4673 nazwy) zgodne.

Uwagi nieblokujące (nie wymagają kolejnej rundy):
- N1 — RAPORT.md:176 (K5): „Dla S-tip wynik istnieje dopiero z 51313722316 (w toku)”. W stanie 11:11Z „w toku” było prawdziwe, ale zdanie sugeruje istnienie wyniku. 51313722316 działa na `f4e4568f0` (nie S-tip) i został anulowany 11:23:20Z bez wyniku Windows (RAPORT.md l.18, l.48). Propozycja: „Dla kodu engine S-tip nie ma zakończonego wyniku Windows: 51313722316 w 11:11Z był w toku, anulowany 11:23Z bez wyniku.”
- N2 — RAPORT.md:117 (K3): „`bundle.resources` i `externalBin` puste”. W `tauri.conf.json` na S-tip te klucze są nieobecne (nie są pustymi tablicami). Propozycja: „nieobecne”.
- N3 — RAPORT.md:141 (K4, „Ścieżki z /”): lista jest niepełna. Pominięto `include_str!` z `/` w `gpu3d/camera.rs:692, 723` i `gpu3d/mod.rs:699, 769, 828`. Wszystkie są w testach za `feature = "gpu3d"`, nie wchodzą do buildu domyślnego; Windows akceptuje `/` w `include_str!`. Wniosków nie zmienia.
- N4 — stan tipa: RAPORT.md opisuje `7decf476a`. Tip wip przesunął się na `663198b96`, potem `7eacb070f` (między `7decf476a` a `663198b96`: 15 plików `dyspozycje/`, 4 w `src-tauri/src`, 1 w `rust-port/renderer`). Zgodnie z dispatchem nie jest to wada; przed dispatchem tauri-windows (rek. 2) warto wskazać aktualny tip.
- N5 — untracked w katalogu runs/ tematu: `13-final-control-r1.md`, `15-evaluator-r2.md`, `17-final-control-r2.md`, `19-evaluator-r3.md`, `23-evaluator-r4.md`. Nie są w commicie `b20d308cf`. Mieszczą się w allowlistcie (`runs/`); decyzja o commicie należy do orkiestratora.

## 5. Zarzuty — werdykty

- Zarzut 1 (RAPORT.md:93, K3): **NAPRAW** (obecne, zweryfikowane).
- Zarzut 2 (RAPORT.md K3 l.93, 97–98; K5 l.176–178, rek. 3): **NAPRAW** (obecne, zweryfikowane).

## 6. Werdykt

**PASS-WITH-NOTES**, `defenseNeeded=false`. Zarzuty 1–2 są naprawione w RAPORT.md. Kryteria K1–K5 zmierzone na b20d308 (K4 także cargo na msvc, z gpu3d FAIL potwierdzonym). Liczby zgodne z logami i API. Uwagi N1–N5 są nieblokujące (sformułowania i kompletność listy), nie zmieniają wniosków i nie wymagają Obrony w rundzie 4/5. N1 i N2 zalecane do poprawienia przy integracji.

## 7. Sprzątanie i artefakty

- Worktree FC (`fc--WINDOWS-ODCZYT-20261223-r4`) usunięty (`git worktree remove --force`, `prune`).
- `wt-ci-windows-odczyt/.target` (1.1 GB) usunięty po bramkach.
- Logi i skrypt pomiarowy (poza repo): `/tmp/claude-0/s/978716030049/scratchpad/fc-k1-b20d308/` (`measure.py`, `log-<job>.txt`, `cargo-check-win-b20d308.log`, `cargo-check-win-gpu3d-b20d308.log`).
- Nic nie commitowano i nie pushowano. Nie zmieniono kodu, workflow ani `gra/`.
