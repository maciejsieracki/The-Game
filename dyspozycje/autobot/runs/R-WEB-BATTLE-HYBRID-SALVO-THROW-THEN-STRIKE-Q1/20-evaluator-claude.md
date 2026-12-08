# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — Evaluator, runda 3/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: niezależna ocena kandydata 10c8a3234 (baza e35a2b8ac); lista zarzutów, bez werdyktu końcowego.
ZMIANY-COMMIT: allowlista r3 = tylko gra/tools/** (6 plików) + raport operatora; ZERO zmian w gra/src i gra/data (diff e35a2b8ac..10c8a3234 w gra/ dotyczy wyłącznie gra/tools). Brak zmian logiki gry poza zakresem.

TESTY (własny przebieg, worktree detached 10c8a3234, npm ci --ignore-scripts):
- tsc --noEmit rc=0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0.
- battle-engagement-lock-test OK (12 scen., 3 bitwy); engagement-lock-mutation-test 13/13 (pierwszy przebieg równoległy: timeout 60 s przy 6 procesach naraz; powtórzony solo: zielony).
- battle-hybrid-salvo-test OK; battle-hybrid-salvo-mutation-test 5/5; battle-full-move-strike-test 9/9, mutacje 4/4; battle-routed-pursued-destroyed-test 48/0.
- Własna mutacja: dodanie 'Triari' do HYBRID_SALVO_NAMES -> battle-hybrid-salvo-test dalej OK (rc=0). Ocena: równoważna (Triari nie ma "Ilość pocisków", guard ammoLeft>0), nie zarzut, ale "Triari bez oszczepów" jest sprawdzane po danych, nie zachowaniem.
- Baza BATLOCK-r3 17743c20e (git archive poza repo) vs kandydat, ten sam przebieg: battle-skip-equals-auto-resolve-test baza 42 ok / 0 fail rc=0; kandydat 30 ok / 12 fail rc=1. battle-collision-arbitration-test: kandydat w moim przebiegu rc=2 TimeoutError (maszyna obciążona 4 procesami); NIE ROZSTRZYGNIĘTE przeze mnie; operator podaje 29 ok/1 FAIL (ziarno 1) vs 30/0 baza.

ZARZUTY
1. battle-skip-equals-auto-resolve-test CZERWONY w kandydacie (12 asercji B4/B5/B6, ziarna 1,2,3,7), zielony w bazie (42/0) — zmierzone przeze mnie. Przykład: seed 1 AUTO ocalali 23/28 runda 27 vs SKIP 17/28 runda 29; seed 7 tura 23 vs 26. Regresja bramki battle-* i realna rozbieżność dla gracza (Pomiń bitwę daje inny wynik niż AUTO). Operator nie naprawił i nie udowodnił niezależności od salwy (jego pomiary M1/Triari to tylko deklaracja w raporcie).
2. battle-pursuit-move-behavior-test T5: asercja `wastedInf == 0` osłabiona do limitu <=3% aktywacji. Dispatch zakazuje osłabiania testów; źródło wzrostu (baza 1/177 = 0,6% -> kandydat 3/254 = 1,2%) niewyjaśnione przyczynowo (raport: "przyczyna szczegółowa NIE ROZSTRZYGNIĘTA"); limit dobrany do zmierzonego kandydata.
3. battle-routed-pursued-destroyed-test: przypadek "przewaga 2:1 wręcz" ziarno 4 (Hastati:20 vs :10) zmieniony z wymagania uciekinierów na krawędzi na akceptację "wszyscy dobici LUB dobiegli" (osłabienie); ścisła ochrona mechanizmu ucieczki przeniesiona na Wojownika (bez salwy), więc mechanizm ucieczki hybryd nie jest już ściśle chroniony. Pomiar 10 ziaren operatora nie odtworzony przeze mnie.
4. battle-full-move-strike-test: asercje (a) ruch po ciosie/strzale (piechota, strzelcy) przeniesione na fixtury bez hybryd (Triari, Łucznik+Konnica vs Wojownik); w fixturze z hybrydami nie ma asercji ruchu po ciosie. Operator zmierzył postStrikeMoves 23/21 -> 0/0 (Hastati+Łucznicy) mimo że Hastati/Evocati to wyjątek rzymski (zmiana kąta po ciosie ma zostać, B2/Z3). Wyjątek rzymski dla Hastati/Evocati nie ma teraz testu "ruch po ciosie > 0"; wyjaśnienie "starcie czołowe, rank=0" to hipoteza z sondy, nie niezmiennik. M3 liczona na innych fixturach niż pierwotnie.
5. battle-dead-unit-e2e entry: w oblężeniu atakujący Hastati podmieniani na Procarzy, by test miał kills>0 — maskuje skutek gry (oblężenie muru bez machin hybrydami: kills=0 w 150 rundach, baza 7). Wymaga akceptacji orkiestratora (zależne od B4).
6. Pełny zestaw battle-*: kandydat ma 11 plików rc!=0 (dead-unit-e2e, pursuit-move-behavior, collision-arbitration, skip-equals-auto, 3x live rc=2, 3x live rc=1, skip-siege-parity-live timeout); baza zmierzona tylko częściowo (skip-siege-parity-live NIE ZMIERZONO; "przedistniejące" live bez surowych wyników). collision-arbitration ziarno 1 niewyjaśnione. Nie zweryfikowałem wszystkich 84 plików (obciążenie maszyny).
7. Pomiar AUTO rzym_grecja tylko 1 ziarno (wymagane >=4); kierunek odwrotny do małych zestawów (27->34 rund, ocalali obrońcy 68->40) — nierozstrzygnięty.
8. Nota: dawna M3 uznana za równoważną na podstawie komentarza i jednego pomiaru; guard `!isHybridSalvo` w canShoot/_unitCanRangedAttack nie ma testu wykrywającego (niski priorytet).

Zalecenie dla Final Control: zarzut 1 twardy (regresja zmierzona niezależnie); 2-4 to osłabienia asercji wymagające jawnej akceptacji; 5-8 noty.

DEPLOY/PUSH: NIE WYKONANO
