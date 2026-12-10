STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1 (zadanie #252)
GOAL: (a) w kategoriach „Dobra handlowe” bez mylącego „×0” przy Soli/Koniu/Żelazie; (b) poprawne nazwy terenów (K1). Zrealizowana część (a) w audiencji; (b) i dropdown ofert NIE.
ZMIANY/COMMIT: kandydat be5c12797e38a7f9b5ad12ef413685e6888fbc7c, potomek bazy 12af28608 (merge-base --is-ancestor: tak). git diff --stat: 5 plików, +127/−1: gra/src/ui/diplomacyGoodsLabel.ts (nowy), gra/src/ui/diplomacyAudience.ts (+2/−1), gra/tools/resource-zero-mark-test.cjs (nowy), 2 raporty runs/. Wszystko w allowliście (gra/src/ui/**, gra/tools/*resource*-test.cjs, runs/<ID>/**). diplomacy-goods.ts i main.ts cofnięte do bazy (zarzut 1 naprawiony). gra/data, wikiBundle bez zmian. Ilość/filtry ofert/kupno nie ruszone (czysto prezentacyjnie).
TESTY (własne uruchomienia na be5c12797, npm ci --ignore-scripts):
- resource-zero-mark-test: 13 pass / 0 fail (w tym Żelazo; zarzut 2 naprawiony, mutacja obrony: 11/2).
- diplomacy-goods-kat-test: PASS 18 FAIL 0
- logic-test: LOGIC OK 213/213
- tech-tree-test: 20 pass, 0 fail
- research-test: 33/33 ALL GREEN
- unit-replace-test: 21/21
- combat-test: 6/6
- wiki-rules-text-guard-test: 18 fraz PASS, 3 zakazane nieobecne, 0 FAIL
- tsc --noEmit: tylko znany eventViewport.ts:38 (TS2488), bez nowych.
- NIE ZMIERZONO: K5 render w headless Chromium; czerwony test na bazie dla wersji helpera z UI (obrona podaje mutację, nie powtórzyłem na bazie).
OCENA ZARZUTÓW: 1 naprawiony (allowlista przywrócona). 2 naprawiony. 3 (K1 nazwy terenów) ODDANY: niewykonane, wymaga osobnego tematu — druga połowa GOAL niezrealizowana. 4 (K5) ODDANY: NIE ZMIERZONO. 5 naprawiony (bramki uruchomione, wszystkie zielone, w tym combat u mnie). 6 ODDANY: zakres sol/kon/zelazo wg komentarza w kodzie, Złoto/Węgiel/Brąz niezweryfikowane; kolizja klucza 'ruda' nierozstrzygnięta (poza allowlistą).
BLOKADY: brak blokad technicznych. Otwarte (notatki): dropdown ofert main.ts:3931 nadal „Sól ×0” (poza allowlistą); K1; K5; 'ruda' kolizja; Złoto/Węgiel.
RUNDY: FC po r1+obronie (2/5 zużyte wg obrony).
NASTĘPNY KROK: orkiestrator: integracja kandydata be5c12797 jako częściowej dostawy (audiencja) i nowe tematy: (1) dropdown ofert + diplomacy-goods.ts (allowlista rozszerzona, jedno źródło etykiety), (2) K1 nazwy terenów z tabelą miejsce|obecne|oczekiwane, (3) pomiar Chromium K5, (4) weryfikacja klucza 'ruda' i Złota/Węgla. Zmiana zachowania dostrzegalna tylko w audiencji; deploy wymaga osobnej zgody.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: patrz NASTĘPNY KROK; node_modules w worktree niekomitowane.
