STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 (D3 SILNIK-DTO, poz. 26; Obrona, runda 2/5)
GOAL: front dostaje z silnika dla wskazanego miasta CityPanelDto z tymi danymi panelu, które silnik naprawdę liczy jak web, oraz zasięg miasta do ustawienia kamery; każda brakująca część jest jawnie wymieniona w `gaps`, a nie podana jako zero.
ZMIANY/COMMIT: commit poprawki rundy 2 na gałęzi claude-wip/d3-panel (worktree wt-panel), baza 61565072e. Pełny SHA w polu commit. Zakres (wyłącznie komentarze i dokumentacja, bez zmiany logiki, kontraktu ani testów):
  - rust-port/engine/src/bridge.rs:2833 (cytat gCount: cityPanel.ts:3490, użycie :3495)
  - rust-port/engine/src/domain/city_panel.rs:76 (cytat gCount jw.)
  - rust-port/engine/tests/city_panel_gen_web_vectors.mjs:9 (cytat gCount jw.)
  - rust-port/view-model/src/city_panel.rs:79 (cytat gCount jw.)
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223/14-operator-r2.md (wiersz Religia i wiersz Garnizon; plik był nieśledzony, teraz w commicie)
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223/16-obrona-r2.md (ten raport)
  Nie zmieniono: kodu wykonywalnego, validate.rs, render_frame.rs, render_payload.rs, map_view.rs, playable.rs, save_load.rs, ui/**, src-tauri/**, gra/, WERSJE.md, playbook.json. Plik 15-evaluator-r2.md (nieśledzony, cudzy) nie został dodany do commita.

ODPOWIEDZI NA ZARZUTY EVALUATORA R2:

1. PRZYJMUJĘ. Zarzut trafny. Wiersz „Religia” w 14-operator-r2.md (linia 57) zawierał zdanie „nie podano jej, bo byłaby to wartość domyślna bez wpisu w gaps”. Jest sprzeczne z tym, że GAP_RELIGIA jest w gaps: rust-port/view-model/src/city_panel.rs:40 (`pub const GAP_RELIGIA`), :53 (w KNOWN_CITY_PANEL_GAPS); rust-port/engine/src/domain/city_panel.rs:50 (w PANEL_GAPS).
   Poprawka (tylko dokumentacja): wiersz zastąpiony faktycznym powodem. Składy wyznań są w `stores.religion_by_city` (playable.rs:1062), który w produkcyjnym stanie jest pusty (turn_war_inputs.rs:103: „religia: magazyny PlayableStores (…religion_by_city) sa PUSTE w produkcyjnym stanie”). Jedyna dostępna kompozycja to domyślna z populacji: `default_city_religion_state` (order_effects_culture.rs:415), wywoływana przez `resolve_city_religion_state` (order_effects_culture.rs:426). Nie jest to wartość z gry, więc jej podanie jako składu byłoby wymyśleniem. Ten sam prawdziwy powód już stoi w komentarzu DTO view-model/src/city_panel.rs:37-38 („Składy wyznań są w `stores.religion_by_city` (`playable.rs:1062`), który w produkcyjnym stanie jest pusty (`turn_war_inputs.rs:103`)”). Kod bez zmian.

2. PRZYJMUJĘ. Zarzut trafny. `const gCount` jest zdefiniowany w cityPanel.ts:3490 (pin 07d2fbd72: `const gCount = cfg.getUnitsAt?.(city.q, city.r)?.length ?? 0;`), a :3495 to użycie w chipie Garnizon (`label: 'Garnizon', value: \`${gCount} jedn.\``). Dowód: `git show 07d2fbd72:gra/src/ui/cityPanel.ts | grep -n gCount` daje 3490 (definicja), 3495 (chip Garnizon), 3307 i 3616 (inne funkcje, nie dotyczą tego cytatu).
   Poprawka: cztery miejsca w kodzie (komentarze) i wiersz Garnizon w 14-operator-r2.md zapisują teraz „cityPanel.ts:3490, użycie `:3495`” (bridge.rs:2833, domain/city_panel.rs:76, tests/city_panel_gen_web_vectors.mjs:9, view-model/src/city_panel.rs:79). `grep -rn 'gCount.*3495' rust-port` nie zwraca już żadnego cytatu bez :3490. Jedyny pozostały cytat `gCount, cityPanel.ts:3495` jest w historycznym raporcie 10-operator-r1.md:59 i jest celowo nietknięty.

DECYZJE DLA ORKIESTRATORA (nie są zarzutami; Obrona ich nie rozstrzyga):
- D1, atrybucja commita: ta poprawka ma stopkę `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKEN6zBQ2EBXZQCQ7Pf`, zgodnie z aktywną instrukcją atrybucji i z commitem 61565072e. Dispatch wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Rozbieżność zostaje otwarta; wybór i ewentualne przepisanie commita należą do orkiestratora przed integracją.
- D2, plony i żywność: bez zmian w tej rundzie. Obrona nie zmienia zakresu. Rekomendacja Evaluatora (wariant a: PASS-WITH-NOTES tego tematu i osobny temat parytetu plonów i żywności, gdy stan niesie wejścia) pozostaje do decyzji orkiestratora.

TESTY (po poprawce, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach):
- engine `cargo test --test bridge_contract`: EXIT 0, 57 passed (bez zmian względem r2; w tym garrison_count_matches_the_web_vectors).
- view-model `cargo test --test city_panel_dto`: EXIT 0, 6 passed.
- engine `cargo fmt --check`: EXIT 0. view-model `cargo fmt --check`: EXIT 0.
- `node --check rust-port/engine/tests/city_panel_gen_web_vectors.mjs`: OK.
- `git diff --check`: czysto.
- Nie powtórzono pełnego `cargo test --lib`, clippy ani testów frontu: zmiany są wyłącznie w komentarzach i dokumentacji, bez kodu wykonywalnego. Final Control może powtórzyć pełny zestaw przed integracją.

BLOKADY: brak po stronie Obrony. D1 i D2 czekają na orkiestratora (patrz wyżej).
RUNDY: 2/5 (Obrona r2); ostatni werdykt: PASS-WITH-NOTES (Evaluator r2).
NASTĘPNY KROK: Evaluator lub Final Control na commicie poprawki (ten sam temat, ta sama gałąź); przed FC ponowić git merge-tree ze świeżym wip i z origin/rust-port-wip/claude-d3-podswietlenie-budowy-fc; orkiestrator rozstrzyga D1 i D2.
DEPLOY/PUSH: NIE WYKONANO
