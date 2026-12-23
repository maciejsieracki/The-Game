# 11-evaluator-r1 — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223
GOAL: Znany jest aktualny stan obu ścieżek Windows (rust-engine i instalator Tauri) dla bieżącego wip, z przyczyną każdej czerwonej i z listą tego, czego CI na Windows w ogóle nie sprawdza.
ZMIANY/COMMIT: Oceniany commit 560ae70e0 (branch claude-wip/d5-ci-windows-odczyt). Diff względem bazy e6bc726a2: dwa pliki w `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/` (00-dispatch.md z commitu 6049901ad, 10-operator-r1.md z 560ae70e0). Allowlista zachowana, brak zmian w kodzie, workflow i `gra/`. `git diff --check` PASS. Ten plik (11-evaluator-r1.md) jest jedynym zapisem Evaluatora, bez commitu.
TESTY: Świeży worktree na 560ae70e0 (usunięty po weryfikacji). Odczyt GitHub wyłącznie przez `gh api` (REST, GET). Szczegóły w sekcji niżej.
BLOKADY: Brak blokad w zakresie. Przebieg 51305519683 (ead7da9fe) jest nadal w toku: job Windows (158491127638) bez wyniku o 10:43Z, start 10:07:42Z.
RUNDY: 1/5
NASTĘPNY KROK: Obrona r1 koryguje punkty 1–7 z sekcji Ustalenia (liczby i opisy dowodów). Po tym Final Control. Wyniki K1, K3 (rdzeń), K4 (FAIL gpu3d) i K5 są potwierdzone i nie wymagają zmiany wniosków.
DEPLOY/PUSH: NIE WYKONANO

## Zakres i metoda

- Diff: wyłącznie katalog runs/ tematu (2 pliki). Zgodne z allowlistą.
- Odczyt CI: `gh api` na workflow `rust-engine.yml` (id 362189042) i `tauri-windows.yml` (id 362243953), branch `rust-port-wip/civ3-claude-20261220`, odczyt 10:43Z.
- Ancestry i compare: `git merge-base --is-ancestor`, `gh api repos/.../compare/9f0fa1973...<SHA>`.
- Logi: pobrane sam przez `gh api actions/jobs/<id>/logs` (jobs 158403135171, 158403135279, 157802887367, 158155870167), liczone niezależnym parserem.
- Cargo i npm: nie powtarzałem `cargo check` (koszt na wspólnych 4 rdzeniach); wynik K4 oceniłem przez logi operatora i statyczną weryfikację `src-tauri/Cargo.lock` oraz `git grep` na 03d5c365d.

## Potwierdzone (zgodne z dowodami)

K1 (rust-engine, Windows):
- Pięć ostatnich zakończonych przebiegów: 51293765484 (374e39ca8, cancelled), 51279417140 (5f44dc5ba, failure), 51204577778 (f668ff23a, failure), 51201926534 (00da6cc8b, cancelled), 51102995567 (d25b58ca1, failure). Numery, SHA, wyniki zgodne z raportem.
- Czasy joba Windows: 61m26s, 46m28s, 43m33s, 14m59s, 75m05s. Czasy kroku "All engine targets": 09:13:23→10:07:35 (cancelled), 36m47s, 34m19s, 60m26s. Zgodne.
- Compare API: 9f0fa1973 jest przodkiem tylko ead7da9fe (`ahead`, behind 0). Pozostałe SHA: 374e39ca8 i 5f44dc5ba `diverged` (behind 2), f668ff23a behind 87, 00da6cc8b behind 98, d25b58ca1 behind 203. Zgodne z raportem.
- Czerwony test we wszystkich czerwonych przebiegach to `edge_tax_for_work_amount_bitexact` (tests\p6_repin_d_work_tax_edge.rs:40:9). Potwierdzone w logach 158155870167 i 158403135171. `tauri_shell_wires_the_same_command_and_event_contract` (tests\bridge_contract.rs:1522:5) potwierdzony w 157802887367 (d25b58ca1).
- Przebieg 51305519683 (ead7da9fe): Windows w toku. Zgodne z raportem.

K2 (różnice Linux/Windows, para 51279417140):
- Porównanie nazw testów wraz ze statusem (`test NAZWA ... STATUS`) między 158403135171 (Windows) i 158403135279 (Linux): różnica pusta. Zero testów wyłącznie na jednym systemie, zero różnic statusu. Wniosek potwierdzony. Liczby w raporcie są jednak nieodtwarzalne (patrz punkt 4 niżej).

