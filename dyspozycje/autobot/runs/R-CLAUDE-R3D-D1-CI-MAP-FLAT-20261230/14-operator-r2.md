# Operator, runda 2/10 — R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230
GOAL: krok web compare w CI zielony, a ROI nadal wykrywa brak lub zły model złoża.

## ZMIANY/COMMIT

Commit `eb43bcabb6b9bf425bb3882c9100ed0d15ecf5dc` na `claude-wip/d1-ci-map-flat` (na `7858043d4`, bez przepisywania historii). Dwa pliki z allowlisty:

- `rust-port/renderer/tests/gpu_web_compare/catalog.rs`: tylko komentarz przy `metal(Rownina, "sol")`.
- `rust-port/renderer/tools/web_compare/README.md`: akapit "Ground under a small object".

Ustalenie 1 (Final Control, runda 1) — naprawione:

- Usunięte zdanie "żaden ROI soli nie sięga pasa dwóch kolorów". Jest: żaden ROI soli nie styka się z pasem łąka/równina; pasy między odcieniami równiny zostają.
- Równina ma w webie 5 odcieni: `gra/src/render/scene.ts:207-208` (`ROWNINA_SHADES`) i `:2331-2335` (wybór per heks), pin `07d2fbd72`.
- Reguła na końcu akapitu: za ROI jeden typ terenu, odcienie tego typu dopuszczalne.
- Dodatkowo zdanie o mechanizmie zawężone: jeden piksel w płaskim oknie "może" rozstrzygać werdykt, gdy heksy różnią się mocno kolorem (wcześniej: każda różnica koloru rozstrzyga).
- Sprostowanie zdania z commita `7858043d4` jest w opisie commita poprawki.

## Uwagi

1. Liczbę z ustalenia ("najgorszy przypadek syntetyczny 0.954") zastąpiłem wartością 0.935. Przy wszystkich pikselach pasa narysowanych w odcieniu przeciwnym do weba `zloze_sol@16,7#4` ma 0.9353, a `#2` 0.9494. 0.954 odpowiada prawdopodobnie innej metodzie (FC podał ją dla `#2`); nie odtworzyłem jej. Wniosek bez zmian: powyżej progu 0.90.
2. W regule dopisałem zastrzeżenie, żeby sprawdzić margines: spotykające się tu odcienie dzieli około 6-15 poziomów luminancji, a niektóre pary z pięciu są dalej od siebie i nie były mierzone.

## TESTY

Nowych przebiegów web compare nie było. Tezy sprawdziłem analizą pikseli na klatkach `map_flat` z rundy 1 (`tmp-ciflat/frames/after-ci`, `after-noble`); wyliczone SSIM stanu faktycznego zgadzają się z logami.

| ROI `zloze_sol@16,7` | piksele pasa odcieni | SSIM 26.2.4 | najgorszy syntetyczny |
|---|---|---|---|
| #0 | 9 | 0.9948 | 0.9948 |
| #1 | 1 | 0.9947 | 0.9947 |
| #2 | 27 | 0.9728 | 0.9494 |
| #3 | 0 | 0.9964 | 0.9964 |
| #4 | 13 | 0.9372 | 0.9353 |

- Luminancja par odcieni w ROI: 6.2 / 8.3 / 14.5.
- `#2`: 6 pikseli, w których Mesa 26.2.4 różni się i od weba, i od 25.2.8.

| bramka | wynik |
|---|---|
| `cargo fmt --all -- --check` (rust-port/renderer) | rc 0 |
| `node tools/bramki-przed-push.mjs` (po commicie), także `--base 93d08ccf9` | rc 0; zielone git-diff-check, i18n-kod-en, web-compare-lokalnie-testy |
| `git diff --check` przed commitem i `git diff --check 93d08ccf9 HEAD` | rc 0 |

Pominięte: testy, clippy, `run.sh` i pozostałe długie bramki (zmiana tylko w komentarzu i README; wyniki z rundy 1 dotyczą tego samego kodu). `.target` nie powstał.

## BLOKADY

Brak.

## RUNDY

2/10.

## NASTĘPNY KROK

Evaluator, potem Final Control, integracja i wypchnięcie `-fc`. Zielone CI potwierdzi dopiero wypchnięcie.

DEPLOY/PUSH: NIE WYKONANO
