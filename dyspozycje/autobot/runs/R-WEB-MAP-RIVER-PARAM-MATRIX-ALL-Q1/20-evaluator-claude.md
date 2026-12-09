STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1
GOAL: Niezalezna ocena kandydata 1da4a3da523b6ccb1e0fa32b62c467e668340019 (baza 19084dc2bd27850eaa9ff0e5312c98910f141292) - macierze parametrow rzek.
ZMIANY-COMMIT: ten raport; kandydat zmienia wylacznie runs/R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1/** (6 plikow) - allowlista OK, gra/ bez zmian.

TESTY (wlasne, z surowego wyjscia):
- Allowlista: git diff --name-only baza..kandydat = 6 plikow, wszystkie w runs/<ID>/. OK.
- Odtworzenie narzedzia (esbuild poza repo, params-dump-v3.cjs): macierze=36 stale=34 probka=15; cmp MD i JSON z commitowanymi = identyczne bajtowo (determinizm + odtwarzalnosc). OK.
- Mutacja wlasna: RIVER_TREE_LAND_PER_MAIN 140->150 w gen-helpers.ts (tymczasowo, cofnieta, git status czysty): macierz F-TREEWANT zmienia sie (np. 400 pol: 2/3/8; 930: 4/6/19; 5000: 20/33/100) - testy dowodowe wykrywaja zmiane gry. OK.
- Numery linii: spot-check 12 pozycji (12123, 12131, 12133, 13101, 13099, 5478, 12179, 10430, 10539, 10507, 10455, 5809) - zgodne z kodem.
- Brak zmian logiki gry, brak oslabionych testow (kandydat nie dotyka testow).
- Kompletnosc: wlasny grep deklaracji const/function z nazwami rzek/pangea w gen-helpers/generator/riverGenSwitch/newGameMapDefaults = 278 nazw; po odjeciu funkcji algorytmicznych i nazw zapisanych skrotowo (_LO/_HI) w KOMPLETNOSC.md brakuje realnych STALYCH/limitow (zarzut 3).

ZARZUTY:
1. Brak pomiaru rozkladu mas ladu typ x rozmiar (liczba mas, najwieksza, mediana) - WYMAGANE przez dispatch (ziarna 42/7/123). Operator nie podjal proby; uzasadnienie "przekracza budzet" jest nieudowodnione (brak zapisu czasu/load). Skutek: wymiar "typ ladu" - rdzen zlecenia wlasciciela - nie jest zmierzony. Miejsce: 10-operator-claude.md BLOKADA 1; PARAMETRY-MACIERZE.md sekcje G-*.
2. Macierze G-TYP-* uzywaja "ladu arytmetycznego" (udzial x powierzchnia) jako jednej masy (np. Pangea/Standardowy 12096, Wyspy 10080). To nie sa realne masy (Wyspy/Kontynenty to wiele mas); wartosci G-TYP-QUOTA/WANT/COVERAVG/MOUTH dla tych typow sa wiec wprowadzajace w blad, mimo adnotacji. Dispatch dopuszcza tylko wartosc zmierzona albo jawne "zalezy od masy". Miejsce: PARAMETRY-MACIERZE.md:504-568.
3. KOMPLETNOSC.md twierdzi "bez niewyjasnionych pominiec", a brakuje stalych/limitow prob i rund wymaganych w dispatchu ("limity prob i rund"): RIVER_TREE_TRIALS=12 (gen-helpers.ts:12329), RIVER_TREE_BUILD_ATTEMPTS=6 (:12331), RIVER_INTERIOR_COVER_ROUNDS=240 (:12223), RIVER_INTERIOR_COVER_STALL_WINDOW=10/STALL_GAIN=0.02 (:12227-12228), RIVER_INTERIOR_COVER_REACH_SLACK=2 (:12225), RIVER_INTERIOR_COVER_MAX_LEN (:12222), riverProximityMaxRounds (:10471, wzor zalezny od profilu), riverProximityEnforceTarget (:10380), riverInteriorGoalSlack (:12170), RIVER_SPATIAL_CELL=6 (:9461), RIVER_SCALE_BY_SIZE (newGameMapDefaults.ts:259, wchodzi w maxRiversFromDensity), PANGEA_TOPUP_* (3875-3880) i PANGEA_LAND_FILL_MIN_SCORE (:3471), pangeaLandLayoutParams. Zadne nie ma macierzy ani uzasadnienia pominiecia.
4. Brak wymiaru "klasa rzeki" (duza/srednia/mala/krotki ciek) w macierzach (dispatch GOAL). Poza R-TREECAPS i stalymi 1:4:16 nie ma zestawienia parametrow per klasa; brak jawnej reguly/opisu sadzenia malych rzek (punkt "M" dispatchu) - w MD nie ma opisu.
5. Probka weryfikacyjna (15 komorek) nie spelnia pkt (b) dispatchu: to odczyt z tych samych wywolan, nie porownanie z recznym, niezaleznym wywolaniem funkcji; Operator sam to przyznaje ("CZESCIOWO"). Zgodnosc 100% nie jest wykazana.
6. Sekcja KOMPLETNOSC.md B (riverRoundProfile, idleBreakLimit, massRiverCoveragePasses, riverTraceBudgetForSeaDist, pangeaSingleMass) = tylko wzory tekstowe, bez macierzy nawet jako funkcji masy x profil (mozliwe do policzenia wzorem dla ustalonych mas); dispatch wymagal ich uwzglednienia (profil perf).

WERDYKT CZESCIOWY: infrastruktura (narzedzie, determinizm, allowlista, numery linii, 36 macierzy funkcji eksportowanych) poprawna; zakres zlecenia niespelniony (zarzuty 1-4).

BLOKADY: brak (zero zmian w grze). Nie wydaje werdyktu koncowego.
RUNDY: 1/5 (ocena Evaluatora)
UWAGI-DLA-ORKIESTRATORA: runda 2 powinna zmierzyc masy (Pangea/Ziemia male-duze, Ogromny/Superogromny sekwencyjnie nohup z czasem), uzupelnic KOMPLETNOSC o stale z zarzutu 3 i dodac macierze profilu perf wzorami; §0c nie dotyczy tej rundy (nie rejestrowano zgloszen).
NASTEPNY KROK: Operator r2 (ten sam ID) -> Evaluator -> Obrona -> Final Control.
DEPLOY-PUSH: NIE WYKONANO
