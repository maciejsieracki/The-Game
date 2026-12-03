STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-CITYSTATE-NEUTRAL-GROWTH-PREVIEW-Q1
GOAL: po FALI 956 podglad wzrostu (prognoza AI i podglady ekonomii miast) dla miast-panstw tego samego typu co gracz liczyc tak jak realny wzrost (growthCivMapForSameTypeRivals), a nie z ownerCivMap.
BAZA/KANDYDAT: 63eb95cce910b7fe304a3b366c0d98d4d0d3a789 (origin/main); kandydat obrony od 7b8b5d321 (checkout --detach)
ZMIANY/COMMIT: zmiana kodu gry (turn-economy.ts) bez zmian wzgledem 7b8b5d321 (sprawdzone: git diff puste). Zmiana w obronie: gra/tools/population-growth-citystate-neutral-test.cjs (+100 linii: sekcja "Zachowanie" z prawdziwym silnikiem previewCityEconomy/advanceCityEconomy). Commit: patrz SHA w StructuredOutput.

ODPOWIEDZI NA ZARZUTY EVALUATORA (63eb... raport 963c7cfca6f2c4d1bd0a4d37cfb4294ab78ccc2c):
- Zarzut 1 (tylko grep, brak behawioralnego dowodu): PRZYJETE. Dodano behawioralna sekcje "Zachowanie" w tym samym pliku testu (ta sama allowlista gra/tools/population-growth-*.cjs). Bundluje PRAWDZIWE previewCityEconomy i advanceCityEconomy (wzorzec ai-nauka-podzial-tura1-seed-test.cjs), generateMap + computeStartPlacements + foundCity dla miasta-panstwa owner 9 (civ 'grecy', jak gracz owner 0). Porownuje wzrostProcent miasta-panstwa przy mapie {0:grecy,9:grecy} z mapa neutralna {0:grecy} (ścieżka po growthCivMapForSameTypeRivals), oraz kontrole: miasto-panstwo innej cywilizacji {9:chinczycy} zachowuje premie. Grep-owe asercje zostaly bez zmian.
- Zarzut 2 (brak dowodu mutacyjnego i czerwonego testu na bazie): PRZYJETE i WYKONANE. Mutacja: w worktree podmieniono gra/src/game/turn-economy.ts na wersje z 63eb95cce (potem przywrocono wersje kandydata; git diff -- gra/src/game/turn-economy.ts puste po przywroceniu). Wynik testu na bazie: "--- wynik: 19 pass, 6 fail ---", FAIL: "podglad (silnik prawdziwy): ... got=10.5 want=9.5" oraz FAIL: "wynik tury (silnik prawdziwy): ... got=10.5 want=9.5". Na kandydacie: 25 pass, 0 fail (exit 0). Dowod zywy (pomiar w grze T30/ziarno 1337) NIE_ZMIERZONO: GOAL go nie wymaga, a test silnika jest dowodem wyzszej wiarygodnosci niz pomiar przegladarki dla tej zmiany.
- Zarzut 3 (tabela pomija limit populacji; main.ts:23524 i 24046 czytaja ownerCivMap dla miast gracza): PRZYJETE jako informacja. Uzupelnienie tabeli: limit populacji w main.ts czyta ownerCivMap tylko dla miast gracza (playerCities / ME()); dla miast-panstw nie ma rozjazdu, zmiana w turn-economy.ts go nie rusza. Bez zmiany kodu.
- Zarzut 4 (advanceCityEconomy: no-op dla main.ts, bo main.ts juz przekazuje growthCivMap, main.ts:46021): PRZYJETE jako informacja. Uzasadnienie no-op: growthCivMapForSameTypeRivals jest idempotentna na mapie, z ktorej rywale tego samego typu juz zostali usunieci (nie ma w niej ich wpisow, a wpisy graczy-ludzi sa zachowane), wiec dla wywolania z main.ts wynik nie zmienia sie. Zmiana wplywa wylacznie na wywolania przekazujace pelna ownerCivMap.

TESTY (surowe wyniki, kandydat):
- node tools/population-growth-citystate-neutral-test.cjs (gra/): "--- wynik: 25 pass, 0 fail ---", exit 0 (sekcje: okablowanie grep 4/4 + zachowanie 4 asercje + pozostale sekcje istniejace bez zmian; bundle sekcji zachowania usuwany po uruchomieniu).
- Test na bazie 63eb95cce (mutacja opisana wyzej): 19 pass, 6 fail, exit 1.
- tsc --noEmit (gra/ przez ./node_modules/.bin/tsc): exit 0.
- Pozostale testy Operatora (population-growth-v85*, civ-bonusy, logic, tech-tree, research, unit-replace*, combat*, unit-power*) NIE powtarzane w tej rundzie: zmiana kodu gry nie zmienila sie wzgledem 7b8b5d321, a Operator zmierzyl je na tym samym zrodle. Uczciwie: NIE_ZMIERZONO w tej rundzie.
- Ustawienia maksymalne (zasada testowania 2026-11-26): poziom trudnosci 'hard' (najwyzszy z 'easy'/'normal'/'hard'), tempo wzrostu ludnosci 'wysoki' (1.5, najwyzszy z WZROST_LUDNOSCI_PACE: wolny 0.5, normalny 1.0, wysoki 1.5). Ziarno mapy 9191.
- Uwaga obserwacyjna: liczby mapGen (np. total=1323 vs 1397 ms) roznia sie miedzy przebiegami, ale wynik wzrostProcent miasta-panstwa byl taki sam (9.5 vs 9.5) we wszystkich przebiegach kandydata.

BLOKADY: brak. NIE_ZMIERZONO: pomiar zywy w grze (T30, ziarno 1337, przegladarka) nie wykonany.
RUNDY: 2/5 (ostatni werdykt: FAIL Evaluatora z zarzutami 1-4; Obrona runda 2 wykonana)
NASTEPNY KROK: Evaluator (runda 2): zweryfikowac sekcje "Zachowanie" (mutacja na bazie: 6 fail) i zarzuty 3-4 jako informacyjne; po PASS -> Final Control.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- gra/node_modules zainstalowany w worktree (npm ci --ignore-scripts); nie wchodzi do repo.
- Pliki tymczasowe testu (gra/tools/.population-growth-citystate-neutral-*) sa usuwane po uruchomieniu; git status pokazuje tylko zmieniony plik testu i raport.
