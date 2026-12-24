# 12-obrona-r1 — R-CLAUDE-D5-CI-GPU3D-E2E-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-E2E-20261223
GOAL: Test new_game_move_end_turn_frames działa w CI na programowym Vulkanie, a brak adaptera w CI jest błędem, nie cichym pominięciem.
ZMIANY/COMMIT: commit 90298926b970c90bf5ea229ea85d61a473927045 na gałęzi claude-wip/d5-ci-gpu3d-e2e (baza: b9bbba6e4 z rundy Operatora). Zmieniony tylko .github/workflows/tauri-gpu3d.yml (+17/−8):
- krok Guard: sprawdzenie „nazwa testu + ok” przez awk z oknem 2 linii (zarzut 3),
- nagłówek z czasami: zapas 7 min zamiast 10 min (zarzut 5).
Poza commitem (pliki untracked, nie w commicie): 10-operator-r1.md, linia pkt 7 — numer clippy poprawiony z bridge.rs:258 na bridge.rs:34:10 (zarzut 4). e2e_tests.rs, gra/, rust-port/, src-tauri poza e2e_tests.rs — bez zmian w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — zarzut informacyjny: Evaluator nie znalazł ustaleń blokujących. Nic do naprawy. Dowód: 11-evaluator-r1.md, „BLOKADY: brak blokujących”.

2. DO DECYZJI CZŁOWIEKA — zarzut trafny, ale poprawka wykracza poza allowlistę tego tematu. Zweryfikowane: `git show HEAD:src-tauri/src/gpu3d/` daje eprintln!("SKIPPED …") w scene.rs (11 miejsc: linie 1090, 1181, 1347, 1446, 1554, 1713, 1863, 2004, 2213, 2374, 2520), runtime.rs (4), present.rs (2), plate_pick.rs (1), razem 18 miejsc, zgodnie z zarzutem. Dispatch wyraźnie zakazuje zmian poza allowlistą („Bez zmian w pozostałym kodzie src-tauri”). Nie naprawiałem tego. Rekomendacja: osobny temat (reguła REQUIRE_GPU + report dla wszystkich testów gpu3d). Czy i kiedy go otworzyć, rozstrzyga orkiestrator/właściciel.

3. PRZYJMUJĘ — poprawiono w commicie 90298926b, plik .github/workflows/tauri-gpu3d.yml, krok Guard. Zamiast osobnych grep-ów jest awk: wynik ok musi stać w tej samej linii co nazwa testu albo w jednej z dwóch kolejnych linii (linia adaptera z report na stderr wstawia się między nazwę a ok; log realny: ci-gpu3d-logs/k2a.log linie 5–6). Literalnej jednej linii nie da się uzyskać bez obejścia (report bez znaku nowej linii), więc zostawiam okno 2 linii. Test strażnika wyciągniętego z workflow, uruchomiony przez `bash -e` z RUNNER_TEMP na osobnym katalogu dla każdego przypadku:
   - realny log przebiegu zielonego (ci-gpu3d-logs/gpu3d-tests.log): exit 0, wypisuje linię e2e: name=llvmpipe i test result ok,
   - log SKIPPED (ci-gpu3d-logs/k1a.log): exit 1 (komunikat „gpu3d tests skipped”),
   - syntetyczny FAILED po nazwie testu: exit 1,
   - syntetyczny ok w 3. linii po nazwie (poza oknem): exit 1,
   - syntetyczna linia z ok w tej samej linii co nazwa: exit 0,
   - brak nazwy testu w logu: exit 1,
   - brak linii e2e: name= w logu: exit 1.
   actionlint (wszystkie workflowy): exit 0.

4. PRZYJMUJĘ — poprawiono w 10-operator-r1.md (untracked, nie w commicie), pkt 7, linia 27. Przed zmianą: „rust-port/engine/src/bridge.rs:258”. Po zmianie: „rust-port/engine/src/bridge.rs:34:10”. Dowód: `git show HEAD:rust-port/engine/src/bridge.rs`, linia 34 zawiera `.try_update(Ordering::Relaxed, Ordering::Relaxed, |generation| {`, a linia 258 to `fn validate(&self) -> Result<(), BridgeError> {`, czyli nie ma tam ostrzeżenia. Pkt 16 nie podawał ścieżki, tylko odsyłał do pkt 7, więc nie wymagał zmiany.

