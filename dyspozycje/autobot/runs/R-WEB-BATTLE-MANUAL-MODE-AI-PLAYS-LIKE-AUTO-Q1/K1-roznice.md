# K1 — różnice AI: bitwa AUTO vs RĘCZNA (baza 83efa86d3, gra/src/battle/battleScene.ts)

| Funkcja : linia (baza) | Co robi w AUTO | Co robi w RĘCZNEJ (przed zmianą) | Decyzja |
|---|---|---|---|
| `_activateUnit` : ~6462 (blok doktryn `if (!this._manualMode && …)`) | jednostki AI (i gracza z autoPlay) wykonują doktrynę (`_executeGroupDoctrineStep`: szturm, atak, obrona, zwarcie, pościg) | blok POMIJANY dla OBU stron — AI w ręcznej nie stosuje doktryn (tylko zwarcie/ucieczka/strzał) | ZMIENIONO (Q71=B): doktryny stosowane także do strony AI w trybie ręcznym |
| `_beginTurn` : ~5815, ~5847 | fala AUTO (`_beginAutoBatchPhase` atak→obrona, plan zamrożony) | sekwencyjna aktywacja `turnOrder` (gracz, potem AI), bez fali | ZOSTAJE: różnica kolejności, nie reguł taktycznych |
| `_resolveAutoBatchMovement` / `_finishAutoBatchPhase` : ~6281–6330 | zamrożony plan ruchu/ciosu fali | wyłączone (`_manualMode` → return) | ZOSTAJE (mechanizm fali, nie reguła AI) |
| `_fullMoveRuleActive` : ~9487 | reguła „pełny ruch, cios, ruch dalej” | dla gracza bez doktryny wyłączona; dla AI aktywna | ZOSTAJE |
| `_performPlayerOrder` (rozkaz `none`) : ~19503–19520 | — | jednostka gracza bez rozkazu z domyślnym autoPlay (grupa AUTO = domyślnie true, `_ensureGroupMeta`) wykonuje doktrynę | OTWARTE (Q90 „tylko ruchy gracza”): domyślne autoPlay grup gracza łamie Q90; wymaga rozróżnienia AUTO ustawionego przez gracza od domyślnego — NIE ZROBIONE w tej rundzie |
| `_engagedLockStep` : ~9467 | zwarcie: związana jednostka bije wiążącego (przed gałęzią gracza) | tak samo | ZOSTAJE — spełnia Z6 (zablokowana jednostka gracza nie dostaje ruchu ani ataku na innego, tylko wiążący) |
| `_manualOrderChainActive` : ~19663 | — | łańcuch rozkazu ręcznego (ruch→cios) tylko dla gracza | ZOSTAJE |
| `_isUnitDoctrineAuto` / `_effectiveMetaForUnit` : ~18844–18866 | — | używane przez gałąź gracza i przez fullMove | ZOSTAJE |
