# 12-obrona-r1 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręczny przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera; strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary. Ta runda: usunąć cztery zarzuty Evaluatora z 11-evaluator-r1.md (jeden ważny, trzy drobne) bez zmiany zakresu.
ZMIANY/COMMIT: commit poprawki `c5ff93636653caaaffe3c4fded6eb620b2a06a2d` (gałąź `claude-wip/d5-ignorowane-3d`, rodzic `e893f36b1c`). Allowlista: `.github/workflows/tauri-gpu3d.yml`, `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, katalog runu. Bez zmian w kodzie Rust, `Cargo.toml`, `Cargo.lock`, `gra/`, bez push, merge i PR. Plik `11-evaluator-r1.md` jest nieśledzony w worktree i nie jest częścią tego commita.

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — `concurrency` rozdzielone. `.github/workflows/tauri-gpu3d.yml:125-128`: `group: tauri-gpu3d-${{ github.workflow }}-${{ github.ref }}-${{ inputs.testy_ignorowane && 'reczny' || 'auto' }}`, `cancel-in-progress: true` bez zmiany. Ręczny przebieg z `testy_ignorowane=true` ma grupę `…-reczny`, więc push na tę gałąź (grupa `…-auto`) go nie anuluje, a on nie anuluje push-gate. Na push i pull_request `inputs` jest puste, więc grupa to `…-auto`, jak wcześniej. Ręczny dispatch bez flagi też trafia do `…-auto` (zgodnie z proponowaną poprawką Evaluatora), więc nadal może anulować push tej gałęzi. Dowód: `actionlint .github/workflows/tauri-gpu3d.yml` exit 0. Zdanie do raportu: ręczny przebieg `testy_ignorowane=true` nie anuluje push-gate i nie jest anulowany przez push ani przez PR na tej gałęzi; ręczny dispatch bez flagi zachowuje się jak push i może go anulować.

2. PRZYJMUJĘ — limit joba podniesiony. `.github/workflows/tauri-gpu3d.yml:273-281`: `timeout-minutes: 360` (maksimum hostowanych runnerów), komentarz liczy: 14 × 900 s = 210 min na testy, plus budowy (każda z limitem 3600 s, poprawka 3), apt, instalacja Rust. Dowód: `grep -n "timeout-minutes" .github/workflows/tauri-gpu3d.yml` pokazuje 30 (job gpu3d, bez zmiany) i 360 (job ignorowane); test `tools/gpu3d-czasy.test.mjs` (sprawdza `timeout-minutes: 30`) przechodzi w pełnym zestawie. Ryzyko resztkowe: przy sumie budów powyżej 150 min łącznie job nadal przekroczy limit i Step Summary przepadnie. Tego nie zmierzono na runnerze. Wariant „zapis do GITHUB_STEP_SUMMARY po każdym teście” nie został wdrożony, bo zmieniałby kształt pliku poza zarzutem.

3. PRZYJMUJĘ — limit budowy. `tools/ignorowane-testy.mjs`: nowa stała `LIMIT_BUDOWY_SEKUND = 3600` (eksport), `zbuduj` w `uruchomPrawdziwie` wywołuje `spawnSync(cmd, args, { …, timeout: LIMIT_BUDOWY_SEKUND * 1000 })` i przelicza wynik przez nową funkcję `wynikBudowy(r)`: przy `r.error.code === 'ETIMEDOUT'` zwraca `kod: 124` i `stderr: "przekroczono limit budowy 3600 s"`. Przekroczenie kończy się więc FAIL całej grupy (`kompilacja nie przeszla (kod 124): …`), a inne grupy dalej się wykonują. Dowód: test `wynikBudowy: a build cut off by its time limit is exit 124 with a named reason` (`tools/ignorowane-testy.test.mjs`) przechodzi; ręczna weryfikacja `spawnSync('sleep',['10'],{timeout:1000})` daje `error.code=ETIMEDOUT`, `status=null`, `signal=SIGTERM`, a `wynikBudowy` daje `{"kod":124,"stderr":"przekroczono limit budowy 1 s"}`. Ryzyko resztkowe: `spawnSync` zabija tylko bezpośredni proces cargo, procesy `rustc` mogą zostać osierocone do końca joba. Nie wpływa to na wynik (grupa jest już czerwona, jej testy się nie uruchamiają), ale zużywa CPU do końca joba.

4. PRZYJMUJĘ — znacznik obcięcia. `tools/ignorowane-testy.mjs`, `formatujPodsumowanie`: `.slice(0, 80)` zastąpione stałą `LIMIT_LINII_POMIARU = 80`; nadwyżka jest liczona i dopisywana jako `(obcieto N linii pomiaru, limit 80 na test)`. Dowód: test `formatujPodsumowanie: lines over the per-test limit are counted in a marker, not dropped silently` przechodzi. Dla 85 linii pomiaru wynik zawiera linie 0–79, nie zawiera linii 80, a znacznik to `(obcieto 5 linii pomiaru, limit 80 na test)`. Dziś najdłuższy blok to 42 linie (T03 wg Evaluatora), więc żadnego obcięcia w realnym przebiegu nie ma.

## TESTY

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 502 z 502 zielone (500 przed poprawką + 2 nowe).
- `node --test tools/ignorowane-testy.test.mjs`: 19 z 19 (17 przed poprawką + 2 nowe).
- `node tools/ignorowane-testy.mjs --straznik`: exit 0, `OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem`.
- `actionlint .github/workflows/tauri-gpu3d.yml`: exit 0.
- Strażniki workflow: `tools/rust-testy-po-lint.mjs`, `tools/rust-lint-coverage.mjs`, `tools/cargo-locked-check.mjs`, `tools/cargo-lock-wersje.mjs`, `tools/msrv-spojnosc.mjs`: exit 0 każdy.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9`: 0 trafień, 24 ostrzeżenia (nie blokują). Jedno ostrzeżenie dotyczy identyfikatora `sprawdzListe` w `tools/ignorowane-testy.test.mjs:204`, czyli w teście, którego ta runda nie zmieniała.
- `git diff --check`: exit 0.
- Cargo nie był uruchamiany: poprawka nie dotyka kodu Rust, `Cargo.toml` ani `Cargo.lock`. Nie powstał katalog `.target`, nie było `npm ci`, nie uruchamiano natywnej aplikacji Tauri.

Uwaga do samooszukiwania: nie uruchamiano żadnego testu `#[ignore]` w tej rundzie (to nie była praca G2), więc nowego wyniku pomiarów nie ma. Wynik G2 z 11-evaluator-r1.md dotyczy kodu sprzed tej poprawki. W tej rundzie zmieniono `zbuduj` (limit czasu budowy i `wynikBudowy`) oraz formatowanie pomiarów; `uruchomTest`, `ocenWynik` i liczenie zielonych nie zmieniono.

## BLOKADY

Brak blokad technicznych. Ryzyka resztkowe: limit 360 min (pkt 2), osierocone procesy rustc po przekroczeniu limitu budowy (pkt 3), ręczny dispatch bez flagi w grupie `auto` (pkt 1).

## RUNDY

1/5 (obrona po ocenie rundy 1; zarzuty 1–4 z 11-evaluator-r1.md).

## NASTĘPNY KROK

Evaluator r2 (ta sama gałąź, to samo ID) i Final Control. Przed oceną wymagany jest diff od `e893f36b1c` do commita poprawki. Bez push: przebieg ręczny joba `ignorowane` dopiero po push przez właściciela.

DEPLOY/PUSH: NIE WYKONANO
