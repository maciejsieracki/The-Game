# 17 — Final Control r2 — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223
GOAL: znany aktualny stan ścieżek Windows (rust-engine i instalator Tauri) dla bieżącego wip, z przyczyną każdej czerwonej i listą tego, czego CI na Windows nie sprawdza (zgodnie z 00-dispatch.md).
ZMIANY/COMMIT: brak zmian kodu i workflow, FC nie commitował i nie pushował. Stan badany: 03686664d94ac52db794d34adeb5f987d7367bd5 (gałąź claude-wip/d5-ci-windows-odczyt). Jedyny zapisany plik: ten raport (untracked w worktree Operatora). Worktree FC (detached 03686664d) usunięty razem z katalogiem `.target` (779 MB). Logi i skrypty pomocnicze FC: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-logs/ oraz /tmp/claude-0/s/978716030049/scratchpad/fc-r2-script/ (k2check.py, cmp.py).
TESTY: zob. tabela K1–K5 poniżej. Bramka `git diff --check` i zakres allowlisty: zakres zmian tematu = katalog runs/ tematu (3 pliki r2 w diffie dcd8d41cc→03686664d oraz RAPORT.md); brak zmian w gra/ i w kodzie.
BLOKADY: brak blokad FC. Uwagi procesowe: (a) w 00-dispatch.md nie ma dopisków rund (plik to RUNDA 1/5, kończy się sekcją GRANICE), więc zestaw kryteriów = K1–K5 z dispatchu; (b) zgodnie z poleceniem nie czytałem katalogu runs poza 00-dispatch.md i RAPORT.md.
RUNDY: 2/5
NASTĘPNY KROK: Obrona r2 — poprawka pozycji 1 i 2 z sekcji ustaleń (redakcja, po jednej linii każda). Pozycje 3–5 zalecane, bez blokady integracji. Pozycja 6 to informacja o stanie CI po czasie odczytu.
DEPLOY/PUSH: NIE WYKONANO

---

## Werdykty na zarzuty (numer = numer zarzutu)

1. **NAPRAW** — poprawka uzasadniona i wykonana poprawnie. RAPORT.md:52 podaje „42 min 41 s – 61 min 26 s”. Cztery wartości potwierdzone przez `gh api .../actions/runs/<id>/jobs`: 158491127638 (10:07:42→10:50:23 = 42:41), 158451284038 (09:06:14→10:07:40 = 61:26), 158403135171 (07:47:11→08:33:39 = 46:28), 158155870167 (00:06:43→00:50:16 = 43:33). Wartości 75 min nie ma w żadnym jobie z listy pięciu przebiegów ani w jobach Linux tej listy.
2. **NAPRAW** — „34–60 min” nie występuje w RAPORT.md (`grep -n "34–60\|34-60"`: brak trafień). RAPORT.md:177 podaje czas całego joba z K1 i zaznacza, że czasu kroku nie zmierzono. Zob. ustalenie 5 (kroki da się zmierzyć z logów).
3. **NAPRAW** — view-model dopisany poprawnie. Potwierdzone: `rust-port/engine/Cargo.toml:11` (`civ-view-model = { path = "../view-model" }`); `git diff --name-only f4e4568f0 4a0c6d4dc -- rust-port/view-model` = 0 plików; zależności view-model to wyłącznie `serde`; `rust-engine.yml` ma w filtrze tylko `rust-port/engine/**`, `rust-port/i18n/**` i sam workflow; `git diff --name-only f4e4568f0 4a0c6d4dc -- rust-port` = pusto; `rust-port/engine/Cargo.toml` nie zależy od civ-i18n; `session.ftl` nie występuje w żadnym `include_str!` w `rust-port/engine`, `rust-port/view-model`, `rust-port/i18n` (i18n włącza tylko common.ftl i menu.ftl). Zmienione `locales/{en,pl}/session.ftl` nie są czytane przez engine.

---

