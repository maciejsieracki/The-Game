# 15 EVALUATOR, runda 2: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223
GOAL: render_session niesie dla każdego heksa „wycinka lasu w toku” z `PlayableGame::hex_clearing`, tak żeby 3D (D1) mogło narysować dokładnie to, co web. Nic ponad web. (Zgodny z dispatchem r2.)

## Werdykt
Pole w silniku i DTO działa i spełnia kryteria 1-5. Kryterium 6 („green”) nie jest spełnione w praktyce: commit psuje harness `mapa-duza`, czyli job CI „Frontend v2 (typecheck + harness mapy 168x120 w Chromium)”. Raport Operatora tego nie wykrył, bo `bramki-przed-push` oznacza ten harness jako „tylko CI”, choć Chromium i Playwright są dostępne lokalnie.

## Zarzuty
1. `src-tauri/frontend-v2/tools/dom-harness/run-mapa-duza.mjs:60`: `defaultHex` harnessu nie ma `forestClearing`, a dekoder (`renderPayload.ts`) go teraz dodaje do każdego heksa. `npm run harness:mapa-duza` kończy się rc=1: `FAIL decodeRenderSession(format 4) == full DTO (deep equality)`. Workflow `.github/workflows/frontend-v2.yml` uruchamia ten harness przy każdej zmianie `src-tauri/frontend-v2/**`, więc CI będzie czerwone. Pomiar: z dekoderem z bazy rc=0; z commitem rc=1; z dopisanym `forestClearing: false` w linii 60 rc=0.
   Poprawka: dopisać `forestClearing: false` do `defaultHex` (obok `coveringImprovement`), uruchomić `npm run harness:mapa-duza`, wynik wpisać do raportu i poprawić tezę o kryterium 6.
2. `src-tauri/src/render_payload.rs:285` (drobne, brak strażnika): po usunięciu `&& !hex.forest_clearing` z `is_default_hex` testy `cargo test --lib render` zostają zielone (9/9). Żaden test nie ma heksa, którego jedyną niedomyślną cechą jest wycinka. W grze heks z wycinką ma zwykle `nakladka: las`, więc dziś nie ma skutku dla gracza.
   Poprawka: w `src-tauri/src/lib.rs:678` przed ustawieniem flagi zrobić `frame.hex_state[11] = render_payload::default_hex();` (fikstur to nie zmienia) i potwierdzić, że mutacja czerwieni test.
3. Allowlista, dla orkiestratora (bez zmiany kodu przez Obronę): `rust-port/renderer/src/session_map/mod.rs:304` i 8 plików `rust-port/renderer/tests/` są poza allowlistą, a dispatch wprost wyklucza `rust-port/renderer/src/**`. Zmiana to tylko `forest_clearing: false` w literałach `HexDynDto`. Jest mechanicznie konieczna (brak `Default`), zachowania nie zmienia, renderer 854/0. Operator ją zgłosił. Przed integracją potrzebna jest jawna akceptacja orkiestratora.

## Zakres diffu (`19fb18e793..570ada8998`, 30 plików)
Przeczytany cały. Poza pozycją 3 wszystko mieści się w allowliście (silnik DTO i źródło, view-model tylko to pole, `render_payload.rs`, `lib.rs` test, dekoder frontu z testem i fiksturami, testy, katalog runu). Brak zmian w `gra/`, `gpu3d`, zasadach gry; brak sekretów. Usunięcia: wpis luki i test `clearing_in_progress_is_still_the_named_gap`, który z założenia miał zczerwienieć po podłączeniu. Przeniesienie `p6_zapis_era_zapisu` z g11 do g12 wynika z generatora (`generate.py --check` OK). `git diff --check` czysty.

## Kryteria końca (zmierzone samodzielnie)
| # | Kryterium | Wynik |
|---|---|---|
| 1 | Pole na hex DTO (pełny i kompaktowy) z `hex_clearing` przez `session_render_frame` | PRAWDA. Jedyny wywołujący to `bridge.rs:2387` -> `session_render_frame` |
| 2 | Test przez komendy, czerwony po odłączeniu źródła | PRAWDA. Mutacja M1 (`&BTreeSet::new()` zamiast kluczy): `p6_wycinka_dto` 0/5 zielonych, 5/5 czerwonych |
| 3 | Wpis luki usunięty | PRAWDA |
| 4 | Ładunek kompaktowy poniżej 500 000 B | PRAWDA. Największy 459 000 B (Kontynenty 99 dense wizard late SYNTHETIC), 13/13 |
| 5 | Tabela web vs port | PRAWDA (niżej) |
| 6 | Zielone bramki | NIEPEŁNE: zarzut 1 |

