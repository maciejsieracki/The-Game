# 17 — Final Control r2 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.
ZMIANY/COMMIT: brak zmian przez Final Control. Badany stan: f550255290d2c9003cd7d05ac0754b6bb80d89cb (gałąź claude-wip/d5-ignorowane-3d). Worktree Final Control: /tmp/claude-0/s/978716030049/scratchpad/fc-Y-IGNOROWANE-3D-20261225-r2 (detached). Ten plik leży w checkoucie głównym /home/user/The-Game jako nieśledzony; nic nie zacommitowano.
TESTY: patrz sekcje 2–5 (tabela K1, zarzuty, ustalenia własne, komendy).
BLOKADY: (1) G1 niespełnione częściowo: brak pola „pliki lub zmienne środowiska” i błędny wpis `zapisuje` dla T09 (ustalenie F1, F2). (2) Reguła przeciw samooszukiwaniu nie jest spełniona w logu: dowód libtest („running 1 test”, „test result: ok. 1 passed”) nie trafia do logu ani do Step Summary (F3). Pozostałe kryteria spełnione.
RUNDY: 2/5
NASTĘPNY KROK: Operator, runda 3: usunąć F1–F3 (plik:linia w sekcji 4), poprawić raport zgodnie z korektami zarzutów 6–9 i F4, potem Evaluator i Final Control r3 z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Zakres i metoda

