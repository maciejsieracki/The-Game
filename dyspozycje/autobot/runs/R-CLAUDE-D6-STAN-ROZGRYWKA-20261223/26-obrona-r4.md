# 26 — Obrona r4 (odpowiedź na zarzut 15)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: poprawić legendę ścieżek w `13-plan-zbiorczy.md:11`, tak aby `data/*.json` wskazywało `rust-port/engine/data/`, a `data/*.rs` wskazywało `rust-port/engine/src/data/`; bez zmiany numerów linii w odwołaniach; bez zmian kodu.

Guard: `git log -1` = `b50f32c6`; `git status --short` przed zmianą pusty (OK).

ZMIANY/COMMIT (allowlista: katalog runu):
- `13-plan-zbiorczy.md:11` (zarzut 15): legenda `data/…` → `data/*.rs` = `src/data/*.rs`, `data/*.json` = `data/*.json` z dopiskiem, że JSON leży w `rust-port/engine/data/`. Zmieniona jedna linia; `wc -l` = 154 przed i po, `diff` pokazuje tylko `11c11`.
- `26-obrona-r4.md` (ten raport, nowy).
- Commit na `claude-wip/d6-stan-rozgrywka`, bez push.

DOWÓD ZARZUTU 15 (odczyt w bazie `5aa0efdb9`):
- `git ls-tree` `rust-port/engine/data/`: zawiera `units.json`, `econ-params.json`, `counters.json`.
- `git ls-tree` `rust-port/engine/src/data/`: same pliki `.rs` (`entity_ids.rs`, `economy_society.rs`, ...), brak `.json`.
- `units.json:743` = `"Jednostka": "Falanga",`; `econ-params.json:655` = `"ai_rush_jednostka_rezerwa_zlota": {`; `:662` = `"ai_rush_jednostka_max_na_ture": {`. Numery zgodne z odwołaniami.

TESTY:
- `git diff --check`: rc=0.
- Zakres diffu względem `5aa0efdb9` (`git diff --name-only`): po wszystkich plikach poza katalogiem runu brak wpisów.
- Rozwiązywanie ścieżek z `13-plan-zbiorczy.md` po nowej legendzie: `rust-port/engine/data/econ-params.json`, `rust-port/engine/data/units.json`, `rust-port/engine/src/data/economy_society.rs`, `rust-port/engine/src/data/entity_ids.rs` = OK (istnieją w bazie). Wszystkie `data/` w planie pasują do tych czterech plików.
- Cargo: NIE_ZMIERZONO (temat tylko do odczytu, zgodnie z dispatchem).

BLOKADY: brak. Zarzut 15 przyjęty i poprawiony.

Zastrzeżenia (NIE_SPRAWDZONO): nie sprawdzałem, czy `units.json:743` jest pierwszą linią wpisu Falanga, a nie polem wewnątrz niego. Odwołanie wskazuje linię z polem `Jednostka`; zarzut tego nie kwestionuje. Odwołania `10c-operator-r1.md:52-58,102` nie były edytowane (poza zakresem tej poprawki); po zmianie legendy w `13` ich ścieżki `data/…` rozstrzygają się przez legendę planu.

RUNDY: 4/5 (Obrona r4). Ostatni werdykt: zarzut 15 od Evaluatora r4 (ten sam ID).
NASTĘPNY KROK: Evaluator (ten sam ID) sprawdza `13-plan-zbiorczy.md:11`; Final Control wydaje werdykt dla punktów 1–10 i sprawdza co najmniej 15 odwołań plik:linia po obu stronach.
DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5 (effort: high)
