# 10-operator-r1 — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223
GOAL: Znany jest aktualny stan obu ścieżek Windows (rust-engine i instalator Tauri) dla bieżącego wip, z przyczyną każdej czerwonej i z listą tego, czego CI na Windows w ogóle nie sprawdza.

## Pomiar PRZED i PO

- Tip wip `origin/rust-port-wip/civ3-claude-20261220` w chwili odczytu PRZED (2026-12-23 10:32:10Z): `03d5c365d` (ZADANIA-DZIALOW: D5 3 po FC r3). Analiza K1–K5 pinowana do tego SHA.
- Odczyt PO (10:40Z): tip przesunął się na `be1bb4e2b`. `git log --oneline 03d5c365d..be1bb4e2b` = 10 commitów (w tym merge'e i commity cudzego tematu R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223). `git diff --stat 03d5c365d be1bb4e2b`: 9 plików, 899 wstawień, 5 usunięć. Z tego `src-tauri/src/gpu3d/runtime.rs` (465+/2−) i `src-tauri/src/gpu3d/scene.rs` (83+/2−) są pod bramką feature `gpu3d`; reszta to pliki `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-…/` oraz `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`. Zmiana nie wpływa na domyślny build Windows (gpu3d wyłączone), ale K1–K5 nie są przeliczone na nowy tip.
- Stan CI jest odczytem na chwilę. Przebieg 51305519683 (ead7da9fe, pierwszy z naprawą WORK-TAX-ZERO) był `in_progress` w obu odczytach (10:32Z i 10:40Z).
- Czas CPU (user) nie był mierzony w odczycie Operatora: `cargo check` nie był opakowany w `time`. Podaję czas zegarowy. Obrona r1 mierzyła czysty check z `time` (user 3m20.9s, real 2m21.1s).

## K1 — rust-engine, job Windows: 5 ostatnich zakończonych przebiegów na wip

Źródło: `gh api` (REST, odczyt). Workflow `rust-engine.yml`, job `windows` = "Native Windows parity, tests, clippy and benchmarks" (runs-on windows-latest). Krok padający we wszystkich czerwonych: "All engine targets" (`cargo test --locked --all-targets --no-fail-fast`).

| # | Run | Head | Wynik Windows (job) | Czas joba | Krok "All engine targets" | Padające testy (z logu) | Zawiera WORK-TAX-ZERO (9f0fa1973)? |
|---|---|---|---|---|---|---|---|
| 1 | 51293765484 | 374e39ca8 | cancelled (158451284038), anulowany przez nowszy push 10:07:34Z | 61m26s | 09:13:23→10:07:35, cancelled | Brak wyniku końcowego; częściowy log (4628 testów) pokazuje panikę `edge_tax_for_work_amount_bitexact` (p6_repin_d_work_tax_edge.rs:40:9) | NIE (compare: diverged, behind 2) |
| 2 | 51279417140 | 5f44dc5ba | failure (158403135171) | 46m28s | 36m47s, failure | `edge_tax_for_work_amount_bitexact` (tests\p6_repin_d_work_tax_edge.rs:40:9); 2 passed / 1 failed w binarce | NIE (diverged, behind 2) |
| 3 | 51204577778 | f668ff23a | failure (158155870167) | 43m33s | 34m19s, failure | `edge_tax_for_work_amount_bitexact` (ten sam panic) | NIE (behind 87) |
| 4 | 51201926534 | 00da6cc8b | cancelled (158146875918), anulowany przez push 51204577778 | 14m59s | 7m46s, cancelled | brak wyniku końcowego (anulowany przed testami zakończonymi) | NIE (behind 98) |
| 5 | 51102995567 | d25b58ca1 | failure (157802887367) | 75m05s | 16:06:34→17:07:00 = 60m26s, failure | 2 testy: `tauri_shell_wires_the_same_command_and_event_contract` (tests\bridge_contract.rs:1522:5) oraz `edge_tax_for_work_amount_bitexact` | NIE (behind 203) |

Wnioski K1:
- Żaden z 5 ostatnich zakończonych przebiegów nie obejmuje naprawy WORK-TAX-ZERO. Naprawa to commit `9f0fa1973` (zmiana `rust-port/engine/src/domain/work_tax.rs`: `js_max0` zamiast `max(0.0)`, plus test `-0.0`). Sprawdzone compare API: tylko `ead7da9fe` (przebieg 51305519683) ma ten commit jako przodka (status `ahead`, behind 0).
- Przebieg 51305519683 (ead7da9fe, start 10:07:34Z): Windows `All engine targets` `in_progress` od 10:13:50Z, Linux (158491127950) `in_progress` od 10:07:46Z. Wynik nieznany w chwili raportu. Jeśli Windows będzie zielony, edge-test przechodzi na Windows po naprawie; jeśli nie, to nowa czerwona, której nie wolno przypisywać do poprzednich przebiegów.
- Wszystkie czerwone przebiegi przed naprawą mają ten sam defekt: `edge_tax_for_work_amount_bitexact` (plik `rust-port/engine/tests/p6_repin_d_work_tax_edge.rs:40`). Test istnieje już w `33de3426a`. Padał też na Linuksie (job "Public parity" 158155870633, 158403135279), czyli nie jest to defekt specyficzny dla Windows.
- Drugi czerwony test (`tauri_shell_wires...`, bridge_contract.rs:1522) wystąpił tylko w d25b58ca1 i nie występuje w 5f44dc5ba ani f668ff23a. Dla pozostałych przebiegów jest zielony.
- Czas joba Windows: 43–75 min; krok testów 34–60 min. Limit joba to 90 min. W d25b58ca1 job trwał 75m05s, czyli blisko limitu.

## K2 — różnice Linux/Windows w ostatnim wspólnym przebiegu

Ostatni przebieg, w którym oba joby (Linux i Windows) zakończyły krok testów na tym samym SHA: 51279417140 (5f44dc5ba).
- Linux (158403135279, "Public parity"): 4846 linii `test … ... ok`, 1 `... FAILED`, 2 `... ignored` (jedna z komentarzem „ignored, pomiar, nie asercja”); 604 linie `test result:` sumują się do 4846 passed, 1 failed, 2 ignored.
- Windows (158403135171, „rust-engine” job windows): dokładnie te same liczby: 4846 ok, 1 FAILED, 2 ignored; 604 linie `test result:`, suma 4846 / 1 / 2.
- Porównanie po parze (nazwa testu, status): 4673 unikalne pary na każdym systemie; różnica w obie strony: 0 (nazwy tylko na Linuksie: 0; tylko na Windows: 0; różnice statusu: 0). Jedyny FAILED na obu systemach: `edge_tax_for_work_amount_bitexact`.

Metoda liczenia (odtwarzalna z logu): z każdej linii usunięty prefiks czasu `YYYY-MM-DDTHH:MM:SS.nnnnnnnZ `; liczone linie `^test .* \.\.\. (ok|FAILED|ignored)` (wystąpienia wyników) oraz linie `^test result:` (sumy passed/failed/ignored); unikalne pary = `sort -u` po nazwie i statusie. 4849 wystąpień wyników (4846+1+2) daje 4673 unikalne pary, bo ta sama nazwa testu występuje w kilku binarkach (lib, integracyjne); każda nazwa ma jeden status (liczba par = liczba nazw).

Pozostałe pary, ponownie policzone tą samą metodą w Obronie r1 (zbiory par identyczne, różnica 0 linii w obie strony):
- f668ff23a: Linux 158155870633 i Windows 158155870167 — każdy 4845 ok, 1 FAILED, 2 ignored; sumy `test result:` 4845 / 1 / 2; 4673 unikalne pary.
- d25b58ca1: Linux 157802886633 i Windows 157802887367 — każdy 4843 ok, 2 FAILED, 2 ignored; sumy 4843 / 2 / 2; 4672 unikalne pary.
W każdej parze zero testów przechodzących tylko na jednym systemie i zero różnic statusu.

Uwaga metodologiczna: w logach Linuksa linie `Running tests/...` nie zawsze poprzedzają wyniki swojej binarki, więc atrybucja binarki w parserze jest niewiarygodna (ten sam test wypadał pod różnymi nazwami plików). Porównanie opiera się więc na nazwach testów, bez atrybucji binarki. Logi: `/tmp/claude-0/s/978716030049/scratchpad/d5-odczyt-logs/` (`job-<id>.log`, z końcami linii CRLF na Windows).

## K3 — tauri-windows.yml: ostatni przebieg i zmiany od niego

- Ostatni przebieg `tauri-windows.yml`: 50624195667, SHA 659faae09, `workflow_dispatch`, branch wip, **success**, 2026-12-20 12:19:05Z. Dwa pozostałe przebiegi (dca614185, 78d494c7a) są z 2026-09 na `autobot/real24-staging`.
- Wyzwalacze workflow: `workflow_dispatch` oraz `push` tylko na `autobot/real24-staging` przy zmianie `src-tauri/**`. Push na wip go NIE uruchamia. Plik `tauri-windows.yml` nie zmienił się od 659faae09.
- Zmiany `src-tauri` między 659faae09 a 03d5c365d: 347 plików (`git diff --name-only 659faae09 03d5c365d -- src-tauri`). UWAGA: to porównanie dwóch drzew, nie zakres commitów. `git merge-base 659faae09 03d5c365d` jest pusty, a 659faae09 nie jest przodkiem ani 03d5c365d, ani be1bb4e2b (bazowy SHA leży poza historią tipu, prawdopodobnie po przebazowaniu); listy commitów między nimi nie da się z tego odtworzyć. Rozkład: `frontend-v2/src` 196, `frontend-v2/tools` 126, `src/gpu3d` 12, `frontend-v2/public` 2, pojedyncze: `src/lib.rs`, `src/settings.rs`, `src/render_payload.rs`, `src/render_payload_fog_tests.rs`, `frontend-v2/package.json`, `frontend-v2/package-lock.json`, `frontend-v2/README.md`, `frontend-v2/.gitignore`, `capabilities/map3d.json`, `Cargo.toml`, `Cargo.lock`.
- Ryzyka dla buildu Windows (wg statusu hipotez):
  - `Cargo.toml`: nowe zależności ścieżkowe `civ-view-model`, `civ-i18n`, `log` (kompilują się w domyślnym buildzie; K4 to potwierdza). Feature `gpu3d` (domyślnie wyłączony) z opcjonalnymi `civ-renderer`, `pollster`. `[profile.dev.package.civ-engine] opt-level = 2` działa tylko w dev, nie w `cargo tauri build`.
  - `Cargo.lock`: +770/−19 (`git diff --numstat 659faae09 03d5c365d -- src-tauri/Cargo.lock`). Pakiety opcjonalne (wgpu, wgpu-hal 30.0.2, gpu-allocator 0.28.0, windows 0.61.3 i 0.62.2) są w locku, ale domyślny build ich nie kompiluje. Lock jest spójny z `Cargo.toml` (`cargo check --locked` przeszedł).
  - `frontend-v2`: zmieniony `package.json` i `package-lock.json`. `npm ci --ignore-scripts` przeszedł (53 pakiety, lock spójny). `npm run build` (vite, to samo co `beforeBuildCommand` w tauri.conf.json) przeszedł na Linuksie w 1.60 s. Hipoteza: na Windows nie ma różnicy.
  - `capabilities/map3d.json` odnosi się do okna `map3d`, które istnieje tylko z feature `gpu3d`. Hipoteza: nieszkodliwe w domyślnym buildzie; nie zweryfikowane bundlem.
  - `tauri.conf.json` nie zmienił się. Zasoby bundla (`icons/icon.png`, `icons/icon.ico`) istnieją w repo.
- Nie wykonano: bundla MSI/NSIS, uruchomienia `cargo tauri build`, uruchomienia natywnej aplikacji (zakaz w dispatchu).

## K4 — statyczna kontrola ryzyk Windows w src-tauri + cargo check

Kontrola statyczna na drzewie 03d5c365d (`git grep` na obiekcie, bez checkoutu):
- `cfg(target_os)` / `cfg(unix)`: 3 wystąpienia, wszystkie w `src-tauri/src/gpu3d/mod.rs` (`git grep` na 03d5c365d): linia 203, atrybut `#[cfg(target_os = "linux")]` w `make_instance`; linia 208, atrybut `#[cfg(not(target_os = "linux"))]` w tej samej funkcji; linia 531, makro `cfg!(target_os = "linux")` przekazywane jako wartość bool do `surface::deferred` (nie jest atrybutem). `cfg(unix)` nie występuje. Moduł gpu3d jest za `#[cfg(feature = "gpu3d")]` w `lib.rs:10`, więc domyślny build tych linii nie kompiluje.
- Brak `std::os::unix`, `libc`, `nix`, wywołań `sh`/`bash` i zależności `[target.*]` w `Cargo.toml`.
- Ścieżki unixowe: `gpu3d/mod.rs:751–752` (`/tmp/x` w teście gpu3d, tylko z feature). `render_payload.rs:584` składa ścieżkę `frontend-v2/src/rendering/fixtures` (test; fixtures istnieją w repo). Te elementy nie są w domyślnym buildzie.
- Ścieżki path-deps (`rust-port/client`, `engine`, `view-model`, `i18n`, `renderer`) istnieją w tipie.

cargo check (host Linux, target `x86_64-pc-windows-msvc`, `--locked`, `CARGO_INCREMENTAL=0`, `CARGO_BUILD_JOBS=2`), na kopii `git archive` tipu 03d5c365d (z `locales/`, `rust-port/`, `src-tauri/`) i placeholderem `frontend-v2/dist/index.html` (wymagany przez `generate_context!`):
- Domyślne features: **PASS**, EXIT 0, `Finished dev profile`. Dwa ostrzeżenia `civ-desktop@0.1.0: GNU compiler is not supported for this target` pochodzą z cc-rs przy kompilacji krzyżowej z Linuksa (brak `cl.exe`). Na windows-2022 w CI kompilator to MSVC, więc to artefakt hosta. Check, nie link, bez bundla.
- Pochodzenie wyniku PASS (uwaga Evaluatora 8): `check-win.log` (`Finished dev profile in 3.03s`, tylko 3 `Checking`) był wynikiem ciepłego cache w prywatnym `CARGO_TARGET_DIR` tej rundy, zostawionego przez wcześniejsze przebiegi cargo; katalog `.target` usunięto po bramkach, więc z logu tego nie da się odtworzyć. Dlatego bramkę powtórzono na czystym targecie (Obrona r1): `git archive 03d5c365d locales rust-port src-tauri` do nowego katalogu w scratchpadzie, placeholder `frontend-v2/dist/index.html`, pusty `CARGO_TARGET_DIR` (`.target` w worktree tematu), `CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0 CARGO_BUILD_JOBS=2 cargo check --locked --target x86_64-pc-windows-msvc` w `src-tauri`: **PASS**, `Finished dev profile [unoptimized] target(s) in 2m 21s`, 194 linie `Compiling`, 92 `Checking`, 0 błędów; czas `real 2m21.137s`, `user 3m20.937s`, `sys 0m23.497s` (4 rdzenie współdzielone z innymi tematami). Log: `/tmp/claude-0/s/978716030049/scratchpad/obrona-check-default-cleantarget.log`.
- Pierwsza próba (EXIT 101) była błędem mojej archiwizacji (brak `locales/`), nie kodu. Poprawiona i powtórzona.
- `--features gpu3d` (na drzewie 03d5c365d, to jest wynik dotyczący tego SHA): **FAIL**, EXIT 101, log `could not compile wgpu-hal (lib) due to 10 previous errors`; błędy w `wgpu-hal-30.0.2/src/dx12/suballocation.rs`, 7 miejsc głównych (`-->`): 83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17 (linia 305 w logu nie występuje). Typy: `gpu_allocator::d3d12::ID3D12DeviceVersion::Device` oczekuje `ID3D12Device` z crate `windows` 0.61.x, a wgpu-hal używa typów z `windows` 0.62.2 (`Direct3D12::ID3D12Device`, `ID3D12Heap`). Hipoteza (zgodna z lockiem, nie zweryfikowana zmianą locka, bo zmiany nie są w zakresie): rozjazd wersji crate `windows` w `Cargo.lock` (gpu-allocator 0.28.0 → windows 0.61.3; wgpu-hal → windows 0.62.2). Błąd jest w backendzie dx12, więc występuje tylko dla targetu Windows.
- Konsekwencja: feature `gpu3d` nie kompiluje się na Windows przy obecnym locku. Żaden job CI tego nie sprawdza: `rust-renderer.yml` działa wyłącznie na `ubuntu-latest` (w tym `--features gpu`), a `src-tauri` nie ma żadnego joba cargo na wip.
- Nie wykonano: `x86_64-pc-windows-gnu`, `--features gpu3d` na Linuksie, bundla.
- Narzędzie: `rustup target add x86_64-pc-windows-msvc` zainstalowało std w kontenerze (zmiana środowiska, nie repo).

Pliki: `check-win.log` (PASS), `check-win-gpu3d.log` (FAIL), `npm-ci.log`, `vite-build.log` w `/tmp/claude-0/s/978716030049/scratchpad/d5-odczyt-logs/`.

## K5 — wnioski i rekomendacja (bez wykonywania)

Stan pokrycia Windows na wip (co CI sprawdza, a czego nie):
- Sprawdzane: `rust-engine` job Windows (engine: parity, testy, clippy, benchmarki, fmt partiami). Wyzwalany pushem na wip, ale tylko przy zmianach `rust-port/engine/**`, `rust-port/i18n/**` i samego workflow.
- NIE sprawdzane na wip: `src-tauri` (cargo check/test/clippy na Windows); bundle MSI/NSIS; `npm run build` jako część builda Windows; feature `gpu3d` na Windows (błąd z K4); `rust-renderer` (tylko Linux, także feature `gpu`); `frontend-v2` (tylko ubuntu-latest).
- Jedyny dowód bundla Windows to przebieg 50624195667 z 2026-12-20 na 659faae09, czyli sprzed 347 zmienionych plików w src-tauri.

Rekomendacje (decyzje orkiestratora, nie wykonano):
1. Po zakończeniu przebiegu 51305519683 odczytać ponownie wynik Windows i Linux. Jeśli Windows przejdzie `All engine targets`, zamknąć dowód naprawy WORK-TAX-ZERO na Windows. Jeśli nie, zgłosić nowy defekt z logiem.
2. Dla dowodu bundla dla obecnego tipu: jednorazowy `workflow_dispatch` `tauri-windows.yml` na tipie wip (wg dispatchu ok. 24 min). Uruchomienie to decyzja orkiestratora.
3. Lekka stała kontrola: job `cargo check --locked` na `windows-latest` dla `src-tauri` (domyślne features) na wip. Ten krok przeszedł lokalnie: 2m21s zegarowo na czystym targecie (user 3m21s, Obrona r1), a w kilka sekund tylko przy ciepłym cache. Wymaga zmiany workflow → decyzja orkiestratora.
4. Feature `gpu3d` na Windows: wymaga zmiany zależności (ujednolicenie wersji crate `windows` w locku). To zmiana zależności i decyzja produktowa → DECISION_REQUIRED, jeśli gpu3d na Windows ma wejść. Do czasu decyzji gpu3d traktować jako nieobsługiwane na Windows.
5. Budżet czasu job Windows w `rust-engine`: 34–60 min na krok testów, limit joba 90 min. Warto monitorować przy kolejnych dodatkach testów.

Brak blokad, które wymagają decyzji właściciela w zakresie tego odczytu. Punkt 4 wymaga decyzji produktowej, jeśli temat ma pójść dalej.

## Ograniczenia danych

- `gh auth status` zgłasza nieważny GH_TOKEN, ale `gh api` (REST, odczyt) działa. Dane pobrane przez `gh api`.
- Odczyt CI jest migawką. Przebieg 51305519683 był w toku w chwili raportu.
- Nie uruchomiono cargo test, CI ani rerunów. Nie uruchomiono natywnej aplikacji Tauri.

## Zakres zmian

- ZMIANY/COMMIT: tylko ten plik raportu w `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/` (allowlista). Brak zmian w kodzie, workflow, `gra/` ani w innych plikach repo.
- Worktree tematu: czysty przed zapisem raportu, usunięty katalog `.target` po bramkach. Kopia archiwum z node_modules w scratchpadzie usunięta; logi zachowane.

## TESTY

- K1: odczyt 5 przebiegów (SHA, wynik, czas, krok, padające testy) + compare API dla każdego SHA względem 9f0fa1973. Zgodne z logami.
- K2: liczenie wyników z logów wg metody w K2 (na parę: 4849 wystąpień wyników = 4846 ok + 1 FAILED + 2 ignored; 4673 unikalne pary nazwa+status dla pary 5f44dc5ba), porównanie zbiorów par po nazwie. Zero różnic (Obrona r1 ponownie policzyła też f668ff23a i d25b58ca1).
- K3: `git diff --stat` i `--numstat` (Cargo.lock 770/19; gpu3d na tipie 548 wstawień / 4 usunięcia), `git merge-base` (pusty dla 659faae09 i 03d5c365d); `npm ci --ignore-scripts` PASS; `npm run build` PASS.
- K4: statyczny grep PASS; `cargo check --locked --target x86_64-pc-windows-msvc` default PASS (dwukrotnie: warm cache 3.03 s, czysty target 2m21s, Obrona r1); z `--features gpu3d` FAIL (dx12 / wgpu-hal, 10 błędów, 7 miejsc, log z 03d5c365d).
- `git diff --check` dla zakresu allowlisty: PASS (przed commitem, tylko ten plik).

## BLOKADY

Brak blokad wewnątrz zakresu. Przebieg 51305519683 w toku. Feature gpu3d na Windows nie kompiluje się (K4), co wymaga decyzji przy punkcie K5.4.

Jawnie, dla GOAL: FAIL gpu3d na Windows dotyczy drzewa 03d5c365d, nie tipa. Na tipie `be1bb4e2b` zmiany w `src-tauri/src/gpu3d` (`runtime.rs` 465+/2−, `scene.rs` 83+/2−; razem 548 wstawień i 4 usunięcia) nie były kompilowane dla Windows w tym odczycie i nie są objęte żadnym jobem CI: na wip joby cargo to `rust-engine` (tylko przy zmianach `rust-port/engine/**`, `rust-port/i18n/**` i samego workflow) oraz `rust-renderer` (wyłącznie `ubuntu-latest`); `src-tauri` nie ma joba cargo na wip. Przy tym ponownym odczycie tipu (be1bb4e2b) K4 nie zostało przeliczone.

## RUNDY

1/5

## NASTĘPNY KROK

Evaluator r1 (ta sama runda, to samo ID) sprawdza K1–K5 i raport. Osobno: ponowny odczyt wyniku przebiegu 51305519683 po jego zakończeniu.

## DEPLOY/PUSH

NIE WYKONANO (brak pusha, merge, PR, zmian w `gra/`, rerunów CI).
