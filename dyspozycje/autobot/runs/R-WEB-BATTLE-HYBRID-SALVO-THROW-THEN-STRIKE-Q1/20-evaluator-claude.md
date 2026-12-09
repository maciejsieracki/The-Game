# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — Evaluator, RUNDA 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: niezalezna ocena kandydata 314766aa6edda14d1187660c6c11d6c0f00b0fc4 (baza 8f35ccfc622cefc2acd4762e32eb8883a814bdc8) wzgledem zarzutow FC r3 (skip!=AUTO, T5 wastedInf, fixtura dead-unit-e2e, pelny zestaw, pomiar AUTO).
ZMIANY/COMMIT: ocena bez zmian kodu; zacommitowano tylko ten raport.
TESTY: odtworzone samodzielnie na kandydacie (surowe wyniki nizej).
BLOKADY: brak techniczny.
RUNDY: 4/5; werdykt koncowy NIE nalezy do Evaluatora.
NASTEPNY KROK: Obrona -> Final Control r4.
DEPLOY/PUSH: NIE WYKONANO

## 1. Allowlista i zakres
`git diff --name-only 8f35ccfc6..314766aa6`: 10-operator-claude.md, gra/tools/battle-dead-unit-e2e-entry.ts, gra/tools/battle-pursuit-move-behavior-test.cjs, gra/tools/battle-skip-equals-auto-resolve-test.cjs. `git diff 8f35ccfc6..314766aa6 -- gra/src gra/data` = 0 linii (zero zmian logiki gry i danych w r4). 8f35ccfc6 jest przodkiem kandydata. Zadnych osłabionych asercji w dead-unit-e2e (sam komentarz). Allowlista OK.

## 2. Bramki odtworzone SAMODZIELNIE (kandydat 314766aa6, npm ci --ignore-scripts)
tsc --noEmit rc=0 | logic-test rc=0 (214 PASS) | tech-tree-test rc=0 | research-test rc=0 | unit-replace-test rc=0 | combat-test rc=0 | unit-power-test rc=0 |
battle-engagement-lock-test rc=0 ("OK ... 12 scenariuszy") | battle-engagement-lock-mutation-test rc=0 ("13 mutacji wykrytych") |
battle-hybrid-salvo-test rc=0 | battle-hybrid-salvo-mutation-test rc=0 ("5/5 mutacje wykryte"; M3/M3s/M5s oznaczone jawnie jako rownowazne, INFO) |
battle-full-move-strike-test rc=0 (9/9, mutacje 4/4) | battle-routed-pursued-destroyed-test rc=0 (48 PASS, 0 FAIL) |
battle-skip-equals-auto-resolve-test (ziarna 1,2,3,7) rc=0 ("42 ok, 0 fail; CZESC B: DONE") |
battle-pursuit-move-behavior-test BPM_PART=code rc=0 (15/15).

## 3. Weryfikacja zmiany harnessu skip==AUTO (zarzut 1 z r3: czy test nie zostal oslabiony)
- Stary harness (8f35ccfc6) na kandydacie, ziarno 1: rc=1, "18 ok, 3 fail" (B4: AUTO r27 ocalali 23 vs SKIP r29; B6; B5) — odtwarza zarzut r3.
- Nowy harness na kandydacie: AUTO = SKIP dokladnie (r29, ocalali 17/28, pościg 237/22) — potwierdza wynik Operatora; AUTO w starym harnessie byl zaburzony (delta zegara wirtualnego zalezna od liczby wywolan performance.now), SKIP stabilny.
- Wlasna mutacja (czulość nowego testu): w _runFastForward dopisane `this.vNow += 3;` (realna rozbieznosc FF vs AUTO) -> nowy test: rc=1, "18 ok, 3 fail" (B4, B6, B5 czerwone; skip 80446 vs auto 79600). Test nadal wykrywa prawdziwa rozbieznosc FF/AUTO; porownanie zwyciezca/straty/HP/tura niezmienione. (Uwaga metodyczna: mutacja `Math.random()` w petli FF NIE zmienia wyniku — silnik bitwy nie czerpie losowan z Math.random stubowanego w tescie, wiec opis Operatora "inne losowania RNG" jest nieprecyzyjny; sama przyczyna — zaburzony zegar klatki — jest potwierdzona.) Mutacja cofnieta (git checkout), drzewo czyste.
Wniosek: poprawka fixtury uzasadniona, test nie oslabiony.

## 4. Zarzuty (kazde niespelnienie jako osobny punkt)

