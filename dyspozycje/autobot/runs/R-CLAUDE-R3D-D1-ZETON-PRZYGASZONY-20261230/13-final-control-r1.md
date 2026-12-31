# FINAL CONTROL R1 — R-CLAUDE-R3D-D1-ZETON-PRZYGASZONY-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-PRZYGASZONY-20261230
GOAL: jednostka czekająca na odsłonięcie wygląda w porcie jak w webie (żeton 0,45, tabliczka czytelna) i pilnuje tego stała kontrola.
ZMIANY/COMMIT: `b5cfc5787..fff6a4077` (commity bad0853fe, 11786d347, fff6a4077), 8 plików, +509/-10. merge-base = b5cfc5787d236b3e0b3173fa010386f1f8e65aff. Wszystkie pliki w allowliście: `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/**`, `rust-port/renderer/tools/web_compare/**`, dispatch. Bez zmian w `rust-port/renderer/src`, `gra/`, engine, view-model, client, src-tauri. FC niczego nie poprawiał i nie commitował.
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: integracja orkiestratora (uwaga 2); osobny temat dla stanu odroczenia w silniku (uwaga 1).
DEPLOY/PUSH: NIE WYKONANO.

## Zarzuty
Brak zarzutów do rozstrzygnięcia (nie ma pozycji NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA).

## Kryteria końca (pomiar na fff6a4077, świeży worktree)

Dispatch w bad0853fe nie ma dopisków kolejnych rund; kryteria to punkty 1-4.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Scena z obrazem porównanym z webem, przygaszony obok pełnego, z ROI; run.sh medium i high rc 0; progi bez zmian | `WEB_COMPARE_SCENES=all WEB_COMPARE_OUT=medium run.sh` rc=0, 75 scen; to samo z `WEB_COMPARE_QUALITY=high` rc=0, 75 scen. `deferred_token`: medium MAE 0.11 / SSIM 0.9956, najgorsze ROI 0.9830 `plate@604` (SwiftShader); high 0.34 / 0.9930, najgorsze ROI 0.9789 `model@601` (llvmpipe, 4 próbki); 8 ROI PASS. `compare.mjs` nie ma w diffie. | spełnione |
| 2. Test stanu materiału: brak kumulacji i przenoszenia na inne żetony | `cargo test --test map_units_tokens deferred_dim`: 3/3; `--features gpu --test gpu_units unit_batch_cache_follows`: 1/1. Mutacje src (tabela niżej): każda z 5 daje czerwony test. | spełnione |
| 3. Negatywy czerwone: przygaszenie wyłączone oraz przygaszona tabliczka | `WEB_COMPARE_NO_DIM=1` rc=1: `model@602/603/604` SSIM 0.8330/0.8269/0.8285 (medium), 0.8323/0.8435/0.8374 (high). `WEB_COMPARE_DIM_PLATE=1` rc=1: `plate@602/603/604` 0.7377/0.6589/0.6338 (medium), 0.7345/0.6545/0.6355 (high). `WEB_COMPARE_DROP_OBJECT=1` rc=1: `model@601`/`plate@601` 0.4082/0.2457 (medium), 0.4337/0.2737 (high). | spełnione |
| 4. Dotychczasowe sceny medium i high: klatki bajtowo identyczne z bazą | Osobny worktree bazy b5cfc5787, `rust.png` 74 scen medium i 74 high, `cmp` z klatkami z run.sh na fff6a4077: medium same=74 diff=0 miss=0; high same=74 diff=0 miss=0. | spełnione |

Kryteriów niemierzalnych: brak.

## Reguła przeciw samooszukiwaniu
- Przy wyłączonym przygaszeniu i przy przygaszonej tabliczce cała klatka nadal przechodzi (np. NO_DIM medium MAE 0.23 / SSIM 0.9936). Oblewają wyłącznie ROI, a właściwe ROI oblewają (kryterium 3).
- Klatki obejrzane (wycinki czterech żetonów: web, Rust, NO_DIM, DIM_PLATE, medium; pełna klatka Rust high). Rust zgadza się z webem: przygaszone są figurka, także w wojnie, oraz łódź; tabliczka, medalion, gwiazdki i odznaki są pełne. W NO_DIM i DIM_PLATE różnica jest widoczna gołym okiem.

## Mutacje kodu (kopia w worktree bazy z testami z fff6a4077, potem przywrócone)
| mutacja | wynik |
|---|---|
| M0 bez mutacji | 3/3 i 1/1 zielone |
| M1 `apply_deferred_dim` nic nie robi | 3 czerwone + cache czerwony |
| M2 ponowne przygaszenie nadpisuje bazę (kumulacja) | 2 czerwone |
| M3 przywrócenie nie zdejmuje `transparent` | 3 czerwone + cache czerwony |
| M4 mnożnik zamiast progu | 2 czerwone |
| M5 przygaszenie przenosi się na wszystkie żetony | 1 czerwony + cache czerwony |