## Tabela kryteriów końca (K1–K5, stan 03686664d)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1-a: 5 ostatnich zakończonych przebiegów na wip, SHA, wynik, czas | `gh api repos/maciejsieracki/The-Game/actions/workflows/362189042/runs?branch=rust-port-wip%2Fciv3-claude-20261220&per_page=12`, filtr `status=completed`. Zgodne z RAPORT K1: 51305519683 (`ead7da9fe`, cancelled, 10:07:34→10:50:34), 51293765484 (`374e39ca8`, cancelled, 09:06:10→10:07:41), 51279417140 (`5f44dc5ba`, failure, 07:47:08→08:40:22), 51204577778 (`f668ff23a`, failure, 00:06:25→00:50:17), 51201926534 (`00da6cc8b`, cancelled, 23:51:27→00:06:41) | spełnione (uwaga: stan po 11:11:17Z, zob. ustalenie 6) |
| K1-b: czasy jobów Windows | `gh api .../actions/runs/<id>/jobs`: 158491127638 cancelled 42:41; 158451284038 cancelled 61:26; 158403135171 failure 46:28; 158155870167 failure 43:33; 158146875918 cancelled **15:01** (RAPORT:37 podaje 14:59 — błąd arytmetyczny, zob. ustalenie 1) | spełnione z 1 poprawką |
| K1-c: wyniki testów i kroki z logów Windows i Linux | Logi `gh api .../actions/jobs/<id>/logs`, liczenie `k2check.py`. Windows: 158491127638 (`ead7da9fe`) 3817 ok / 0 FAILED / 1 ignored, `edge_tax_for_work_amount_bitexact ... ok`, przerwany w „All engine targets”; 158451284038 (`374e39ca8`) 4642 ok / 1 FAILED / 2 ign.; 158403135171 (`5f44dc5ba`) 4846 / 1 / 2, exit 1 w „All engine targets”; 158155870167 (`f668ff23a`) 4845 / 1 / 2, exit 1; 158146875918 11 ok. Linux: 158403135279 (`5f44dc5ba`) 4846 / 1 / 2, exit 101; 158491127950 (`ead7da9fe`) 4845 / 0 / 2 | spełnione |
| K1-d: czy ostatni przebieg obejmuje naprawę WORK-TAX-ZERO (S-fix `9f0fa1973`) | `gh api repos/.../compare/9f0fa1973...<SHA>` i `git merge-base --is-ancestor`: `ead7da9fe` ahead 194 / behind 0 (TAK); `f4e4568f0` ahead 241 / behind 0 (TAK); `374e39ca8` diverged (nie); `5f44dc5ba` diverged (nie); `f668ff23a` behind 87; `00da6cc8b` behind 98. Ostatni przebieg z S-fix to 51305519683, anulowany bez wyniku końcowego Windows | spełnione |
| K1-e: wynik panic w czerwonym teście | `grep` w logu 158403135171: `w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0` | spełnione |
| K2: różnice Linux/Windows w ostatnim wspólnym przebiegu | `python3 -I cmp.py` na logach 158403135171 (W) i 158403135279 (L): W 4846 ok / 1 FAILED / 2 ign., 4674 unikalne pary; L identycznie; pary tylko-W: 0; pary tylko-L: 0; FAILED na obu: `edge_tax_for_work_amount_bitexact`. Druga para (`f668ff23a`, 158155870167 / 158155870633): 4845/1/2, 4673 par, różnice 0 | spełnione |
| K3-a: ostatni przebieg tauri-windows.yml na wip | `gh api repos/.../actions/workflows/tauri-windows.yml/runs?branch=rust-port-wip%2Fciv3-claude-20261220`: jedyny przebieg 50624195667, head `659faae09`, workflow_dispatch, success, 2026-12-20 12:19:05→12:42:52Z | spełnione |
| K3-b: zmiany src-tauri od ostatniego przebiegu, podział wg katalogów | `git diff --name-only 659faae09 4a0c6d4dc -- src-tauri`: 351 plików; frontend-v2/src 198, frontend-v2/tools 128, src/gpu3d 12, frontend-v2/public 2, pojedyncze 11 (suma zgodna) | spełnione |
| K3-c: pliki wpływające na build Windows i wyzwalacze | `git diff --numstat 659faae09 4a0c6d4dc`: Cargo.toml +19/−0; Cargo.lock +770/−19; frontend-v2/package.json +14/−3; capabilities/map3d.json +7/−0; tauri.conf.json bez zmian. Blob tauri-windows.yml `b2f7af8e7` identyczny na `659faae09` i na S-tip. `on:` = workflow_dispatch oraz push tylko na `autobot/real24-staging` (paths src-tauri/** i workflow). `timeout-minutes: 30` (linia 23), build bez `--features` (linia 62) | spełnione; H1–H2 poprawnie oznaczone jako hipotezy |
| K4-a: statyczna kontrola cfg, ścieżek, zasobów w src-tauri | `git grep -n -E "target_os\|cfg\((unix\|windows)\|cfg_attr\|std::os::\|libc::\|nix::" 4a0c6d4dc -- src-tauri/src src-tauri/Cargo.toml`: gpu3d/mod.rs:203, 208, 531; main.rs:1 (cfg_attr windows_subsystem); brak cfg(unix/windows), brak std::os, brak libc/nix; `grep -c "^\[target" Cargo.toml` = 0; literał `"/tmp/x"` w gpu3d/mod.rs:751–752 (za feature gpu3d); icons/icon.png i icons/icon.ico w repo | spełnione |
| K4-b: cargo check x86_64-pc-windows-msvc, domyślne features, czysty target | Stan 03686664d ma src-tauri identyczny z e6bc726a2 (`git diff --quiet`). `CARGO_BUILD_JOBS=2 CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0 cargo check --locked --target x86_64-pc-windows-msvc` z prywatnym CARGO_TARGET_DIR (placeholder frontend-v2/dist/index.html). EXIT 0; Finished dev w 5m 31s (real 5m32s, user 4m18s, sys 26s); 195 Compiling, 90 Checking, **0 errors**, 2 warnings (`GNU compiler is not supported for this target`). Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-logs/check-win-default-03686664.log | spełnione (PASS odtworzony; zob. ustalenie 3) |
| K4-c: wynik cargo check z gpu3d (S-gpu 03d5c365d) | Log Operatora check-win-gpu3d.log: `could not compile wgpu-hal (lib) due to 10 previous errors`; 1× E0308, 6× E0277 `&ID3D12Heap: Param`, 3× E0277 `ResourceCategory: From<&D3D12_RESOURCE_DESC>`; 7 unikalnych lokalizacji suballocation.rs 83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17. Zgodne z RAPORT:152 | spełnione (wynik zweryfikowany z logu, nie powtórzony przez FC; zob. sekcję „Niemierzalne”) |
| K5: wniosek i rekomendacja, bez uruchamiania CI | FC nie uruchomił ani nie zrerunował żadnego joba ani workflow (tylko GET przez gh api). Operator nie uruchomił rerunów (ślady w odczycie: brak nowych przebiegów wywołanych przez tę rundę). Rekomendacje 1–4 oznaczone jako decyzje orkiestratora; rekomendacja 4 poprawnie DECISION_REQUIRED | spełnione co do zakresu; treść rekomendacji 1 i 3 wymaga aktualizacji (ustalenia 4 i 6) |

### Niemierzalne lub niepowtórzone przez FC (z powodem)

- **K4-c (gpu3d)**: nie powtórzono kompilacji `--features gpu3d`, bo dotyczy stanu S-gpu 03d5c365d, a nie stanu kryterium 03686664d. Zweryfikowano log Operatora (liczba błędów i lokalizacje).
- **K4 dla S-tip 4a0c6d4dc**: raport podaje „NIE WYKONANO”. FC także nie wykonał, bo stan kryterium to 03686664d (src-tauri identyczny z e6bc726a2, nie z S-tip).
- **K5 (rekomendacje jako całość)**: to decyzje orkiestratora, nie są mierzalne. Mierzalne części oceniono w tabeli.

---

## Ustalenia

1. **[wymagane, redakcja] RAPORT.md:37** — wiersz 51201926534, Windows 158146875918: „23:51:30 → 00:06:31 (14 min 59 s)”. Poprawka: **15 min 1 s** (23:51:30 → 00:06:31 = 15:01).
2. **[wymagane, redakcja] RAPORT.md:39** — zdanie „Ten test wystąpił tylko tutaj” jest w obecnym brzmieniu nieprawdziwe dosłownie. Test `tauri_shell_wires_the_same_command_and_event_contract` występuje we wszystkich zmierzonych logach (158403135171, 158491127638, 158155870633, 158451284038 i inne), zawsze jako `... ok`. Jako FAILED wystąpił tylko w 51102995567 (job 157802887367: `... FAILED`, panic `tests\bridge_contract.rs:1522:5`). Poprawka: „Jako FAILED wystąpił tylko w 51102995567 (job 157802887367); w pozostałych zmierzonych przebiegach przechodzi (ok).”
3. **[zalecane] RAPORT.md:141 (S-cargo-default)** — wiersz pochodzi z FC r1 i nie zachował logu. Powtórzenie FC r2 na 03686664d daje EXIT 0, 195 Compiling, **90** Checking (nie 91), 0 errors, 2 warnings, real 5m32s / user 4m18s. Zalecane: dopisać wynik powtórzenia jako dowód i oznaczyć liczbę 91 jako niezweryfikowaną (różnica w liczeniu jednej linii, bez wpływu na werdykt).
4. **[zalecane] RAPORT.md:173 (K5 pkt 3)** — koszt „2m21s” pochodzi z jednego pomiaru S-gpu w r1. Powtórzony czysty target na 03686664d z tymi samymi parametrami CPU zajął 5m32s (przy równoległym obciążeniu innych tematów). Zalecane: podać zakres „2m21s–5m32s, zależnie od obciążenia”.
5. **[zalecane] RAPORT.md:177 (K5 pkt 5) i RAPORT.md:52** — czas kroku testów da się zmierzyć z logów, a raport pisze „nie zmierzono”. Pomiar FC: krok „All engine targets” (`cargo test --locked --all-targets --no-fail-fast`) na Windows: 158155870167 00:11:30→00:45:49 = **34 min 19 s** (exit 1); 158403135171 07:52:05→08:28:52 = **36 min 47 s** (exit 1); 158491127638 10:13:50 → anulowany 10:50:19 (≥ 36 min 29 s, bez końca). Zalecane: podać te wartości zamiast „nie zmierzono”. Nie jest to wymagane przed integracją, bo zarzut 2 został rozwiązany zakresem czasów jobów.
6. **[informacja, po czasie odczytu 11:11:17Z]** Stan CI zmienił się po odczycie Operatora. 51313722316 (`f4e4568f0`) jest już zakończony jako cancelled: Windows 158519376291 cancelled 11:23:20Z, Linux 158519376328 cancelled 11:23:31Z (anulowanie przez nowszy push). Pojawił się przebieg 51320021151 (`88949756d`), w toku od 11:23:16Z. Rekomendacja K5 pkt 1 („odczytać wynik 51313722316”) nie ma już wyniku do odczytu. Na liście pięciu ostatnich zakończonych przebiegów S-fix nadal nie ma wyniku końcowego na Windows. Nie jest to wada raportu (dispatch: późniejsze przesunięcie tipu nie jest wadą), ale orkiestrator powinien wskazać bieżący przebieg, a nie 51313722316.

---

## Metoda

- Odczyt GitHub wyłącznie przez `gh api` (GET). FC nie uruchamiał rerunów, workflow ani CI.
- Logi jobów pobrane do scratchpadu i liczone skryptem `k2check.py` (uruchomiony `python3 -I`); porównanie par nazwa+status skryptem `cmp.py`.
- Cargo: prywatny CARGO_TARGET_DIR w worktree FC, usunięty wraz z worktree po bramce.
- Tylko 00-dispatch.md i RAPORT.md z katalogu runs/ tematu zostały odczytane (zgodnie z poleceniem).

## Werdykt

**PASS-WITH-NOTES.** Trzy zarzuty zostały rozstrzygnięte poprawnie (NAPRAW × 3). Raport jest zgodny z pomiarami w kryteriach K1–K5, z dwoma pomyłkami redakcyjnymi (ustalenia 1–2) do poprawy przed integracją. Pozostałe pozycje to zalecenia i informacja o stanie CI po czasie odczytu. Nie wykonano deployu ani pusha.
