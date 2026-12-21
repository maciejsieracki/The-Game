STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-DATA-REPIN-BUDYNKI-B-20261221
GOAL: miasto-params.json zgodny z pinem 07d2fbd72; silnik liczy obronę miasta z murami kamiennymi (+150%) jak web; kosmetyka komentarza budynków; front bez zmian.

ZMIANY/COMMIT: bac05bbd1b68ee1d382a07007553ba094f10c946 (claude-wip/repin-bud-b). Zweryfikowane w świeżym worktree: fbd235172 jest przodkiem (merge-base OK); 25 plików +1168/-28; zakres = allowlista (rust-port/engine/{data,src,tests} + runs/<ID>/); zero zmian w gra/, renderer, src-tauri, mapgen, frontend-v2, locales; git diff --check czysto.
- miasto-params.json: cmp bajt w bajt z `git show 07d2fbd72:gra/data/miasto-params.json` (identyczny; bonus_obrona_mur_kamienny_proc=150 jest).
- Logika: production_units.rs (city_has_mur_line, structural_defense_param_key, apply_completed_building_ids, is_wall_tier_blocked_by_stronger_wall) porównana linia po linii z production.ts pinu 857-897 i building-upgrades.ts:11: zgodna. siege_battle_session: wall_params z parse_miasto_params (jak battleScene.ts:2751).

TESTY (własny pomiar FC, wspólny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0):
- p6_repin_budynki_b_obrona_web 11/11 ok; data_economy_society 9/9; data_compliance 40/40; p6_8a_building_upgrades 14/14; p6_8a_vectors 12/12; p6_8b_helpers_vectors 18/18; p6_repin_ekonomia_ceramika_web 5/5; p6_siege_tactics_inputs_wall 6/6.
- p6_m00_skeleton: 1 FAIL (rivers_e2.rs: brak linii 'Temat wlasciciel:'); potwierdzone pre-existing: plik jest w bazie fbd235172 (commit 91fd05afc, M07E2-A), poza diffem tematu. Do naprawy w temacie MAPGEN-M07E2.
- cargo fmt --check czysto; clippy -D warnings (lib + test tematu) czysto.
- Ograniczenie: pełnego `cargo test -p civ-engine` (~590 binarek) FC NIE powtórzył (dysk 1,1 GB wolnego, wspólny target 40 GB). Opieram się na raporcie Operatora (4695 passed / 1 failed pre-existing) i selektywnym zbiorze Evaluatora (~45 binarek, 0 failed w zakresie) oraz własnych 8 binarkach FC; nic nie zaprzecza. PRZED Operatora było CZĘŚCIOWE (343 binarki skasowane przez inną sesję), co opisał uczciwie.
- Front: bez zmian; mury_kamienne bez wpisu w building-icon-map.json także w pinie; fallback kategorii Obrona = parytet z webem.

BLOKADY: brak dla tematu. Poza zakresem: p6_m00_skeleton (rivers_e2.rs); availableReplacementsFor/MELEE_INFANTRY_TYPES (domena jednostek, nieportowane); combat.rs structure_defense_multiplier test-only.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (merge bac05bbd1 do wip, FF), potem rejestry; osobny temat: nagłówek rivers_e2.rs; ostrzeżenie: dysk 99% zajęty.
DEPLOY/PUSH: NIE WYKONANO
