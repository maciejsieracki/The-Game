# 00-dispatch — R-CLAUDE-FIELD-POWER-DTO-A1-20261221 (implementacja część A1, SONNET)

GOAL: wg rozpoznania dyspozycje/autobot/runs/R-CLAUDE-DTO-NAZWY-PLONY-ROZPOZNANIE-20261221/raport-1*.md (plan TILE-YIELD-DTO A1):
dodać w porcie `FieldPowerDto` dla jednostki/stosu (odpowiednik webowego fieldPower: gra/src/ui/hexContextTooltip.ts:827-857 + unit-power.ts:113 przy pinie 07d2fbd72;
sprawdź dokładne ścieżki `git show 07d2fbd72:<path>`) z builderem w rust-port (view-model lub engine — tam, gdzie żyje field_power / StackViewDto.field_power_m),
oraz zapytanie w moście (bridge) zwracające ten DTO dla wskazanej jednostki/stosu. Kształt pól 1:1 jak typ TS w froncie (jeśli już istnieje — zgodność).
Bez zależności od terenu/rzek (A2 po MAPGEN-E1/D2). Testy: wektory z weba (generator na pinie, wzorem innych tematów) lub istniejące wektory field_power; test kontraktowy bridge.
Allowlista: rust-port/view-model/**, rust-port/engine/src/bridge.rs, rust-port/engine/tests/bridge_contract.rs, nowe tests/* dla tego DTO.
NIE ruszaj playable.rs, first_city.rs, save_load.rs, mapgen/* (trwające SESJA-AI-C-A, MAPGEN-M07E1-A). Front = część B osobno.
Bramki: cargo test --locked (dotknięte crate'y, bridge_contract), fmt --check, clippy -D warnings, git diff --check.
Env: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
