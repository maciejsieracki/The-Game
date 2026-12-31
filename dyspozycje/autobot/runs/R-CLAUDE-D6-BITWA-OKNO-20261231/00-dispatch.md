# R-CLAUDE-D6-BITWA-OKNO-20261231 (38-B) — dispatch

DOMAIN: GAME · od orkiestratora 2026-12-31. Baza: ta gałąź (38A + wip).

## GOAL
Po marszu z atakiem gracz widzi okno bitwy jak w webie (pin 07d2fbd72, `showPreBattle` / `openPlayerMapUnitAttack`) i może je rozstrzygnąć (`resolve_field_battle`) albo anulować (`cancel_field_battle`); gra nie utyka. Działa w oknie 2D (src-tauri/frontend-v2) i 3D (src-tauri gpu3d).

## Kryteria
K1: stan `fieldBattle` otwiera okno z treścią jak web (pola z `FieldBattleWindowDto`; brakujące dane = jawna luka, nic nie wymyślać). Źródło: `git show 07d2fbd72:gra/...`.
K2: Auto i Anuluj wysyłają komendy mostu; po nich mapa odświeżona, kolejne komendy przyjmowane. Przyciski, których port nie ma (bitwa ręczna), ukryte/nieaktywne jak w webie, jawna luka.
K3: także stan po wczytaniu/odświeżeniu z otwartą bitwą pokazuje okno.
K4: testy: node testy frontu; test gpu3d `map_click` (poprawiona asercja: plan skasowany, bitwa otwarta) zielony; bridge_contract bez zmian listy.
K5: brak czerwonych: cargo test src-tauri `--features gpu3d`, npm testy frontu, typecheck, bramki-przed-push.

## Allowlista
src-tauri/frontend-v2/src/**, src-tauri/src/** (nowy plik okna i minimalne wpięcia), ten katalog runu. Silnik tylko gdy brakuje danych okna (minimalnie). Bez gra/, bez push/merge/deploy. Pliki zgłoszone przez D2 jako zajęte: ominąć albo minimalne wpięcie.

## Uwagi D2 (2026-12-31)
Niescalone u D2: map_click.rs (D2-70, D2-15), frontend main.ts (D2-81, D2-17; też controller/mapView.ts), battlePanels/page.ts (D2-70), gpu3d/runtime.rs i mod.rs. Nowy kod w field_battle.rs z testami obok; w map_click.rs / runtime.rs / mod.rs / main.ts tylko kilka linii wpięcia (wzór city_attack). Przed pracą scal najświeższy wip. Testy gpu3d bez adaptera: użyj test_gpu::no_adapter (po D2-42), nie własnego „SKIPPED”.
