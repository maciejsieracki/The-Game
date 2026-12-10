STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-SHALLOW-SEA-NAME-EVERYWHERE-Q1
GOAL: gracz widzi „Płytkie morze” wszędzie zamiast „Wybrzeże” jako nazwy terenu.
ZMIANY/COMMIT: kandydat c7e4fc36e341e198fba6db748997786ed4ab00b0; a761524e7 jest jego przodkiem (merge-base --is-ancestor = tak). 18 plików, +168/-23: poradnik/encyklopedia/spis, terrain-improvements.json (pola teren), text-names.ts, terrain-names.ts (terenLabelDoWyswietlenia), battleScene.ts, postBattleSummary.ts, wikiBundle.json, strażnik, raporty. Poza allowlistą nic; brak zmian logiki terenu/kosztów.
TESTY (własne, na c7e4fc36e; testy tekstowe/logiki, poziom maksymalny nie dotyczy):
- tsc --noEmit: tylko znany błąd eventViewport.ts(38,24)
- terrain-names-display-guard PASS=14 FAIL=0; terrain-names-equivalence 23/0; wiki-rules-text-guard GREEN (18/0)
- logic-test 213/213; tech-tree 20/0; research 33/0; ai-unit-replace-same-rules 45/0; army-hunger-combat 13/0; resource-zero-mark 19/0
- diplomacy: acceptance-points 304/0, ai-balance 36/36, civ-matrix wiring 43/0 (test o nazwie „149/0” nie zidentyfikowany w tools — NIE ZMIERZONO tej nazwy)
OCENA ZARZUTÓW:
1 (pola teren w terrain-improvements.json): ZAŁATWIONE — „Płytkie morze lub morze”, „Płytkie morze, złoże soli” (linie 247, 267).
2 (05-budowa-mapa, wikiBundle): ZAŁATWIONE — grep po poradniku/encyklopedii/wikiBundle nie znajduje „Wybrzeże/morze” jako nazwy terenu.
3 (10-walka preset): ZAŁATWIONE — brak „Wybrzeż” w 10-walka.md i 05; preset = teren plytkie_morze (battle-terrain.ts).
4 (02, SPIS, encyklopedia): ZAŁATWIONE — pozostałe „wybrzeże/wybrzeża” w docs to rzeczownik pospolity (warzelnia, port, wyspy).
5 (strażnik): ZAŁATWIONE w zakresie — rozszerzony, 14/0; mutacja M3 wg Operatora FAIL=1 (nie powtarzałem — NIE ZMIERZONO przeze mnie).
6 (K3 save-roundtrip, K5 render live): ODDAL — NIE ZMIERZONO; ryzyko niskie: klucze danych/enumy/dataLabel/movementAliases zostają (zmieniona tylko etykieta), stare zapisy nie zależą od etykiety.
7 (tytuł bitwy / podsumowanie): NAPRAWIONE — terenLabelDoWyswietlenia w battleScene.ts:2928 i postBattleSummary.ts:413; widoczność tytułu w UI NIE ZMIERZONO.
RESZTKI (UWAGI, nie blokują):
- gra/data/terrain-combat.json:51 „Wybrzeże / Morze” i terrain-yields.json:48 „Wybrzeże” to klucze danych (economy.ts/combat.ts), wg przejrzenia konsumentów nie renderowane graczowi (NIE ZMIERZONO live).
- cityPanel.ts:7266 „Wybrzeże lub rzeka przy mieście” i buildings.json:396 — rzeczownik pospolity (wymóg budynku), nie nazwa terenu; do decyzji orkiestratora, czy ujednolicić.
- minimapHud/hud: Wybrzeze to klucze kolorów, niewidoczne.
- „(hex.zloze=sol)” w polu teren warzelni soli to klucz deweloperski widoczny graczowi (osobny drobny temat).
BLOKADY: brak
RUNDY: 1/5 (FC)
NASTĘPNY KROK: integracja orkiestratora (merge c7e4fc36e na main, sprawdzić ancestry i diff --stat); opcjonalnie live K5 przy maksymalnych ustawieniach; deploy tylko za zgodą.
DEPLOY/PUSH: NIE WYKONANO
