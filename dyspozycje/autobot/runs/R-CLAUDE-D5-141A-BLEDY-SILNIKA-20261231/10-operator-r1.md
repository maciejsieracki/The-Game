# 10 — Operator r1 — R-CLAUDE-D5-141A-BLEDY-SILNIKA-20261231

STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-141A-BLEDY-SILNIKA-20261231
GOAL: Poz. 141a (wariant A) — teksty błędów silnika widoczne dla gracza → klucze Fluent, tylko te, które nie wymagają zmiany kontraktu mostu. PL 1:1 jak web przy pinie 07d2fbd72.
ZMIANY/COMMIT: brak zmian w kodzie. Commit zawiera wyłącznie ten raport (katalog runu). Baza: 061a4675fc. Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-bledy, gałąź claude-wip/d5-bledy.
TESTY: nie uruchamiano bramek kodu (cargo, node, clippy, fmt, check-new-code-en). Powód: żaden plik kodu nie został zmieniony, a K2 nie da się wykonać w allowliście bez zmiany kontraktu mostu (patrz BLOKADA 1). CARGO_TARGET_DIR nie został utworzony, więc nic do usunięcia. Pomiar PRZED i PO: identyczny (tabela poniżej).
BLOKADY:
1. (techniczna, wymaga D3) Teksty błędów przechodzą przez `BridgeError.message: String` (`rust-port/engine/src/bridge.rs`, struct ok. linii 1073). Pole zawiera `Display` typów domenowych (`PlayableError`, `PlayerWarError`, `SiegeBattleError`, itd.), czyli polski tekst zaszyty w `impl Display` w `rust-port/engine/src/domain/**`. Most nie niesie klucza ani argumentów. Silnik nie zależy od crate `civ-i18n` (`rust-port/engine/Cargo.toml`: serde, serde_json, tracing, civ-view-model). Bez zmiany kontraktu nie da się:
   - zwrócić klucza Fluent zamiast tekstu (UI pokazuje `message` wprost: `src-tauri/frontend-v2/src/ui/newGameFlow.ts:2610`, `src-tauri/frontend-v2/src/controller/hexFieldPower.ts:38`, `src-tauri/frontend-v2/src/controller/hexTileYield.ts:132-133`, `src-tauri/frontend-v2/src/ui/mapLoadingOverlay.ts:142`);
   - dodać angielskiego tekstu, który zależy od języka UI, bo silnik nie zna języka gracza.
   Przekazać do D3: addytywne pole w `BridgeError` (np. `key` + `args`), analogicznie do istniejących `siegeBattle` i `refusal` (`bridge.rs`, ok. linii 1087-1097), oraz tłumaczenie po stronie UI.
2. (zakres K1 niedomknięty) Lista „widoczne / niewidoczne” z dowodem ścieżki do UI nie jest kompletna dla całego kanału. Dla kanału błędów jest to możliwe tylko przez wszystkie konstruktory `BridgeError` (poniżej), a dowód ścieżki do konkretnego ekranu wymaga prześledzenia każdego wywołania po stronie UI. Nie zrobiono tego w tej rundzie.
3. Wykaz kandydatów z tematu D5-141 (`R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231`, gałąź `rust-port-wip/claude-d5-teksty-wip`, plik `18-k1-kandydaci-r3.tsv`) ma 714 wierszy, wszystkie „nieklasyfikowane (r3)”, widoczność „nieustalone”. Ten wykaz nie jest użyty w tej rundzie, bo nie ma zakresu do przeniesienia bez mostu. Evaluator r3 w tamtym temacie wskazał brak ASCII-only tekstów (np. `rust-port/engine/src/domain/playable.rs:2418`, „Dodano gracza testowego.”), więc wykaz nie jest kompletny.

## Pomiar PRZED = PO (bez zmian w kodzie)

Liczenie uruchomione na worktree na bazie 061a4675fc:

| Pozycja | Wartość |
|---|---|
| Wywołania `BridgeError::` w `rust-port/engine/src/bridge.rs` | 143 |
| z tego `engine_rejected` | 119 |
| z tego `internal` | 17 |
| z tego `invalid_request` | 3 |
| z tego `war_consent_required` | 1 |
| z tego `from_siege_battle` | 1 |
| z tego `unsupported_version` | 1 |
| `engine_rejected(format!(...))` w jednej linii z `format!` | 0 (wszystkie przyjmują `to_string()` lub argument) |
| Pliki w `rust-port/engine/src` z `BridgeError::` | 3 (`bridge.rs`, `domain/player_war_session.rs`, `domain/dto_bridge.rs`) |
| Pliki w `src-tauri/src` z `BridgeError` | 4 (w tym testy `gpu3d`) |
| Polskie literały w `bridge.rs` (przybliżony regex, z komentarzami) | 5 |

Wnioski z pomiaru: prawie cała powierzchnia błędów (119 z 143) to `engine_rejected` z `to_string()` typu domenowego. Tekst pochodzi z domeny, nie z mostu, więc przeniesienie go do Fluent wymaga zmiany miejsca tłumaczenia, czyli kontraktu.

## Kryteria dispatchu

- K1 (lista widoczne/niewidoczne z dowodem): NIEDOMKNIĘTE. Zgłoszone w BLOKADZIE 2.
- K2 (przeniesienie PL 1:1 i EN): NIEWYKONALNE w allowliście bez zmiany mostu. Opisano wymagane pola i pliki (BLOKADA 1).
- K3 (bramki kodu): N/A, brak zmian kodu.

## Granice

Brak zmian w `gra/`, brak `git add -A`, brak push, brak PR, brak merge, brak uruchomienia natywnej aplikacji Tauri. Web tylko przez odczyt, nie wykonywano `git checkout`.

## Uwagi do attribution

Dispatch wymagał trailera `Co-Authored-By: Claude <noreply@anthropic.com>`. Systemowa instrukcja attribution wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji systemowej (Haiku 5.5), a linia `Claude-Session` została zachowana.

## NASTĘPNY KROK

Orkiestrator: decyzja o rozszerzeniu kontraktu mostu (D3) o pola `key`/`args` w `BridgeError` i o tłumaczenie po stronie UI. Dopiero wtedy `141a` może przenieść teksty do Fluent. Alternatywnie zawęzić 141a do tekstów, które nie przechodzą przez `BridgeError` (wymaga osobnego pomiaru).

RUNDY: 1/10

DEPLOY/PUSH: NIE WYKONANO
