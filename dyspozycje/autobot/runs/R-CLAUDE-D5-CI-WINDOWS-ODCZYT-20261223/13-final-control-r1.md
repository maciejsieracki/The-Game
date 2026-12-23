# 13-final-control-r1 — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223
GOAL: znany aktualny stan obu ścieżek Windows (rust-engine i instalator Tauri) dla bieżącego wip, z przyczyną każdej czerwonej i listą tego, czego CI na Windows nie sprawdza.
ZMIANY/COMMIT: FC nie zmienił kodu, workflow ani gra/, nie pushował i nie uruchamiał CI. Oceniony stan: dcd8d41cc56699392b548fb43e9ab740cb599937 (gałąź claude-wip/d5-ci-windows-odczyt, baza e6bc726a29e19706160e451352cd9590c6360f30). Diff BAZA..dcd8: 3 pliki w runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/ (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md), git diff --check rc=0, zakres = allowlista. Zapis FC: ten plik, poza commitem. Stan zdalnego wip: odczyt CI około 10:50–10:56 UTC przy a512edfad (przodek tipa 4a0c6d4dc, zmierzonego około 11:09 UTC). Poza zakresem zmiany tipa.
TESTY: tabele w sekcji 4 (K1–K5), pomiary zarzutów w sekcji 2.
BLOKADY: (1) wytwór RAPORT.md nieobecny — K5 niemierzalne; (2) cargo check dla funkcji gpu3d niepowtórzony na dcd8 ani na tipie; (3) cargo check nie wykonany na bieżącym tipie wip (4a0c6d4dc).
RUNDY: 1/5
NASTĘPNY KROK: Operator dostarcza RAPORT.md i poprawki z sekcji 5 (to samo ID i gałąź) → Evaluator → Final Control runda 2.
DEPLOY/PUSH: NIE WYKONANO

## 1. Wytwór

RAPORT.md nie istnieje: nie ma go w commicie dcd8d41, w żadnym commicie historii (git log --all -- <ścieżka> pusty) ani w worktree operatora (tam jest tylko niezacommitowany 11-evaluator-r1.md). Dispatch wymaga ustaleń w RAPORT.md, więc bez wytworu nie ma tabeli K5 ani oceny całego raportu. To realna wada procesu: FAIL, wraca do Operatora.

FC nie czytał katalogu raportów poza 00-dispatch.md. Tekst 10-operator-r1.md i 12-obrona-r1.md oceniono wyłącznie przez zarzuty, odpowiedzi i pomiary na stanie repo.

## 2. Zarzuty: pomiar i orzeczenie