5. PRZYJMUJĘ — poprawiono w nagłówku .github/workflows/tauri-gpu3d.yml, linie 25–32. Był zapas „ok. 10 min”, co było błędne. Zmierzone wartości: cold build 12 min 52 s (operator) i 14 min 43 s (ewaluator), testy 4 min 35 s i 5 min 16 s–5 min 48 s, apt 1–2 min. Najgorszy pomiar razem: 14:43 + 5:48 + ok. 2 min = ok. 23 min. Zapas do timeout-minutes: 30 to ok. 7 min. Limit 30 min pozostaje wystarczający, opis jest skorygowany.

6. PRZYJMUJĘ — zaakceptowane odchylenia, bez zmian w kodzie w tej rundzie. Każde z nich potwierdzam:
   a) pakiety bez xvfb, xauth i webkit2gtk-driver: nagłówek workflow, linie 14–15; test zielony przy DISPLAY unset (10-operator-r1.md, pkt 9–12).
   b) wyzwalacze: rust-port/client/** i rust-port/i18n/** są path-depsami src-tauri (src-tauri/Cargo.toml:22 i :25); src-tauri/** obejmuje frontend-v2, bo test czyta public/map3d/input.js (camera.rs:723) i src/rendering/fixtures (render_payload.rs:584); dodano workflow_dispatch. Nagłówek, linie 21–23.
   c) Co-Authored-By: w tym commicie i w b9bbba6 jest „Claude Haiku 5.5 <noreply@anthropic.com>”, zgodnie z atrybucją sesji z system reminder, a nie „Claude <noreply@anthropic.com>” z dispatchu. Claude-Session jest identyczny. Uwaga dla Final Control: to rozbieżność między dispatchem a atrybucją sesji. Wybrano atrybucję sesji.

7. PRZYJMUJĘ — informacja o zakresie e2e_tests.rs, bez zmian w tej rundzie. Diff b9bbba6 względem bazy 19b3bf882 ma dwa hunki: @@ -21,8 +21,8 (import GpuError, linie 21–24) i @@ -395,11 +395,33 (funkcja report, początek testu z obsługą braku adaptera). Asercje oraz reszta testu nie są zmienione. Zmiana eprintln → report jest wymagana przez K4: libtest przechwytuje eprintln przechodzącego testu, a report pisze bezpośrednio na stderr (std::io::stderr), więc nazwa adaptera trafia do logu.

## TESTY (ta runda)
- actionlint na wszystkich .github/workflows/*.yml po zmianie: exit 0.
- node tools/cargo-locked-check.mjs: exit 0, „workflow=7 komend-cargo=28 Cargo.lock=7 naruszeń=0”.
- git diff --check: exit 0, czysto.
- Test strażnika: patrz odpowiedź 3 (realny log exit 0; SKIPPED, FAILED, ok poza oknem, brak nazwy, brak adaptera exit 1; ok w tej samej linii exit 0). Katalog testowy: scratchpad/guard-test.
- Cargo nie był uruchamiany, bo żaden plik Rust się nie zmienił. Katalog .target nie istnieje, więc nie było czego usuwać.
- Przebieg CI na GitHubie (K6) NIE WYKONANO.

## BLOKADY
Brak blokad dla tego commita. Otwarte do decyzji właściciela/orkiestratora: zarzut 2 (18 miejsc SKIPPED w czterech plikach gpu3d poza allowlistą). Do ustalenia: Co-Authored-By wg dispatchu czy wg atrybucji sesji (zrobiono wg sesji, zob. 6c).

## RUNDY
1/5 (Obrona, runda 1). Werdykt: PASS-WITH-NOTES.

## NASTĘPNY KROK
Evaluator: ponowna weryfikacja commita 90298926b (zmiana tylko w workflow: krok Guard i nagłówek), potem Final Control. Decyzja w sprawie zarzutu 2 jest osobna.

## DEPLOY/PUSH
NIE WYKONANO
