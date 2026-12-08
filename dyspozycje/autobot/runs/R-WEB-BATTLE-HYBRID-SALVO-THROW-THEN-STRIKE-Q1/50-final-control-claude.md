# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — Final Control, RUNDA 3/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: niezalezny werdykt dla kandydata 8f35ccfc622cefc2acd4762e32eb8883a814bdc8 (baza e35a2b8ace04b080b2f4a3cd6c2ff1a85bc82c24).
ZMIANY/COMMIT: kandydat jest potomkiem bazy (merge-base --is-ancestor: TAK). Diff vs baza: 8 plikow, wszystkie w allowliscie (gra/tools/*, runs/<ID>/*); ZERO zmian w gra/src i gra/data w tej rundzie. Ten raport = jedyny commit FC.

## TESTY (wlasne przebiegi na detached 8f35ccfc6; surowe wyjscie)
- tsc --noEmit: rc=0
- logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK; unit-power 6/0
- battle-engagement-lock OK (12 scen.); engagement-lock-mutation 13/13
- battle-hybrid-salvo OK; battle-hybrid-salvo-mutation 5/5 (rc=0)
- battle-full-move-strike 9/9, mutacje 4/4; battle-routed-pursued-destroyed 48/0
- battle-skip-equals-auto-resolve-test (WSKIP_SEEDS=1,2, Chromium): rc=1, "22 ok, 6 fail" — B4, B5, B6 CZERWONE na obu ziarnach.
  Seed 1: AUTO wygrywa atakujacy, ocalali 23/28, runda 27; SKIP inny wynik, runda 29, czas wirt. 77136 vs 79600 ms. Seed 2: AUTO runda 18 / SKIP 17.
  Ten sam test na bazie 17743c20e wg obrony i Evaluatora: 28 ok / 0 fail (bazy nie odtwarzalem; kandydata odtworzylem niezaleznie).

## OCENA ZARZUTOW
1. skip != AUTO — ODTWORZONY przeze mnie; zarzut PRAWDZIWY, NIEZAMKNIETY. Skutek widoczny dla gracza: "pomin bitwe" daje inny wynik niz tryb automatyczny. Operator twierdzi, ze to wada przedistniejaca ujawniona przez zmiane armii (Triari na bazie tez czerwone na ziarnach 3,7) — hipoteza bez naprawy; zmiana (hybrydy jako piechota wrecz) i tak czyni test czerwonym na domyslnym zestawie. Obrona sama kwalifikuje to jako BLOCK. NAPRAW (diagnoza kolejnosci aktywacji skip vs AUTO) albo osobny temat plus jawna decyzja orkiestratora o zakresie.
2. pursuit T5 wastedInf==0 -> <=3%: oslabienie bez wyjasnionej przyczyny (baza 0,6% vs kandydat 1,2%). NAPRAW/wyjasnic; ODDAL do orkiestratora, jesli uzna za dopuszczalne.
3. routed-pursued ziarno 4: pomiar 10 ziaren Operatora spojny z Q107=A; scisla ochrona przeniesiona na Wojownika (48/0) — AKCEPTOWALNE (nota); 10 ziaren nieodtwarzane.
4. full-move-strike: przeniesienie fixtur akceptowalne z opisem (Q64=A), ale brak asercji ruchu po ciosie dla hybryd i wyjatku rzymskiego — luka (nota).
5. dead-unit-e2e Hastati->Procarz: maskuje skutek B4 (hybryda nie rani przez mur); DECYZJA ORKIESTRATORA; nie akceptuje z urzedu.
6. Pelny zestaw battle-* baza vs kandydat: NIE ZMIERZONO kompletnie (11 plikow rc!=0 u kandydata, baza czesciowo; skip-siege-parity-live timeout; collision-arbitration ziarno 1 niewyjasnione). Warunek konca rundy niespelniony.
7. AUTO: rzym_grecja dluzsza (26,75 -> 30,0 rund, 4 ziarna), zmiana zwyciezcy w bitwa_duza_pole na 1 z 4 ziaren — NIEROZSTRZYGNIETE; dane do ewentualnej decyzji o balansie.
8. Guard canShoot / Triari: luka niskiego priorytetu (nota).

## BLOKADY
- skip != AUTO (zarzut 1): twarda regresja.
- pelny zestaw battle-* nie zmierzony.
- zarzuty 2 i 5 wymagaja diagnozy / decyzji orkiestratora.

## UWAGI-DLA-ORKIESTRATORA
- Rekomendacja: runda 4 (Sonnet) — diagnoza skip/AUTO (porownanie kolejnosci aktywacji _runFastForward vs AUTO przy isHybridSalvo on/off, ten sam seed), pelny zestaw battle-* na obu drzewach przez nohup, wyjasnienie wastedInf i zmiany zwyciezcy w bitwa_duza_pole.
- Zmiana zwyciezcy / dluzsze bitwy to ewentualne pytanie ABC dopiero po pomiarze >=4 ziaren.

RUNDY: 3/5 (FC). Ostatni werdykt: FAIL.
NASTEPNY KROK: runda 4 Operatora z tym samym ID, potem Evaluator i FC.
DEPLOY/PUSH: NIE WYKONANO
