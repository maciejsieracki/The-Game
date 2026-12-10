STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: teksty i UI bitwy zgodne z Z1-Z10 i danymi jednostek (hybrydy, zasada zwarcia, Evocati, zelazo-super, audyt K1)
ZMIANY-COMMIT: oceniany kandydat 1c63450ab (baza ebfb05805). git diff --name-only: wylacznie runs/R-WEB-BATTLE-TEXTS-UI-B6-Q1/10-operator-claude.md i K1-audyt.md (allowlista OK, git diff --check czysty). Zero zmian w gra/ i docs/. Brak osłabionych testów i zmian logiki (brak jakiegokolwiek kodu).
TESTY: tsc i bramki referencyjne NIE URUCHOMIONE: kandydat jest kodowo identyczny z baza, gra/node_modules brak w worktree, a wynik bylby tożsamy z baza i nie dowodzi pracy. Mutacja wlasna: NIE DOTYCZY (brak testów dowodowych do zmutowania). Zmierzone: dane units.json odczytane skryptem (Hastati 6/1, Evocati 6/1, Thorakites 4/1, Drużynnik 4/1, Wojownik germański 4/1, Gaesatae 4/1, Triari 0/-, Medżaj Dystans 4/2) - zgodne z tabela K1 operatora. git grep 'zasięg 2 wręcz' w gra/docs: 0 trafień. wiki-rules-text-guard-test.cjs: 0 wystąpień "zwarci" (strażnik zasady zwarcia nie istnieje). ruch-i-cios-w-bitwie.md nie zawiera ogólnej zasady zwarcia (Z1-Z3, Q107).
BLOKADY: operator sam zglosil BLOCK z powodu "nie zmieści się w rundzie" - dispatch tego wprost zakazuje.
RUNDY: 1/5
NASTEPNY KROK: runda 2 do Operatora, ten sam ID: K1 do końca, K2, K3, K4, K5.
DEPLOY-PUSH: NIE WYKONANO

ZARZUTY
1. (10-operator-claude.md, STATUS) Raport BLOCK z powodu zakresu; dispatch zakazuje BLOCK "bo zakres sie nie mieści" - nalezało zrobić czesc i zacommitowac. Dowod: treść raportu "K2-K5 NIE wykonane".
2. (K2, pkt 1 dispatchu) Brak dwóch rubryk WRECZ/RZUT w opisach hybryd (Hastati, Wojownik germański, Evocati, Thorakites, Drużynnik, Gaesatae) w UI/wiki/poradniku. Dowod: diff nie dotyka gra/ ani docs/.
3. (K2, pkt 2) Brak tooltipów zasięgu rzutu vs wręcz w bitwie. Dowod: brak zmian w gra/src/ui.
4. (K2, pkt 3) Brak ogólnej zasady zwarcia w poradniku/wiki (docs/encyklopedia/pojecia/ruch-i-cios-w-bitwie.md bez niej; 57-katalog-jednostek.md:17 wg audytu operatora niezgodny - niepoprawiony).
5. (K2, pkt 4) Evocati "jedyna super-jednostka" - niesprawdzone.
6. (K2, pkt 5) Test zelazo-super: operator nie uruchomil go ani nie ustalil stanu (K1 pkt 7: "NIE ZMIERZONO"); dispatch wymaga dopasowania z dowodem.
7. (K1) Audyt niekompletny: nieprzejrzane gra/src/ui/**, wikiBundle.json, ruch-i-cios-w-bitwie.md; brak kolumn plik:linia dla pełnej tabeli; niezgodne miejsca nie poprawione. Liczby pocisków hybryd (H3) oznaczone NIE ZMIERZONO bez próby sprawdzenia w innych źródłach (gra/src/data, wiki).
8. (K3) Brak rozszerzenia wiki-rules-text-guard-test o frazy zwarcia i zakazane sformułowania (0 zmian w gra/tools).
9. (K4) Brak uruchomionych bramek (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, units-battle-rules-data-test, unit-descriptions-*, wiki guardy, testy UI) - TESTY: "NIE URUCHOMIONO".
10. (K5) Brak PNG panelu jednostki hybrydowej; UI niezmieniony, wiec formalnie NIE ZMIERZONO.
11. (Medżaj) Zasięg 2 przy roli Dystans: operator zostawil "do weryfikacji vs D1" bez rozstrzygnięcia; resztki Medżaj w UI niespójne - niesprawdzone.
UWAGI-DLA-ORKIESTRATORA: 6-8 mozna realizowac niezależnie; rozważyć dzielenie rundy 2 na mniejsze commity (K1 pelny -> K2 -> K3). Brak NODE_MODULES w worktree: npm ci --ignore-scripts potrzebne przed K4.