## Sprawdzenie weba (pin `07d2fbd72`)
- `spawnClearingMesh` 16958-16974 i `syncClearingMeshesFromState` 16976-16983 zgodne z raportem. Starty 16680, 40196, 47318; końce 38751-38753, 16560-16561, 16172-16173, 16199-16200; czyszczenie 45171, 45442, 45697, 45931, 47310. Innych `hexClearingStates.delete` nie ma.
- Mgła 3322-3328: mesh ukryty tylko gdy heks nie jest ani widoczny, ani odkryty. Zgodne.
- `wyrab`: `tury: 1` w danych pinu. Scenariusz 3 tur przez zapis z `turnsLeft: 3` jest uzasadniony.
- Model: wartości z tabeli Operatora zgadzają się z `ulepszenia-modele-p3a.ts:133-182` i `:494` (rotY -0.35), `improvements.ts:344, 392, 393, 435`, `robloxImprovements.ts:403`, `mapRenderStyle.ts:40`, `render/hexutil.ts:24`. Sprostowanie co do `improvements.ts:359` (gałąź nieużywana w stylu roblox) jest słuszne.
- Kandydaci D6 (automat ulepszeń nie startuje wycinki; brak siatki „pod miastem” przy odczycie) potwierdzone: `pick_auto_improvements` nie ma produkcyjnego wywołania. Są poza zakresem (zasady gry).

## TESTY (własny świeży worktree na 570ada8998, cargo +1.100.1)
| Bramka | Wynik |
|---|---|
| silnik, cały crate, `cargo test --no-fail-fast` (jeden pełny przebieg) | 5903/0, 8 pominiętych |
| view-model | 162/0 |
| renderer | 854/0, 2 pominięte |
| client | 329/0 |
| `src-tauri --lib` | 90/0, 13 pominiętych |
| `src-tauri --lib --features gpu3d` (pełny) | 386/0, 24 pominięte |
| `payload_limit -- --ignored` | 13/13 |
| clippy `--all-targets -D warnings`: engine, view-model, renderer, client, src-tauri, src-tauri gpu3d | zielone (client, przez Operatora niesprawdzony, też) |
| fmt `--check`, 5 crate'ów | zielone |
| front `node --test` | 826: 821/0, 5 pominiętych |
| `tsc --noEmit`, `npm run check`, `npm run build` (tylko frontend-v2) | rc=0 |
| `npm run harness:mapa-duza` | **rc=1** (zarzut 1) |
| `generate.py --check`, `git diff --check` | zielone |
| `node tools/bramki-przed-push.mjs --base 19fb18e793` | rc=0, 9/9 szybkich; długie i „tylko CI” skrypt oznacza jako nieuruchomione |

Nie sprawdzono: `bridge_contract.cjs`, MSRV 1.88, web_compare, pozostałe joby tylko-CI (Windows, GPU), aplikacja natywna.

## Uwaga dla integracji
Próbne scalenie z `origin/rust-port-wip/civ3-claude-20261220` daje konflikty w `engine/src/domain/mod.rs` i w plikach `tests/suites/` (README, g11, g12). Gałąź stoi na bazie wspólnej D3; suites trzeba będzie przegenerować przez `generate.py`, nie scalać ręcznie.

ZMIANY/COMMIT: brak. Evaluator nie zmieniał ani nie commitował kodu; mutacje były tymczasowe we własnym worktree, który usunięto razem z `.target`. Ten raport jest niezacommitowany.
BLOKADY: czerwony harness `mapa-duza` (zarzut 1); akceptacja pliku renderera (zarzut 3).
RUNDY: 2/10
NASTĘPNY KROK: Obrona (Operator): zarzuty 1 i 2; orkiestrator: zarzut 3; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