K3 (tauri-windows.yml):
- Przebieg 50624195667, SHA 659faae09, workflow_dispatch, success, 2026-12-20 12:19:05Z. Potwierdzone.
- Plik `tauri-windows.yml` ma identyczny blob na 659faae09 i 03d5c365d (b2f7af8e7). Stwierdzenie „nie zmienił się od 659faae09” jest prawdziwe. Wyzwalacze: `workflow_dispatch` oraz `push` tylko na `autobot/real24-staging` ze ścieżkami `src-tauri/**` i samym plikiem. Push na wip nie uruchamia. Potwierdzone.
- `git diff --name-only 659faae09 03d5c365d -- src-tauri`: 347 plików. Rozkład: frontend-v2/src 196, frontend-v2/tools 126, src/gpu3d 12, frontend-v2/public 2, cztery pliki frontend-v2 (.gitignore, README.md, package.json, package-lock.json), siedem pojedynczych (src/lib.rs, src/settings.rs, src/render_payload.rs, src/render_payload_fog_tests.rs, capabilities/map3d.json, Cargo.toml, Cargo.lock). Suma 347. Zgodne.
- `tauri.conf.json`: identyczny blob na 659faae09 i 03d5c365d. Ikony `icons/icon.png` i `icons/icon.ico` istnieją na 03d5c365d.

K4 (statyczna kontrola i cargo check):
- `gpu3d` jest za `#[cfg(feature = "gpu3d")] pub mod gpu3d;` w `src-tauri/src/lib.rs:10`. Potwierdzone.
- `src-tauri/Cargo.lock`: gpu-allocator 0.28.0 zależy od `windows 0.61.3`, wgpu-hal 30.0.2 od `windows 0.62.2`. Rozjazd wersji crate `windows` jest realny i potwierdza hipotezę operatora o przyczynie FAIL gpu3d na Windows. Hipoteza przestaje być tylko hipotezą na poziomie locka.
- Logi `check-win-gpu3d.log`: EXIT=101, „could not compile `wgpu-hal` (lib) due to 10 previous errors”, błędy w `wgpu-hal-30.0.2/src/dx12/suballocation.rs`. Liczba 10 błędów zgodna. Lokalizacje: patrz punkt 3 niżej.
- Domyślne features: EXIT=0 (`check-win.log`). Patrz nit 8.
- `rust-renderer.yml`: wszystkie joby `runs-on: ubuntu-latest`, kroki z `--features gpu`. Zgodne.
- Na 03d5c365d nie ma żadnego kroku cargo odnoszącego się do `src-tauri` w `.github/workflows` (`git grep`). Zgodne z K5.
- `cfg` w `src-tauri/src` na 03d5c365d: tylko `gpu3d/mod.rs`. Brak `std::os::unix`, `libc`, `nix`, sekcji `[target.*]` w `Cargo.toml`. Zgodne co do istoty, liczba w raporcie niedokładna (punkt 5).

K5: rekomendacje zgodne z triggerami w workflow (`rust-engine.yml` paths: `rust-port/engine/**`, `rust-port/i18n/**`, sam workflow; limit joba 90 min w linii 29). Decyzje zostawione orkiestratorowi, nic nie wykonano.

## Ustalenia

