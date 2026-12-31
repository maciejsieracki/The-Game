# DISPATCH RUNDA 6/10 — R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (domknięcie)
WYZWALACZ: obrona r5 zakończona DECISION_REQUIRED w dwóch punktach. Oba ROZSTRZYGNIĘTE przez D3, nie pytaj ponownie:
- karta poza panelem miasta: web pokazuje tam liczby, więc dane trzeba pobrać przy otwieraniu każdego takiego wejścia (ten sam mechanizm prefetch/cache; brak danych = jawny stan, potem odświeżenie karty). Bez mocka.
- martwe cityState.civBonusy w karcie budynku: USUŃ i przypnij ponownie kopię K05B / wpisy ledgera (to wymagane przez bramki, przyjęte).
BAZA RUNDY: HEAD tej gałęzi (9cb64ae8e7 + ten dispatch).

## ZADANIE
1. Zacommituj niezacommitowane raporty w runs/ tego ID.
2. Wymienione w obronie r5 wejścia karty poza panelem (buildingAdapter.ts ok. 213, cityPanelMount.ts ok. 265/322): prefetch na każdym; test dla każdego wejścia (albo wspólnej funkcji + dowód wywołania), czerwony po usunięciu primowania.
3. Usuń martwe civBonusy.
4. Jeśli harness c4 / repin-ui2d są czerwone identycznie jak na bazie 71ea20b1aa: tylko wykaż to komendami, nie naprawiaj.

## KRYTERIA (PRAWDA/FAŁSZ)
1. Żadne wejście karty budynku nie pokazuje „—” po zakończeniu pobrania.
2. Bramki zielone z zapisanymi kodami wyjścia: front tsc, npm run check, node --test, harness:i18n, node tests/bridge_contract.cjs, node tools/bramki-przed-push.mjs. Jeśli zmieniasz Rust: także cargo test engine/view-model/src-tauri, fmt, clippy (1.100.1), check 1.88.0. Kod 2 bramek przed push (tylko-CI / brak dist) zapisz z tym, co sprawdzono ręcznie; to nie jest zarzut, jeśli nic nie jest czerwone.
3. Komentarze i nazwy testów po angielsku.

## ALLOWLISTA
src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/**, rust-port/engine/**, rust-port/view-model/**, tests/bridge_contract.cjs, runs/ tego ID. NIE: gra/, WERSJE.md, playbook.json.

## REGUŁY
CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usunięty po bramkach; node frontu bez równoległej kompilacji cargo (NODE_OPTIONS=--max-old-space-size=4096). Zakaz pkill/killall po wzorcu, git add -A, push, natywnej aplikacji. Stopka dokładnie "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu.
