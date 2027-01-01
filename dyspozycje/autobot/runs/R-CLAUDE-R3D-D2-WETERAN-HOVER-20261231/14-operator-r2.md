STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (D2-71)
GOAL: Najazd na gwiazdki weterana w oknie map3d pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: brak zmian w kodzie gry i bibliotek. Zapisany wyłącznie ten raport (runs/.../14-operator-r2.md). Worktree /tmp/claude-0/s/463370339795/scratchpad/d2-71 (gałąź claude-wip/d2-weteran), baza 67f29cdcc0.
TESTY: NIE URUCHOMIONO. Nie było czego bramkować: nie napisano kodu. Nie uruchomiono cargo, tsc, node --test ani bramek-przed-push; nie utworzono katalogu .target. Powód: rdzeń funkcji (podświetlenie gwiazdek w oknie 3D) nie istnieje w produkcji, patrz niżej.

## Ustalenie, które zamyka rundę 2 (blokada wstępna)

Gwiazdki weterana nie są rysowane w oknie 3D. Dlatego nie ma czego najeżdżać i nie da się spełnić kryterium 2 („test przez prawdziwą pętlę okna”) bez zmiany poza allowlistą.

Dowody (worktree, baza 67f29cdcc0):
- Budowa gwiazdek istnieje tylko w rendererze: `rust-port/renderer/src/gpu/token_signs.rs:161` (`build_veteran_badge`), zebrana w `unit_sign_batches` (`token_signs.rs:186`). Eksport `gpu.rs:150` jest publiczny.
- Jedyni wywołujący `unit_sign_batches` to testy: `rust-port/renderer/tests/gpu_web_compare.rs:5559, 6005, 6285` i `rust-port/renderer/tests/token_signs_web.rs:13`.
- Okno 3D składa batche w `src-tauri/src/gpu3d/scene.rs:1607-1625` (`exported_batches`): `unit_batches`, `unit_overlay_batches`, `unit_plate_batches`, batche miast. Brak `unit_sign_batches`.
- `grep -rn "unit_sign\|token_signs" src-tauri/src` nie daje trafień. Dokumentacja `rust-port/renderer/src/gpu/plates.rs:38` mówi, że gwiazdki rysuje `token_signs`, ale nic tego nie wywołuje w produkcji.
- Wniosek: liczba gwiazdek jest w ramce (`map_units/mod.rs:383-392`, `token.rs:126`), lecz geometria gwiazdek nie trafia do sceny okna 3D.

Dlaczego nie da się tego obejść w tej rundzie:
- Pick po geometrii niewidocznej gwiazdki (z `build_veteran_badge` i macierzy tokena) dawałby podpowiedź nad pustym miejscem. To rozjeżdża się z webem (`units.ts:5952-5980` trafia w widoczną gwiazdkę).
- Wdrożenie rysowania gwiazdek wymaga zmiany `src-tauri/src/gpu3d/scene.rs` (poza allowlistą: „bez scene.rs”) oraz przekazania `TokenSignAssets` i `TokenSignTextures` do sceny. To zakres tematu rysowania znaczków (D1-ZETON-ZNACZKI), nie D2.

## Zachowanie webu (pin 07d2fbd72), które port ma odtworzyć

- `gra/src/main.ts:32242-32258`: mousemove. Podpowiedź tylko gdy `isWorldMapUnitMode() && !isPreBattleOpen()`, inaczej ukrycie. Wybór przez `unitRenderer.pickVeteranBadgeUnitIdAt` (`gra/src/render/units.ts:5952-5980`, tylko trafienia z `userData.veteranBadgeHit`, przejście do przodka z `unitId`).
- `gra/src/main.ts:2140-2163`: dymek `#civ-veteran-badge-tip`, `position:fixed`, `pointer-events:none`, `z-index:325`, `max-width:280px`, pozycja `clientX+14`, `clientY+14`, tekst przez `textContent`.
- `gra/src/main.ts:32345`: mouseleave chowa dymek.
- `gra/src/game/veteran.ts:189-205`: `veteranStarsTooltipText`. Pusty tekst przy 0 gwiazdkach. Treść: „Doświadczenie bojowe: <poziom> (+<pct>% do ataku, obrony i HP; pancerz bez zmian). Gwiazdki rosną tylko po wygranych bitwach — maks. ★★★ Weteran (+20%).”
- `gra/src/game/veteran.ts:95-140`: `veteranStarCount = min(3, wins)`, poziom z wygranych (0 → 1, 1–2 → 2, 3+ → 3), premia 0 / 0,10 / 0,15 / 0,20 wg gwiazdek.

