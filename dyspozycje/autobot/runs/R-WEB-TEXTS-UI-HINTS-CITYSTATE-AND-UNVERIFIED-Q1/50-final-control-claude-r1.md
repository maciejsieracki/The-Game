# R-WEB-TEXTS-UI-HINTS-CITYSTATE-AND-UNVERIFIED-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (wyłącznie teksty; zero zmian logiki)
TEMAT: R-WEB-TEXTS-UI-HINTS-CITYSTATE-AND-UNVERIFIED-Q1
GOAL: rozstrzygnąć R03/R16/R26/R29/R30 i poprawić podpowiedź UI miast-państw (R14) zgodnie z kodem.
ZMIANY/COMMIT: kandydat 798ada5d1 (baza bcb2d7c11de73f4c71acf5687d45c4c796962d78 jest jego przodkiem: merge-base --is-ancestor = tak). git diff --stat: 03-pasek-zasobow.md, 17-zaawansowane.md, wikiBundle.json, newGameFlow.ts (1 string), wiki-rules-text-guard-test.cjs, raporty 10/30. Wszystko w allowliście (empireDetailPanel.ts i SPIS-TRESCI nie dotknięte). git diff --check czysto. Regeneracja bundle-wiki-for-game.cjs nie zmienia drzewa (bundle zgodny).
TESTY (własne, surowe wyjście, npm ci --ignore-scripts wykonane): tsc exit 0; logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6 pass 0 fail; civpedia-glod-karencja 8/0; civpedia-okno-laski-zapis 10/0; polish-language-audit-q1-guard UI 5456 ok 0 fail, razem 7623 ok 0 fail; diplo-trust-war-n6-cleanup 17/0; wiki-rules-text-guard 18 fraz PASS, 2 zakazane nieobecne, 0 FAIL.
OCENA ZARZUTÓW:
1 (R16) — trafny, naprawiony: poradnik 03:344 zgodny z citizen-resource-upkeep.ts:257 i JSON (rozwojPctZaBrakujacy −1); fraza w strażniku. OK.
2 — hint UI obejmuje teraz "Wzrost i limit ludności"; OK.
3 — nota: newGameFlow.ts:804 opisuje trudność główną, nie reguły miast-państw; NIE ZWERYFIKOWANO, bez zmiany. Nie blokuje.
4 — NIE ZMIERZONO (R14 Trudny; wymaga gry na żywo; dopuszczone dispatchem). Nie blokuje.
5 — "zwykle" usunięte; nie blokuje.
NOTA: obrona w 30-… wpisała R03/R26/R30 jako "nierozstrzygnięte", lecz raport Operatora 10-… zawiera ich werdykty z kodem (R03 BRAK TEKSTU, R26/R29/R30 ZGODNE) — sprzeczność w raportach, merytorycznie rozstrzygnięte w 10-.
BLOKADY: brak.
RUNDY: 2/5.
UWAGI-DLA-ORKIESTRATORA: (a) gra/src/ui/empireDetailPanel.ts ~3465 (stopka "nie z nadwyżki centralnej") pomija karę za brak surowców obywateli — poza allowlistą, osobny temat; (b) docs/PORADNIK-GRACZA-SPIS-TRESCI.md:657 ma tę samą nieaktualną tezę; (c) R03 BRAK TEKSTU o wojnie wymuszonej z ochrony rebeliantów — informacyjnie.
NASTĘPNY KROK: integracja orkiestratora (798ada5d1 do main) i bramki; deploy wymaga FALI i zgody.
DEPLOY/PUSH: NIE WYKONANO