## Tezy z NAJPIERW (sprawdzone niezależnie)
| element (pin 07d2fbd72) | web | port |
|---|---|---|
| materiały żetonu (`units.ts:6060-6086`, próg 0.45 `:474`) | `min(baza, 0.45)` | jest (`map_units/token.rs:262-284`) |
| materiały łodzi (`attachEmbarkBoat`, `:5708`) | przygaszone | jest (test przebudowy i `model@604`) |
| pierścienie właściciela 0.42 i wojny 0.38 | bez zmiany krycia | jest (asercja na partiach i w teście) |
| tabliczka, odznaki, gwiazdki | pełne | jest (`plate@*`, `assert_dim_only_models`) |
| pierścień generała (osobna mapa `generalRings`, `:5810`) | poza `tokenMaterials` | osobna lista `general_rings`, poza materiałami żetonu |
| cień | w `units.ts` nie ma `castShadow` | nie dotyczy |
| wyzwalacz (`main.ts:4520`, `:39871` dodanie; `:13988` czyszczenie; `:15009-15012` odsłonięcie; `:14553` przekazanie do `sync`) | stan klienta | brak w silniku (uwaga 1) |

## Bramki
- `cargo test -- --test-threads=1`: rc=0, 858 passed, 0 failed, 2 ignored. Z `--features gpu`: rc=0, 1006 passed, 0 failed, 3 ignored (llvmpipe).
- `cargo +1.100.1 clippy --all-targets -D warnings` bez i z gpu: rc=0. `cargo fmt --check`: rc=0.
- `cargo +1.88 check --locked --all-targets` (renderer, bez i z gpu): zielone.
- `actionlint` na `rust-renderer.yml`: rc=0. `git diff --check`: rc=0.
- `node tools/check-web-compare-high.mjs`: rc=0, 75/75, 0 wyjątków.
- `node tools/bramki-przed-push.mjs --base b5cfc5787`: wszystkie uruchomione bramki szybkie zielone (w tym i18n-kod-en i frontend-v2 po `npm ci`). Jedyna "nie sprawdzono" to actionlint (brak w PATH), uruchomiony osobno powyżej. Bramki długie i tylko CI z tego skryptu nie były uruchamiane przez ten skrypt.
- Nie uruchomione: `src-tauri --features gpu3d` i `rust-port/client cargo test` (dispatch wymaga ich po zmianie src; src się nie zmienił).
- Aplikacja natywna Tauri nie była uruchamiana.

## Uwagi (nie wymagają poprawki w tym temacie)
1. W działającej grze jednostka nadal nie będzie przygaszana: `rust-port/engine/src/domain/render_frame.rs:323-327` (rejestr braku `units[].dimmed`) i `:657-659` (`dimmed: false`). Silnik nie ma stanu odroczonych odsłonięć (web `deferredPlayerUnitRevealIds`). Tak samo na bieżącym `origin/rust-port-wip/civ3-claude-20261220`. To poza allowlistą, a dispatch (pkt b) każe wtedy zrobić część rendererową i opisać brak. Potrzebny osobny temat; GOAL jest domknięty na poziomie renderera, nie całej gry. Zachowanie rozstrzyga web, więc nie jest to pytanie do właściciela.
2. Integracja: próbny `git merge-tree` z `origin/rust-port-wip/civ3-claude-20261220` (118 commitów przed bazą) daje konflikty w `rust-renderer.yml`, `gpu_web_compare.rs`, `web_compare/README.md`, `run.sh`. Po rozwiązaniu trzeba przeliczyć liczbę scen w komentarzach i README oraz powtórzyć `check-web-compare-high.mjs` i `run.sh` dla scen po obu stronach (medium i high). Między bazą a tym wipem nie zmieniły się `rust-port/renderer/src/map_units`, `rust-port/renderer/src/gpu` ani `rust-port/engine/src/domain/render_frame.rs`. Stanu po scaleniu nie budowałem ani nie testowałem.
3. Kosmetyka: w `web_compare/README.md` wyliczenie scen z wynikami "in their own sections" nie wymienia `deferred_token`, choć sekcja istnieje. Można dopisać przy rozwiązywaniu konfliktu.

## Sprzątanie
Oba worktree FC i katalogi `target*`, robocze weba i klatki bazy usunięte. Gałąź tematu bez zmian (fff6a4077).
