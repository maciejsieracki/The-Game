# Evaluator, runda 2/10 — R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230

STATUS: PASS-WITH-NOTES (defenseNeeded = true, jedna liczba w README)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230
GOAL: krok web compare w CI zielony, a ROI nadal wykrywa brak lub zły model złoża.
RUNDY: 2/10

Oceniany commit: `eb43bcabb6b9bf425bb3882c9100ed0d15ecf5dc` (gałąź `claude-wip/d1-ci-map-flat`).
Kodu nie poprawiałem i nie commitowałem.

## Werdykt

Naprawa działa. Kryteria 1-5 są spełnione w moim pomiarze (zielone CI potwierdzi dopiero wypchnięcie).
Sprostowanie z rundy 2 jest w zasadniczej części prawdziwe, ale wprowadza jedną błędną liczbę o kontraście łąka/równina.

## Ustalenia

1. `rust-port/renderer/tools/web_compare/README.md:1909`: "against about 45 to 53 between meadow and plain" jest nieprawdziwe.
   - Przed zmianą znacznika pasy łąka/równina w ROI soli miały różnicę luminancji 52.8 i 38.4 (wzór luma z `compare.mjs`).
   - `#0`: 9 px po 52.8. `#1`: 1 px po 52.8. `#2`: 6 px po 52.8 i 6 px po 38.4. `#4`: wszystkie 13 px po 38.4.
   - Kolory z klatki web: łąka (46,106,22), równina (94,143,42) i (110,157,55).
   - Poprawka: "about 38 to 53 between meadow and plain at these ROIs". To samo zdanie z "45-53" jest w opisie commita `eb43bcabb`; historii nie przepisywać, sprostować w opisie commita poprawki.
   - Wniosek akapitu się nie zmienia (odcienie równiny 6.2-14.5 wobec co najmniej 38).

## Zakres

- `93d08ccf9..eb43bcabb`: 3 pliki, wszystkie z allowlisty (`00-dispatch.md`, `catalog.rs`, `web_compare/README.md`). `src`, `.github`, `gra`, progi, ROI i kamera bez zmian.
- `7858043d4..eb43bcabb` (runda 2): tylko komentarz w `catalog.rs` i akapit README.
- `git diff --check` czysty. Komentarz w kodzie po angielsku.

## Sprawdzone tezy z rundy 2

| teza | mój pomiar | wynik |
|---|---|---|
| żaden ROI soli nie styka się z pasem łąka/równina | 0 takich pikseli w `#0`..`#4` | zgodne |
| `farma@15,8` teraz się styka; 0.9391 / 0.9573 | przed 0 px, po 32 widoczne px; SSIM jak w tezie | zgodne |
| cztery heksy za i obok znacznika to równina | (16,6), (17,6), (15,7), (17,7) = `rownina` | zgodne |
| `#0`, `#1`, `#2`, `#4` zawierają granice odcieni | 9 / 1 / 27 / 13 px, `#3` 0 | zgodne |
| Mesa 26.2.4 rysuje 6 px `#2` inaczej niż web i 25.2.8 | 6 px (394,155-157; 395,162-163; 396,170) | zgodne |
| odcienie 6-15 poziomów luminancji | 6.2 / 8.3 / 14.5 | zgodne |
| łąka/równina 45-53 | 38.4 i 52.8 | błędne (ustalenie 1) |
| najgorszy syntetyczny: `#4` 0.935 | 0.9353 (`#2` 0.9494), obie wersje Mesy | zgodne |
| 5 odcieni, `scene.ts:207-208` i `:2331-2335`, pin `07d2fbd72` | potwierdzone `git show` | zgodne |
| pas węższy niż 2 px | około 0.8-1.0 px | zgodne |
| wiersze tabeli `farma@15,8` i `zloze_sol@16,7` | wszystkie liczby i marginesy jak w moim przebiegu (Mesa 25.2.8) | zgodne |

Liczby z `14-operator-r2.md` (SSIM, syntetyczne, liczby pikseli, luminancja odcieni) zgadzają się z moimi.

## Kryteria końca (własny świeży worktree)

Środowisko "jak CI": klatka Rust na Mesa `26.2.4-1ubuntu1~26.04.1` + LLVM 22.1.2 (paczki amd64 rozpakowane do osobnego roota, `bwrap`; CI ma amd64v3).
Klatka web z Chromium hosta: medium SwiftShader, high llvmpipe LLVM 20.1.2 (w CI llvmpipe z 26.2.4).

