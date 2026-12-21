STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-PM-DISPLAYNAME-A-20261221
GOAL: nazwa miast-państw i rywali AI w stanie sesji/DTO jak web (bez zmian frontu)
ZMIANY/COMMIT: 05d4a0ebcfbd03e5e6b6b5e7867d5aa8f3c13767 (gałąź claude-wip/pm-name-a, baza 0184d41a4)
  - rust-port/engine/src/domain/playable_owner_labels.rs (nowy): PlayableOwnerLabel {ownerId, baseName, label, isCityState}; compute_owner_labels / refresh_owner_labels
  - rust-port/engine/src/domain/playable.rs (minimalnie, +8 linii): pole PlayableState.owner_labels (serde default + skip_serializing_if empty), literał w empty() i new_with_session_map, wywołanie refresh_owner_labels() na końcu sync_ai_players_from_plan (ścieżki: nowa sesja, wczytanie sejwu, found_first_city)
  - rust-port/engine/src/domain/mod.rs: pub mod playable_owner_labels
  - rust-port/engine/tests/p6_pm_displayname_a.rs (nowy, 7 testów)
  - NIE ruszano: ai_turn*, gra/, front, renderer, bridge.rs, view-model.

WEB (pin 07d2fbd72, gra/src):
  - etykieta = main.ts:10500-10538 ownerDiploLabel = resolveOwnerBaseName (display-names.ts:262-296) -> sanitizeOwnerDisplayBase (:301) -> formatOwnerDiploLabel (:198) -> formatEntityDisplayName (:17).
  - PM: "<miasto> · <cywilizacja> · miasto-państwo" (cywilizacja z civs.json, main.ts:10451 civDisplayNameForOwner); gdy miasto == cywilizacja lub brak miasta: "<cywilizacja> · miasto-państwo"; pełna cywilizacja (stolica klastra): sama nazwa.
  - ownerDisplayName (main.ts:9431) to tylko cache nazwy bazowej (nazwa miasta) = start_plan.ai_owners[].displayName w porcie; web liczy etykietę przy każdym odczycie, nie zapisuje jej w sejwie.
  - Nazwy miast PM są już deterministyczne z seedem (plan klastra + pick_next_city_name, SESJA-AI-A/B); ten temat nie zmienia ich losowania, tylko składa etykietę.
  Silnik miał już porty display-names (state.rs p6_6b::display_names: resolve_owner_base_name, sanitize_owner_display_base, format_owner_diplo_label) - użyte 1:1, nowy kod to tylko składanie wejść z PlayableState.

DECYZJE TECHNICZNE:
  - Etykieta jako POCHODNA PlayableState.owner_labels (nie w start_plan: istniejący test p6_sesja_ai_a porównuje start_plan == from_cluster_plan i by się wywrócił). Odświeżana w 3 punktach (nowa sesja, load, pierwsze miasto). Stary sejw bez pola: wyliczenie przy wczytaniu (test).
  - Właściciele objęci: rejestr AI, simplified_diplomacy_owners, typ_city_copy_owners, cluster_capital_owner_ids, pending_same_type_rival_owner_ids (bez człowieka, id 1). Oczekujący rywale gracza (przed pierwszym miastem) dostają "<cywilizacja gracza> · miasto-państwo" (web ich jeszcze nie pokazuje; odstępstwo portu: front je dziś wyświetlał jako "Miasto-państwo <id>").
  - NIE przeniesiono poolCityStateNameForOwner (main.ts:10468-10497): osiągalny tylko przy pustej bazie (brak miasta, cache i nazwy cywilizacji) - w porcie niemożliwe.

KONTRAKT DTO (dla części B - front): nowe pole top-level state.ownerLabels: [{ownerId, baseName, label, isCityState}] (camelCase, pomijane gdy puste). `label` zawiera już sufiks " · miasto-państwo" - front (rivalsPanel.ts:78, saveLoad.test.mjs:176, diploListHud/diplomacyPanel) ma go użyć zamiast `Miasto-państwo ${id}` i NIE doklejać drugi raz " — miasto-państwo". Typy TS są pisane ręcznie (viewmodel/types.ts), nie generowane; po stronie Rust kontrakt pokrywa test state_dto_carries_camel_case_labels. OwnerViewDto (view-model crate, deny_unknown_fields) nietknięty - poza allowlistą.

TESTY:
  PRZED (baza 0184d41a4, cargo test --no-fail-fast, 588 binarek): 4655 passed, 1 failed, 2 ignored. Jedyna porażka PRE-EXISTING: bridge_contract::tauri_shell_wires_the_same_command_and_event_contract (bridge_contract.rs:1520, oczekuje generate_handler![engine_command, render_session] w src-tauri/src/lib.rs; w tym worktree dodałem src-tauri do sparse-checkout, bo include_str! go wymaga) - niezwiązana z tematem (zadanie #119 CI-BRIDGE-CONTRACT-B).
  PO (589 binarek): 4662 passed (+7 nowych), 1 failed (ta sama pre-existing), 2 ignored. Brak nowych porażek.
  Nowy test p6_pm_displayname_a: (1) etykiety PM zgodne z ręcznie wyliczoną regułą weba dla 2 seedów (11, 12; 6 PM na kulturę, np. "Sparta · Grecy · miasto-państwo", "Ondini · Zulusi · miasto-państwo", pełne cywilizacje: "Inkowie"); (2) determinizm seeda + różnica między seedami; (3) oczekujące PM bez id; (4) etykieta z nazwą miasta po założeniu pierwszego miasta; (5) round-trip sejwu; (6) stary sejw bez ownerLabels dostaje etykiety przy wczytaniu; (7) kształt DTO camelCase.
  cargo fmt --check: OK. cargo +1.100.1 clippy --all-targets -- -D warnings: OK (0 ostrzeżeń). git diff --check: OK.
  Cargo target (pmname-target, pmname-target2) usunięte.

BLOKADY: brak
RUNDY: 1/5
UWAGI / NASTĘPNY KROK:
  - Etykiety nie są odświeżane przy założeniu miasta przez AI w advance_turn (ai_turn_exec.rs - zakaz dotykania, TURA-AI-C) ani po zdobyciu miasta; dotyczy to tylko PM bez miasta w momencie startu (pierwsze miasto PM jest zakładane przy found_first_city, odświeżane). Jeśli B/TURA-AI-C tego potrzebuje: jedno wywołanie state.refresh_owner_labels() po zmianie właścicieli/miast.
  - Część B (front): użyć state.ownerLabels w rivalsPanel/diploListHud/diplomacyPanel i testach .mjs.
  - Do Evaluatora: uruchomić p6_pm_displayname_a i pełny cargo test; porównać z bazą (1 znana porażka bridge_contract).
DEPLOY/PUSH: NIE WYKONANO