| # | Teza zarzutu | Pomiar FC | Czy odpowiedź obrony zgodna z pomiarem | Orzeczenie |
|---|---|---|---|---|
| 1 | „2 commity od 03d5c365d” w Pomiarze PRZED i PO | `git log --oneline 03d5c365d..be1bb4e2b` = 10 commitów (w tym merge 6033e4121 i 95e2cedd3, commity cudzego tematu R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223). `git diff --stat 03d5c365d be1bb4e2b`: 9 plików, 899 wstawień, 5 usunięć (runtime.rs 465+/2−, scene.rs 83+/2−). Zarzut trafny. | Tak | NAPRAW |
| 2 | K3 Cargo.lock „+789/−19” | `git diff --numstat 659faae09 03d5c365d -- src-tauri/Cargo.lock` = 770 19. Zarzut trafny. | Tak (+770/−19) | NAPRAW |
| 3 | K4 FAIL gpu3d: linie „83, 299, 305–306” | `check-win-gpu3d.log`: 7 miejsc w wgpu-hal-30.0.2/src/dx12/suballocation.rs: 83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17. 10 błędów (`could not compile wgpu-hal (lib) due to 10 previous errors`). Linia 305 nie występuje. Zarzut trafny. | Tak | NAPRAW |
| 4 | K2 liczby „4828 kluczy, ok 4825” i „4828/4826/4827 na parę” są sprzeczne | Logi 158403135171 (Windows) i 158403135279 (Linux), po usunięciu BOM, prefiksu czasu i CR: 4846 „ok”, 1 FAILED, 2 ignored (4849 linii, zgodnie z sumą „test result” 4846/1/2). Unikalne nazwy: 4674 (sort -u i awk). Różnica zbiorów nazw: 0. Różnica par nazwa+status: 0. Zarzut trafny (sprzeczność liczb). | Częściowo: zerowe różnice potwierdzone. Liczba „4673 unikalne pary” nie odtwarza się (FC: 4674) | NAPRAW (drobna korekta liczby) |
| 5 | K4 „cfg(target_os)/cfg(unix): tylko 2 miejsca” | `git grep -nE 'cfg\s*\(\|cfg!\s*\('` w 03d5c365d i dcd8: gpu3d/mod.rs:203 `#[cfg(target_os = "linux")]`, :208 `#[cfg(not(target_os = "linux"))]`, :531 `cfg!(target_os = "linux")` (makro, wartość bool). Brak cfg(unix) i cfg(windows) w src-tauri/src. Zarzut trafny. | Tak | NAPRAW |
| 6 | 659faae09 i 03d5c365d bez przodka; 347 to porównanie drzew | `git merge-base 659faae09 03d5c365d` pusty (rc=1). `--is-ancestor 659faae09` względem 03d5c365d, be1bb4e2b, dcd8d41 i wip-tipa: nie (rc=1 we wszystkich). `git diff --name-only 659faae09 03d5c365d -- src-tauri` = 347. Zarzut trafny. | Tak | NAPRAW |
| 7 | K3/K4 mierzone na 03d5c365d, tip be1bb4e2b; zmiany gpu3d na tipie bez joba CI | Pokrycie CI sprawdzone: rust-engine.yml (paths: rust-port/engine/**, rust-port/i18n/**, workflow; joby Linux i Windows na ubuntu/windows-latest), rust-renderer.yml (rust-port/renderer/**, ubuntu-latest), frontend-v2.yml (src-tauri/frontend-v2/**, ui-focus.json, ubuntu-latest), tauri-windows.yml (push tylko na autobot/real24-staging, plus workflow_dispatch). Brak joba cargo dla src-tauri na wip. be1bb4e2b..dcd8: src-tauri gpu3d = 548 wstawień i 4 usunięcia (`git diff --numstat 03d5c365d be1bb4e2b -- src-tauri/src/gpu3d`). „+552” to suma zmienionych linii (548+4). Zarzut trafny. | Tak co do pokrycia i doprecyzowania „+552”. Nie wskazano, do którego stanu odnoszą się wyniki cargo | NAPRAW (etykiety stanów, sekcja 4 K4) |
| 8 | Nit: check-win.log to ciepły cache (3.03 s, tylko trzy Checking) | `check-win.log`: „Finished dev profile in 3.03s”, trzy linie Checking (civ-client, civ-i18n, civ-desktop). Zarzut trafny. Log obrony `obrona-check-default-cleantarget.log`: 2m21s real, 194 Compiling, 92 Checking, 0 errors (zweryfikowane). Nie podano stanu (SHA), do którego odnosi się log. | Tak co do czystego targetu; brak wskazania stanu | NAPRAW (źródło i stan wpisać) |

Oddalonych zarzutów nie ma. Decyzji wymagającej człowieka w zarzutach nie ma.

## 3. Ustalenia FC poza zarzutami

A. K1, naprawa WORK-TAX-ZERO nie ma zakończonego wyniku na Windows. Poprawka 9f0fa1973 (znak zera jak w Math.max) jest tylko w przebiegu 51305519683 (ead7da9fe), którego oba joby zostały anulowane o 10:50 UTC przez nowszy przebieg 51313722316 (f4e4568f0). Windows przed anulowaniem: 3817 „ok”, 0 FAILED, edge_tax OK. Linux: 4845 „ok”, 0 FAILED. Wynik końcowy nie istnieje. Ostatni przebieg z zakończonymi obydwoma jobami (51279417140) poprawki nie zawiera.

B. K2, czerwień nie jest tylko Windowsowa. Job Linux „Public parity” pada na tym samym teście `edge_tax_for_work_amount_bitexact` w 5f44dc5ba (51279417140), 374e39ca8 (51293765484) i f668ff23a (51204577778). Przyczyna wspólna: znak zera w podatku pracy (komunikat `w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0`, plik tests/p6_repin_d_work_tax_edge.rs:40:9, pakiet civ-engine). Dispatch mówi o „rust-engine Windows czerwony”, co jest prawdziwe tylko częściowo.

C. K4, zakres stanu. Wynik `cargo check` (sekcja 4) dotyczy dcd8, czyli drzewa src-tauri z e6bc726a2. Bieżący tip wip (4a0c6d4dc) ma w src-tauri 351 plików zmienionych względem 659faae09, w tym lib.rs, settings.rs, render_payload*.rs i gpu3d. Na tipie cargo nie uruchomiono.

D. Funkcje gpu3d nie są kompilowane w CI. `[features] default = []` (dcd8 i tip). tauri-windows uruchamia `cargo tauri build --bundles msi,nsis --ci` bez `--features`. Błąd wgpu-hal dotyczy więc wyłącznie buildu z funkcją gpu3d, którego żaden job nie wykonuje.

E. Hipoteza przyczyny błędu gpu3d (niepotwierdzona). Lock dcd8 zawiera jednocześnie windows-core 0.61.2 i 0.62.2 oraz windows 0.61.3 i 0.62.2, a błędy dotyczą typów z windows-core/gpu-allocator (0.61) używanych przez wgpu-hal (0.62). Hipoteza: rozjazd wersji crate'ów windows. Do potwierdzenia przez `cargo tree -i windows-core` na osobnym odczycie.

F. 659faae09 nie leży w historii wip. Ostatni przebieg tauri-windows (50624195667) ma SHA 659faae09, którego nie ma wśród przodków żadnego z tipów wip, na którym FC mierzył (a512edfad, 4a0c6d4dc). Przyczyna nieznana; hipoteza: wip został przepisany po 2026-12-20. Porównanie „zmian od przebiegu” jest więc tylko porównaniem drzew.

G. Ślad procesu: 11-evaluator-r1.md jest niezacommitowany w worktree operatora, a w commicie dcd8 go nie ma.

H. Nit: ostrzeżenie „civ-desktop@0.1.0: GNU compiler is not supported for this target” pochodzi z crate cc-1.4.5 (host bez MSVC). To artefakt kontenera Linux, nie wada kodu. Na runnerze windows-2022 z MSVC nie powinno wystąpić.

## 4. Tabele K1–K5 (pomiar FC na dcd8 i na wip; godziny UTC)

### K1. rust-engine, job Windows: 5 ostatnich zakończonych przebiegów na wip

Źródło: `gh api repos/maciejsieracki/The-Game/actions/workflows/362189042/runs?branch=rust-port-wip%2Fciv3-claude-20261220`, joby przez `.../runs/<id>/jobs`, logi przez `.../actions/jobs/<id>/logs`. Zawarcie naprawy: `gh api repos/.../compare/9f0fa1973...<SHA>` (status ahead = zawiera).

| Run ID | SHA | start → koniec (UTC) | wynik | Windows (job 158…) | Linux (job 158…) | zawiera 9f0fa1973 |
|---|---|---|---|---|---|---|
| 51305519683 | ead7da9fe | 2026-12-23 10:07:34 → 10:50:34 | cancelled | 158491127638: anulowany 10:50:23 po 42 min 41 s; przed anulowaniem 3817 ok, 0 FAILED, edge_tax OK; brak wyniku końcowego | 158491127950: anulowany 10:50:33; 4845 ok, 0 FAILED, edge_tax OK | tak (ahead) |
| 51293765484 | 374e39ca8 | 09:06:10 → 10:07:41 | cancelled | 158451284038: anulowany 10:07:40; przed anulowaniem 4642 ok, 1 FAILED (edge_tax) | 158451283335: failure, krok „All engine targets” (exit 101); 4847 ok, 1 FAILED (edge_tax), 2 ignored | nie (diverged) |
| 51279417140 | 5f44dc5ba | 07:47:08 → 08:40:22 | failure | 158403135171: failure, krok „All engine targets” (exit 1), 46 min 28 s; 4846 ok, 1 FAILED (edge_tax), 2 ignored | 158403135279: failure, „All engine targets” (exit 101), 53 min 06 s; 4846 ok, 1 FAILED (edge_tax), 2 ignored | nie (diverged) |
| 51204577778 | f668ff23a | 2026-12-23 00:06:25 → 00:50:17 | failure | 158155870167: failure, „All engine targets” (exit 1), 43 min 33 s; 4845 ok, 1 FAILED (edge_tax), 2 ignored | 158155870633: failure (exit 101), 38 min 51 s; 4845 ok, 1 FAILED, 2 ignored | nie (behind) |
| 51201926534 | 00da6cc8b | 2026-12-22 23:51:27 → 2026-12-23 00:06:41 | cancelled | 158146875918: anulowany 00:06:31 po 11 ok (bez wyniku testów) | 158146876458: anulowany 00:06:40 po 64 ok | nie (behind) |

Przebieg w toku w chwili odczytu: 51313722316, SHA f4e4568f0, start 10:50:18, zawiera naprawę (ahead). Wynik nieznany.

Wniosek K1: ostatni przebieg z zakończonymi obydwoma jobami to 51279417140 i nie zawiera naprawy. Przebieg z naprawą (51305519683) nie dał zakończonego wyniku na Windows. Na Windows 3 z 4 przebiegów z testami pokazują edge_tax FAILED (51293765484, 51279417140, 51204577778).

### K2. Różnice Linux/Windows w ostatnim wspólnym przebiegu

Ostatni przebieg z obydwoma jobami zakończonymi: 51279417140 (5f44dc5ba). Logi: 158403135171 (Windows) i 158403135279 (Linux).

Metoda: usunięcie BOM i prefiksu czasu, usunięcie CR, linie `^test .* \.\.\. (ok|FAILED|ignored)`, sort -u. Liczby: 4849 linii (4846 ok, 1 FAILED, 2 ignored), suma `test result` 4846/1/2 na obu jobach. Unikalne nazwy 4674 na obu. Różnica zbiorów nazw: 0. Różnica par nazwa+status: 0.

Testy przechodzące tylko na jednym systemie: brak. Jedyny FAILED na obu: edge_tax_for_work_amount_bitexact.

Potwierdzenie na innych przebiegach: 51204577778, różnica par Windows/Linux 0. 51293765484, wszystkie 4645 par Windows (przerwany) występuje w Linuxie.

### K3. tauri-windows.yml: ostatni przebieg i zmiany od niego

- Ostatni przebieg: 50624195667, workflow_dispatch, gałąź rust-port-wip/civ3-claude-20261220, SHA 659faae09, start 2026-12-20 12:19:05Z, koniec 12:42:52Z (23 min 47 s), success.
- Plik workflow bez zmian od 659faae09 do dcd8 i do tipa (`git diff` pusty).
- Wyzwalacze: push tylko na autobot/real24-staging (ścieżki src-tauri/** i workflow) oraz workflow_dispatch. Push na wip tego workflow nie uruchamia.
- 659faae09 nie jest przodkiem wip ani dcd8 (sekcja 3F). Zmiany podawane jako porównanie drzew, nie zakres commitów.
- Drzewo src-tauri 659faae09 → tip 4a0c6d4dc: 351 plików: frontend-v2/src 198, frontend-v2/tools 128, src-tauri/src/gpu3d 12, frontend-v2/public 2, pojedyncze: settings.rs, render_payload.rs, render_payload_fog_tests.rs, lib.rs, frontend-v2/package.json, package-lock.json, README.md, .gitignore, capabilities/map3d.json, Cargo.toml, Cargo.lock. Do 03d5c365d: 347 (zarzut 6).
- Cargo.toml +19/−0: [features] default = [] i gpu3d = [dep:civ-renderer, dep:pollster]; path-deps civ-view-model, civ-i18n; log; opcjonalne civ-renderer i pollster; [profile.dev.package.civ-engine] opt-level=2.
- Cargo.lock +770/−19 (m.in. nowe crate'y fluent-langneg, zerocopy, zerocopy-derive, xml-rs, writeable).
- capabilities/map3d.json +7/−0. tauri.conf.json bez zmian; bundle.resources = null, externalBin = null; ikony icons/icon.png i icons/icon.ico obecne w drzewie.
- Dodatkowo na tipie: workflow actionlint.yml (tylko lint, bez buildu Windows).
- Hipoteza H1 (niepotwierdzona): zmiany frontend-v2 (npm ci i beforeBuildCommand `npm run build` = vite build) oraz nowe zależności Cargo mogą wpłynąć na build Windows. Do sprawdzenia przez przebieg workflow_dispatch na wybranym tipie — decyzja orkiestratora.
- Hipoteza H2: gpu3d nie wchodzi do buildu tauri-windows (default features), więc zmiany gpu3d nie są sprawdzane (potwierdzone pokryciem CI, sekcja 2 zarzut 7).

### K4. Statyczna kontrola ryzyk Windows w src-tauri, cargo check

Stan: dcd8d41 (src-tauri = drzewo e6bc726a2). Statyka wykonana również na tipie 4a0c6d4dc z tym samym wynikiem dla cfg i ścieżek.

- cfg target: 3 wystąpienia (gpu3d/mod.rs:203, :208, :531), w tym 2 atrybuty i 1 makro; brak cfg(unix/windows). Zarzut 5 potwierdzony.
- [target.*] w src-tauri/Cargo.toml: brak. W path-deps używanych przez src-tauri (client, engine, view-model, i18n, renderer): brak. rust-port/spike-gpu-embed ma [target.'cfg(target_os = "linux")'], ale nie jest zależnością src-tauri (0 trafień).
- Ścieżki z „/” w src-tauri/src: 2 trafienia, oba w testach: gpu3d/mod.rs:752 `PathBuf::from("/tmp/x")` (kod za feature gpu3d) i render_payload.rs:584 `.join("frontend-v2/src/rendering/fixtures")` (po #[cfg(test)] od linii 479). Brak ręcznego split po „/”.
- Zasoby z tauri.conf.json: bundle.resources null, externalBin null, icon: icons/icon.png i icons/icon.ico obecne w dcd8. frontendDist = frontend-v2/dist, generowany przez beforeBuildCommand (`npm run build`, frontend-v2/package.json: "build": "vite build").
- Zależności tylko dla Linux w grafie src-tauri: brak.
- Cargo check, funkcje domyślne, dcd8: `CARGO_TARGET_DIR` prywatny (scratchpad/fc-k4, usunięty po bramce), CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_BUILD_JOBS=2. Polecenie: `cargo check --locked --target x86_64-pc-windows-msvc` w src-tauri. Placeholder frontend-v2/dist/index.html (ignorowany przez git, tylko dla build.rs). Wynik: EXIT 0, „Finished dev profile in 5m 55s” (real 5m55s, user 4m14s, sys 26s), 195 Compiling, 91 Checking, 0 errors, 2 warnings (cc-1.4.5, sekcja 3H). Czysty target, brak cache.
- Cargo check funkcji gpu3d (`--features gpu3d`): niepowtórzone na dcd8 ani na tipie. Wynik z logu operatora (check-win-gpu3d.log, stan 03d5c365d, nie dcd8): wgpu-hal-30.0.2 nie kompiluje się; 10 błędów: E0277 `&ID3D12Heap: Param<ID3D12Heap, InterfaceType>` (6), E0277 `ResourceCategory: From<&D3D12_RESOURCE_DESC>` (3), E0308 (1). Lokalizacje: suballocation.rs 83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17. Niepowtórzenie oznaczone jako niemierzalne w tej rundzie.
- Zakres: wynik cargo dotyczy dcd8 (e6bc726a2). Tip 4a0c6d4dc nie był kompilowany.

### K5. Wniosek i rekomendacja

Niemierzalne w tej rundzie: wytwór RAPORT.md nie istnieje (sekcja 1). FC nie ocenia rekomendacji bez wytworu. Dane wejściowe do decyzji orkiestratora, bez wykonywania uruchomienia (zgodnie z dispatchem): tauri-windows nie ma przebiegu na wip i nie uruchomi się przez push; rust-engine nie obejmuje src-tauri; frontend-v2.yml i rust-renderer.yml nie kompilują src-tauri na Windows. Decyzja o workflow_dispatch i o lekkiej kontroli Windows na wip należy do orkiestratora (wymaga zmiany wyzwalaczy, poza zakresem tego tematu).

## 5. Ustalenia do naprawy (Operator, runda 2)

1. Dostarczyć RAPORT.md w runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/ (w commicie), z tabelami K1–K5 jak w sekcji 4 i z etykietami stanów (SHA) przy każdym wyniku.
2. Zarzut 1: w RAPORT.md podać 10 commitów (w tym merge i commity cudzego tematu R-CLAUDE-R3D-D2), 9 plików, 899 wstawień, 5 usunięć.
3. Zarzut 2: Cargo.lock +770/−19 (nie +789).
4. Zarzut 3: lista gpu3d to 7 miejsc (83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17), 10 błędów; bez linii 305.
5. Zarzut 4: K2 podać 4846 ok / 1 FAILED / 2 ignored, unikalne nazwy 4674 (nie 4673), metodę z sekcji 4 K2, zerowe różnice nazw i statusów.
6. Zarzut 5: cfg w gpu3d/mod.rs — 3 wystąpienia (203, 208 atrybuty; 531 makro cfg!).
7. Zarzut 6: 347 podać jako porównanie drzew do 03d5c365d; napisać, że 659faae09 nie jest przodkiem wip ani dcd8; tree 659→tip = 351.
8. Zarzut 7: etykiety stanów — cargo default: dcd8 (e6bc726a2); gpu3d FAIL: 03d5c365d; zmiany gpu3d: 548 wstawień, 4 usunięcia (be1bb4e2b..tip, nie „+552”); pokrycie CI: gpu3d bez joba.
9. Zarzut 8: podać źródło check-win.log (ciepły cache, 3.03 s) i stan logu czystego targetu (obrona-check-default-cleantarget.log, 194/92/0).
10. K1: napisać wprost, że naprawa 9f0fa1973 (ead7da9fe, run 51305519683) nie ma zakończonego wyniku na Windows (joby anulowane; przed anulowaniem 3817 ok, 0 FAILED, edge_tax OK) i że 51313722316 jest w toku.
11. K2 i wniosek: napisać, że czerwień jest wspólna dla Linux i Windows (job Linux pada na edge_tax na 5f44dc5ba, 374e39ca8, f668ff23a), z przyczyną (znak zera w podatku pracy, civ-engine). Nie pisać „Windows-only”.
12. K4: rozdzielić stany — cargo default PASS dotyczy dcd8 (e6bc726a2), nie tipa; gpu3d FAIL dotyczy 03d5c365d; cargo na bieżącym tipie nie wykonano.
13. K3: hipotezy H1 i H2 oznaczyć jako hipotezy; hipotezę rozjazdu windows-core oznaczyć jako niepotwierdzoną.
14. Dołączyć do commita 11-evaluator-r1.md albo wyjaśnić jego brak w RAPORT.md.

Po dostarczeniu wszystkiego: Evaluator, potem FC runda 2 z tym samym ID.

## 6. Niemierzalne i ograniczenia

- K5: wytwór RAPORT.md nieobecny (sekcja 1).
- Cargo gpu3d na dcd8 i na tipie: nie wykonano w tej rundzie (kompilacja wgpu, koszt, zakres). Wynik znany tylko z logu operatora.
- Cargo na bieżącym tipie 4a0c6d4dc: nie wykonano.
- Stan CI zmienia się w czasie: K1 odczytano około 10:50–10:56 UTC. Zdalny wip przesunął się w trakcie odczytu (a512edfad → 4a0c6d4dc).
- Procesy: tylko odczyty (gh api GET, logi job), bez rerunów, bez pushów, bez zmian gra/. Logi w scratchpad/fc-k1 i scratchpad/d5-odczyt-logs. Worktree FC usunięty; katalog cargo target FC usunięty.