| kryterium | pomiar | wynik |
|---|---|---|
| K1 mechanizm | Baza (łąka) pod 26.2.4: 28/28 linii FULL/MASKED/ROI `map_flat` medium identycznych z logiem czerwonego runu (kopia logu Operatora, `red-fa4.log`). `#1` 0.8906 wobec 0.9973 pod 25.2.8; różni się 1 px (367,185): web i 25.2.8 (110,157,55), 26.2.4 (46,106,22) | spełnione |
| K2 naprawa | Po zmianie, CI medium: 0.9948 / 0.9947 / 0.9728 / 0.9964 / 0.9372 | spełnione |
| K3 negatywy | brak, zloto, cyna, miedz, zelazo, glina; obie jakości i obie Mesy: 5/5 ROI soli FAIL, najwyższe SSIM 0.6550. Brak `farma@15,8` też FAIL (0.5978-0.6392) | spełnione |
| K4 wszystkie sceny | 66/66 scen w zakresie progów: CI medium, CI high, host medium, host high (przebieg dzielony, patrz niżej) | spełnione |
| K5 ryzyko CI | jak K1; dodatkowo na bieżącym wip `8634842ed` z nałożonym diffem tematu (`renderer/src` tam się zmienił): `map_flat` pod 26.2.4 medium i high PASS, `#1` 0.9947 / 0.9850 | spełnione |

Marginesy SSIM (próg 0.90), `zloze_sol@16,7#1`: medium 0.9947, high 0.9850.
Najsłabsze ROI złóż w high: `zloze_zelazo@15,7#1` 0.9149, `zloze_rudy@14,6#0` 0.9150-0.9156, `zloze_sol@16,5#1` 0.9226.
Pozostałe klatki: `FLAT_ITEMS` używa tylko `map_flat`; klatek innych scen nie porównywałem piksel w piksel z bazą.

## Bramki

| bramka | wynik |
|---|---|
| `cargo +1.100.1 test --locked --all-targets` | rc 0; 854 passed, 0 failed, 2 ignored |
| to samo `--features gpu`, `--test-threads=1` | rc 0; 999 passed, 0 failed, 3 ignored, 0 SKIPPED |
| clippy `-D warnings` 1.100.1, bez cech i z `gpu` | rc 0 / rc 0 |
| `cargo fmt --all -- --check` | rc 0 |
| `cargo +1.88.0 check --all-targets --features gpu` | rc 0 |
| `actionlint` 1.7.12, `rust-renderer.yml` | rc 0 |
| `check-web-compare-high.mjs` | rc 0 (66/66) |
| `rust-testy-po-lint.mjs` | 0 naruszeń |
| `bramki-przed-push.mjs --base 93d08ccf9` | szybkie zielone: git-diff-check, i18n-kod-en, web-compare-lokalnie-testy |
| `git merge-tree` z `origin/rust-port-wip/civ3-claude-20261220` (`8634842ed`) | bez konfliktów |

Pominięte: `src-tauri --features gpu3d` i `rust-port/client` (`src` bez zmian), `check-reference.sh`.

## Incydent w moim przebiegu (dotyczy innego tematu)

- Żeby puścić `run.sh` na Mesa 26.2.4, podstawiłem skrypt zamiast `cargo`. Pierwsza wersja przechwytywała też `cargo run` (`engine_inputs`), więc w scenie `borders_multi` test uruchamiał sam siebie w pętli.
- Powstało około 330 procesów i około 12 GB zajętej pamięci. Ubiłem tylko własne procesy (po `CARGO_TARGET_DIR`).
- `dmesg`: o 01:29 UTC OOM zabił 3 procesy, w tym PID 14194, czyli test `gpu_web_compare` z `wt-mgla-lad` (inny temat), oraz `chrome` i drugi `gpu_web_compare`, których właściciela nie ustaliłem.
- Temat `wt-mgla-lad` powinien sprawdzić przebieg z okolic 01:29 UTC i w razie potrzeby go powtórzyć.
- Po poprawce skryptu przerwane sceny powtórzyłem; wyniki w K4 pochodzą z przebiegów bez pętli.

## Uwagi (bez wymaganej poprawki)

- README, to samo miejsce: "A ROI of a small object holds only 4 to 6 SSIM windows" jest uogólnieniem. W `map_flat` 4-6 okien mają ROI soli i rudy, inne 9-36. Można doprecyzować przy okazji ustalenia 1.

## Sprzątanie i dowody

Worktree `eval--D1-CI-MAP-FLAT-20261230-r2`, `wt-ciflat/.target` i root z paczkami Mesa usunięte.
Logi i skrypty (nietrwałe): `/tmp/claude-0/s/218333677448/scratchpad/eval-ciflat-r2/`.

## Kontrakt

ZMIANY/COMMIT: brak zmian Evaluatora; oceniany `eb43bcabb`.
TESTY: jak wyżej.
BLOKADY: brak.
NASTĘPNY KROK: Obrona poprawia ustalenie 1 (tylko README), potem Final Control, integracja i wypchnięcie `-fc`.
DEPLOY/PUSH: NIE WYKONANO