1. `10-operator-r1.md:11` („Pomiar PRZED i PO”): „2 commity od 03d5c365d”. Błąd liczby. `git log --oneline 03d5c365d..be1bb4e2b` daje 10 commitów (w tym merge'y z innego tematu R-CLAUDE-R3D-D2). `git diff --stat 03d5c365d be1bb4e2b`: 9 plików, 899 insercji, 5 usunięć (src-tauri/src/gpu3d/runtime.rs +467, scene.rs +85, pozostałe w dyspozycje/autobot). Poprawić liczbę commitów i wskazać, że część zmian to cudze tematy. Zmiana gpu3d jest za bramką feature, więc wniosek „nie wpływa na domyślny build Windows” pozostaje prawdziwy.

2. `10-operator-r1.md:52` (K3, `Cargo.lock`): „+789/−19”. Błąd liczby. `git diff --numstat 659faae09 03d5c365d -- src-tauri/Cargo.lock` = 770 insercji, 19 usunięć. Poprawić na +770/−19.

3. `10-operator-r1.md:69` (K4, FAIL gpu3d): „linie 83, 299, 305–306”. Lokalizacje w logu są inne: `suballocation.rs` linie 83:71, 299:32, 306:17 (x2), 338:32, 345:17 (x2), 377:32, 384:17 (x2). Razem 7 miejsc i 10 błędów. Poprawić listę na pełne lokalizacje. Linia 305 nie pojawia się w logu.

4. `10-operator-r1.md:37–38, 106` (K2): „4828 kluczy testów, ok 4825, ignored 2, FAILED 1” oraz w TESTY „4828 / 4826 / 4827 kluczy na parę”. Te liczby są ze sobą sprzeczne i nieodtwarzalne. W logach 158403135171 i 158403135279: linii „... ok” 4846, „... FAILED” 1, „... ignored” 2; sumy z linii `test result:` to passed 4846, failed 1, ignored 2. Unikalnych nazw testów: 4668. Wniosek K2 (zero różnic) jest prawdziwy, ale raport powinien podać metodę liczenia i definicję „klucza” (np. nazwa vs nazwa+binarka) albo użyć liczb, które da się odtworzyć z logu. Liczby 4826/4827 z linii 106 nie pasują do 4828 z linii 37–38 i trzeba je ujednolicić.

5. `10-operator-r1.md` (K4, sekcja „cfg”): „cfg(target_os)/cfg(unix): tylko 2 miejsca”. Są trzy wystąpienia w `src-tauri/src/gpu3d/mod.rs`: linia 203 (`#[cfg(target_os = "linux")]`), linia 208 (`#[cfg(not(target_os = "linux"))]`), linia 531 (`cfg!(target_os = "linux")`, makro, nie atrybut). Raport pomija linię 208 i nie rozróżnia atrybutu od makra. Poprawić opis. Wniosek (brak zależności tylko unixowych poza gpu3d) pozostaje.

6. `10-operator-r1.md` (K3, „Zmiany src-tauri od 659faae09 do 03d5c365d”): 659faae09 i 03d5c365d nie mają wspólnego przodka (`git merge-base` pusty, 659faae09 nie jest przodkiem tipu wip ani 03d5c365d). Liczba 347 to porównanie drzew (poprawne, zweryfikowane), ale zapis „zmiany od 659faae09” sugeruje zakres commitów. Raport powinien to jawnie oznaczyć (porównanie drzew, bazowy SHA poza historią tipu, prawdopodobnie po przebazowaniu) i nie opisywać tego jako zakresu commitów.

7. Pomiar K3/K4 jest na 03d5c365d, a tip w chwili odczytu to be1bb4e2b (punkt 1). Raport to ujawnia (K1–K5 „nie przeliczone na nowy tip”), ale w BLOKADACH i NASTĘPNYM KROKU powinno być wprost: FAIL gpu3d na Windows dotyczy 03d5c365d, a na tipie doszło +552 linii w `gpu3d/` (runtime.rs, scene.rs), których żaden job Windows ani cargo nie sprawdza. Ta luka to część odpowiedzi na GOAL (co CI nie sprawdza).

8. Nit: `check-win.log` pokazuje `Finished dev profile in 3.03s` i tylko trzy `Checking` (civ-client, civ-i18n, civ-desktop). To warm cache z poprzednich prób w prywatnym `CARGO_TARGET_DIR`. Raport wspomina cache tylko w K4 („kilka sekund po wcześniejszym cache” w K5 pkt 3). Należy dopisać przy wyniku PASS, skąd cache pochodzi. Powtarzalność bramki z dispatchu wymaga czystego checku albo zapisanego opisu stanu cache.

## Wniosek Evaluatora

Cel tematu (GOAL) jest osiągnięty: stan obu ścieżek Windows jest opisany z dowodami z CI, przyczyna czerwonych jest wskazana i zweryfikowana w logach, a lista luk jest zgodna z workflow. Ustalenia 1–5 to błędne liczby lub niedokładne lokalizacje w dowodach (żadna nie zmienia wniosków). Punkty 6–7 wymagają jawnego opisu bazy i zakresu. Punkt 8 to nit dotyczący powtarzalności. Obrona powinna je poprawić przed Final Control. Status PASS-WITH-NOTES z `defenseNeeded=true`.

Ślady: plik raportu operatora `/tmp/claude-0/s/978716030049/scratchpad/wt-ci-windows-odczyt/dyspozycje/autobot/runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/10-operator-r1.md`. Worktree Evaluatora usunięty, logi Evaluatora usunięte.
