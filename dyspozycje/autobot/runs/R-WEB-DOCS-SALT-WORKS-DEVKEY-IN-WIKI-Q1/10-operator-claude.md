STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-DOCS-SALT-WORKS-DEVKEY-IN-WIKI-Q1
GOAL: wiki/encyklopedia/poradnik nie zawierają zapisów technicznych typu „hex.zloze=sol”, „legacy” ani identyfikatorów technicznych w tekście dla gracza; nazwy zrozumiałe („złoże soli”).
ZMIANY/COMMIT: baza 86a9629ec (origin/main). Zmienione pliki:
  - docs/PORADNIK-GRACZA/28-katalog-ulepszen.md (2 wiersze: tabela i „Dozwolony teren”): „złoże soli (Pustynia/Równina — hex.zloze=sol)” → „złoże soli (Pustynia/Równina)”
  - docs/encyklopedia/ulepszenia/warzelnia_soli.md (1 linia „Teren:”): j.w.
  - docs/PORADNIK-GRACZA/10-walka.md (l. 280): „Bitwy „legacy" (bez informacji o hexie źródłowym) renderują się dokładnie jak dawniej.” → „Starcia zapisane bez informacji o polu źródłowym wyglądają dokładnie jak dawniej.”
  - gra/src/data/wikiBundle.json: wygenerowany WYŁĄCZNIE przez `node gra/tools/bundle-wiki-for-game.cjs` (diff 1 linia; plik jednoliniowy JSON). Po regeneracji grep po bundlu: 0 trafień dla „hex.”, „zloze=”, „legacy”.
  - gra/tools/wiki-no-dev-keys-guard-test.cjs (NOWY): strażnik — RED przy trafieniu wzorców w bundlu, GREEN na poprawionym bundlu.
  Nic w kodzie gry, danych logiki ani dokumentacji deweloperskiej nie zmieniono.
TESTY (surowe wyniki):
  - mutacja strażnika (bundle z dopisanym „— hex.zloze=sol”): RED: 2 FAIL, exit=1
  - wiki-no-dev-keys-guard-test (bundle właściwy): GREEN: 3 wzorce bez trafień, exit=0
  - wiki-rules-text-guard-test: GREEN: 18 fraz PASS, 3 zakazane nieobecne PASS, 0 FAIL
  - terrain-names-display-guard-test: PASS=14 FAIL=0
  - terrain-names-equivalence-test: PASS=23 FAIL=0
  - improvement-card-terrain-label-test: 53 pass / 0 fail
  - tech-tree-test: 20 pass, 0 fail
  - research-test: ALL GREEN
  - unit-replace-archer-slinger-test: 51 OK, 0 FAIL
  - logic-test: LOGIC OK (213/213)
  - combat-test: All sanity checks passed.
  - npx tsc --noEmit (po npm ci --ignore-scripts w gra/): jedyny błąd src/ui/eventViewport.ts(38,24) TS2488 (znany, poza zakresem)
  NIE ZMIERZONO: pomiary w przeglądarce (temat tekstowy; dispatch nie wymaga).
BLOKADY: brak. Uwaga środowiskowa: npm ci zgłosił 403 dla android.clients.google.com (bez wpływu na bramki).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (weryfikacja diffu, allowlisty, wzorców w bundlu, mutacji strażnika).
DEPLOY/PUSH: NIE WYKONANO