Rozstrzygnięcie „wins vs stars” (z dispatchu): tekst zależy tylko od gwiazdek. Dla gwiazdek 1–2 poziom to Doświadczony, dla 3 to Weteran, więc poziom wynika z gwiazdek bez liczby wygranych. Ramka portu niesie `veteran_stars` dla własnych i obcych jednostek, więc dane dla obu przypadków są dostępne. Nie trzeba zgadywać.

## Tabela (kryterium 1, stan PRZED = PO, bo brak zmian)

| Element | Web plik:linia | Port (worktree) | Status |
|---|---|---|---|
| Warunek mousemove (mapa, nie przed bitwą) | gra/src/main.ts:32242-32258 | brak wpięcia w gpu3d | BRAK |
| Pick gwiazdki po unitId | gra/src/render/units.ts:5952-5980 | brak; gwiazdki nie są w scenie 3D | BRAK (blokada) |
| Dane gwiazdek w ramce | ramka web | `renderer/src/map_units/mod.rs:383-392`, `token.rs:126` | JEST |
| Tekst podpowiedzi | gra/src/game/veteran.ts:189-205 | brak w gpu3d/battlePanels | BRAK |
| Dymek przy kursorze (+14px, styl) | gra/src/main.ts:2140-2163 | brak; `battlePanels/mapHint.ts` nie śledzi kursora | BRAK |
| Ukrycie przy mouseleave | gra/src/main.ts:32345 | brak | BRAK |
| Wroga jednostka we mgle | dispatch, kryterium 2 | nie do sprawdzenia bez gwiazdek | NIE_ZMIERZONO |

Zachowanie okna natywnego i Windows: NIE_ZMIERZONO (zgodnie z regułą przeciw samooszukiwaniu).

## Co dalej, czyli pytanie do właściciela (przez orkiestratora)

Trzeba wybrać jedną z dróg:
- (a) Najpierw wdrożyć rysowanie gwiazdek w oknie 3D (dodanie `unit_sign_batches` do `exported_batches` w `src-tauri/src/gpu3d/scene.rs`, z `TokenSignAssets` i `TokenSignTextures`). Wymaga to rozszerzenia allowlisty o `scene.rs` i zwykle osobnego tematu D1 („ZETON-ZNACZKI” w oknie). Dopiero potem D2-71: pick, tekst, dymek, test pętli okna.
- (b) Wstrzymać D2-71 do czasu wdrożenia gwiazdek w oknie 3D, bez zmiany allowlisty.

Operator rekomenduje (b) i wpisanie zależności D2-71 → (D1 gwiazdki w oknie 3D). Bez decyzji nie wdrażam częściowego kodu: pick niewidocznej geometrii byłby niezgodny z webem, a dymek bez celu bez testu.

## Uwagi procesowe
- Nie uruchamiano natywnej aplikacji ani cargo; nie zmieniono gra/, rust-port/ ani .github/.
- Kolejna runda (3/10) zależy od wyboru (a) albo (b). Przy (a) potrzebna jest zmiana allowlisty od właściciela.

RUNDY: 2/10 (poprzednio 1/10: BLOCK, pomiar; ten werdykt: BLOCK, blokada wstępna)
NASTĘPNY KROK: decyzja właściciela (a) lub (b); potem runda 3/10 tego samego ID albo wstrzymanie tematu.
DEPLOY/PUSH: NIE WYKONANO
