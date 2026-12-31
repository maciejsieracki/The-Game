# 15-evaluator-r2 — R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231
GOAL: Opisy w tools/bramki-przed-push.map.json zgodne z poleceniami i z CI, pilnowane testem tam, gdzie da się mechanicznie.
ZMIANY/COMMIT: Oceniany commit 362b21bac1e4cc4e49fb477c004687731c662c23 (claude-wip/d5-opisy). Diff rundy 2 względem wejścia 8efa3446d6: tools/bramki-przed-push.map.json (16 linii, 8 opisów: tylko liczby, czasy i oznaczenia nieodtworzonych pomiarów), dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231/K1-spis-r2.tsv, 14-operator-r2.md. tools/bramki-przed-push.test.mjs bez zmian w rundzie 2. Zakres mieści się w allowliście z dispatchu (map, test, katalog runu). gra/ nietknięte. `git diff --check` rc 0. Commit nie był zmieniany przez ewaluatora.
TESTY:
- K4 `node --test tools/bramki-przed-push.test.mjs`: 67/67 pass, 0 fail.
- K4 `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 757/757 pass, 0 fail, 0 skipped, rc 0.
- K4 `actionlint .github/workflows/*.yml`: rc 0.
- K4 `git diff --check 8efa3446d6 362b21bac1`: rc 0.
- K3 mutacja (ewaluator, własny worktree): w polu polecenia client-testy usunięto separator `--` przed `--skip` → 2 porażki (K2 „every cargo, node and actionlint…” oraz D5-94 „client-testy runs the two CI steps…”), 65 pass / 2 fail. Po przywróceniu 67/67 pass.
- Pomiary client-testy (cargo test --list, ten sam worktree, CARGO_INCREMENTAL=0, debug off): wszystkie cele 293, z `--skip "bridge::"` 83, `bridge::` w sumie 210, `--test engine_bridge_renderer "bridge::"` 35. Zgodne z opisem.
- Pomiar krok 1 `cargo test --locked --all-targets --no-fail-fast -- --skip "bridge::"`: 83 passed, 0 failed, 420 s real (opis: 7 min 28 s).
- Pomiar krok 2 `cargo test --locked --test engine_bridge_renderer "bridge::"`: 35 passed, 0 failed, 115 s real (opis: 1 min 43 s). Razem ok. 535 s wobec opisu 9 min 12 s.
- view-model-testy `cargo test --locked --all-targets --no-fail-fast` w rust-port/view-model: 160 passed, 0 failed, rc 0 (czasu nie mierzyłem).
- frontend-v2-szybkie (npm ci w worktree, kolejność z dispatchu): typecheck rc 0 9,2 s; typecheck:harness rc 0 5,6 s; check rc 0 21,2 s; harness:i18n rc 0 3,3 s; harness:i18n:mutate rc 0 96,6 s. Razem ok. 136 s wobec 153,1 s w opisie. Mieści się w rozrzucie: obciążenie maszyny (load average 7-8 na 4 rdzeniach, równolegle kompilacja cargo).
- frontend-v2-newgame-rust-path (git archive edb8fb56 gra/src gra/data do katalogu tymczasowego, potem harness --pin-dir): archive 0,46 s; harness exit 0, przypadków 24, niespełnionych 0; razem ok. 2,7 s. Zgodne z opisem (0,45 s / 2,0 s / 2,9 s).
- frontend-v2-testy-node (lista z mapy, sonda NODE_OPTIONS=--import, check-frontend-ci-paths --dynamic): 92 pliki, sonda 87714 wpisów (dokładnie jak w opisie), `node --test` rc 0 (877 testów: 871 pass, 6 skipped, 0 fail), guard rc 0. Czas 220,5 s wobec 149,6 s w opisie; przy load average 8,5 nie odtworzone 1:1 (patrz NOTATKI).
- Ścieżki w tekstach opisów: 99 odniesień wyglądających jak pliki zmierzonych na dysku. Pozycje „brak” to nazwy względne do katalogu bramki (np. rust-port/renderer/tests/gpu_web_compare.rs, rust-port/engine/tests/bridge_contract.rs, .github/scripts/web-pins.sh, tools/bramki-przed-push.mjs istnieją) albo wzorce, nie błędne ścieżki.
- Sprawdzone cytaty CI: frontend-v2.yml:206 (three@0.169.0), tauri-gpu3d.yml:248 (Timing summary), tauri-windows-check.yml:115-121 (cargo check --all-targets, także z gpu3d), rust-renderer.yml:486-489 (Web compare summary) zgodne z tekstem, poza ustaleniem 1.
- Nieodtworzone w tej ocenie (zgodnie z oznaczeniami w opisach i raportem operatora): gpu3d-lokalnie (20 min, brak ICD lavapipe), bridge-contract-cjs (20 min), web-compare-lokalnie (45 s, brak lavapipe i Chromium). Nie uruchamiałem ich; oznaczenia w opisach są uczciwe.

## Ustalenia

1. tools/bramki-przed-push.map.json:138, :144 i :445 — opisy odwołują się do „krok Step Summary w rust-renderer.yml” (oraz „dla kroku Step Summary” w web-compare-podsumowanie-testy). W rust-renderer.yml nie ma kroku o tej nazwie. Krok nazywa się „Web compare summary (every scene of medium and high)” (rust-renderer.yml:486); słowo „Step summary” pojawia się tylko w komentarzu (rust-renderer.yml:479). Operator w K1-spis-r2.tsv wiersz 21 zauważył rozjazd nazwy („nazwa kroku w CI rozni sie”), uznał go za ZGODNE i nie poprawił tekstu. Kryterium K1 wymaga spisu niezgodności tekst–CI, a K2 poprawek tekstów, więc to jest luka w zakresie tematu. Oczekiwana poprawka: we wszystkich trzech miejscach napisać „krok Web compare summary w rust-renderer.yml (linie 486-489)” albo równoważnie; w K1-spis-r2.tsv wiersz 21 oznaczyć jako ZAKTUALIZOWANE. Opcjonalnie: asercja w test K2 (nazwa kroku cytowana w opisie występuje w workflow). Poziom: nit, nie blokuje werdyktu.

## NOTATKI (bez ustaleń do poprawki)

- Czasy frontend-v2-testy-node (220 s wobec 149,6 s) i frontend-v2-szybkie (136 s wobec 153,1 s) różnią się od opisów; pomiar w warunkach obciążenia (load average 7-8,5 na 4 rdzeniach). Wartości opisów są pomiarem operatora i ewaluator ich nie podważa, ale przy kolejnej rundzie warto podać w opisie, że czasy zależą od obciążenia.
- Operator w 14-operator-r2.md zgłosił, że zapisał pomiary do katalogu scratchpad/d5r2/, należącego do innego tematu, i nadpisał tam client-list.txt i client-list.time. To poza repo i poza allowlistą tego tematu; nie wpływa na werdykt, ale powinno być rozliczone przez orkiestratora.
- Nieśledzony plik 11-evaluator-r1.md w worktree claude-wip/d5-opisy nie jest częścią commita 362b21bac1; nie ruszany.
- Poza allowlistą (zgłoszone przez operatora, nie zmieniane): komentarz w tools/gpu3d-filtr.mjs linia 4 podaje `cargo test --features gpu3d`, a skrypt i tauri-gpu3d.yml używają `--locked --features gpu3d`.

## Porządki

Worktree ewaluatora /tmp/claude-0/s/978716030049/scratchpad/eval-ISY-NIEAKTUALNE-20261231-r2 usunięty (git worktree remove, prune). Katalog .target usunięty po bramkach. Pin-dir tymczasowy usunięty. Raport zapisany tylko w katalogu runu topic worktree; niezcommitowany.

## BLOKADY

Brak blokad technicznych dla pomiarów wykonanych w tej ocenie. Trzy pomiary GPU/Chromium pozostają nieodtworzone w środowisku (oznaczone w opisach).

## RUNDY

2/10

## NASTĘPNY KROK

Obrona r2: poprawka ustalenia 1 (nazwa kroku Step Summary w trzech opisach i wiersz 21 spisu), potem Evaluator r3 lub Final Control wg decyzji orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
