STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-CITYSTATE-NEUTRAL-GROWTH-PREVIEW-Q1
GOAL: prognoza/podglad ekonomii miast-panstw tego samego typu co gracz liczy wzrost jak cywilizacja bez premii (ta sama mapa wzrostu co rzeczywisty wzrost, growthCivMapForSameTypeRivals).
ZMIANY/COMMIT: kandydat ea9546fa20879b33d324856144b755097b333566; potomek bazy 63eb95cce910b7fe304a3b366c0d98d4d0d3a789 (merge-base --is-ancestor = tak). git diff --stat: 4 pliki, +201/-2: gra/src/game/turn-economy.ts (11 linii), gra/tools/population-growth-citystate-neutral-test.cjs (+116), runs/.../10-operator-claude.md, runs/.../30-obrona-claude.md. Wszystko w allowliscie; brak zmian w gra/data, WERSJE.md, main.ts, rust-port.
  Diff turn-economy.ts: import growthCivMapForSameTypeRivals; w previewCityEconomy i advanceCityEconomy mapa growthCivByOwner, a civKey w computeGrowthPercentV85 czytany z niej (2 miejsca) zamiast z ownerCivByOwnerId. Pozostale uzycia ownerCivKey (premie cywilizacji, szczescie) bez zmian - zgodnie z GOAL.
TESTY (wlasne uruchomienie na ea9546fa2, surowe wyjscia):
  tsc --noEmit w gra/: exit 0
  logic 213/213; tech-tree 20 pass 0 fail; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0;
  population-growth-citystate-neutral 25 pass 0 fail; population-growth-v85 86/0; v85-bonus 71/0; civ-bonusy 56/0 (wszystkie exit 0).
  Mutacja niezalezna: turn-economy.ts z bazy 63eb95cce wstawiony pod kandydacki test -> 19 pass / 6 fail (np. got=10.5 want=9.5), po przywroceniu kandydata 25/0. Test behawioralny jest wiec czerwony na bazie i zielony po zmianie (silnik prawdziwy: previewCityEconomy i advanceCityEconomy, poziom Trudny, koszty/tempo Wysokie).
OCENA ZARZUTOW:
  1 (test tylko grep zrodla) - ODDAL/uwaga: zalatane przez obrone; dodana sekcja behawioralna z prawdziwym silnikiem (cs owner 9 civ grecy vs neutral; kontrola: inna cywilizacja zachowuje premie). Sekcja grep zostaje jako uzupelnienie okablowania.
  2 (brak dowodu mutacyjnego) - ODDAL: wykonany przez obrone i niezaleznie powtorzony przez FC (19/6 -> 25/0).
  3 (limit populacji w main.ts 23524/24046 czyta ownerCivMap) - ODDAL: dotyczy wylacznie miast gracza, miasta-panstwa nieobjete; informacyjne.
  4 (advanceCityEconomy no-op dla main.ts, bo main przekazuje growthCivMap) - ODDAL: informacyjne; zmiana ujednolica inne wywolania.
BLOKADY: brak.
UWAGI-DLA-ORKIESTRATORA: (a) pomiar zywy w grze NIE_ZMIERZONO (nie wymagany przez GOAL pkt 3-4; dowod silnikowy). (b) Dispatch wspominal prognoze AI w main.ts ~7847-7916; zmiana tego miejsca nie byla potrzebna, jesli ta projekcja korzysta z previewCityEconomy (okablowanie w turn-economy jest wspolne) - operator opisal to w raporcie 10. (c) Test generuje tymczasowe pliki .population-growth-citystate-neutral-behav-* i usuwa je; po biegu git status czysty.
RUNDY: 1/5 (FC).
NASTEPNY KROK: integracja orkiestratora (ea9546fa2 jest potomkiem main 63eb95cce - FF), nastepnie deploy wg osobnej autoryzacji; zmiana dotyka gra/src.
DEPLOY/PUSH: NIE WYKONANO