- Baza: 38e8e9e92670a0f6cf8d06c431334b120f4475d9 (ancestor badanego stanu: tak). Zakres diffu tematu względem e5fad4d3f (zgodnie z dopiskiem działu): 10 plików, +1717/−2:
  - `.github/workflows/tauri-gpu3d.yml`, `tools/bramki-przed-push.map.json`, `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, `tools/ignorowane-testy-lista.json`, 4 pliki w `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225/` (00, 10, 12, 14, 16).
  - Wszystko w allowliście. Brak zmian w `src-tauri/**` (kod Rust), `Cargo.toml`, `Cargo.lock`, `gra/`. `git diff --check` rc 0 (dla zakresu od bazy i od e5fad4d3f).
  - Diff względem bazy 38e8e9e (96 plików) zawiera już scalone prace innych tematów, więc do oceny zakresu użyto e5fad4d3f.
- Przebieg G2 (prawdziwy runner, CI-podobne env: `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_BUILD_JOBS=2`, `CARGO_PROFILE_TEST_OPT_LEVEL=1`, prywatny `CARGO_TARGET_DIR` w scratchpadzie): `node tools/ignorowane-testy.mjs --uruchom` w worktree Final Control, 09:28–09:57 UTC. Maszyna współdzielona z innymi tematami (load ok. 2,5–4 na 4 rdzeniach), więc czasy są orientacyjne. Wszystkie logi: `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-run/` (`step-summary.md`, `uruchom.log`, `uruchom.err`).
- Dysk: przed budową release (T12) 14 GB wolne, próg 8 GB nie naruszony. Po przebiegu usunięto katalog `.target` (2,5 GB).
- Katalog raportów innych etapów nie był czytany (zgodnie ze zleceniem); korekty w raporcie oceniono wyłącznie przez treść zarzutów i obrony oraz stan repo.

## 2. Tabela kryteriów końca (K1)

Kryteria z dispatchu (G1–G8) i z dopisków rund 1 i 2 zmierzone ponownie na f550255290.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| G1 spis: plik:linia, nazwa, powód, GPU, profil, zapisuje | `--straznik`: rc 0, „14 #[ignore] w zrodle, 14 wpisow na liscie”. `grep '#\[ignore' src-tauri/src rust-port/renderer`: 11 w src-tauri, 3 w renderze (gpu_offscreen.rs:8 to komentarz `//!`). Lista ma pola: plik, linia, funkcja, pelnaNazwa, cel, feature, profil, powod, dzial, gpu, zapisuje, limitSekund. | niespełnione częściowo (F1, F2) |
| G1 pliki lub zmienne środowiska | Lista nie ma takiego pola. Skan treści testów i helperów (jednopoziomowy, `g1-scan.mjs`): T09 wywołuje `screen.picture(&mut w, "perf")` (siege_tests.rs:1854), a `picture` zapisuje `siege-{name}.png` do `CIV_GPU3D_E2E_DIR` (siege_tests.rs:511–516). Lista podaje `zapisuje: nie`. T11 opisany poprawnie (`CIV_STATE_EVENT_DUMP`). Dla T02 nie rozstrzygnięto (wywołanie `.render(` z 4 argumentami). `CIV_GPU3D_MSAA` (runtime.rs:190) czytają `init_gpu` (runtime.rs:147, wywołanie 178) i `sync_antialias` (runtime.rs:214, wywołanie 217); czy trafiają do testów T01–T14, nie ustalono. | niespełnione (F1, F2) |
| G1 tabela w raporcie | Katalog raportów nie był czytany, więc zgodności tabeli z listą nie zmierzono. | nie zmierzono (powód: zlecenie) |
| G2 każdy test osobno na lavapipe: wynik, real, user, pomiar | Prawdziwy `--uruchom` (rc 0 przy braku linii CZERWONY w stderr), `Wynik: 14 z 14 zielone.` Real/user (s): T01 41,3/41,7; T02 114,1/123,7; T03 65,2/67,6; T04 27,6/27,5; T05 27,3/27,2; T06 29,7/29,7; T07 42,6/41,7; T08 27,3/27,2; T09 35,4/36,3; T10 21,8/21,7; T11 381,6/380,8; T12 0,3/0,3; T13 9,2/9,0; T14 1,3/1,1. | spełnione |
| G2 czasy bez kompilacji | T01 real 41,3 s (wcześniej 97,663 s z kompilacją). Binarka uruchamiana bezpośrednio, `cargo` poza zegarem (ignorowane-testy.mjs:512–535). | spełnione |
| G3 job tylko na żądanie, nie blokuje push | `tauri-gpu3d.yml:111–116` input `testy_ignorowane` przy `workflow_dispatch`; job `ignorowane` (wiersz 276) z `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane` (wiersz 278). Job nie ma wyzwalacza push/PR. `gh api repos/maciejsieracki/The-Game/actions/workflows`: tauri-gpu3d.yml `active` (id 465542842). `gh api …/actions/runs?event=workflow_dispatch`: tauri-windows.yml `success` na rust-port-wip/civ3-claude-20261220 (2026-12-20) i na rust-port-wip/claude-d5-cargo-lock-fc (2026-12-23). `gh api repos/…/contents/.github/workflows?ref=main`: 404. | spełnione dla wybranego wariantu |
| G3 polecenie uruchomienia | Nie wykonano (zakaz push; FC nie uruchamia). Polecenie po wypchnięciu gałęzi przez dział: `gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=<gałąź> -F 'inputs[testy_ignorowane]=true'`. | nie wykonano (poza zakresem FC) |
| G4 brak adaptera / pominięcie / zero testów czerwieni job | Jednostkowe: `ocenWynik` daje FAIL dla SKIPPED, `running 0 tests` i kodu ≠ 0 (testy `ocenWynik: …`, zielone). E2E zero testów: binarka `--exact gpu3d::runtime::tests::no_such_test` → „running 0 tests”, rc 0, a `ocenWynik` → FAIL „zero testow uruchomionych”. E2E czerwień i kontynuacja: przebieg z `VK_ICD_FILENAMES=/nonexistent` dał FAIL T01, T02, T03 (kod 101, wgpu validation), runner przeszedł do T04 (przebieg przerwany ręcznie po T04). Osobno `--tylko T09` z `WGPU_BACKENDS=vulkan` → FAIL, rc 1, wiersz „CZERWONY” w stderr. | spełnione z zastrzeżeniem (F5) |
| G4 pomiary bez progów w Step Summary | Sekcje zawierają tylko linie pomiarów i tabelę real/user. Próg występuje wewnątrz testu T12 (asercja avg/p99 < 1 ms, poza zakresem tematu, opisane w liście). | spełnione |
| G5 nowy #[ignore] wykrywa strażnik w jobie i w bramkach | Strażnik w jobie `gpu3d` (krok „Guard list…”, wewnątrz wiersz 133–275) i w jobie `ignorowane`. `node tools/bramki-przed-push.mjs --base 38e8e9e… --plan`: bramka `ignorowane-testy` (`--straznik`) przypięta do tauri-gpu3d.yml. Mutacje: M1 (`#[test] #[ignore = "mut"]`) rc 1; M1b rc 1; M2 (`cfg_attr`) rc 1. | spełnione |
| G6 niedziałające nie naprawiane, lista z przyczyną i działem | Diff nie zmienia `src-tauri/**`. Lista: `dzial` D2 dla 11 wpisów src-tauri (ZADANIA-DZIALOW.md: D2 OKNO, `src-tauri/src/gpu3d/**`) i D1 dla 3 wpisów renderera (D1 RENDERER). W przebiegu lavapipe brak niedziałających testów. | spełnione |
| G7 mutacje: nowy #[ignore] spoza listy; test z listy usunięty; pusty filtr | Na kopii źródeł (`fc-r2-mut`, źródło worktree nietknięte): M1 rc 1 „spoza listy”; M3 (atrybut zdjęty z T04) rc 1 „wpis z listy bez #[ignore]”; M4 (zmiana nazwy funkcji T04) rc 1 (nowy #[ignore] spoza listy i wpis T04 bez #[ignore]); M5 (pusta linia nad T08) rc 1, linia 1139 vs 1140; M6/M7 (pusty powód, goły `#[ignore]`) rc 1. Pusty filtr: `--uruchom --tylko T99` rc 2 („nie ma takiego id na liscie”); `--tylko` bez wartości rc 2; libtest z pustym filtrem → FAIL (opisane wyżej). | spełnione |
| G8 actionlint | `actionlint .github/workflows/*.yml` rc 0 (actionlint 1.7.12). | spełnione |
| G8 `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | `# tests 516 # pass 516 # fail 0`, rc 0. | spełnione |
| G8 strażniki workflow | `rust-testy-po-lint.mjs`: violations=0, rc 0. `rust-lint-coverage.mjs`: pokryte=7 wyjątki=1 brak=0, rc 0. `cargo-locked-check.mjs`: naruszeń=0, rc 0. | spełnione |
| G8 mapa bramek z testem K2 | `bramki-przed-push.test.mjs` w `node --test` (zielone). `--plan` z bazą 38e8e9e rc 0; bramki `ignorowane-testy` i `gpu3d-czasy-testy` w planie. Pełnego uruchomienia bramek (bez `--pelne`) nie wykonano. | spełnione (plan i testy) |
| G8 KOD-EN `--base 38e8e9e… --mode error` | rc 0, `0 hit(s)`, 33 warning(s): 19 w `tools/ignorowane-testy.mjs`, 14 w `tools/ignorowane-testy.test.mjs`. Ta sama liczba przy `--base e5fad4d3f` i na 57b592d35a. Ostrzeżenia nieblokujące (identyfikatory po polsku). | spełnione (liczba w raporcie błędna, zarzut 9) |
| G8 `git diff --check` | rc 0 (dla zakresu od bazy i od e5fad4d3f). | spełnione |
| Dopisek r1: wip e5fad4d3f, konflikt z poz. 74, bramka `gpu3d-czasy-testy` | Obecne w diffie i w mapie (`bramki-przed-push.map.json`), `node --test tools/gpu3d-czasy.test.mjs` zielone w pełnym `node --test`. Poz. 74 (a0912113f) jest przodkiem e5fad4d3f. | spełnione |
| Dopisek r2: rozstrzygnięcie G3 przez istniejący plik | Patrz wiersze G3 wyżej. | spełnione |
| Dopisek r2: zakres diffu względem e5fad4d3f, allowlista | 10 plików, wszystkie w allowliście (sekcja 1). | spełnione |
| Komentarze nowego kodu po angielsku | KOD-EN: 0 hit; komentarze w `tauri-gpu3d.yml` i w skryptach po angielsku. Ostrzeżenia dotyczą identyfikatorów (`sprawdz`, `brak`, `zamknij`…), nie komentarzy. | spełnione (komentarze) |
| Plan: `df -h /` przed release, próg 8 GB | 14 GB wolne przed T12 (09:53). | spełnione |
| Reguła przeciw samooszukiwaniu: zielone tylko z nazwą testu i „ok” w logu | Nazwa testu jest w logu. Linie `running 1 test` i `test result: ok. 1 passed; 0 failed` nie trafiają do logu ani do Step Summary (`grep -c` = 0 w obu). Runner sprawdza je wewnętrznie, ale ich nie zapisuje. | niespełnione (F3) |

Kryteria, których nie da się zmierzyć: tabela G1 w raporcie (katalog raportów nie był czytany, zlecenie); polecenie `gh api -X POST …dispatches` (zakaz push, nie wykonano). Pełny przebieg `bramki-przed-push.mjs` bez `--plan` nie był zlecony w tej rundzie.

## 3. Orzeczenia per zarzut

1. NAPRAW (zweryfikowane). `node tools/ignorowane-testy.mjs --uruchom --tylko T99` → rc 2, „nie ma takiego id na liscie (dostepne: T01…T14)”. `--tylko` bez wartości → rc 2. Test: „wybierzTesty: an unknown or missing --tylko id…”.
2. NAPRAW (zweryfikowane). W prawdziwym przebiegu sekcja T01 była w Step Summary, zanim wystartował T02 (`step-summary.md`, wiersze 7–31). Test kolejności: „uruchomWszystkie: the hooks run before each test…”. Nowa uwaga: „W toku: Txx” jest wysyłane przed kompilacją grupy (F4).
3. NAPRAW (zweryfikowane). T01 real 41,3 s, user 41,7 s (poprzednio 97,663 s z kompilacją). Kompilacja jest poza zegarem.
4. NAPRAW (zweryfikowane). Pole `linia` jest w każdym z 14 wpisów, wartości zgodne z zarzutem (np. T01 = 2577, linia atrybutu `#[ignore]`; funkcja w 2578). `--straznik` rc 0. Mutacja M5 (pusta linia nad T08) pokazuje czerwień.
5. NAPRAW (zweryfikowane). M1, M1b, M2 → rc 1. Ograniczenie (literał tekstowy `"#[ignore]"` nie jest wykrywany) przyjęte jako udokumentowane, bez wpływu na repo.
6. NAPRAW (zweryfikowane, korekta w raporcie). G3 spełnione istniejącym plikiem z wejściem. Odczyt GitHub potwierdza: workflow `active`, przebiegi `workflow_dispatch` tauri-windows.yml na gałęziach spoza main, `contents/.github/workflows?ref=main` 404. Korekta do wpisania w raporcie: usunąć DECISION_REQUIRED i „prawdopodobnie 404” dla G3.
7. NAPRAW (zweryfikowane, korekta w raporcie). `src-tauri/frontend-v2/dist` nie istnieje; `src-tauri/build.rs` = `tauri_build::build();`. Build grupy src-tauri gpu3d przeszedł w przebiegu bez stuba.
8. NAPRAW (zweryfikowane). `git merge-tree --write-tree 18c846a038 a0912113f` → rc 0, drzewo 483c60f397267c2dc2f9dd8bbf597347c2b66034. `git merge-tree --write-tree 57b592d35a a0912113f` → rc 0, drzewo 47b0d01063209c155fe693cfbc5aa04a0cf994e0. `git merge-base --is-ancestor a0912113f e5fad4d3f` → tak. Wynik do dopisania w raporcie.
9. NAPRAW (zweryfikowane; obrona podała liczbę błędnie). Fakt, że wszystkie ostrzeżenia są w nowych plikach tematu, jest prawdziwy. Liczba jest inna: 33 (19 + 14), nie 24 (14 + 10). Dotyczy to zarówno 57b592d35a, jak i f550255 (kod identyczny), jak i bazy e5fad4d3f. Korekta w raporcie: 33 = 19 w `tools/ignorowane-testy.mjs` + 14 w `tools/ignorowane-testy.test.mjs`. Nieblokujące, nit.

## 4. Ustalenia własne Final Control

F1 (important, G1, plik `tools/ignorowane-testy-lista.json`, wpis T09). `zapisuje: "nie"` jest fałszywe. `perf_siege_step_and_frame` (siege_tests.rs:1833) wywołuje `screen.picture(&mut w, "perf")` (siege_tests.rs:1854), a `picture` (siege_tests.rs:511–516) zapisuje `siege-{name}.png` do katalogu z `CIV_GPU3D_E2E_DIR`, gdy zmienna jest ustawiona. Konwencja listy (T11: „tak, tylko gdy ustawiono …”) wymaga tego samego zapisu dla T09. Poprawka: `zapisuje: "tak, tylko gdy ustawiono CIV_GPU3D_E2E_DIR (siege-perf.png)"`.

F2 (important, G1). Lista nie ma pola „pliki lub zmienne środowiska” wymaganego przez G1. Poprawka: dodać pole (np. `srodowisko`: zmienne odczytywane i pliki zapisywane, z warunkiem) do każdego z 14 wpisów i wpisać je po ustaleniu wywołań:
- T02: ustalić, które `render(` jest wywoływane z runtime.rs (wiersz ok. 3184), i wpisać wynik.
- Wszystkie GPU-testy, które przechodzą przez `init_gpu` / `sync_antialias` (runtime.rs:147, 214): `CIV_GPU3D_MSAA` (nadpisanie MSAA, tylko odczyt). Ustalić, które testy z listy tam trafiają.
- `REQUIRE_GPU` (ustawiany przez runner) — wpisać jako wspólne.
- Dla pozostałych wpisów (T01, T03–T08, T10, T12–T14) wynik skanu: brak zapisów plików i brak odczytów zmiennych w ciele testu i w helperach jednopoziomowych. Skan nie jest pełną analizą wywołań.
Opcjonalnie: `sprawdzListe` może wymagać nowego pola.

F3 (important, reguła przeciw samooszukiwaniu z dispatchu). Runner sprawdza `running 1 test` i `test result: ok. 1 passed; 0 failed` (ignorowane-testy.mjs:219–224), ale `liniePomiaru` odrzuca linie `test result`, `running` (ignorowane-testy.mjs:365), więc dowodu nie ma w logu ani w Step Summary (`grep` = 0). Dispatch wymaga, żeby „ok” było w logu. Poprawka: w `sekcjaTestu` dopisać dwie linie dowodu (`running 1 test` i `test result: ok. 1 passed; 0 failed`) jako część sekcji testu, z testem jednostkowym na obecność, albo wyświetlać surowy wiersz wyniku.

F4 (nit, zarzut 2). „W toku: Txx” jest wysyłane przed `zbudujGrupe` (ignorowane-testy.mjs:260–262). Podczas kompilacji pierwszego testu grupy sekcja mówi „w toku”, choć trwa budowa. Poprawka: przenieść hook `przed` za `zbudujGrupe` albo dopisać „kompilacja” do linii. Nie blokuje.

F5 (nit, G4). Scenariusz „brak adaptera → SKIPPED” nie został odtworzony lokalnie. Ustawienie `VK_ICD_FILENAMES=/nonexistent` i `WGPU_BACKENDS=vulkan` nie usunęło adaptera: wgpu przeszedł na GL i testy padły na walidacji shadera (kod 101), co też jest czerwone. Ścieżka SKIPPED jest pokryta testem jednostkowym („ocenWynik: SKIPPED without an adapter is red”). Nie wymaga poprawki kodu, warto odnotować w raporcie.

F6 (uwaga, nie zarzut). T12 (pick_timing_168x120) ma asercje progów w teście (avg/p99 < 1 ms). Opisane w liście jako poza tematem. Nie zmienia werdyktu.

## 5. Werdykt

STATUS: FAIL (defenseNeeded=true). Powód: G1 nie jest spełnione w całości (F1, F2) i reguła przeciw samooszukiwaniu nie jest spełniona w logu (F3). Pozostałe zarzuty są rozstrzygnięte i zweryfikowane (1–9), a wszystkie funkcjonalne kryteria G2–G8 są zielone na faktycznym stanie. Poprawki F1–F3 są małe i nie zmieniają logiki strażnika ani runnera poza `sekcjaTestu`.

Po poprawkach: Operator r3 → Evaluator r3 → Final Control r3 z tym samym ID.

## 6. Komendy i ślady

- `node tools/ignorowane-testy.mjs --straznik` → rc 0 (14/14).
- `node tools/ignorowane-testy.mjs --uruchom --tylko T99` → rc 2.
- `node tools/ignorowane-testy.mjs --uruchom` (CI-podobne env) → 14 z 14 zielone, Step Summary w `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-run/step-summary.md`.
- Bez Vulkan ICD (`VK_ICD_FILENAMES=/nonexistent`), `--tylko T09` → FAIL kod 101 (GL), rc 1, czerwony wiersz „CZERWONY”.
- Mutacje na kopii: `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-mut`.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → 516 pass.
- `actionlint .github/workflows/*.yml` → rc 0.
- `node tools/i18n/check-new-code-en.mjs --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9 --mode error` → rc 0, 0 hit, 33 warnings.
- `node tools/bramki-przed-push.mjs --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9 --plan` → rc 0.
- `node tools/rust-testy-po-lint.mjs`, `node tools/rust-lint-coverage.mjs`, `node tools/cargo-locked-check.mjs` → rc 0.
- `git diff --check` → rc 0.
- `git merge-tree --write-tree` (dwa warianty) i `git merge-base --is-ancestor` → wyniki w sekcji 3.

## 7. Sprzątanie

- Usunięto: katalog `.target` (2,5 GB) z `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-run/`, kopię mutacyjną `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-mut`, worktree `/tmp/claude-0/s/978716030049/scratchpad/fc-Y-IGNOROWANE-3D-20261225-r2` (detached, f550255). Logi przebiegu (`fc-r2-run/step-summary.md`, `uruchom.log`, `noadapter*/`) zostawione w scratchpadzie.
- Nie wykonano: push, merge, PR, zmiany w `gra/`, commity.
- DEPLOY/PUSH: NIE WYKONANO.
