# Evaluator, runda 1/10 — R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230
GOAL: krok web compare w CI zielony, a ROI nadal wykrywa brak lub zły model złoża.
RUNDY: 1/10

Oceniany commit: `7858043d49e6c824bc71cd7983395f231f18bee5` (gałąź `claude-wip/d1-ci-map-flat`).
Kodu nie poprawiałem i nie commitowałem. Wad do naprawy przez Obronę nie znalazłem.

## ZMIANY/COMMIT

Diff `93d08ccf9..7858043d4` to 3 pliki, wszystkie z allowlisty:

- `dyspozycje/autobot/runs/<ID>/00-dispatch.md`,
- `rust-port/renderer/tests/gpu_web_compare/catalog.rs`: tylko `metal(Laka, "sol")` -> `metal(Rownina, "sol")` w `FLAT_ITEMS`, z komentarzem po angielsku,
- `rust-port/renderer/tools/web_compare/README.md`: akapit o nakładaniu pryzmów i dwa wiersze tabeli.

Progi, `src`, workflow i referencja są bez zmian. 26 prostokątów ROI w `scene.json` przed i po jest identycznych.
Na klatkach web i Rust zmieniły się tylko piksele w okolicy heksu (16,7): x 346-466, y 171-277.

## TESTY (własny świeży worktree, własny kontener)

Środowisko CI: `ubuntu:26.04`, `mesa-vulkan-drivers 26.2.4-1ubuntu1~26.04.1`, `libllvm22 22.1.2`, wariant amd64v3.
Różnica względem CI: Chromium 159 zamiast 149 (CDN Playwright zablokowany przez proxy).

### Kryterium 1: mechanizm

- Przed zmianą (katalog z bazy) wszystkie linie `ROI`, `MASKED` i `FULL` sceny `map_flat` są identyczne z logiem CI (job 163469898664): 29/29 w medium i 29/29 w high, 0 różnic.
- Lokalnie (Mesa 25.2.8) przed zmianą: `zloze_sol@16,7#1` 0.9973, rc 0.
- W ROI #1 między Mesa 25.2.8 a 26.2.4 różni się dokładnie 1 piksel, (367,185): [46,106,22] w 26.2.4 (łąka), [110,157,55] w 25.2.8 i w webie (równina).
- Własny rzut promieni (pryzmy R = 1.008, y = 0.46, kamera z logu): piksel (367,185) leży w pasie nakładania (16,6) równina / (16,7) łąka.
- Całe klatki: 323 z 323 pikseli różnych o ponad 48 leży w pasach dwóch terenów (pasy to 0.57% klatki).
- Web: `gra/src/render/scene.ts` przy pinie `07d2fbd72` ma `R * 1.008`. Sól może leżeć na każdym suchym lądzie przy wybrzeżu (`gra/src/map/gen-helpers.ts:12167-12177`), więc równina jest zgodna z grą.

### Kryterium 2: naprawa

- ROI soli przed zmianą mają w pasach dwóch kolorów: #0 9, #1 1, #2 12, #4 13 pikseli. Po zmianie 0 we wszystkich.
- ROI #0..#4 po zmianie (CI medium): 0.9948 / 0.9947 / 0.9728 / 0.9964 / 0.9372.

### Kryterium 3: negatywy (środowisko CI, ROI soli, SSIM #0..#4)

| negatyw | medium | high |
|---|---|---|
| brak | 0.32-0.63 | 0.35-0.66 |
| zloto | 0.08-0.49 | 0.13-0.53 |
| cyna | 0.15-0.40 | 0.19-0.42 |
| miedz | 0.15-0.63 | 0.23-0.65 |
| zelazo | 0.04-0.39 | 0.09-0.40 |
| glina (dodatkowy) | 0.32-0.55 | 0.35-0.65 |

Wszystkie FAIL. Brak `farma@15,8` też czerwony: 0.6181 / 0.6333 (CI), 0.5978 / 0.6392 (lokalnie).
`wegiel` nie ma modelu (panika testu, rc 101), więc nie jest negatywem.

### Kryterium 4: `run.sh`, 66 scen

| środowisko | medium | high |
|---|---|---|
| lokalne (Mesa 25.2.8) | rc 0 | rc 0 |
| jak CI (Mesa 26.2.4) | 65/66, potem `siege` rc 0 | 65/66, potem `siege` rc 0 |

