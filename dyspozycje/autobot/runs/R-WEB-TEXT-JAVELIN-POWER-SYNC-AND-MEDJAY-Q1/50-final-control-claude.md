STATUS: PASS-WITH-NOTES
DOMAIN: GAME (teksty; zero zmian wartosci liczbowych i logiki)
TEMAT: R-WEB-TEXT-JAVELIN-POWER-SYNC-AND-MEDJAY-Q1
GOAL: teksty zgodne z danymi po Q92; Medzaj jako dystansowy lucznik; wikiBundle zgodny z regeneracja.
ZMIANY/COMMIT: kandydat 2462a7c4e1bbf1de6abaa34c77c5d4662ce723c6; baza 1b739050f84e44a6ff62510b5f4760aaf71e569f jest przodkiem (merge-base --is-ancestor OK). Diff 10 plikow (+127/-23): docs poradnik 13 i 57, 3 pliki encyklopedii, units.json (2 linie Top3, tylko tekst), wikiBundle.json, unit-descriptions-hybrid-test.cjs, raporty runs/<ID>/ - wszystko w allowliscie.
OCENA ZARZUTOW (bez etykiet rol):
1. wikiBundle niezgodny z regeneracja: przyjety przez obrone; WERYFIKACJA: node tools/bundle-wiki-for-game.cjs na kandydacie, cmp zacommitowanego i zregenerowanego = identyczne. Zalatwione.
2. Top3 Medzaja "jedna z trzech super-jednostek tej partii": zakres "partii" niezweryfikowany; poprawione na wersje bez liczby; test zakazuje liczby. Zalatwione.
3. Evocati "jedyna super-jednostka w tej partii": poza zakresem -> ODDAL (uwaga).
4. zelazo-super-rzym-grecja-real-render-test.cjs:765-767 Hastati "Atak dystansowy 3": poza allowlista -> ODDAL (uwaga; nie uruchamiano).
TESTY (wlasne uruchomienie na 2462a7c4e, surowe wyjscie): tsc --noEmit exit 0; unit-descriptions-hybrid-test 54 pass/0 fail; unit-top3-player-language-test exit 0 (75 sekcji); wiki-rules-text-guard-test 18 PASS/3 PASS/0 FAIL; units-battle-rules-data-test 76/0; logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6. Mutacja: podmiana "Atak dystansowy 6" na "3" w units.json => test 52 pass/2 fail (czerwony), przywrocono. Grep starych fraz (elitarna piechota ochrony, jedna z dwoch super, 64.5) w docs i units.json: 0 trafien. Medzaj w poradniku/encyklopedii jako lucznik, moc 65 zgodna z danymi, linia "Slabsza od strony" dopasowana.
BLOKADY: brak.
RUNDY: FC po rundzie 1/5 + obrona.
NASTEPNY KROK: integracja orkiestratora (kandydat 2462a7c4e).
UWAGI-DLA-ORKIESTRATORA: (a) Evocati opis "jedyna super-jednostka" (8 jednostek Super) i Top3 bez ataku dystansowego 6; (b) zelazo-super-rzym-grecja-real-render-test.cjs:765-767 asercja Hastati dystans 3 vs dane 6; (c) brak pola "partia" w units.json. NIE ZMIERZONO: render w przegladarce. gra/node_modules zainstalowano w worktree FC (npm ci --ignore-scripts), do usuniecia ze sprzataniem.
DEPLOY/PUSH: NIE WYKONANO
