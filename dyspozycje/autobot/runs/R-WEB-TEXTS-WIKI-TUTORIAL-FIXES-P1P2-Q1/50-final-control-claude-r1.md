STATUS: FAIL
DOMAIN: PROCESS/TEKST
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1
GOAL: usunięcie trzech rozbieżności z zarzutów Evaluatora (§61 duplikat, §100.5, §81.2) bez zmian w gra/src i gra/data
ZMIANY/COMMIT: kandydat 0675cdcd2e8a91cf78da5d37eb4abdfc9c5aaa9c; f6ba2c06b jest przodkiem (merge-base --is-ancestor OK). Diff vs baza: 10-walka.md, 12-dyplomacja.md, 17-zaawansowane.md, encyklopedia/pojecia/zaufanie.md, gra/src/data/wikiBundle.json, gra/tools/wiki-rules-text-guard-test.cjs, raporty runs/. Zero zmian w gra/src (poza wikiBundle.json) i gra/data.
OCENA ZARZUTOW:
 1 (§61 duplikat) - obrona NAPRAWILA: nagłówek to teraz "## 65a" (10-walka.md:416), numeracja 61..65, 65a bez kolizji. OK.
 2 (§100.5 klawisz F) - NAPRAWIONE: tekst mówi, że opcja jest w głównej siatce kroku 4, nie w Zaawansowanych. OK.
 3 (§81.2 limit sojuszy) - tekst NAPRAWIONY zgodnie z kodem (limit liczy też sojusz z graczem). ALE patrz NOWY ZARZUT A.
NOWY ZARZUT A (NAPRAW, blokujący): gra/tools/wiki-rules-text-guard-test.cjs (test tematu) wymaga frazy "najwyżej **2** sojusze z innymi komputerami" (pozycja R04), a obrona zmieniła tekst §81.2 na "najwyżej **2** sojusze naraz z innymi stronami ..." w docs i bundlu. Test tematu jest RED na kandydacie. Naprawa: zmienić WYMAGANE[R04] na frazę z nowego tekstu (np. "najwyżej **2** sojusze naraz z innymi stronami") i ponownie uruchomić.
TESTY (surowe wyjścia):
 - git merge-base --is-ancestor f6ba2c06b 0675cdcd2: OK
 - cd gra; node tools/wiki-rules-text-guard-test.cjs -> "RED: 1 FAIL: bundle zawiera (R04 limit 2 sojuszy komputera): „najwyżej **2** sojusze z innymi komputerami”" (exit 1)
 - node tools/bundle-wiki-for-game.cjs (22 rozdz. + 185 haseł) odtwarza wikiBundle.json bajt w bajt: cmp SYNC (bundle zgodny z docs)
 - tsc i 5 bramek referencyjnych: NIE ZMIERZONO (brak gra/node_modules; zmiana wyłącznie tekstowa/JSON, bez TS)
 - ZASADA TESTOWANIA (maksimum ustawień): nie dotyczy (zmiana tekstowa)
BLOKADY: strażnik tekstu RED (zarzut A)
RUNDY: FC rundy 1/5 -> FAIL wraca do Operatora tego samego ID
NASTĘPNY KROK: Operator poprawia frazę R04 w strażniku, uruchamia go (GREEN) oraz mutacyjnie na bazie f6ba2c06b (RED), potem Evaluator/FC; FC powtórzy tsc + 5 bramek po npm ci --ignore-scripts.
UWAGI-DLA-ORKIESTRATORA: brak.
DEPLOY/PUSH: NIE WYKONANO
