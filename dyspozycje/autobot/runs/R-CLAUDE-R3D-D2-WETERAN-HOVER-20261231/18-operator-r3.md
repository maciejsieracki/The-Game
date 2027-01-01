STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (D2-71)
GOAL: Najazd na gwiazdki weterana w oknie map3d pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: brak zmian w kodzie i brak commita w tej rundzie. Worktree /tmp/claude-0/s/463370339795/scratchpad/d2-71 (gałąź claude-wip/d2-weteran, HEAD e14ff6f435, zawiera scalenie wip 6c416c64a0). Zapisany wyłącznie ten raport. Powód braku commita: implementacja wymaga zmian w czterech warstwach naraz (pick, stan okna, warstwa DOM, locales) oraz pętli testowej okna; żadna z nich nie została napisana ani zbudowana, więc nie ma czego zatwierdzać.
TESTY: NIE URUCHOMIONO. Bramki cargo, tsc, node --test, bramki-przed-push, harnessy i18n i check-new-code-en nie były uruchamiane, bo nie ma zmian do bramkowania. Cargo nie zostało uruchomione, a katalog .target nie został utworzony.

## Co zmieniło się względem rundy 2 (blokada usunięta)

Runda 2 zatrzymała się, bo gwiazdki weterana nie trafiały do sceny okna 3D. Stan na HEAD e14ff6f435 jest inny:
- `src-tauri/src/gpu3d/sign_list.rs:1-133` (`SignList`, `extend`) składa znaczki jednostek do listy okna: `unit_sign_batches` (`rust-port/renderer/src/gpu/token_signs.rs:186`) i `general_ring_batches`. Wywoływane z `src-tauri/src/gpu3d/scene.rs:1381-1395` (`object_batches`, `sign_batches`).
- Etykiety batchy gwiazdek to `STARS_LABEL` (`"stars:"`, `token_signs.rs:48`) + id jednostki, a w `unit_sign_batches` (`token_signs.rs:201-202`) `format!("{label}{}", t.id)` z węzłem po `/`. Id jednostki da się więc odczytać z etykiety batcha trafienia.
- Dane o gwiazdkach są w ramce: `scene.rs:1729` (`u.veteran_stars = stars`), `renderer/src/map_units/token.rs:126`.

Blokada z rundy 2 nie istnieje, więc pozostałe braki są już wykonawcze, nie zakresowe.

## Pomiar PRZED = PO (tabela, kryterium 1)

| Element | Web plik:linia (pin 07d2fbd72) | Port (worktree, HEAD e14ff6f435) | Status |
|---|---|---|---|
| Warunek mousemove: tylko `isWorldMapUnitMode() && !isPreBattleOpen()`, inaczej ukrycie | gra/src/main.ts:32242-32258 | brak; `plate_pick.rs:143` `hover_badge` obsługuje tylko plakietki miast; wywołania `runtime.rs:1030-1033` | BRAK |
| Pick gwiazdki po unitId (pierwsze trafienie z `veteranBadgeHit`, przejście do przodka z `unitId`) | gra/src/render/units.ts:5952-5980 | brak; `plate_pick.rs:101 unit_hex_at` bierze tylko modele (`pick_models`), nie batche znaczków | BRAK |
| Dane gwiazdek w oknie 3D | ramka web `veteranStars` | JEST: `scene.rs:1729`, `token.rs:126` | JEST |
| Tekst podpowiedzi `veteranStarsTooltipText` | gra/src/game/veteran.ts:189-205 | brak w gpu3d; DTO karty ma `veteranStarsTooltip` (`frontend-v2/src/ui/unitCardStatus.ts:85`, `hexContextTooltip.ts:495`), ale nie jest podawany dla każdej jednostki na mapie | BRAK |
| Dymek przy kursorze: `position:fixed`, `pointer-events:none`, z-index 325, max-width 280px, przesunięcie +14px/+14px, `textContent` | gra/src/main.ts:2140-2163 | brak; `frontend-v2/src/battlePanels/mapHint.ts` (80 linii) pokazuje komunikaty kliknięć przy dole, bez śledzenia kursora | BRAK |
| Ukrycie przy mouseleave | gra/src/main.ts:32345 | brak; `runtime.rs:1033` `CursorLeft` jest obsługiwane tylko dla plakietek | BRAK |
| Wroga jednostka we mgle nie zdradza się | dispatch, kryterium 2 | nie do sprawdzenia bez implementacji | NIE_ZMIERZONO |
| Zachowanie okna natywnego i Windows | - | NIE_ZMIERZONO (reguła przeciw samooszukiwaniu) | NIE_ZMIERZONO |

## Ustalenia do wdrożenia (plan, bez kodu)

