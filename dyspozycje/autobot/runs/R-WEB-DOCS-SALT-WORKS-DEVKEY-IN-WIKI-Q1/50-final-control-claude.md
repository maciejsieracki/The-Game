STATUS: PASS
DOMAIN: GAME (teksty wiki/poradnika)
TEMAT: R-WEB-DOCS-SALT-WORKS-DEVKEY-IN-WIKI-Q1
GOAL: wiki/encyklopedia/poradnik bez zapisów technicznych typu hex.zloze=sol / legacy
ZMIANY/COMMIT: kandydat 26724737a, baza 86a9629ec910f2870a060f2ea7a5cc6d697e085d (merge-base --is-ancestor: TAK). 6 plików +79/-5: docs/PORADNIK-GRACZA/10-walka.md, 28-katalog-ulepszen.md, docs/encyklopedia/ulepszenia/warzelnia_soli.md, gra/src/data/wikiBundle.json, gra/tools/wiki-no-dev-keys-guard-test.cjs (nowy), runs/.../10-operator-claude.md. Wszystko w allowliście, zero kodu gry.
TESTY (własne, surowe wyniki): tsc --noEmit: tylko znany błąd eventViewport.ts:38; wiki-no-dev-keys-guard GREEN (3 wzorce); mutacja (dopisanie "— hex.zloze=sol" do bundla) -> RED exit 1; wiki-rules-text-guard GREEN 18/0; terrain-names-display-guard 14/0; terrain-names-equivalence 23/0; improvement-card-terrain-label 53/0; logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6. Ponowne uruchomienie bundle-wiki-for-game.cjs: brak różnic w git status (bundle zgodny ze źródłami). git grep 'hex\.|zloze=|legacy' w docs/PORADNIK-GRACZA i docs/encyklopedia: 0 trafień. Poziom maksymalny: nie dotyczy (teksty).
ZARZUTY: Evaluator [] ; obrona: brak. Zero zarzutów NAPRAW/ODDAL.
BLOKADY: brak
RUNDY: 1/5 (FC)
NASTĘPNY KROK: integracja orkiestratora (teksty; deploy tylko za zgodą na FALĘ)
DEPLOY-PUSH: NIE WYKONANO
