# K1 — stan obecny strefy rozstawienia zastawiającego (baza ebfb05805)

- gra/src/battle/ambushDeploy.ts: `ambushFlankCells` (ok. l. 95–115) — AI zastawiający bierze N najlepszych wolnych pól z CAŁEGO pola bitwy (PLAY_COL0..PLAY_COL1 × PLAY_ROW0..PLAY_ROW1); wynik = 2·|wiersz−midRow| + 0,5·|kolumna−front zaskoczonych|. Brak odstępu od zaskoczonych; pola za tyłem zaskoczonych dozwolone.
- gra/src/battle/battleScene.ts:
  - `_applyAmbushDeployIdeal` (ok. l. 13552): zaskoczeni = `ambushLineIdeal` (szyk 3 w szeregu); zastawiający AI = `ambushFlankCells` z filtrem „wolne + przechodnie”.
  - `_isAmbushAmbusherPlayer` (ok. l. 13540) i `_inDeployPlayerZone` (ok. l. 13603): gracz zastawiający ma strefę = CAŁE pole (PLAY_COL0..PLAY_COL1 × DEPLOY_MIN_ROW..DEPLOY_MAX_ROW), w tym połowę wroga — bez odstępu i bez wykluczenia tyłu zaskoczonych.
  - `_buildDeployZone` (ok. l. 13646): wizualizacja używa tej samej reguły logicznej (`_inDeployPlayerZone`), więc zmiana strefy logicznej wystarcza.
  - `_placeUnits` (ok. l. 5435; wywołania `place` ok. l. 5706–5715): zaskoczony i zastawiający rozstawiani w tej samej funkcji; kolejność atk → def.
- Wniosek: zastawiający może dziś stać na polu wroga i za tyłem zaskoczonych; brak odstępu 1 pola. Zaskoczeni bez zmian.

Założenia K2 (najprostsze, zgodne z DECYZJĄ Q98): blok zaskoczonych = idealny szyk `ambushLineIdeal` przycięty do pola; strefa C = pola w odległości Chebyshev ≥ 2 od bloku i nie za tyłem bloku (otwarta strona C = tył zaskoczonych). Oblężenie: bez zmian (poza zakresem).