1. Pick (src-tauri/src/gpu3d/plate_pick.rs, nowa funkcja obok `badge_city_at`): trafienie promieniem w batche z etykietą zaczynającą się od `STARS_LABEL`, najbliższe wygrywa (tie jak `SAME_DEPTH`). Wymaga testu trafienia trójkąt/czworokąt na `MeshBatch` (w `plate_pick.rs` jest już `hit_distance` tylko dla sprite'ów; znaczki to siatki, nie sprite'y). Id jednostki z etykiety `stars:<id>/…`.
2. Tekst: web używa `veteranStarsTooltipText(u)` (gra/src/game/veteran.ts:189-205). Poziom i premia zależą od liczby gwiazdek (`veteranStarCount = min(3, wins)`, veteran.ts:95-140), więc ramka z `veteran_stars` wystarcza dla własnych i obcych jednostek. Nie trzeba dodawać wygranych do ramki. Trzeba ustalić, czy teksty (Doświadczenie bojowe, Rekrut/Doświadczony/Weteran, procenty, „Gwiazdki rosną tylko po wygranych bitwach…”) są w `locales/pl/ui-cards2.ftl` (ścieżka istnieje). Jeśli nie, dopisać klucze w locales i zachować polskie znaki tylko w locales, nie w kodzie.
3. Stan okna: rozszerzyć `gpu3d/hint.rs` `Overlay` (hint.rs:189-250) o pole dymku z id jednostki, tekstem i pozycją kursora (CSS px). Wysyłka przez istniejący kanał stanu, nie nowy kanał.
4. Frontend: nowy moduł w `frontend-v2/src/battlePanels/` (np. `veteranTip.ts`) z polityką jak `mapHint.ts`: `textContent`, `pointer-events:none`, `z-index:325`, `max-width:280px`, `left/top = clientX+14 / clientY+14`, ukrycie przy `null`. Wymaga testu `node --test` z jawną listą plików i wpisu w `page.*.test.mjs`.
5. Ruch kursora: w `runtime.rs:1030-1033` wołać nowy pick obok `hover_badge`, z tym samym warunkiem trybu mapy i „nie przed bitwą” (`isWorldMapUnitMode`/`isPreBattleOpen` w porcie: `battlePanels`/stan okna). Przy `CursorLeft` ukryć dymek.
6. Test kryterium 2: przez prawdziwą pętlę okna (`WindowInput::MouseMove`), z jednostkami własnymi i obcymi, z czerwienieniem po cofnięciu kursora; plus przypadek jednostki odciętej przez LOD (`sign_cutoff`, `scene.rs` set_sign_lod) i jednostki we mgle (nie może się zdradzić). Nowe testy bez adaptera GPU przez `test_gpu::no_adapter`, jeśli jest w bazie.
7. Bramki po implementacji (wszystkie, zgodnie z dispatchem): `cargo test --features gpu3d --lib`, clippy z cechą i bez, `cargo fmt --check`, `git diff --check` (3 kropki względem wip), frontend-v2 tsc, node --test z listą, npm run check, `npm run harness:i18n`, `npm run typecheck:harness`, `npm run harness:i18n:mutate`, `node tools/bramki-przed-push.mjs` (limit ≥10 min), `node tools/i18n/check-new-code-en.mjs --base <baza> --head HEAD` (kod 0). Zmiana `src-tauri/src/lib.rs` jest w tym temacie mało prawdopodobna; bridge_contract tylko jeśli lib.rs się zmieni.

## Dlaczego BLOCK w tej rundzie (techniczny, nie decyzja właściciela)

Zakres to pick, stan okna, warstwa DOM, locales, test pętli okna i pełny zestaw bramek. Nie udało się go zrealizować i zbudować w jednej rundzie w limicie tego operatora, a nie chcę zatwierdzać kodu, którego nie zbudowano i nie zbramkowano. Nie ma decyzji właściciela do podjęcia: web rozstrzyga tekst i wygląd, a dispatch rundy 3 zlecił wdrożenie wg kryteriów.

Zalecenie: kolejna runda (4/10, ten sam ID i gałąź) z zakresem wg punktów 1-7 powyżej. Jeśli Operator woli podzielić pracę, punkty 1 i 5-6 (pick i test pętli) można zrobić osobno od 2-4 (tekst, stan, DOM).

## Uwagi procesowe
- Nie zmieniono gra/, rust-port/, .github/ ani scene.rs (poza allowlistą). Worktree tematu nie usunięto.
- Nie uruchomiono natywnej aplikacji Tauri ani cargo; nie utworzono katalogu .target.
- Bramka diff-check nie dotyczy tej rundy, bo nie ma zmian w commicie.

RUNDY: 3/10 (poprzednio 1/10 BLOCK pomiar; 2/10 BLOCK blokada wstępna; teraz 3/10 BLOCK zakres wykonawczy)
NASTĘPNY KROK: runda 4/10 tego samego ID i gałęzi claude-wip/d2-weteran, z zakresem punktów 1-7; bez zmian allowlisty.
DEPLOY/PUSH: NIE WYKONANO
