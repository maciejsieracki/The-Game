# Obrona, runda 2/10 — R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230
GOAL: krok web compare w CI zielony, a ROI nadal wykrywa brak lub zły model złoża.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — przeliczyłem własnym skryptem na klatkach sprzed zmiany (`tmp-ciflat/frames/ci`, (16,7) = łąka). Różnice luminancji łąka/równina w ROI soli to 52.8 i 38.4: `#0` 9 px po 52.8; `#1` 1 px po 52.8; `#2` 6 px po 52.8 i 6 px po 38.4; `#3` 0; `#4` 13 px po 38.4. Kolory z klatki web: łąka (46,106,22), równina (94,143,42) i (110,157,55). Poprawione w `rust-port/renderer/tools/web_compare/README.md:1909`: "against about 38 to 53 between meadow and plain at these ROIs before the move". Dopisek "before the move" dlatego, że po przeniesieniu znacznika żaden ROI soli nie styka się z pasem łąka/równina. Wniosek akapitu bez zmian. Sprostowanie liczby "45-53" z `eb43bcabb` jest w opisie nowego commita, historia nieprzepisana.

## Zmiana ponad zarzut (z uwagi Evaluatora bez wymaganej poprawki)

`README.md:1899-1900`: zdanie "A ROI of a small object holds only 4 to 6 SSIM windows" zawęziłem do "In `map_flat` the ROIs of the salt and ore markers hold only 4 to 6 SSIM windows". Sprawdzone w `tmp-ciflat/after-ci.log`: sól 4 i 6, ruda 4, pozostałe ROI 9-36.

## ZMIANY/COMMIT

Commit `19625399fb34331731d1511908304e122903cbd5` na `claude-wip/d1-ci-map-flat` (na `eb43bcabb`). Jeden plik z allowlisty: `rust-port/renderer/tools/web_compare/README.md` (7 linii zamienionych, w tym przełamanie wierszy akapitu). Kod, sceny, ROI, progi i `gra/` bez zmian.

## TESTY

| bramka | wynik |
|---|---|
| `git diff --check` przed commitem | rc 0 |
| `git diff --check 93d08ccf9 HEAD` | rc 0 |
| `node tools/bramki-przed-push.mjs`, także `--base 93d08ccf9` | rc 0; zielone git-diff-check, i18n-kod-en, web-compare-lokalnie-testy |

Pominięte: testy cargo, clippy, `run.sh` i pozostałe długie bramki (zmiana tylko w README). Bramki długie i tylko-CI zgłoszone przez skrypt jako NIE URUCHOMIONO. `.target` nie powstał.

## BLOKADY

Brak.

## RUNDY

2/10.

## NASTĘPNY KROK

Final Control, potem integracja i wypchnięcie `-fc`. Zielone CI potwierdzi dopiero wypchnięcie.

DEPLOY/PUSH: NIE WYKONANO
