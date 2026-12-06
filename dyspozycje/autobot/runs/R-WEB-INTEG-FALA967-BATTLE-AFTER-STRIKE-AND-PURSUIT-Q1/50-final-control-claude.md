# R-WEB-INTEG-FALA967-BATTLE-AFTER-STRIKE-AND-PURSUIT-Q1 — Final Control (po obronie r2)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-FALA967-BATTLE-AFTER-STRIKE-AND-PURSUIT-Q1
GOAL: niezależny werdykt dla kandydata f3239c6ea1af3acd271f3b07b4a454f13c18e458 (baza origin/main 64c151a512bb4b64c1f6d36bb8d4fd2ae4dae0c6).
ZMIANY/COMMIT: kandydat f3239c6ea; `git merge-base --is-ancestor 64c151a5 f3239c6ea` = TAK; diff 25 plików +1600/-53: gra/src/battle/battleScene.ts + gra/tools/battle-* + raporty runs/<ID>. Brak zmian w gra/data. Oryginalnego 00-dispatch(-DODATEK) nie znaleziono pod wskazaną ścieżką na origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 (NIE PRZECZYTANO); werdykt oparto na treści zadania i raportach 10/30.
TESTY (własne, surowe wyniki; gra/ po npm ci --ignore-scripts, TMPDIR=/dev/shm):
- tsc --noEmit: rc 0.
- logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat sanity OK; unit-power 6/0; ai-test 297/0 (wszystkie rc 0).
- battle-neverrout-hold: 67 PASS / 0 FAIL, rc 0.
- battle-defeat-survivor-retreat-browser: BROWSER PASS, rc 0.
- battle-full-move-strike: 6/6, mutacje 4/4, rc 0.
- battle-after-strike: rc 0.
- battle-pursuit-move-behavior: 15/15, mutacje 6/6, rc 0.
- battle-pursuit-ally-claim: rc 0.
- battle-flee-move-half: 67 PASS / 0 FAIL, rc 0 (liczba asercji inna niż 76/79 — potwierdza zmienność, brak czerwieni).
- Pełnego zestawu 86 plików baza vs kandydat nie powtarzałem; opieram się na tabeli Operatora r1 (0 nowych czerwonych). Kod gry nie zmienił się między 16a640023 a f3239c6ea (obrona dotknęła tylko gra/tools).

OCENA ZARZUTÓW:
1 (neverrout fled>0): AKCEPTUJĘ przeformułowanie "fled>0 LUB wszyscy zwykli przegrani zginęli w pościgu" — wynika z Q67=A; nadal FAIL gdy ani ucieczki, ani śmierci.
2 (ziarno/próg 5/10): AKCEPTUJĘ — próg zamieniony na DIAG, asercje per przypadek twarde.
3 (full-move-strike): AKCEPTUJĘ — piechota twarda; (a2) usunięta zgodnie z Q64=A; konnica msmCav=0 jako DIAG (luka: ruch konnicy po ciosie bez twardego pokrycia poza after-strike).
4 (classifyEnd): AKCEPTUJĘ odrzucenie — A10/A5 chronią miarę bez ciosu.
5 (hunk cavTrail w _bestChargeStepKey): ODDAJĘ jako uwagę — wpisać do opisu FALI; wpływ izolowany NIE ZMIERZONO.
6 (after-strike zawężenie): ODDAJĘ jako uwagę — bramką jest pełny domyślny zestaw (rc 0 tu).
7 (tryb ręczny *-live): ODDAJĘ jako dług harnessu ('Unexpected token <', czerwone też na bazie); NIE ZMIERZONO braku regresji w trybie ręcznym live. Testy nie-live trybu ręcznego zielone na obu drzewach.

BLOKADY: brak blokujących. Otwarte: tryb ręczny live (harness); poziom maksymalny suwaków nie dotyczy (testy bitewne nie czytają suwaków).
UWAGI-DLA-ORKIESTRATORA: dopisać hunk cavTrail do opisu FALI; osobny temat na harness *-live; battle-collision-arbitration-test czerwony na bazie i kandydacie (przedistniejący).
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora (merge f3239c6ea do main, bramki), potem READY_FOR_DEPLOY po zgodzie na FALĘ 967.
DEPLOY/PUSH: NIE WYKONANO
