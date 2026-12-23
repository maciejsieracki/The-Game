# 14-operator-r2 — R-CLAUDE-D5-ENV-VULKAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223
GOAL: W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.
ZMIANY/COMMIT: Zakres rundy 2 (dopisek dispatchu RUNDA 2/5, punkty R2-1, R2-2, R2-3). Jedyna zmiana kodu: `.github/workflows/rust-renderer.yml`, job `linux`: `timeout-minutes: 20` → `30` plus 2-liniowy komentarz z liczbami nad limitem (linie 36–39). Job `msrv` bez zmian (limit 20, patrz K5 niżej). Job `web-compare`, kroki testów, strażnik i nazwy jobów nietknięte. Raport `14-operator-r2.md` w katalogu runs/ tematu. Poza allowlistą: brak; `rust-port/renderer/**`, `gra/`, `WERSJE.md` nietknięte. Commit: patrz sekcja NASTĘPNY KROK (SHA po commicie w raporcie zwrotnym orkiestratora).

## Punkt po punkcie

R2-1 (limit czasu joba linux, msrv przeliczony):
- Linux: `timeout-minutes: 30`, komentarz: „30 (was 20): CI baseline ~13 min + apt ~1 min + full gpu tests on lavapipe 312-331 s = ~20 min, i.e. at the old limit (R2-1, K5).”
- Msrv: pozostaje 20. Przeliczenie na tej samej bazie: baseline 6 min 16 s – 8 min 24 s (CI, job msrv: run 51281450152 = job 158409893622, 07:59:12→08:05:28 = 6 min 16 s; run 51273882111 = job 158384958621, 07:14:47→07:23:11 = 8 min 24 s), apt ~1 min, testy GPU 312–331 s (5,2–5,5 min). Górna granica 8,4 + 1,0 + 5,52 = 14,9 min, zapas 5,08 min. Reguła działu („zmienić tylko, gdy margines jest poniżej 5 min”) nie jest spełniona, więc limit nie zmieniony. Zapas jest tuż nad progiem; patrz BLOKADY.

R2-2 (K5 na właściwej bazie: przyrost = pełny bieg testów GPU, nie różnica od biegu z błędami GL):
- Baseline CI linux: 13 min 00 s – 13 min 34 s (runs 51281450152 i 51273882111, conclusion success, w tym krok „feature gpu” z 53 pominięciami, ok. 364 s).
- apt install mesa-vulkan-drivers libvulkan1: ok. 1 min (szacunek, nie zmierzony na CI).
- Pełny bieg testów GPU na lavapipe: 312,6 s (suma czasów binarek testowych, pomiar Final Control r1), 331 s wall (pomiar Operatora r1).
- Estymata górna: 13,57 + 1,0 + 5,52 = 20,1 min (przy bazie 13,5 min: 20,0 min). Stary limit 20 min zostałby przekroczony lub osiągnięty; limit 30 min daje zapas ok. 9,9 min.
- Estymata jest konserwatywna: dodaje pełny bieg testów GPU do kroku, który w bazie już zawiera kompilację i pomijany bieg; rzeczywisty przyrost jest mniejszy o czas pomijanego biegu. Liczba nie jest pomiarem CI; potwierdzi ją K8 po pushu.

R2-3 (actionlint, git diff --check, replay strażnika):
- `git diff --check`: rc=0, czysto.
- actionlint v1.7.7 (binarka zbudowana poza repo, `scratchpad/tools-bin/actionlint`) na zmienionym pliku: rc=0, bez ostrzeżeń.
- `git diff` ograniczony do: `timeout-minutes` jobu linux + komentarz (3 wiersze dodane, 1 zmieniony). Kod testów, komendy cargo i strażnik bez zmian, więc pełnego biegu 922 testów nie powtarzano (zgodnie z dopiskiem).
- Replay strażnika: dosłowne linie kroków „Tests (feature gpu …)” z workflow (linux: linie 74–79; msrv: linie 106–111; tekst identyczny), `cargo` podmieniony funkcją zwracającą zadany log i kod, uruchomione `bash -e` (jak runner GitHub), RUNNER_TEMP w katalogu scratch:

| Przypadek | Log | Kod cargo | Wynik kroku (linux) | Wynik kroku (msrv) | Oczekiwany |
|---|---|---|---|---|---|
| A | linia `SKIPPED [gpu_rivers]: no GPU adapter` | 0 | rc=1, `::error::` 1× | rc=1, `::error::` 1× | czerwony |
| B | czysty (`922 passed`) | 0 | rc=0 | rc=0 | zielony |
| C | czysty | 101 | rc=101 | rc=101 | czerwony (pipefail) |
| D | SKIPPED | 101 | rc=101 | rc=101 | czerwony |

Wszystkie cztery przypadki zgodne z oczekiwaniem w obu jobach.

Ustalenia rundy 1 nieobjęte dopiskiem (bez zmian, zgodnie z dispatchem): N1 (`gpu_battle_lights.rs:148`, eprintln przechwytywany przez libtest) → kandydat do D1; N2 (nazwa joba „no GPU”) → decyzja właściciela; N3 (`atlas_gpu.rs:101`) → poza allowlistą; N4 (MSRV 1.87 na lavapipe) → do K8.

Uwaga do trailera commita: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja konfiguracji sesji wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` (tak samo jak w commicie 8415647c6). Użyto atrybucji sesji; `Claude-Session` bez zmian. Do potwierdzenia przez orkiestratora.

## Testy i bramki
- actionlint: rc=0.
- git diff --check: rc=0.
- Replay strażnika: 8/8 przypadków zgodnych (linux i msrv × A/B/C/D).
- Pełny bieg cargo: nie wykonywano w tej rundzie (kod bez zmian); prywatny CARGO_TARGET_DIR nie był tworzony.

## Ustalenie K5 (status)
Werdykt Final Control r1 „DO DECYZJI CZŁOWIEKA” został rozstrzygnięty przez dopisek dispatchu (limit 30 dla linux). Zmiana wprowadza ten limit; K5 uznaję za spełnione jako estymację z niepewnością (górna granica 20,1 min wobec limitu 30 min), pomiar dopiero K8.

## BLOKADY
- K8 (przebieg rust-renderer na gałęzi, czas joba linux, brak linii SKIPPED): wymaga pushu i osobnej autoryzacji; NIE WYKONANO.
- Msrv: zapas 5,08 min, tuż nad progiem reguły; MSRV 1.87 nie uruchomiony z lavapipe lokalnie (toolchain 1.87 niezainstalowany w kontenerze). Jeśli K8 pokaże wolniejszy msrv, decyzja o limicie wraca do działu.
- Estymata K5 nie jest pomiarem na CI.
- Trailer commita: patrz uwaga wyżej.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2 (weryfikacja R2-1..R2-3 na commicie rundy 2), następnie Final Control r2. Integracja orkiestratora po FC. Push i K8 wyłącznie po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
