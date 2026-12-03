STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-CITYSTATE-NEUTRAL-GROWTH-PREVIEW-Q1
GOAL: podglad wzrostu (previewCityEconomy / prognoza AI) miast-panstw tego samego typu co gracz liczony jak realny wzrost (growthCivMapForSameTypeRivals).
ZMIANY-COMMIT: oceniany kandydat 7b8b5d321 (baza 63eb95cce). Allowlista OK: diff = runs/.../10-operator-claude.md, gra/src/game/turn-economy.ts (+9/-2), gra/tools/population-growth-citystate-neutral-test.cjs (+16). Brak zmian gra/data, main.ts, WERSJE.md. Brak oslabionych testow (tylko dodane asercje). Ten raport: ten plik (jedyny commit Evaluatora).

TESTY (odtworzone samodzielnie na 7b8b5d321, wolne wyjscie surowe):
- tsc --noEmit: 0 bledow
- population-growth-citystate-neutral 20 pass/0 fail; v85 86/0; v85-bonus 71/0; civ-bonusy 56/0
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace-test 21/21; combat-test 6/6 + sanity; unit-power-test 6/0
- DOWOD BEHAWIORALNY (wlasny, w scratchpadzie/tools/.probe, usuniety; realny silnik, seed 9191, trudnosc 'hard' = maksimum, era 3, gracz 0 = egipt, rywal id 1 = egipt, oba miasta pop 20):
  * baza 63eb95cce: previewCityEconomy rywal-egipt wzrost 8.5 (bledne, z premia), advanceCityEconomy 6.5 (bez mapy wzrostu), rywal-bez-cywilizacji 4.5
  * kandydat 7b8b5d321: preview 4.5, advance 4.5 = identycznie jak rywal bez cywilizacji; miasto gracza 11 bez zmian
  * MUTACJA (1 z 2 civKey cofniety do ownerCivByOwnerId): preview wraca do 8.5; test zrodlowy czerwony 18/2.
  Wniosek: poprawka dziala; operator mylnie twierdzil, ze bundle turn-economy wymaga pelnych danych (capital-resolver-economy-test.cjs robi to esbuildem).
- Poziom maksymalny: 'hard' (najwyzsza trudnosc silnika); koszty/civTypesCount nie dotycza tego wywolania.

ZARZUTY:
1. gra/tools/population-growth-citystate-neutral-test.cjs:108-122 (nowa sekcja): test to wylacznie grep zrodla (includes tekstu), nie behawioralny; GOAL pkt 3 wymaga testu czerwony->zielony "prognoza = rzeczywisty wzrost". Dowod: moj probe behawioralny jest wykonalny (esbuild + generateMap + foundCity, patrz capital-resolver-economy-test.cjs). Wada nienaruszajaca poprawnosci kodu, ale test jest kruchy na refaktor (np. zmiana nazwy zmiennej) i nie wykryje innego zrodla rozjazdu.
2. 10-operator-claude.md: "Dowod mutacyjny NIE wykonany", "pomiar zywy NIE wykonany", "czerwonosc stwierdzona grepem" - luka procesowa; uzupelniona wyzej przez Evaluatora (czerwony na bazie: 8.5 vs 4.5), ale nie przez test w repo.
3. Zakres "limit populacji": main.ts:23524 (panel HUD) i 24046 (projekcja ME()) czytaja resolvePopulationCapMatrixDelta(ownerCivMap...) - dotycza wylacznie miast wlasciciela-gracza (playerCities / ME()), wiec rozjazdu dla miast-panstw nie ma; operator tej tabeli nie podal w raporcie (brak wiersza dla limitu). Informacyjne, bez wymaganej zmiany.
4. Uwaga: w advanceCityEconomy zmiana jest no-op dla main.ts (main juz przekazuje growthCivMap, linia 46021), dziala dla innych wywolan (test/pomiary); operator nie opisal tego wprost.

BLOKADY: brak.
RUNDY: 1/5, rola Evaluator (bez werdyktu koncowego).
NASTEPNY KROK: Obrona; Final Control. Rekomendacja: dolozyc test behawioralny (wzorzec capital-resolver-economy-test.cjs) zamiast/obok grepa.
DEPLOY/PUSH: NIE WYKONANO
