# R-CLAUDE-D6-BITWA-OKNO-20261231 (38-B) — Evaluator, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BITWA-OKNO-20261231
GOAL: Po marszu z atakiem gracz widzi okno bitwy jak w webie (pin 07d2fbd72), może ją rozstrzygnąć albo anulować, a gra nie utyka; w widoku 2D i 3D.

Podstawowy przebieg działa, a bramki uruchomione przeze mnie są zielone. FAIL wynika z ustalenia 1: gracz może nieświadomie rozstrzygnąć bitwę, której okna nie widzi.

## Ustalenia

1. `src-tauri/frontend-v2/src/controller/fieldBattle.ts:350-358` (`apply`) i `:362-370` (`sync`): nowa bitwa otwiera okno wyboru pod ekranem wyniku poprzedniej.
   - Ekran wyniku ma z-index 10100 i nieprzezroczyste tło, okno wyboru 9900, więc nowe okno jest zasłonięte. Oba nasłuchują klawiszy.
   - Pomiar (tymczasowy test na prawdziwym `main.ts` w jsdom): Auto, ekran wyniku, zdarzenie stanu z nową bitwą. Otwarte są oba okna. Jeden Enter wysyła `resolve_field_battle` dla zasłoniętej bitwy, jeden Esc wysyła `cancel_field_battle`; ekran wyniku zostaje.
   - Droga: raport Operatora (luka 8) przyznaje, że pod ekranem wyniku okno 3D przyjmuje kliknięcia, więc można wydać drugi atak. Uzasadnienie „bitwa jest już wtedy rozstrzygnięta" pomija ten przypadek. Web blokuje mapę: `isPostBattleSummaryOpen()` w `main.ts:6743`, `:32220`, `:32375`, `:32723` pinu.
   - Oczekiwane: dopóki trwa ekran wyniku, okno nowej bitwy czeka i otwiera się po jego zamknięciu (Kontynuuj, Enter, Esc); jeden klawisz obsługuje jedno okno. Do tego test w `fieldBattle.test.mjs`.
2. `src-tauri/frontend-v2/src/controller/fieldBattle.ts:106-108` (`TERRAIN_KEY`): brak wpisu dla etykiety `Las`, którą zwraca `terrain_label` (`rust-port/engine/src/domain/ai_turn_attack.rs:304`).
   - Pomiar po angielsku: „You are attacking: Las | Terrain: Las". Raport nie wymienia tego jako luki.
   - Oczekiwane: klucz dla `Las`. W `locales/pl` i `locales/en` jest już `k07a-fundament-las` („Las" / „Forest"), więc zmiana `locales/` nie jest potrzebna. Do tego asercja w teście zmiany języka.

## Kryteria

- **K1:** spełnione, z ustaleniem 2. Szanse, teren, heks i składy pochodzą z `FieldBattleWindowDto`; brakujące dane są opisane jako luki.
- **K2:** spełnione dla pojedynczej bitwy; naruszone przy drugiej bitwie pod ekranem wyniku (ustalenie 1). BITWA jest nieaktywna, z podpowiedzią.
- **K3:** spełnione dla nowego widoku i odświeżenia, w 2D i 3D. Zapis nie zawiera otwartej bitwy, tak jak w webie.
- **K4:** spełnione. Testy frontu i `map_click` zielone; w commitach tematu nie ma zmian mostu.
- **K5:** uruchomione bramki zielone; pominięte wymienione niżej.

## ZMIANY/COMMIT

Oceniany `e08d4b6c45`. Własne commity tematu (`6946dab300`, `4fe1be95a3`, `d1406b3498`, `43d3cb2fcf`, `447070ee4e`, `e08d4b6c45`) mieszczą się w allowliście: bez `gra/`, `locales/` i silnika. Zmiany silnika w pełnym diffie pochodzą z części 38A i ze scaleń wip; nie oceniałem ich ponownie. Kodu nie zmieniałem.

## TESTY

Własny świeży worktree na `e08d4b6c45`:

- `cargo test --features gpu3d` (src-tauri, lavapipe): 429 zielonych, 0 czerwonych, 14 ignorowanych. Zgodne z raportem Operatora.
- `tools/bramki-przed-push.mjs`: 10 z 10 szybkich bramek zielonych, w tym `bridge_contract` silnika.
- `npm run typecheck`: czysto. `fieldBattle.test.mjs`: 14 z 14.
- Testy node `src/**` z `testdata-gen`: 652, z tego 645 zielonych, 0 czerwonych, 7 pominiętych. Operator podał 650 i 643; różnicy nie wyjaśniałem.
- Podgląd w Chromium (sam moduł okna, dane z `field-battle.json`): okno wyboru i ekran wyniku rysują się poprawnie. Operator wyglądu nie oglądał. To nie jest pełna strona ani porównanie obrazu z webem.

Nie sprawdzono:

- clippy src-tauri (Operator podaje: czysto) i mutacji opisanej w jego raporcie;
- długich bramek: pełne testy i clippy silnika, `client`, `bridge_contract.cjs`;
- natywnej aplikacji (zakaz w zadaniu). Kliknięcia w oknie 3D pod ekranem wyniku nie odtworzyłem natywnie; opieram się na luce 8 i na kodzie `run_click`, który blokuje mapę tylko przy otwartej bitwie.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem ponowna ocena
DEPLOY/PUSH: NIE WYKONANO
