# OPERATOR, runda 3

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: Cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach mają dowiedzioną przyczynę i znikają, wąski margines `borders` ma dowiedzioną przyczynę.
ZMIANY/COMMIT: eec72d508e0dbbe55f635ce21e7c5abece154eb2 (na 4ad9dce479d591a76f254fa20e1dd0b5669096b9). Jeden plik z allowlisty, jedna linia komentarza.

## Ustalenie Final Control

1. Naprawione. `.github/workflows/rust-renderer.yml:224` ma teraz `three units_era* (0.62-0.63 / 0.9871-0.9873, worst ROI SSIM 0.9690)`. Podstawa: pomiar high z raportu 17 (units_era 0,6298, units_era_b 0,6247, units_era_c 0,6261). Najgorsze ROI 0.9690 zgadza się z README:154 i README:634 (unit@12,5).

TESTY:
- actionlint 1.7.12 na `rust-renderer.yml`: rc=0 (lokalnie bez shellcheck, więc bloki `run:` niesprawdzone; diff ich nie zmienia).
- `git diff --check`, przed commitem i na HEAD~1..HEAD: rc=0.
- Bramki cargo i `run.sh` pominięte: zmiana dotyczy wyłącznie komentarza, zgodnie z ustaleniem Final Control. Ostatnie wyniki tych bramek są w raporcie 17, dla stanu 4ad9dce4.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator i Final Control sprawdzają tę jedną linię, potem integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