`siege` w pierwszym przebiegu w kontenerze było czerwone, bo w moim obrazie brakowało fontu DejaVu (inny glif mieczy w Chromium).
Po doinstalowaniu `fonts-dejavu-core` scena przechodzi, a liczby zgadzają się z CI. To wada mojego środowiska, nie commita.

Marginesy (środowisko CI):

- `zloze_sol@16,7#1`: medium 0.9947, high 0.9850.
- Najsłabszy ROI soli: medium #4 0.9372, high #2 0.9656.
- Najsłabsze ROI złóż w high: `zloze_zelazo@15,7#1` 0.9149, `zloze_rudy@14,6#0` 0.9156, `zloze_sol@16,5#1` 0.9226.

Pozostałe klatki: kod zmienia tylko `FLAT_ITEMS`, używane wyłącznie przez `map_flat`.
Różnice względem logu CI w innych scenach (do 0.0092, głównie etykiety i żetony) pochodzą ze środowiska odtworzenia.

Wiersze README (`farma@15,8`, `zloze_sol@16,7`) sprawdzone z moim lokalnym przebiegiem: wszystkie liczby i marginesy się zgadzają.

### Kryterium 5: ryzyko CI

- Odtworzenie zgodne liczbowo z logiem CI potwierdzone niezależnie.
- Ostatnie runy wip 52839378888 i 52863553585 (po scaleniu D1-47+48) są czerwone wyłącznie na `map_flat` / `zloze_sol@16,7#1` 0.8906.
- `git merge-tree` commita z `origin/rust-port-wip/civ3-claude-20261220` (`739b7ea5b`) przechodzi bez konfliktów. Stanu po scaleniu nie uruchamiałem.
- Zielonego CI nie twierdzę przed wypchnięciem `-fc`.

### Bramki

| bramka | wynik |
|---|---|
| `cargo test --locked --all-targets` | rc 0; 854 passed, 0 failed, 2 ignored |
| `cargo test --features gpu -- --test-threads=1` | rc 0; 999 passed, 0 failed, 3 ignored, 0 SKIPPED |
| `clippy -D warnings` 1.100.1, bez cech i z `gpu` | rc 0, rc 0 |
| `cargo fmt --all -- --check` | rc 0 |
| `cargo +1.88 check --all-targets --features gpu` | rc 0 |
| `node tools/check-web-compare-high.mjs` | rc 0 (66/66) |
| `node tools/bramki-przed-push.mjs` (szybkie) | zielone: git-diff-check, i18n-kod-en, web-compare-lokalnie-testy |
| `git diff --check 93d08ccf9 HEAD` | rc 0 |

Pominięte: `src-tauri --features gpu3d` i `rust-port/client` (dispatch wymaga ich po zmianie `src`), `actionlint` (brak narzędzia, workflow bez zmian), `check-reference.sh` (bez zmian, robi CI).

## Uwagi (nieblokujące, bez poprawek w tej rundzie)

1. `farma@15,8` straciła zapas: 0.9889 -> 0.9573 (CI), 0.9873 -> 0.9391 (lokalnie). Sięga teraz pasa dwóch kolorów.
   Przy odwróceniu 22 pikseli jasnego pasa mam 0.9321, jak Operator. Po dodaniu 10 pikseli ciemniejszego odcienia łąki (32 razem) 0.9290.
   Raport Operatora pisze "wszystkie 22 piksele pasa"; geometrycznie pas w tym ROI ma 34 piksele. Werdykt to nie zmienia (PASS z zapasem 0.029).
2. Znacznik soli na łące nie jest już oceniany; model jest ten sam, inne tylko tło.
3. Poza zakresem: inne ROI scen nadal przecinają pasy dwóch kolorów (np. `farma@16,6`, `zloze_konie@14,8`), więc nowa Mesa może je ruszyć. Obecnie przechodzą.

## Sprzątanie i dowody

Worktree `eval--D1-CI-MAP-FLAT-20261230-r1`, `wt-ciflat/.target`, kontener, obrazy i mój `dockerd` usunięte lub zatrzymane.
Logi i skrypty (nietrwałe): `/tmp/claude-0/s/218333677448/scratchpad/eval-ciflat-data/`.

## BLOKADY

Brak.

## NASTĘPNY KROK

Final Control. Zielone CI potwierdza się po wypchnięciu `-fc`.

DEPLOY/PUSH: NIE WYKONANO
