STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: napis "Cios w następnej turze" przy jednostce zatrzymanej regułą pierwszego zbliżenia (Q113=B), bez zmiany wyników bitew.
ZMIANY/COMMIT: kandydat 61fb43d9eb5b0b581347648dd8b2192fe0a33952 (potomek 32257a4fb: git merge-base --is-ancestor = TAK). Kod gry vs 208e3dc38: tylko gra/src/battle/battleScene.ts (+54/-1: pole stopHint, 4 wywołania hooka po `_strikeOnArrival`==false, warunek znikania w `_tickFloatLabels`, metoda `_noteStrikeNextTurn`), plus nowe gra/tools/battle-first-strike-stop-hint-*.cjs i stophint-*. gra/data bez zmian. Allowlista zachowana. Hook czyta tylko `pick()` (`_pickAdjacentTargetByPriority`/`_cavAdjacentNonSpear` - przejrzane, bez zapisów stanu/RNG), zapis tylko do DOM i floatLabels; nie pisze do this.log; wraca przy _autoBatchPlanning, _ffActive, braku document/overlay.
TESTY (własne, ten FC): tsc --noEmit = tylko znany eventViewport.ts:38. Bramki: logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6. Test tematu strukturalny 17/0; behawioralny 28/0. battle-skip-equals-auto-resolve-test 42 ok / 0 fail (własny bieg). Własny bieg 6 testów battle-*: cap-500, collision-manual-unselected, commander-star, attack-dir-per-selection, attack-move-order, cavalry-flank-default = exit 0. Zrzut po zatrzymaniu (zrzuty/manual-hold-ai-atk-2b...) obejrzany: napis widoczny nad zatrzymaną jednostką. Z pomiarów Operatora (nie powtarzane): 12 testów battle-* baza=kandydat exit 0; IDENTYCZNE 369, ZGODNY-PREFIKS 153, ROZNE 0 z 522 biegów.
ROZSTRZYGNIĘCIE ZARZUTÓW:
1) ODDAL (uwaga, nie FAIL): 153 biegi ręczne niedokończone w limicie sondy, wynik końcowy tam NIE ZMIERZONO; 0 ROZNE na wspólnym prefiksie i 16 biegów manual-hold dokończonych IDENTYCZNE. Hook jest czystą warstwą DOM bez zapisu stanu walki (przegląd kodu), więc ryzyko zmiany wyniku jest strukturalnie nikłe.
2) ODDAL: brak znacznika w AUTO jest zgodny z regułą "dokładnie gdy zadziałała reguła" (jednostka bije w tej samej turze). Pytanie ABC o znacznik w AUTO - decyzja orkiestratora/właściciela, nie wada kodu.
3) ODDAL: znikanie po zatrzasku wprost wg dispatchu ("znika po pierwszym ciosie/zatrzasku").
4) ODDAL (kosmetyka): pełne kadry 1920x1080 po zatrzymaniu/po ciosie nie w repo; PRZED jest pełny, pozostałe przycięte; dowód wizualny wystarczający.
BLOKADY: brak blokujących. NIE ZMIERZONO: wynik końcowy 153 biegów ręcznych.
RUNDY: FC po 4/5 (obrona zużyta).
NASTĘPNY KROK: orkiestrator integruje 61fb43d9e na aktualny main (origin/main to już cb96d279; kandydat oparty na 32257a4fb - sprawdzić merge-base, uwaga na battleScene.ts/B3), bramki po merge; opcjonalnie pytanie ABC o znacznik także w AUTO.
UWAGI-DLA-ORKIESTRATORA: kandydat nie zawiera bieżącego origin/main; diff vs origin/main pokazuje cudze zmiany - porównywać z 208e3dc38.
DEPLOY/PUSH: NIE WYKONANO
