# EVALUATOR, runda 1: R-CLAUDE-R3D-D1-GPU-KOMUNIKATY-CLOUDS-HIGH-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-GPU-KOMUNIKATY-CLOUDS-HIGH-20261223
GOAL: każde pominięcie testu GPU widoczne w zwykłym logu cargo test, komunikaty o adapterze prawdziwe, run.sh all w high z rc=0 bez ukrywania różnicy.

Wszystkie pięć kryteriów końca jest spełnione. Wad do naprawy w zakresie allowlisty nie ma. Zostaje jeden nieprawdziwy komentarz poza allowlistą (uwaga 1), który wymaga decyzji orkiestratora.

## ZMIANY/COMMIT

Oceniany commit: `13a48f7a7abbc70c76a260d9369844b01a933078`. Przeczytany cały diff względem bazy 95123339: 11 plików Operatora i plik dispatchu, wszystkie z allowlisty. W `src/raster/atlas/gpu.rs` zmienione są tylko komentarze, w `rust-renderer.yml` tylko lista high, liczby i komentarze web_compare. Progi, `gpu_web_compare.rs` i lista scen bez zmian. Kodu nie zmieniałem.

## KRYTERIA (pomiar własny, świeży worktree)

| nr | wynik | dowód |
|---|---|---|
| 1 | spełnione | cargo test z gpu bez adaptera i bez `--nocapture`: 58 linii SKIPPED, w tym oba testy pikselowe z `gpu_battle_lights.rs` z nazwą. W `tests/*.rs` nie ma już pominięcia przez `eprintln!`. Stanu PRZED nie powtarzałem; log Operatora ma tam 0 linii SKIPPED |
| 2 | spełnione | `upload_and_read_back_every_level` bez `#[ignore]`: z adapterem przechodzi bez SKIPPED, bez adaptera pisze SKIPPED. Inny błąd adaptera to panic. Nagłówki zgodne ze stanem |
| 3 | spełnione | run.sh all high: rc=0, 35 z 35 scen porównanych, 35 razy REFERENCE PASS (33 z samples=4, 2 z samples=0). Żadna scena nie jest pominięta |
| 4 | spełnione | tabela prób niżej, `check-reference.sh` rc=0 (zawiera testy node) |
| 5 | spełnione | run.sh all medium: rc=0, 35 z 35. Lista high ma chmury na końcu, liczby 33 z 35 się zgadzają, README zgodne |

Pomiar chmur w high, zgodny z raportem Operatora (kadr maskowany MAE / BAD% / SSIM):

- `clouds_low`: 0.1234 / 0.1336 / 0.9978, 34 ROI, wszystkie PASS.
- `clouds_medium`: 0.1370 / 0.1074 / 0.9980, 87 ROI, wszystkie PASS.
- Rust rysuje obie sceny z `msaa samples=1`, pozostałe 33 z 4.

Reguła liczby próbek zgadza się z pinem web: `resolveRenderPreset` w `mapRenderStyle.ts` daje `antialias: true` tylko dla `high`.

### Negatywy w high

| negatyw | clouds_low | clouds_medium |
|---|---|---|
| WEB_COMPARE_DROP_OBJECT=1 | FAIL (cloud@0#0 SSIM 0.7542) | FAIL (0.7541) |
| WEB_COMPARE_WRONG_CLOUDS=1 | FAIL | FAIL |

Oba przebiegi rc=1. W negatywie DROP_OBJECT referencja ma PASS w obu scenach, więc FAIL pochodzi z obrazu.

### Próby kontroli referencji (prawdziwa strona, high)

| próba | wynik |
|---|---|
| clouds_low, web z wymuszonym MSAA | FAIL: samples 4, oczekiwane 0 |
| clouds_medium, web z wymuszonym MSAA | FAIL: samples 4, oczekiwane 0 |
| clouds, web bez MSAA | FAIL: samples 0, oczekiwane 4 |
| cities z `opts.renderQuality: medium` | FAIL: jakość i liczba próbek |
| clouds_low na SwiftShader | FAIL: zły rasteryzator |
| clouds_low bez sterownika EGL | FAIL: brak kontekstu WebGL |

W pierwszych pięciu próbach kadr i ROI mieściły się w progach, więc zatrzymała je wyłącznie kontrola referencji.

## TESTY

| bramka | wynik |
|---|---|
| cargo fmt --check | rc=0 |
| clippy -D warnings, bez cech i z gpu | rc=0, rc=0 |
| cargo test bez cech | 829 passed, 0 failed, 2 ignored |
| cargo test z gpu, --test-threads=1 | 950 passed, 0 failed, 3 ignored, SKIPPED 0 |
| cargo test z gpu bez adaptera | 950 passed, 0 failed, 3 ignored, SKIPPED 58 |
| run.sh all medium / high | rc=0 / rc=0 |
| check-reference.sh | rc=0 |
| actionlint 1.7.12, git diff --check | czysto |

Nie sprawdzone samodzielnie: identyczność klatek PRZED i PO co do bajtu (nie budowałem bazy). Z diffu: kod rysujący Rusta jest bez zmian, a `entry.ts` dopisuje tylko odczyt opcji do obiektu `__GL`. Workflow nie był uruchomiony na GitHubie.

## UWAGI (nie blokują)

1. `.github/workflows/rust-renderer.yml`, komentarz w nagłówku („Known gap: an `eprintln!` skip inside a passing test ... (tests/gpu_battle_lights.rs)”) jest po tej zmianie nieprawdziwy. Allowlista dopuszcza w tym pliku tylko listę high oraz liczby i komentarze web_compare, więc Operator słusznie go nie ruszył i zgłosił. Orkiestrator: usunąć to zdanie przy integracji albo rozszerzyć allowlistę.
2. `fog_edge` i `shore` przechodzą w high także u mnie, a nie ma ich na liście high w CI. Dispatch mówi tylko o chmurach; to kandydat na osobny temat.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