1. T5 battle-pursuit-move-behavior-test: asercja `wastedInf == 0` NIE zostala przywrocona ani nie naprawiono kodu (dispatch r4 pkt 2: "przywroc ... ALBO udowodnij przyczyne i napraw kod; limit 3% tylko jesli przyczyna legalna"). Miejsce: gra/tools/battle-pursuit-move-behavior-test.cjs (T5, ~l.191-200). Dowod: moj przebieg ziarna 1-3 (BPM_PART=code): kandydat wastedInf=2 przy infActs=100 (ziarno 1: 1, ziarno 3: 1), BAZA 17743c20e na tych samych ziarnach i tym samym kodzie testu wastedInf == 0 (T5 "ok ... wastedInf == 0, 3 ziarna"). Operator wyjasnil przyczyny (a: Archer bez pociskow, regula 1A; b: Hastati — sciezka 4 kroki uciete do 1 przez arbitraz "piechota wrecz pierwsza"), ale (b) to NOWE zachowanie zwyklej piechoty (Hastati przestal byc strzelcem ustepujacym) i nie zostalo naprawione; limit 3% pozostal z r3, a r4 dodal tylko komentarz. Przyczyna (a) w bazie na ziarnie 1 nie wystepuje (0), wiec "ta sama klasa co na bazie" dotyczy innego ziarna (4). Waga: niska-srednia (2% aktywacji; decyzja czy "legalne" nalezy do orkiestratora/FC — brak dowodu legalnosci poza opisem).

2. battle-collision-arbitration-test, ziarno 1: kandydat rc=1, "29 ok, 1 FAIL" (asercja "arbitraz nie zwieksza ping-ponga A->B->A": z arbitrazem 2/4 > baza-bez-arbitrazu 1/4), powtarzalne (digest identyczny x3: a2e7b15d...). Baza 17743c20e na tym samym ziarnie: "ok ... z arbitrazem 2/8 <= baza 2/8" (mierzone przeze mnie; reszta przebiegu bazy przerwana przeze mnie po potwierdzeniu ziarna 1). Czyli realna zmiana liczby jednostek ustepujacych 8 -> 4 (Hastati nie jest juz strzelcem) i asercja czerwona; przyczyna NIEROZSTRZYGNIETA przez Operatora (dispatch r4 pkt 4: "wyjasnic lub oznaczyc" — oznaczone, nie wyjasnione, bez liczby powtorzen na bazie). Test nie zostal ani dostosowany, ani naprawiony: kandydat ma czerwony test, ktory na bazie byl zielony. Waga: srednia (regresja bramki battle-*, brak wyjasnienia).

3. Pelny zestaw battle-*-test (84 plikow) baza vs kandydat NIE zostal domkniety w jednym czystym przebiegu (przyznane w raporcie Operatora: baza uruchomiona dla 16 testow; 15 testow rc!=0 w przebiegu P=3, czesc "powtorzona pojedynczo", 8 przedistniejacych czerwonych tylko deklarowanych). Dispatch r4 pkt 4 wymagal tabeli rc/pass/fail dla 84 plikow. NIE ZMIERZONO przeze mnie rowniez calego zestawu (spot-check: 3 pkt 2 powyzej i bramki z pkt 2). Waga: niska (proceduralna), ale warunek dispatchu nie spelniony.

4. Dane/komentarz dead-unit-e2e: komentarz "ZALEZNOSC OD B4 (#382)" dopisany zgodnie z decyzja orkiestratora — spelnione; uwaga (nie zarzut): komentarz "po B4 mozna wrocic do oryginalnego skladu" jest jedynym sladem wyjatku; nie ma wpisu w rejestrze dlugu (UWAGA-DLA-ORKIESTRATORA).

(Zarzuty 5+ brak: pomiar AUTO — patrz pkt 5.)

## 5. Pomiar AUTO przed/po (ocena, nie powtorzony)
Tabela Operatora (ziarna 1-4, idx 9, trudnosc 1,05): zwyciezca zgodny w 15/16 par, zmiana tylko bitwa_duza_pole ziarno 1 (obronca -> atakujacy); rzym_grecja srednio +1,75 rundy. NIE POWTORZONO przeze mnie (limit czasu/CPU; 4 ziarna Operatora to za malo na wniosek statystyczny, co Operator sam przyznaje). Ocena "LEGALNE (zgodne z Q83=A)" jest nieudowodniona statystycznie — pozostaje decyzja orkiestratora/wlasciciela (balans). Dyspozycja r4 pkt 5 wymagala wyjasnienia zmiany zwyciezcy w bitwa_duza_pole ziarno 1: Operator podaje tylko, ze baza ma rozrzut 14-31 rund — to nie jest wyjasnienie przyczyny.

## 6. Podsumowanie
Glowna regresja z r3 (skip != AUTO) zamknieta poprawnie i niezaleznie zweryfikowana (test nadal czuly, mutacja wykryta); wszystkie wymienione bramki dispatchu zielone u kandydata; zero zmian w gra/src i gra/data. Pozostaja: T5 wastedInf (2% vs 0 na bazie), czerwony collision-arbitration ziarno 1 (nowa regresja bramki, niewyjasniona), niedomkniety pelny zestaw, niewyjasniony zwyciezca bitwa_duza_pole s1. Brak zarzutow blokujacych typu falszywy PASS lub oslabiony test.

## UWAGI-DLA-ORKIESTRATORA
- Test skip==auto przy stubie performance.now: inne testy z tym samym wzorcem (+0,01 ms w znaczniku klatki) nie przeszukane.
- Mutacje `Math.random()` w kodzie bitwy nie dowodza niczego o determinizmie (silnik uzywa innego zrodla losowosci) — przy projektowaniu mutacji uzywac zmian zegara/kolejnosci.
- Moje przebiegi: logi w /tmp/ev9 (usuniete po raporcie); worktree bazy usuniete.
