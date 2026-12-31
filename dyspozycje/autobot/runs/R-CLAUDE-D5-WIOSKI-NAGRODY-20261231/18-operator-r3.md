# 18-operator-r3 — R-CLAUDE-D5-WIOSKI-NAGRODY-20261231

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231
GOAL: Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).
RUNDA: 3/10 (poprawka ustaleń Final Control r2; ta sama gałąź claude-wip/d5-wioski, to samo ID)
COMMIT KODU: patrz pole ZMIANY/COMMIT (SHA commita tej rundy w statusie końcowym)
BAZA KODU: 2b4b7b7adc (HEAD przed rundą 3)

## Ustalenia Final Control r2 i wykonane poprawki

1. PRZYJĘTE, wykonane. Numery ostrzeżeń `check-new-code-en` w raportach poprawione na 77, 92, 162, 217 (`rust-port/engine/tests/village_rewards_web_vectors.rs`); w `16-obrona-r2.md` zamiast 69, 84, 154, 209. Weryfikacja: `grep -n "jednostka"` na pliku trafia w linie 77, 92, 162, 217. Liczba 4 zostaje.
2. PRZYJĘTE, wykonane. `rust-port/engine/tests/village_rewards_web_vectors/gen.mjs:221`: pole `sources.checkVillageRewardAt` zmienione z `gra/src/main.ts:31794-31993` na `gra/src/main.ts:31794-31972`. Weryfikacja w pinie 07d2fbd72: linia 31794 to `function checkVillageRewardAt(...)`, linia 31972 to zamykające `}` tej funkcji. `vectors.json` zregenerowany (`ESBUILD=<esbuild 0.25.10>/node_modules/esbuild node gen.mjs vectors.json`, EXIT 0, `pick=24 gold=15 exclude=24 spawn=6`). `git diff` na `vectors.json`: 1 linia zmieniona (linia 70, `checkVillageRewardAt`), nic więcej.
3. DO DECYZJI ORKIESTRATORA (poza zakresem poprawki, nie wykonano). K1 w sensie „wejście AI i człowieka z wektorem zachowania” (K1c) pozostaje NIESPEŁNIONE. Gałęzie G1-G9 mają kotwice tekstowe w pinie, nie wektory zachowania, bo logika leży w `gra/src/main.ts`, którego nie da się uruchomić w node. Operator nie rozstrzyga tego sam: przyjęcie kotwic jako pokrycia K1 albo poszerzenie allowlisty o wyciągnięcie logiki z `gra/` (poza allowlistą obecnego tematu, wymaga zmiany zakresu przez orkiestratora).

## ZMIANY/COMMIT

Pliki zmienione w tej rundzie (allowlista: `rust-port/engine/tests/**`, katalog runu):
- `rust-port/engine/tests/village_rewards_web_vectors/gen.mjs` (1 linia, zakres `checkVillageRewardAt`);
- `rust-port/engine/tests/village_rewards_web_vectors/vectors.json` (1 linia, ten sam klucz);
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/16-obrona-r2.md` (numery ostrzeżeń 77, 92, 162, 217);
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/18-operator-r3.md` (ten raport).
Nie zmieniano: `gra/`, `src/`, `docs/`, `WERSJE.md`, `Cargo.toml`, pliki `11-evaluator-r1.md` i `15-evaluator-r2.md` (nieśledzone, poza commitem).

## TESTY

Środowisko: `CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-wioski/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`, `cargo +1.100.1`. Katalog `.target` usunięty po bramkach.

- Regeneracja `vectors.json` — EXIT 0 (pkt 2).
- `cargo +1.100.1 test --locked --test suite_g06 village_rewards` — 7 passed, 0 failed, EXIT 0 (w tym `web_branch_anchors_cover_every_gap_path`).
- `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings` — EXIT 0.
- `rustfmt --edition 2021 --check` na pliku testu — EXIT 0.
- `python3 rust-port/engine/tests/suites/generate.py --check` — OK, EXIT 0.
- `git diff --check` — EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --own-branch claude-wip/d5-wioski` — `0 hit(s); 4 warning(s)`, EXIT 0 (ostrzeżenia: `village_rewards_web_vectors.rs:77, 92, 162, 217`).
- `suite_guard` nie uruchomiono w tej rundzie: zmiana dotyczy wyłącznie wartości tekstowej źródła w generatorze i jednej linii w JSON; suite_guard przeszedł w rundzie 2 na tym samym zestawie plików testowych poza tymi dwiema liniami.

## BLOKADY

- K1c (wejście AI i człowieka z wektorem zachowania, G1-G9) nie jest spełnione w allowliście tematu. Wymagana decyzja orkiestratora (pkt 3).
- Naprawa silnika (nagroda z wioski w porcie, `rust-port/engine/src/domain/playable.rs:510` `villageRewardsEnabled:NOT_IMPLEMENTED`) poza zakresem, do zgłoszenia w D6 zgodnie z K2.

## RUNDY

3/10. Poprzedni werdykt: Final Control r2 (ustalenia 1-2 do naprawy, 3 do decyzji orkiestratora).

## NASTĘPNY KROK

Final Control r3 (ta sama gałąź, nowy commit). Równolegle orkiestrator rozstrzyga zakres K1c: (a) przyjąć kotwice G1-G9 jako pokrycie K1, albo (b) zmienić zakres tematu, tak by logika gałęzi została wyciągnięta z `gra/` (osobny temat, poza tą allowlistą). Bez integracji, bez merge, bez push.

DEPLOY/PUSH: NIE WYKONANO
