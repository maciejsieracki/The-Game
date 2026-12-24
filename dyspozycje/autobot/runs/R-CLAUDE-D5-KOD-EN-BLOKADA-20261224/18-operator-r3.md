# 18 Operator r3 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).
ZMIANY/COMMIT:
- kod: `ed5767a52` (gałąź `claude-wip/d5-kod-en-blokada`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-blokada`, baza `b39de68dc`). Pliki: `tools/i18n/check-new-code-en.mjs` (judgeLine, linia 212), `tools/i18n/check-new-code-en.test.mjs`. Nie zmieniono: `gra/`, `DZIALY.md`, `WERSJE.md`, kodu działów, `.github/workflows/code-language.yml`, `tools/bramki-przed-push.map.json`, `tools/i18n/kod-en-dopuszczenia.tsv`.
- raport: osobny commit po kodzie (SHA w polu `commit` wyniku).
- Atrybucja: trailer `Co-Authored-By` ustawiony na `Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z instrukcją atrybucji sesji (tak samo w r1 i r2), a nie `Claude <noreply@anthropic.com>` z dispatchu. `Claude-Session` zgodnie z dispatchem.
- Plik `15-evaluator-r2.md` nadal nieśledzony w worktree. Nie został dodany tą rundą (tak samo jak w Obronie r2).

## Ustalenia Final Control, runda 3

### 1. F1 (ważne): judgeLine — NAPRAWIONE
- Przed poprawką: w `judgeLine` sprawdzenie cytatu z polskimi znakami (`quoted`) stało przed sprawdzeniem zwykłych słów poza cytatem, więc komentarz z cytatem ukrywał słowo.
- Po poprawce: najpierw diakrytyki poza cytatem (block), potem zwykłe słowo w `blankQuoted(scope.text)` (block), dopiero potem `quoted` dla samych diakrytyków w cytacie, reszta `warn`.
- Wynik na przykładach (`judgeAddedLine`):
  - `// jednostka \`Włócznik\` ma dane` → block, comment, `jednostk`
  - `// zob. \`Włócznik\`; brak danych` → block, comment, `brak`
  - `// see \`Włócznik\` in the data` → quoted (bez zmiany)
  - `// web: \`Włócznik\` brak danych` → block, comment, `brak` (po zdjęciu cytatu w lintRange)
  - `let n = 3; // brak danych` → block, comment, `brak`
  - `let v = 2; // see \`Włócznik\` in the data` → quoted (komentarz za kodem)
  - `fn nazwa() -> &'static str { "Włócznik" }` (plik testu) → block, literal
  - `// Armistice was signed in turn 40.` → null (bez trafienia)
- Reprodukcja z dispatchu (repo tymczasowe, `--mode error`): trzy linie z cytatem i zwykłym słowem dają teraz rc 1 (test `B5 r3 end to end`), wcześniej rc 0 i zero trafień.

### 2. Test „B5 r2: diacritics quoted…” (test, linia 593) — oczekiwanie zmienione
- Linia `// Jednostka \`Włócznik\` z danych gry` nie jest już oczekiwana jako nietrafienie. Poprawne: block, comment, `Jednostk`.
- Linia `// Zasięg \`Włócznik\`` → block, comment, `Zasięg`. Linia `const unit = \`Włócznik\`;` → literal.
- Dopisana linia `// see \`Włócznik\` in the data` jako przypadek „quoted” (`quotedSkipped` 1). Tytuł testu zmieniony na zgodny z nowym oczekiwaniem.

### 3. Testy dodane (84 → 87)
- `B5 r3 judgeLine: an ordinary word next to a quoted name blocks; a quoted name alone does not` (cztery przypadki: block, block, block dla web:, quoted).
- `B5 r3 end to end: the quoted-name comments with an ordinary word exit 1 in error mode` (rc 1; trafienia: linia 2 `jednostk`, linia 3 `brak`; `quotedSkipped` 1).
- `B5 r3 web: an ordinary word after a quoted web name blocks once the quote is exempt` (trafienie `brak`; `webSkipped` 1).

### 4. Bramki po poprawce — patrz sekcja „Testy i bramki”.

### 5. N3 — lista 120 trafień B5 z oceną ręczną — patrz sekcja „N3”.

## Zarzuty Ewaluatora r2 (1–5): NAPRAW
Zarzuty zostały już wdrożone w `711de6f1f` (Obrona r2, PRZYJMUJĘ). W r3 każdy jest sprawdzony testem na `ed5767a52`:
1. `web:` zdejmuje tylko cytat, reszta linii oceniana — testy `line exclusion: only the quoted web name is exempt…` oraz `B5 r3 web…`.
2. Komentarz za kodem oceniany jak komentarz — test `trailing comment after code…`, `splitTrailingComment`. Z zastrzeżeniem F1: po poprawce 1 cytat z zwykłym słowem za cytatem też blokuje.
3. Komunikat dla `comment` i `test-name` nie podaje dopuszczenia — testy `B3 message…` (dwa warianty).
4. `Armistice`, `Armin`, `Armitage`, `armillary` nie są trafieniami — test `B5 English words…`.
5. Linia `fn` z polskim literałem w pliku testu to literał — testy `hit kind: a fn line with a Polish literal…` (dwa).

## Sekcja 2 — pomiar po poprawce (kod `ed5767a52`)

Metoda: pojedyncze pushe (base = rodzic, head = commit), tryb warn, JSON, zakres `scope-commits.txt` z r2 (1267 commitów). Commit główny `dde5e90348c6` daje exit 2 z komunikatem „awaria kontroli, to nie wina kodu” (B6). Wyniki w `/tmp/claude-0/s/978716030049/scratchpad/kod-en-r3/out/`.

| Zakres | Pushów | Blokujące | z polskimi znakami | bez znaków | Ostrzeżenia | Cytat (quoted) | Przeniesione (moved) | web: |
|---|---|---|---|---|---|---|---|---|
| pierwsze 1000 commitów listy | 1000 | 12 443 | 9 292 | 3 151 | 4 417 | 44 | 3 507 | 4 |
| wszystkie 1266 pushów | 1266 | 16 095 | 10 906 | 5 189 | 5 874 | 54 | 4 180 | 6 |

- Rodzaje blokujących trafień, 1000 commitów: komentarz 9 788; literał 1 861; komunikat 404; nazwa testu 286; kod 104.
- Rodzaje blokujących trafień, 1266 pushów: komentarz 12 816; literał 2 314; komunikat 552; nazwa testu 286; kod 127.
- Zmiana względem Obrony r3 (`711de6f1f`, 16 087 blokad, 62 cytaty): +8 blokad, −8 cytatów, pula bez znaków 5 181 → 5 189. Porównanie zbiorów trafień obu wersji checkera: 8 nowych, 0 utraconych. Wszystkie 8 to polskie słowa w komentarzach, które wcześniej były ukryte przez cytat z diakrytykami:
  - `rust-port/engine/src/domain/unit_replace_defs.rs:25` „usunięcie”
  - `rust-port/engine/src/domain/battle_setup_units_formation.rs:11` „usunięcie”
  - `rust-port/engine/src/domain/siege_tactics_atk_b.rs:92` „jednostka”
  - `rust-port/engine/src/domain/siege_tactics_classify.rs:93` „usunięcie”
  - `rust-port/engine/src/domain/ai_turn_core.rs:129` „nie ma”
  - `rust-port/engine/src/domain/city_towers.rs:8` „brak”
  - `rust-port/engine/src/domain/city_towers.rs:130` „brak”
  - `rust-port/engine/src/domain/ai_turn_exec.rs:174` „jednostki”
- Pula bez znaków (5 189): 5 182 komentarze, 7 nazw testów. Wszystkie 7 nazw testów przejrzane ręcznie: polskie (`brak lub pusty kolor`, `K2 mutacja: szablon zamiast liczby`, `przebieg w toku nie wchodzi do wierszy tabeli`, `dekoder: filtry… na wierszach`, `brak pokrycia`, `brak danych o jobach`, `zmieniony polski tekst`).
- Wcześniejsza liczba „12 z 75 linii” z cytatem w backtickach (F1) nie jest tu odtwarzana. W pełnym zbiorze 1266 pushów zmieniło się 8 linii, wszystkie polskie.

## N3 — lista 120 trafień B5 z oceną ręczną

- Pula: 5 189 blokujących trafień bez znaków diakrytycznych z 1266 pushów (sekcja 2).
- Losowanie bez zwrotu, ziarno 20261224 (generator mulberry32), skrypt `kod-en-r3/sample-b5.mjs`, wynik `kod-en-r3/sample120-r3.json`.
- Ocena: każdy fragment (około 80 znaków wokół trafienia) przeczytany ręcznie. PL = polskie słowo, EN = angielskie słowo (pomyłka).
- Wynik: 120/120 PL, 0 EN. Górna granica dla 0/120 (reguła trzech) to 3/120 = 2,5 %, poniżej progu B5 (1/20 = 5 %).
- Próbka obejmuje tylko zbiór bez znaków. Angielskie słowa z tymi rdzeniami (`brake`, `bitwise`, `ArmIK`, `Armistice`) są wykluczone w `UNACCENTED_POLISH` przez lookahead. Pełne sprawdzenie angielskich słów nie jest możliwe w sandboksie (brak słownika), więc ta część jest ręczna.

| nr | plik:linia | rodzaj | słowo | ocena |
|---|---|---|---|---|
| 1 | rust-port/engine/src/domain/siege_tactics_move_effects.rs:5 | komentarz | usun | PL |
| 2 | rust-port/engine/tests/p6_zapis_loader_migrate.rs:100 | komentarz | nie ma | PL |
| 3 | rust-port/engine/src/domain/war_home_defense.rs:108 | komentarz | jednostk | PL |
| 4 | rust-port/engine/src/domain/auto_improvements/auto_build_gate.rs:5 | komentarz | gracz | PL |
| 5 | rust-port/engine/tests/p6_wire_war_march_adapter.rs:299 | komentarz | miast | PL |
| 6 | rust-port/engine/src/domain/siege_city_fortification.rs:18 | komentarz | BRAK | PL |
| 7 | rust-port/engine/tests/p6_siege_tactics_breach.rs:217 | komentarz | Jednostk | PL |
| 8 | rust-port/engine/tests/p6_siege_tactics_blow_env_gen.mjs:28 | komentarz | miast (w „zamiast”) | PL |
| 9 | rust-port/view-model/tests/battle_actions_move_shot.rs:110 | komentarz | brak | PL |
| 10 | rust-port/engine/tests/p4_1j_planned_march_pin_vectors.rs:45 | komentarz | Gracz | PL |
| 11 | rust-port/engine/src/domain/player_order_move_gate.rs:62 | komentarz | wiersz | PL |
| 12 | rust-port/engine/src/domain/save_load.rs:1103 | komentarz | miast | PL |
| 13 | rust-port/engine/src/domain/victory.rs:26 | komentarz | ustaw | PL |
| 14 | rust-port/engine/src/domain/turn_war_inputs.rs:92 | komentarz | miast | PL |
| 15 | rust-port/engine/src/domain/map_view.rs:29 | komentarz | nie ma | PL |
| 16 | rust-port/engine/tests/p6_k5doc_t4a.rs:255 | komentarz | brak | PL |
| 17 | rust-port/engine/tests/p4_417a_manual_mode_state.rs:183 | komentarz | brak | PL |
| 18 | rust-port/engine/src/domain/road_network.rs:15 | komentarz | brak | PL |
| 19 | tools/clean-test-binaries.test.sh:222 | komentarz | usun | PL |
| 20 | rust-port/engine/tests/p6_wire_war_march.rs:367 | komentarz | nie ma | PL |
| 21 | rust-port/engine/src/domain/playable_map_gen.rs:24 | komentarz | gracz | PL |
| 22 | rust-port/engine/src/domain/siege_capital_plunder.rs:474 | komentarz | miast | PL |
| 23 | rust-port/engine/tests/p6_k5loop_siege_def.rs:1057 | komentarz | nie ma | PL |
| 24 | rust-port/engine/tests/p6_k5doc_t5b_gen.mjs:24 | komentarz | zmien | PL |
| 25 | rust-port/engine/src/domain/siege_surrender.rs:41 | komentarz | brak | PL |
| 26 | rust-port/engine/src/domain/siege_transfer.rs:34 | komentarz | Brak | PL |
| 27 | src-tauri/frontend-v2/src/controller/bridgeTypes.ts:69 | komentarz | miast | PL |
| 28 | src-tauri/frontend-v2/src/viewRefresh.test.mjs:1 | komentarz | jednostk | PL |
| 29 | rust-port/engine/src/domain/playable.rs:608 | komentarz | brak | PL |
| 30 | rust-port/engine/src/domain/auto_improvements.rs:116 | komentarz | gracz | PL |
| 31 | rust-port/engine/tests/p6_zdobycie_miasta_a_gen.mjs:313 | komentarz | brak | PL |
| 32 | rust-port/engine/src/domain/ai_turn_exec.rs:557 | komentarz | kolejn | PL |
| 33 | rust-port/engine/src/domain/siege_nearby_lock.rs:53 | komentarz | brak | PL |
| 34 | rust-port/engine/src/domain/siege_tactics_turnseq.rs:116 | komentarz | jednostk | PL |
| 35 | rust-port/engine/src/domain/siege_sortie.rs:57 | komentarz | Jednostk | PL |
| 36 | rust-port/engine/tests/r3d_sejw_stan_3d.rs:58 | komentarz | brak | PL |
| 37 | rust-port/engine/src/domain/playable_map_gen.rs:12 | komentarz | miast | PL |
| 38 | rust-port/engine/src/domain/eliminacja.rs:14 | komentarz | brak | PL |
| 39 | src-tauri/frontend-v2/src/controller/cityPanel.ts:14 | komentarz | gracz | PL |
| 40 | rust-port/engine/src/domain/war_home_defense.rs:42 | komentarz | miast | PL |
| 41 | rust-port/engine/src/domain/siege_transfer.rs:188 | komentarz | BRAK | PL |
| 42 | rust-port/engine/tests/p6_wire_war_dipl_steps.rs:401 | komentarz | brak | PL |
| 43 | rust-port/engine/tests/p6_k5loop_wiring_a_gen.mjs:2270 | komentarz | usun | PL |
| 44 | rust-port/engine/src/domain/siege_tactics_blow_inputs.rs:15 | komentarz | nie ma | PL |
| 45 | rust-port/engine/tests/view_overlays_reach_path.rs:222 | komentarz | jednostk | PL |
| 46 | rust-port/engine/tests/p6_siege_tactics_autobatch_gen.mjs:376 | komentarz | jednostk | PL |
| 47 | rust-port/engine/src/domain/siege_tactics_loop.rs:221 | komentarz | jednostk | PL |
| 48 | rust-port/engine/src/domain/ai_diplomacy_turn.rs:157 | komentarz | gracz | PL |
| 49 | rust-port/engine/src/domain/auto_improvements/road_network_plan.rs:219 | komentarz | miast | PL |
| 50 | tools/clean-test-binaries.sh:10 | komentarz | brak | PL |
| 51 | rust-port/engine/tests/p6_stan_ulepszenia_border_gen.mjs:9 | komentarz | MIAST | PL |
| 52 | rust-port/engine/tests/p6_k5loop_wiring_a_gen.mjs:634 | komentarz | bitw | PL |
| 53 | rust-port/engine/src/domain/turn_war_dipl_steps.rs:126 | komentarz | kolejn | PL |
| 54 | rust-port/engine/src/domain/playable.rs:661 | komentarz | miast | PL |
| 55 | rust-port/engine/tests/p6_zdobycie_miasta_a_gen.mjs:198 | komentarz | gracz | PL |
| 56 | rust-port/engine/tests/p6_siege_tactics_blow.rs:304 | komentarz | brak | PL |
| 57 | rust-port/engine/tests/p4_364_render_frame.rs:438 | komentarz | gracz | PL |
| 58 | rust-port/engine/src/domain/mapgen/deposits.rs:672 | komentarz | kolejn | PL |
| 59 | rust-port/engine/tests/p6_siege_transfer_gen.mjs:267 | komentarz | poprzedn | PL |
| 60 | rust-port/engine/tests/p4_364_render_frame.rs:66 | komentarz | sprawdz | PL |
| 61 | rust-port/engine/src/domain/dto_bridge.rs:386 | komentarz | zmien | PL |
| 62 | rust-port/engine/src/domain/render_frame.rs:573 | komentarz | nie ma | PL |
| 63 | rust-port/engine/src/domain/unit_replace.rs:164 | komentarz | jednostk | PL |
| 64 | rust-port/engine/src/domain/siege_battle_adapter_unit.rs:1056 | komentarz | jednostk | PL |
| 65 | rust-port/engine/src/domain/brake_war_effects.rs:110 | komentarz | gracz | PL |
| 66 | rust-port/engine/src/domain/siege_battle_adapter.rs:165 | komentarz | brak | PL |
| 67 | rust-port/engine/src/domain/render_frame.rs:355 | komentarz | kolejn | PL |
| 68 | rust-port/engine/src/domain/siege_tactics_phalanx.rs:46 | komentarz | brak | PL |
| 69 | rust-port/engine/tests/p6_siege_tactics_roundcap_gen.mjs:6 | komentarz | kolejn | PL |
| 70 | rust-port/engine/tests/p6_battle_setup.rs:358 | komentarz | brak | PL |
| 71 | rust-port/engine/src/domain/playable.rs:2969 | komentarz | gracz | PL |
| 72 | rust-port/engine/src/domain/ai_war_march_plan.rs:57 | komentarz | Jednostk | PL |
| 73 | tools/ci-raport.test.mjs:118 | nazwa testu | wiersz | PL |
| 74 | rust-port/engine/src/domain/playable.rs:1314 | komentarz | nie ma | PL |
| 75 | rust-port/engine/tests/p4_371_reselect.rs:1 | komentarz | jednostk | PL |
| 76 | rust-port/engine/tests/p4_1i3_actions_gen.mjs:1 | komentarz | bitw | PL |
| 77 | rust-port/engine/tests/p6_k5doc_t5b_gen.mjs:219 | komentarz | wiersz | PL |
| 78 | rust-port/engine/src/domain/playable.rs:420 | komentarz | zmien | PL |
| 79 | .github/workflows/tauri-gpu3d.yml:19 | komentarz | Nie ma | PL |
| 80 | rust-port/engine/src/domain/siege_tactics_blow_env.rs:348 | komentarz | miast | PL |
| 81 | rust-port/engine/tests/p4_364_dto_bridge_gen.mjs:313 | komentarz | brak | PL |
| 82 | rust-port/engine/tests/p6_siege_transfer.rs:85 | komentarz | BRAK | PL |
| 83 | rust-port/engine/tests/p6_repin_oblezenie_limit_lock.rs:4 | komentarz | Miast | PL |
| 84 | rust-port/engine/tests/p4_1i6_dlugi.rs:583 | komentarz | bitw | PL |
| 85 | rust-port/engine/tests/p6_k5doc_target_gen.mjs:279 | komentarz | Zasieg | PL |
| 86 | rust-port/engine/src/domain/mapgen/rivers_c/trib_trace.rs:85 | komentarz | Brak | PL |
| 87 | rust-port/engine/tests/p6_zapis_era_zapisu.rs:217 | komentarz | miast | PL |
| 88 | rust-port/engine/src/domain/unit_replace_wiring.rs:5 | komentarz | jednostk | PL |
| 89 | rust-port/engine/tests/p6_tura_ai_db_gen.mjs:13 | komentarz | kolejn | PL |
| 90 | rust-port/engine/tests/p6_wire_war_pop.rs:103 | komentarz | Gracz | PL |
| 91 | rust-port/engine/tests/p4_1h_move_q6.rs:381 | komentarz | bitw | PL |
| 92 | rust-port/engine/tests/p6_k5doc_t5a.rs:174 | komentarz | brak | PL |
| 93 | rust-port/engine/tests/p6_dyplomacja_multiwar3_d.rs:193 | komentarz | jednostk | PL |
| 94 | rust-port/engine/src/domain/mapgen/villages.rs:108 | komentarz | brak | PL |
| 95 | rust-port/engine/tests/p6_r7k7b_zloze_sync_gen.mjs:11 | komentarz | zmien | PL |
| 96 | rust-port/engine/tests/p6_power_nan.rs:97 | komentarz | bitw | PL |
| 97 | tools/clean-test-binaries.sh:39 | komentarz | usun | PL |
| 98 | rust-port/engine/tests/economy_city_vectors.rs:236 | komentarz | zmien | PL |
| 99 | rust-port/engine/src/domain/siege_tactics_autobatch.rs:454 | komentarz | kolejn | PL |
| 100 | rust-port/engine/src/domain/state.rs:1747 | komentarz | miast | PL |
| 101 | rust-port/engine/tests/p4_364_render_frame.rs:1041 | komentarz | miast | PL |
| 102 | rust-port/engine/tests/p6_k5loop_wiring_b_gen.mjs:10 | komentarz | jednostk | PL |
| 103 | rust-port/engine/tests/p4_1h_move_q6.rs:188 | komentarz | Brak | PL |
| 104 | rust-port/engine/src/domain/save_load.rs:755 | komentarz | gracz | PL |
| 105 | src-tauri/frontend-v2/src/ui/hud.ts:1193 | komentarz | nie ma | PL |
| 106 | rust-port/engine/tests/p6_repin_armia_follow_gen.mjs:74 | komentarz | jednostk | PL |
| 107 | rust-port/engine/src/domain/save_load.rs:893 | komentarz | jednostk | PL |
| 108 | rust-port/engine/src/domain/victory.rs:238 | komentarz | gracz | PL |
| 109 | rust-port/engine/tests/p6_siege_transfer_effects.rs:198 | komentarz | Brak | PL |
| 110 | rust-port/engine/src/domain/turn_war_inputs.rs:293 | komentarz | brak | PL |
| 111 | src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:393 | komentarz | miast | PL |
| 112 | rust-port/engine/tests/p6_k5loop_wiring_a_gen.mjs:106 | komentarz | miast | PL |
| 113 | rust-port/engine/src/domain/eliminacja.rs:20 | komentarz | miast | PL |
| 114 | rust-port/engine/tests/p6_combat_nan_inf_gen.mjs:14 | komentarz | sprawdz | PL |
| 115 | rust-port/engine/src/domain/player_order_attack.rs:41 | komentarz | jednostk | PL |
| 116 | rust-port/view-model/src/city_panel.rs:39 | komentarz | nie ma | PL |
| 117 | rust-port/engine/src/domain/ai_turn_core.rs:30 | komentarz | miast | PL |
| 118 | rust-port/engine/tests/r3d_sejw_stan_3d.rs:519 | komentarz | miast | PL |
| 119 | rust-port/engine/src/domain/siege_battle_adapter_unit.rs:72 | komentarz | Zasieg | PL |
| 120 | rust-port/engine/tests/p6_stan_ulepszenia_territory_gen.mjs:161 | komentarz | brak | PL |

Wynik N3: 120/120 PL (119 w komentarzach, 1 w nazwie testu), 0 EN.

## Testy i bramki (commit `ed5767a52`)
- `node --test tools/i18n/check-new-code-en.test.mjs`: 87/87 (r3 Obrona: 84; +3 nowe testy, 1 zmieniony).
- `node --test tools/bramki-przed-push.test.mjs`: 46/46.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18. `node tools/cargo-locked-check.mjs`: naruszeń=0.
- `actionlint -no-color .github/workflows/code-language.yml`: rc 0 (workflow bez zmian).
- `git diff --check`: rc 0.
- Samokontrola w trybie blokującym (`--base b39de68dc --head ed5767a52 --mode error`): rc 0, 0 trafień, 10 ostrzeżeń (literały w fixture'ach testów), 1 linia `web:`, 0 cytatów, 1 commit własny, 52 linie w zakresie.
- NAJPIERW, nowy checker, flagi CI: 20 scaleń wip (M^1 → M): 0 trafień, 0 ostrzeżeń, rc 0. 10 gałęzi `-fc` względem wip: 0 trafień, 0 ostrzeżeń, 1762 własne commity, rc 0. 10 gałęzi `-fc` względem main: 0 trafień, 0 ostrzeżeń, 28 własnych commitów, rc 0. Wyniki takie same jak w r2.
- B6: commit główny w sweepie daje rc 2 i „awaria kontroli, to nie wina kodu”.
- Cargo: nie kompilowano (zmiany nie dotykają Rust). `CARGO_TARGET_DIR` nie powstał, nic do usunięcia. `npm ci` nie był potrzebny.

## Blokady i uwagi
- Brak blokad technicznych.
- Decyzja wdrożeniowa, poza tym tematem i bez zmiany progu (bez DECISION_REQUIRED): w historii 1266 pushów blokada trafiłaby 16 095 linii, głównie komentarzy. Włączenie na wip i etap wdrożenia rozstrzyga orkiestrator.
- B9 NIE WYKONANO (bez pushu i bez przebiegu CI).
- Propozycja dla działów (B8), zaktualizowana o F1: 1. Od tej zmiany blokada KOD-EN czerwieni push lub PR, który dodaje w komentarzu albo w nazwie testu polskie słowo (z polskimi znakami albo zwykłe słowo bez nich, np. „brak”), także gdy komentarz zawiera cytat z polskimi znakami; oraz polskie znaki w kodzie i literałach. Liczy tylko linie Twoich własnych commitów, bez linii wniesionych scaleniem z innej gałęzi. 2. Komentarze i nazwy testów piszesz po angielsku (znacznik `i18n-allow` tu nie działa). Polskie nazwy w kodzie i literałach bez polskich znaków dają tylko ostrzeżenie. Dane gry z polskimi znakami cytujesz w odwróconych apostrofach w komentarzu, a w kodzie dopuszczasz z powodem znacznikiem `i18n-allow: <powód>` na tej linii lub wpisem w `tools/i18n/kod-en-dopuszczenia.tsv`. 3. Lokalnie `tools/bramki-przed-push.mjs` (krok i18n-kod-en) daje ten sam kod wyjścia co CI dla nowej gałęzi, ale liczy wszystkie własne commity gałęzi, także już wypchnięte, więc stare linie mogą czerwienić lokalnie, zanim CI je sprawdzi.

RUNDY: 3/5 (Operator r3). Ostatni werdykt: Evaluator r2 FAIL; ustalenia 1–5 Evaluatora r2 i ustalenia Final Control r3 wdrożone w tej rundzie.
NASTĘPNY KROK: Evaluator r3 (ten sam ID, gałąź `claude-wip/d5-kod-en-blokada`) na commicie `ed5767a52` i tym raporcie, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
