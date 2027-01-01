# Final Control r1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BITWA-OKNO-20261231
GOAL: po marszu z atakiem gracz widzi okno bitwy jak w webie (pin 07d2fbd72) i może je rozstrzygnąć albo anulować; gra nie utyka; widok 2D i 3D.

ZMIANY/COMMIT: oceniany stan 5ae8ec50ae77d03b8360b17ebdb17f5073e0ca8b, świeży odłączony worktree. Bez zmian w kodzie i bez commitów FC.

- Merge-base z `origin/rust-port-wip/civ3-claude-20261220`: 9934519fc629dcc6364825bb1c97a937b28d5293.
- Zakres commitów 38B (6946dab300, 4fe1be95a3, d1406b3498, 43d3cb2fcf, 447070ee4e, e08d4b6c45, 7b3f5a7a06, c6f5123651, 5ae8ec50ae): tylko `src-tauri/frontend-v2/src/**`, `src-tauri/src/gpu3d/**` i katalog runu, czyli allowlista. Zmiany `rust-port/**` w różnicy do bazy pochodzą z 38A, które według dispatchu jest bazą tej gałęzi.
- `gra/` i `locales/`: brak zmian.

## Zarzuty

1. **ODDAL (naprawione).** Wada była prawdziwa: z `fieldBattle.ts` sprzed poprawki (e08d4b6c45) nowy test pada na „no window under the result". Na ocenianym stanie `apply` przy otwartym wyniku nie otwiera okna, a zamknięcie wyniku woła `apply()` i otwiera czekającą bitwę. Test sprawdza Kontynuuj, Enter i Esc razy Enter i Esc w nowym oknie: samo zamknięcie nie wysyła komendy, następny klawisz wysyła dokładnie jedną. Osobny test: bitwa skończona przed zamknięciem wyniku nie otwiera okna. Zgodne z pinem (`isWorldMapUnitMode`: `isPostBattleSummaryOpen()` blokuje mapę).
2. **ODDAL (naprawione).** Na starym kodzie test pada na „You are attacking: Las". Teraz `Las` ma klucz `k07a-fundament-las` (pl „Las", en „Forest"). Wszystkie cztery etykiety `terrain_label` (Równina, Wzgórza, Morze, Las) mają wpis. Test sprawdza po angielsku tytuł i wiersz terenu.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: stan `fieldBattle` otwiera okno z treścią jak web, luki jawne | `node --test src/controller/fieldBattle.test.mjs`: 16 z 16, w tym test K1 na prawdziwym `main.ts` (szansa, teren, tura, strony, wodzowie, składy). Porównanie z `openPlayerMapUnitAttackCore` pinu. Wartości testu pochodzą z silnika: `the_fixture_of_the_window_comes_from_the_engine` ok. Luki wypisane w nagłówku `fieldBattle.ts`. | spełnione |
| K2: Auto i Anuluj wysyłają komendy, mapa odświeżona, kolejne komendy przyjmowane; bitwa ręczna wyłączona | Ten sam plik: testy Auto, Cancel/Escape, Enter, przycisk bitwy ręcznej wyłączony z opisem. Rust: `the_map_waits_for_the_answer_and_works_after_it` ok (po obu odpowiedziach klik, wybór jednostki i koniec tury działają). | spełnione |
| K3: okno także po wczytaniu lub odświeżeniu stanu z otwartą bitwą | Test „K3: a view opened on a state with a battle…" zielony w 3D i 2D. Sam zapis gry nie zawiera okna, tak jak w webie (komentarz `playable.rs:1088`), więc po wczytaniu pliku zapisu bitwa nie jest otwarta. | spełnione |
| K4: testy node, `map_click` z poprawioną asercją, bridge_contract bez zmian listy | `map_click`: wszystkie testy ok, w tym `click_on_a_foreign_unit_orders_a_march_with_attack` (plan skasowany, bitwa otwarta). Commity 38B nie dotykają `bridge_contract.rs`; bramki `bridge-contract-engine` i `bridge-contract-listy-komend` zielone. | spełnione |
| K5: `cargo test` src-tauri `--features gpu3d` | `REQUIRE_GPU=1 VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json cargo test --locked --features gpu3d -- --test-threads=1`: 429 ok, 0 błędów, 14 ignorowanych, kod 0, adapter Vulkan llvmpipe. | spełnione |
| K5: testy npm frontu | `node --test` na wszystkich `src/**/*.test.mjs`: 639 testów, 637 ok, 0 błędów, 2 pominięte (zrzut tekstów i pomiar na żądanie). | spełnione |
| K5: typecheck i bramki-przed-push | `node tools/bramki-przed-push.mjs`: kod 0, 10 z 10 szybkich bramek zielonych, w tym `frontend-v2-szybkie` (typecheck, check, harness i18n). | spełnione |
| Allowlista, bez `gra/`, bez push/merge/deploy | `git show --stat` commitów 38B; `git diff --name-only 9934519fc HEAD -- gra`: 0 plików; `git diff --check`: czysto. | spełnione |

Kryteriów niemierzalnych brak. Poza pomiarem: wygląd w natywnej aplikacji Tauri (zakaz uruchamiania w tym zadaniu).

TESTY: jak w tabeli.
- Pierwszy przebieg `cargo test` bez wskazania sterownika Vulkan dał 387 ok i 42 błędy. Testy trafiły na adapter GL, a shader siatki nie działa w GLSL („textureLoad from depth textures is not supported in GLSL"). To błąd środowiska: na lavapipe, jak w CI, te same testy są zielone.
- Nie uruchomiono długich bramek z `--pelne` (clippy, pełne testy silnika i klienta, bridge-contract-cjs) ani bramek tylko CI.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: integracja przez orkiestratora razem z 38A.
DEPLOY/PUSH: NIE WYKONANO

Uwaga bez wpływu na werdykt: przy ekranie wyniku mapa 3D nadal przyjmuje kliknięcia (jawna luka 8 z zarzutu 1). Web ją wtedy blokuje. Skutek opisany w zarzucie, czyli komenda dla zasłoniętej bitwy, już nie występuje.
