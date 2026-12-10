STATUS: BLOCK
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-AMBUSH-C-SHAPE-BEFORE-AFTER-Q1
GOAL: zmierzyć, jak strefa rozstawienia zastawiającego w kształcie C (kandydat ed46bfefe) zmienia bitwę z zasadzki względem starego rozstawienia (baza 1a571aee1): mediana rund, kto wygrywa, ocalali obu stron, odległość startowa; ≥8 ziaren, ≥2 składy armii, tryb AUTO, poziom maksymalny (speedIdx 9 / speedMul 8, trudność AI ×1,05 symetrycznie).

ZMIANY/COMMIT: wyłącznie dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-AMBUSH-C-SHAPE-BEFORE-AFTER-Q1/ (raport, harness, zapytania, wyniki częściowe). Kod gry nietknięty: kandydat = HEAD ed46bfefe (git archive), baza = 1a571aee1 (git archive), oba w kopiach poza repo: /home/user/vb-amb-cand/gra i /home/user/vb-amb-base/gra (node_modules: npm ci --ignore-scripts w kopii kandydata, dowiązanie w bazie).

HARNESS (pomiary/ambush-measure-entry.ts + ambush-measure-run.cjs + gen-ambush.cjs + agg-ambush.cjs):
- sonda lekka, bez instrumentacji zwarcia: BattleScene z opts {deploy:true, ambush:{surprisedSide:'def'}} (zaskoczony = obrońca, zastawiający = atakujący z C), potem play(), _endDeployPhase(), tryb AUTO, speedIdx 9, czekanie do scene.finished; zapis pozycji startowych (start[]) i żywych po obu stronach.
- uruchamianie: node ambush-measure-run.cjs <kopia/gra> qs-ambush.json <wynik.json> (Chromium /usr/bin/google-chrome, --disable-gpu --no-sandbox --disable-dev-shm-usage, jedna strona naraz, zapis po każdym zapytaniu).
- scenariusze: A piechota vs piechota (Wojownik tyrreński:14 vs :14); B konnica+łucznicy zastawiający (Konnica:7,Łucznik:7) vs piechota zaskoczona (:14); każdy z amb=def (zasadzka) i amb=none (kontrola bez zasadzki); ziarna 1–8; teren Rownina. 32 zapytania na drzewo, 64 bitwy łącznie.
- weryfikacja smoke: seed=1 scenariusz A, kandydat: rundy 16, atak 13/14 żywych, obrona 0/14, 0 błędów strony, 4.8 s wall; pozycje startowe: zaskoczeni q 36–40 r 76–78, zastawiający q 30–31 r 71–83.

WYNIKI:
- Kandydat (cand-ambush.json): w chwili zapisu raportu wykonane wiersze w toku (patrz liczba OK w pliku; pierwsze wyniki zgodne z smoke). Pełna tabela K4 NIE WYKONANA.
- Baza (base-ambush.json): NIE URUCHOMIONO (przebieg bazy startuje po zakończeniu kandydata; zadanie na tle nohup, log /home/user/vb-amb-run.log).
- Tabela K4 (scenariusz × baza/kandydat), median rund, wygrane stron, ocalali, minGap: NIE ZMIERZONO (brak pełnych danych bazy).
- Pozycje C-shape: NIE ZWERYFIKOWANO geometrycznie (tylko zapis pozycji startowych, bez testu ambushCShapeAllowed na każdej kratce).

WNIOSEK W JĘZYKU GRY: NIE ZMIERZONO. Brak dowodu, czy zasadzka po zmianie jest skuteczniejsza.

BLOKADY:
- pełny pomiar 64 bitew z dwóch drzew trwa ok. 2–2,5 h (ok. 2–3 min na bitwę w Chromium); nie zmieściło się w jednej rundzie Operatora;
- baza nie jest jeszcze zmierzona (porównanie przed/po niemożliwe);
- weryfikacja C-shape na kratkach: NIE ZMIERZONO.

RUNDY: 1/5 zużyte; następna runda operatora = 2/5 (dokończyć: agg po zakończeniu obu drzew, weryfikacja C-shape, WNIOSEK, FC).
NASTĘPNY KROK: (1) poczekać na DONE w /home/user/vb-amb-run.log albo wznowić: node pomiary/ambush-measure-run.cjs /home/user/vb-amb-base/gra pomiary/qs-ambush.json pomiary/base-ambush.json; (2) node pomiary/agg-ambush.cjs pomiary; (3) tabela K4 i WNIOSEK w języku gry; (4) Evaluator/FC.
DEPLOY/PUSH: NIE WYKONANO
